#!/usr/bin/env bash
# Kings of Vice auto-update (run on the Oracle VM, e.g. from cron every minute).
# Pulls GitHub, installs deps if needed, restarts the service only when code changed.
# saves.json and private.json are gitignored and never touched by git pull.
set -euo pipefail
cd "$(dirname "$0")"
before="$(git rev-parse HEAD)"
git fetch --quiet origin main
git pull --quiet --ff-only origin main
after="$(git rev-parse HEAD)"
if [ "$before" != "$after" ]; then
  npm install --ignore-scripts --no-audit --no-fund
  sudo systemctl restart kingofvice
  echo "$(date -Is) updated $before -> $after, kingofvice restarted"
fi
