#!/usr/bin/env bash
# Runs on the droplet (from the GitHub Action, or by hand):
# pull main, rebuild containers, run migrations, health-check.
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_DIR"

git fetch --quiet origin main
git checkout --quiet main
git merge --quiet --ff-only origin/main

cd infra
if [ ! -f .env ]; then
  echo "infra/.env is missing (copy .env.example and fill it in)"
  exit 1
fi

# Alembic migrations run in the api container's start command, before uvicorn starts.
docker compose up -d --build

PORT="$(grep -E '^API_PORT=' .env | cut -d= -f2 || true)"
PORT="${PORT:-8000}"
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    echo "API healthy after deploy at $(git rev-parse --short HEAD)"
    docker image prune -f >/dev/null
    exit 0
  fi
  sleep 2
done

echo "API did not become healthy. Recent logs:"
docker compose logs --tail=80 api
exit 1
