#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID=${GOOGLE_CLOUD_PROJECT:?set GOOGLE_CLOUD_PROJECT}
BUCKET=${GCS_BUCKET:?set GCS_BUCKET}

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com storage.googleapis.com

# (bucket assumed created already in your case)
gcloud storage buckets describe gs://$BUCKET
echo "GCS bucket ready: gs://$BUCKET"
