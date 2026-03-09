#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/situation-console/app}"
ENV_FILE="${ENV_FILE:-/etc/situation-console/api.env}"

if [ -f "$ENV_FILE" ]; then
  set -a
  . "$ENV_FILE"
  set +a
fi

cd "$APP_DIR"
exec /usr/bin/env node server/ingestor.js
