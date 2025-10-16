import 'dotenv/config';
import express, { Request, Response } from 'express';
import zlib from 'zlib';
import { createInterface } from 'readline';
import { Storage } from '@google-cloud/storage';
import { createClient } from '@supabase/supabase-js';
import path from 'node:path';

const app = express();
app.disable('x-powered-by');

const storage = new Storage();
const bucket = storage.bucket(process.env.GCS_BUCKET!);

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type Sess = {
  companyId: string;
  projectKey: string;
  sessionId: string;
  startedAt: number;
  endedAt: number;
  events: number;
  bytes: number;
  urlFirst?: string;
  urlLast?: string;
  dt: string;  // YYYY-MM-DD
};
const sessions: Record<string, Sess> = {};

async function getCompanyId(projectKey: string) {
  const { data, error } = await supabase
    .from('companies')
    .select('id')
    .eq('project_key', projectKey)
    .single();
  if (error || !data) throw new Error('Unknown project_key');
  return data.id as string;
}

app.post('/v1/rrweb', async (req: Request, res: Response) => {
  const enc = (req.header('Content-Encoding') || '').toLowerCase();

  let stream: NodeJS.ReadableStream = req;
  if (enc === 'br')   stream = req.pipe(zlib.createBrotliDecompress());
  if (enc === 'gzip') stream = req.pipe(zlib.createGunzip());

  const rl = createInterface({ input: stream });

  let proj = ''; let sess = ''; let companyId = ''; let dt = new Date().toISOString().slice(0,10);
  let resolved = false;

  const PART_BYTES = 5 * 1024 * 1024;
  let buffer: Buffer[] = []; let buffered = 0; let part = 1;

  const prefix = () => `${proj}/dt=${dt}/sessionId=${sess}`;
  const fileFor = (p: number) => bucket.file(`${prefix()}/part-${String(p).padStart(5,'0')}.ndjson`);

  async function flushPart() {
    if (!buffered) return;
    const file = fileFor(part++);
    const body = Buffer.concat(buffer, buffered);
    buffer = []; buffered = 0;
    await file.save(body, {
      contentType: 'application/x-ndjson',
      metadata: enc ? { contentEncoding: enc } : undefined
    });
  }

  rl.on('line', async line => {
    if (!resolved) {
      try {
        const obj = JSON.parse(line);
        proj = obj.projectKey; sess = obj.sessionId;
        companyId = await getCompanyId(proj);
        resolved = true;
      } catch { /* ignore until first valid line */ }
    }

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
    } catch { /* ignore parse errors */ }

    const b = Buffer.from(line + '\n');
    buffer.push(b); buffered += b.length;
    if (buffered >= PART_BYTES) { rl.pause(); flushPart().then(() => rl.resume()); }
  });

  rl.on('close', async () => {
    await flushPart();
    res.status(204).end();
  });
});

// Finalize inactive sessions (15 min idle)
app.post('/v1/finalize', async (_req: Request, res: Response) => {
  const now = Date.now(), cutoff = 15 * 60 * 1000;
  const toWrite: Sess[] = [];
  for (const [k, s] of Object.entries(sessions)) {
    if (now - s.endedAt > cutoff) { toWrite.push(s); delete sessions[k]; }
  }
  for (const s of toWrite) {
    const gcsPrefix = `${s.projectKey}/dt=${s.dt}/sessionId=${s.sessionId}/`;
    await supabase.from('sessions').upsert({
      company_id:  s.companyId,
      project_key: s.projectKey,
      session_id:  s.sessionId,
      started_at:  new Date(s.startedAt).toISOString(),
      ended_at:    new Date(s.endedAt).toISOString(),
      duration_ms: s.endedAt - s.startedAt,
      url_first:   s.urlFirst || '',
      url_last:    s.urlLast  || '',
      events:      s.events,
      bytes_raw:   s.bytes,
      gcs_dt:      s.dt,
      gcs_prefix:  gcsPrefix
    }, { onConflict: 'project_key,session_id' });
  }
  res.json({ finalized: toWrite.length });
});

// Signed URLs for viewer
app.get('/v1/session/:projectKey/:sessionId/signed', async (req: Request, res: Response) => {
  const { projectKey, sessionId } = req.params;
  // In a real implementation, fetch dt from DB to avoid listing.
  const [files] = await bucket.getFiles({ prefix: `${projectKey}/`, autoPaginate: true });
  const parts = files
    .filter(f => f.name.includes(`/sessionId=${sessionId}/part-`))
    .sort((a,b) => a.name.localeCompare(b.name));

  const urls: string[] = [];
  for (const f of parts) {
    const [signedUrl] = await f.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 15 * 60 * 1000
    });
    urls.push(signedUrl);
  }
  res.json({ parts: urls });
});

// Serve viewer page
app.get('/view/:projectKey/:sessionId', (_req: Request, res: Response) => {
  res.sendFile(path.join(process.cwd(), 'public/viewer.html'));
});

app.listen(process.env.PORT || 8080, () => {
  console.log('Ingest listening on', process.env.PORT || 8080);
});
