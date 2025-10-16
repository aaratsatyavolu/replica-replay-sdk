#!/usr/bin/env bash
set -euo pipefail

REGION=${REGION:-us-central1}
PROJECT_ID=${GOOGLE_CLOUD_PROJECT:?set GOOGLE_CLOUD_PROJECT}
SERVICE=${SERVICE:-rrweb-ingest}
BUCKET=${GCS_BUCKET:?set GCS_BUCKET}

gcloud config set project "$PROJECT_ID"

# Create SA if missing
if ! gcloud iam service-accounts describe ingest-sa@$PROJECT_ID.iam.gserviceaccount.com >/dev/null 2>&1; then
  gcloud iam service-accounts create ingest-sa --display-name="Session Replay Ingest"
fi

# Grant write to bucket
gcloud storage buckets add-iam-policy-binding gs://$BUCKET \
  --member="serviceAccount:ingest-sa@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin" || true

# Build the app first
cd apps/ingest-server
npm run build
cd ../..

# Deploy server using pre-built approach
gcloud run deploy $SERVICE \
  --source=./apps/ingest-server \
  --region=$REGION \
  --service-account=ingest-sa@$PROJECT_ID.iam.gserviceaccount.com \
  --set-env-vars=GCS_BUCKET=$BUCKET,GOOGLE_CLOUD_PROJECT=$PROJECT_ID \
  --set-secrets=SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_ROLE_KEY=SUPABASE_SERVICE_ROLE_KEY:latest \
  --allow-unauthenticated \
  --platform=managed
