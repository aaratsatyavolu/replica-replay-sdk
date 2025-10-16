require('dotenv').config();
const express = require('express');
const zlib = require('zlib');
const { createInterface } = require('readline');
const { Storage } = require('@google-cloud/storage');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const app = express();
app.disable('x-powered-by');

// Enable CORS for all routes
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, Content-Encoding, X-Secret-Key');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

const storage = new Storage();
const bucket = storage.bucket(process.env.GCS_BUCKET);

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const sessions = {};

async function getCompanyId(projectKey, secretKey) {
  const { data, error } = await supabase
    .from('companies')
    .select('id, secret_key')
    .eq('project_key', projectKey)
    .single();
  if (error || !data) throw new Error('Unknown project_key');
  
  // Validate secret key
  if (secretKey && data.secret_key !== secretKey) {
    throw new Error('Invalid secret_key');
  }
  
  return data.id;
}

app.post('/v1/rrweb', async (req, res) => {
  try {
    console.log('📥 Received POST /v1/rrweb request');
    const enc = (req.header('Content-Encoding') || '').toLowerCase();
    console.log('📝 Content-Encoding:', enc);

    let stream = req;
    if (enc === 'br') stream = req.pipe(zlib.createBrotliDecompress());
    if (enc === 'gzip') stream = req.pipe(zlib.createGunzip());

    const rl = createInterface({ input: stream });

    let proj = ''; let sess = ''; let companyId = ''; let dt = new Date().toISOString().slice(0,10);
    let resolved = false;

    const PART_BYTES = 10 * 1024 * 1024; // Increased to 10MB to reduce writes
    let buffer = []; let buffered = 0; let part = 1;
    let isFlushing = false; // Prevent concurrent flushes

    const prefix = () => `${proj}/dt=${dt}/sessionId=${sess}`;
    const fileFor = (p) => bucket.file(`${prefix()}/part-${String(p).padStart(5,'0')}.ndjson`);

    async function flushPart() {
      if (isFlushing) {
        console.log('⚠️  Already flushing, skipping...');
        return;
      }
      
      console.log(`🔄 flushPart called: buffered=${buffered}, buffer.length=${buffer.length}`);
      if (!buffered) {
        console.log('⚠️  No data to flush, returning early');
        return;
      }
      
      isFlushing = true;
      try {
        const file = fileFor(part++);
        const body = Buffer.concat(buffer, buffered);
        console.log(`💾 Writing to GCS: ${file.name} (${body.length} bytes)`);
        
        // Clear buffer immediately to prevent data loss
        buffer = []; buffered = 0;
        
        // Retry logic for GCS writes
        let retries = 3;
        while (retries > 0) {
          try {
            await file.save(body, {
              contentType: 'application/x-ndjson',
              metadata: enc ? { contentEncoding: enc } : undefined
            });
            console.log(`✅ Successfully wrote to GCS: ${file.name}`);
            break;
          } catch (error) {
            retries--;
            if (error.code === 429 || error.message.includes('rate limit')) {
              console.log(`⚠️  Rate limited, waiting 2s before retry (${retries} left)...`);
              await new Promise(resolve => setTimeout(resolve, 2000));
            } else {
              throw error;
            }
          }
        }
        
        if (retries === 0) {
          throw new Error('Failed to write to GCS after retries');
        }
      } finally {
        isFlushing = false;
      }
    }

    rl.on('line', async line => {
      console.log(`📝 Processing line: ${line.substring(0, 100)}...`);
      
      // Always buffer the line first, regardless of parsing
      const b = Buffer.from(line + '\n');
      buffer.push(b); buffered += b.length;
      console.log(`💾 Buffer updated: buffered=${buffered}, buffer.length=${buffer.length}`);
      
      if (!resolved) {
        try {
          const obj = JSON.parse(line);
          console.log('🔍 First valid line parsed:', { projectKey: obj.projectKey, sessionId: obj.sessionId, hasSecretKey: !!obj.secretKey });
          proj = obj.projectKey; sess = obj.sessionId;
          const secretKey = obj.secretKey || req.header('X-Secret-Key');
          companyId = await getCompanyId(proj, secretKey);
          console.log('✅ Company ID resolved:', companyId);
          resolved = true;
        } catch (e) { 
          console.log('⚠️  Ignoring invalid line:', line.substring(0, 100) + '...');
        }
      }

      if (resolved) {
        try {
          const obj = JSON.parse(line);
          const key = `${proj}:${sess}`;
          const s = sessions[key] ||= {
            companyId, projectKey: proj, sessionId: sess,
            startedAt: obj.ts, endedAt: obj.ts, events: 0, bytes: 0, dt
          };
          s.endedAt = obj.ts; s.events += 1; s.bytes += line.length;
          if (obj.meta?.url) {
            if (!s.urlFirst) s.urlFirst = obj.meta.url;
            s.urlLast = obj.meta.url;
          }
          console.log(`📊 Session updated: ${key}, events: ${s.events}, bytes: ${s.bytes}`);
        } catch (e) { 
          console.log('⚠️  JSON parse error:', e.message);
        }
      }
      
      if (buffered >= PART_BYTES) { 
        console.log(`🚀 Buffer full (${buffered} >= ${PART_BYTES}), flushing...`);
        rl.pause(); 
        await flushPart(); 
        rl.resume(); 
      }
    });

    rl.on('close', async () => {
      console.log('📄 Finished processing request, flushing final part');
      console.log(`📊 Buffer state: buffered=${buffered}, buffer.length=${buffer.length}`);
      await flushPart();
      console.log('✅ Request completed successfully');
      res.status(204).end();
    });
  } catch (error) {
    console.error('❌ Error processing events:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
});

app.post('/v1/finalize', async (req, res) => {
  try {
    console.log('🔄 Finalize endpoint called');
    const now = Date.now(), cutoff = 30 * 1000; // 30 seconds for testing
    console.log('📊 Current sessions in memory:', Object.keys(sessions).length);
    console.log('📊 Active sessions:', Object.keys(sessions));
    
    const toWrite = [];
    for (const [k, s] of Object.entries(sessions)) {
      const idleTime = now - s.endedAt;
      console.log(`⏱️  Session ${k}: idle for ${Math.round(idleTime / 1000)}s`);
      if (idleTime > cutoff) { 
        console.log(`✅ Finalizing session ${k}`);
        toWrite.push(s); 
        delete sessions[k]; 
      }
    }
    for (const s of toWrite) {
      const gcsPrefix = `${s.projectKey}/dt=${s.dt}/sessionId=${s.sessionId}/`;
      await supabase.from('sessions').upsert({
        company_id: s.companyId,
        project_key: s.projectKey,
        session_id: s.sessionId,
        started_at: new Date(s.startedAt).toISOString(),
        ended_at: new Date(s.endedAt).toISOString(),
        duration_ms: s.endedAt - s.startedAt,
        url_first: s.urlFirst || '',
        url_last: s.urlLast || '',
        events: s.events,
        bytes_raw: s.bytes,
        gcs_dt: s.dt,
        gcs_prefix: gcsPrefix
      }, { onConflict: 'project_key,session_id' });
    }
    console.log(`📝 Finalized ${toWrite.length} sessions`);
    res.json({ finalized: toWrite.length });
  } catch (error) {
    console.error('❌ Error finalizing sessions:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/v1/session/:projectKey/:sessionId/signed', async (req, res) => {
  try {
    const { projectKey, sessionId } = req.params;
    const [files] = await bucket.getFiles({ prefix: `${projectKey}/`, autoPaginate: true });
    const parts = files
      .filter(f => f.name.includes(`/sessionId=${sessionId}/part-`))
      .sort((a,b) => a.name.localeCompare(b.name));

    console.log(`🔍 Found ${parts.length} parts for session ${projectKey}/${sessionId}`);

    // Instead of signed URLs, return proxy URLs that our server can serve
    const urls = parts.map(f => `/v1/proxy/${encodeURIComponent(f.name)}`);
    
    res.json({ parts: urls });
  } catch (error) {
    console.error('Error listing session parts:', error);
    res.status(500).json({ error: error.message });
  }
});

// Proxy endpoint to serve GCS files directly
app.get('/v1/proxy/:filename', async (req, res) => {
  try {
    const filename = decodeURIComponent(req.params.filename);
    console.log(`📥 Proxying file: ${filename}`);
    
    const file = bucket.file(filename);
    const [exists] = await file.exists();
    
    if (!exists) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Set appropriate headers
    res.set({
      'Content-Type': 'application/x-ndjson',
      'Cache-Control': 'public, max-age=300' // 5 minutes cache
    });
    
    // Stream the file
    file.createReadStream().pipe(res);
    
  } catch (error) {
    console.error('Error proxying file:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/view/:projectKey/:sessionId', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'viewer.html'));
});

app.get('/', (req, res) => {
  res.json({ 
    message: 'Session Replay Ingest Server is running!',
    endpoints: [
      'POST /v1/rrweb - Ingest events',
      'POST /v1/finalize - Finalize sessions', 
      'GET /v1/session/:projectKey/:sessionId/signed - Get signed URLs',
      'GET /view/:projectKey/:sessionId - View replay'
    ]
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log('Ingest listening on', PORT);
});
