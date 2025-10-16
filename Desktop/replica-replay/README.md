# Replica Replay (GCS + Supabase + Cloud Run)

End-to-end session replay stack:
- Tiny browser SDK wrapping rrweb → batches + compresses → POST NDJSON to ingest
- Ingest API (Cloud Run) → stores parts in Google Cloud Storage (GCS)
- Finalizer writes a per-session row into Supabase Postgres (index with view link)
- Minimal viewer page that replays from signed URLs

## Prereqs
- Node 18+
- gcloud CLI
- Supabase project (URL + service role key)
- A GCS bucket (e.g., `session_replay_storage_replica`)

## 1) Install deps
```bash
npm i
```

## 2) Create Supabase schema

Run `sql/001_init.sql` in Supabase SQL editor.

## 3) Configure env

Copy `.env.example` → `.env` and fill values.

## 4) Local dev (server)

```bash
npm run dev:server
```

Server will listen on `http://localhost:8080`

## 5) Test end-to-end

Open any test page and paste the one-liner from README bottom (replace endpoint with your local or Cloud Run URL). Click around, close the tab, then call:

```bash
curl -X POST http://localhost:8080/v1/finalize
```

Check Supabase `sessions` table → open the viewer:

```
http://localhost:8080/view/<PROJECT_KEY>/<SESSION_ID>
```

## 6) Deploy to Cloud Run

Edit and run:

```bash
./scripts/deploy_cloud_run.sh
```

## 7) Schedule finalizer

In Cloud Scheduler: every 5 minutes

```
POST https://<RUN_URL>/v1/finalize
```

## 8) Customer one-liner (script tag)

Replace the values and share with the customer:

```html
<script>
!function(w,d,s){
  w._ReplayConfig = {
    projectKey: "PK_prod_customer",
    endpoint: "https://<your-cloud-run-domain>/v1/rrweb",
    companyName: "Acme Inc"
  };
  var el=d.createElement(s); el.src="https://cdn.yourcdn.com/replay.min.js"; el.defer=1;
  d.head.appendChild(el);
}(window,document,"script");
</script>
```

For npm apps:

```bash
npm i @replica/replay-sdk rrweb
```

```ts
import { initReplay } from '@replica/replay-sdk';
initReplay({ projectKey: 'PK_prod_customer', endpoint: 'https://<run>/v1/rrweb', companyName: 'Acme Inc' });
```

## Architecture

### Browser SDK (`packages/replay-sdk`)
- Wraps rrweb for session recording
- Batches events and compresses with Brotli
- Sends NDJSON payloads via sendBeacon/fetch
- Auto-flushes on page hide/visibility change

### Ingest Server (`apps/ingest-server`)
- **POST /v1/rrweb**: Accepts compressed event streams
  - Validates projectKey against Supabase
  - Writes 5MB chunks to GCS
  - Tracks session metadata in-memory
- **POST /v1/finalize**: Moves inactive sessions to Supabase
- **GET /v1/session/:projectKey/:sessionId/signed**: Returns signed GCS URLs
- **GET /view/:projectKey/:sessionId**: Serves replay viewer

### Storage
- **GCS**: Event chunks stored as `{projectKey}/dt={date}/sessionId={id}/part-xxxxx.ndjson`
- **Supabase**: Session metadata and indexing for discovery

### Viewer
- Downloads all session parts via signed URLs
- Combines and parses NDJSON events
- Renders with rrweb-player

## Development

### Local Testing
1. Start server: `npm run dev:server`
2. Test recording with SDK in browser
3. Call finalize endpoint to process session
4. View replay at `/view/{projectKey}/{sessionId}`

### Building
```bash
npm run build
```

### Deployment
```bash
./scripts/deploy_cloud_run.sh
```

## Configuration

### Environment Variables
- `PORT`: Server port (default: 8080)
- `GCS_BUCKET`: Storage bucket name
- `GOOGLE_CLOUD_PROJECT`: GCP project ID
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key

### SDK Options
- `projectKey`: Company identifier
- `endpoint`: Ingest server URL
- `companyName`: Display name
- `maskAllInputs`: Mask sensitive inputs (default: true)
- `flushIntervalMs`: Batch flush interval (default: 4000ms)
- `maxBatchBytes`: Max batch size (default: 200KB)

## Production Considerations

1. **Security**: Add HMAC request signatures
2. **Scaling**: Consider Redis for session state
3. **Analytics**: Add ClickHouse for querying
4. **Monitoring**: Add Cloud Monitoring alerts
5. **Cost**: Monitor GCS and Supabase usage

## Troubleshooting

### Common Issues
- **Unknown project_key**: Ensure company exists in Supabase
- **GCS permission denied**: Check service account roles
- **Empty replays**: Verify finalize endpoint is called
- **CORS errors**: Check Cloud Run CORS settings

### Logs
- Cloud Run logs: `gcloud logs read --service=rrweb-ingest`
- Supabase logs: Dashboard → Logs
- GCS access logs: Cloud Console → Storage → Logging
