#!/usr/bin/env bash
# Deploy the latest code on the droplet. Run as root:  /srv/heritage/deploy/update.sh
# Pulls the currently checked-out branch (fast-forward only), installs deps,
# backs up the DB, runs migrations, restarts the service and health-checks it.
set -euo pipefail

APP_DIR=/srv/heritage
VENV="$APP_DIR/.venv"
ENV_FILE=/etc/heritage/env
SOCKET=/run/heritage/gunicorn.sock
SERVICE=heritage

[ "$(id -u)" -eq 0 ] || { echo "Run as root"; exit 1; }
[ -f "$ENV_FILE" ] || { echo "$ENV_FILE is missing (see deploy/DEPLOY.md)"; exit 1; }
cd "$APP_DIR"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
BEFORE="$(git rev-parse --short HEAD)"
echo "==> Fetching origin/$BRANCH"
git fetch --quiet origin "$BRANCH"
git merge --quiet --ff-only "origin/$BRANCH"
AFTER="$(git rev-parse --short HEAD)"
echo "    $BEFORE -> $AFTER"

echo "==> Installing Python dependencies"
[ -x "$VENV/bin/python" ] || python3 -m venv "$VENV"
"$VENV/bin/pip" install --quiet --upgrade pip
"$VENV/bin/pip" install --quiet -r server/requirements.txt

if [ -f /var/lib/heritage/heritage.db ]; then
  echo "==> Backing up the database"
  "$APP_DIR/deploy/backup.sh"
else
  echo "==> No database yet (first deploy), skipping backup"
fi

echo "==> Running migrations"
mkdir -p /var/lib/heritage
chown heritage:www-data /var/lib/heritage
chmod 0750 /var/lib/heritage
set -a; . "$ENV_FILE"; set +a
(cd server && runuser -u heritage -- "$VENV/bin/alembic" upgrade head)

echo "==> Restarting $SERVICE"
systemctl restart "$SERVICE"

for _ in $(seq 1 20); do
  if curl -fsS --unix-socket "$SOCKET" http://localhost/health >/dev/null 2>&1; then
    echo "==> Healthy: $(curl -fsS --unix-socket "$SOCKET" http://localhost/health)"
    echo "    Deployed $BRANCH @ $AFTER"
    exit 0
  fi
  sleep 1
done

echo "!! Health check failed. Recent logs:"
journalctl -u "$SERVICE" -n 60 --no-pager
exit 1
