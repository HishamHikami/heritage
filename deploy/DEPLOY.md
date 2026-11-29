# Deploying Riyadh Heritage on the droplet

The setup is the same as the droplet's other apps: no Docker, a Python venv, systemd + gunicorn on a unix socket, host Nginx + certbot, and SQLite.

| Thing | Where |
|---|---|
| Code (root-owned git checkout) | `/srv/heritage` |
| Python venv | `/srv/heritage/.venv` |
| Settings / secrets | `/etc/heritage/env` (root, `chmod 600`). Template: `deploy/env.example` |
| Database (SQLite, WAL) | `/var/lib/heritage/heritage.db` (owned by `heritage`) |
| Socket | `/run/heritage/gunicorn.sock` (group `www-data`, so Nginx can use it) |
| Service | `heritage.service` (system user `heritage`, 2 workers, capped at 300 MB RAM) |
| Backups | `/var/backups/heritage/*.db.gz`, daily via `heritage-backup.timer`, kept 14 days, plus one before every deploy |
| Static art | `/var/www/heritage-assets` → served at `/assets/` |

## First-time setup (as root)

```bash
# 1. Code (deploy key /root/.ssh/heritage_deploy via host alias github-heritage)
git clone git@github-heritage:HishamHikami/heritage.git /srv/heritage
cd /srv/heritage && git checkout <branch-to-deploy>     # main once it exists

# 2. System user + dirs
id heritage >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin heritage
install -d -m 0750 -o heritage -g www-data /var/lib/heritage
install -d -m 0755 /var/www/heritage-assets

# 3. Settings
install -d -m 0700 /etc/heritage
install -m 0600 deploy/env.example /etc/heritage/env
sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$(openssl rand -hex 32)/" /etc/heritage/env

# 4. venv
python3 -m venv /srv/heritage/.venv

# 5. systemd
cp deploy/heritage.service deploy/heritage-backup.service deploy/heritage-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable heritage.service heritage-backup.timer
systemctl start heritage-backup.timer

# 6. First deploy: installs deps, runs migrations, starts the service, health-checks it
chmod +x deploy/*.sh
./deploy/update.sh
curl --unix-socket /run/heritage/gunicorn.sock http://localhost/health
# -> {"status":"ok","database":"sqlite","version":"3.x"}

# 7. Nginx + HTTPS (set the real domain; its DNS A record must point here first)
sed 's/api.example.com/API_DOMAIN/g' deploy/nginx.conf.example > /etc/nginx/sites-available/heritage
ln -s /etc/nginx/sites-available/heritage /etc/nginx/sites-enabled/heritage
nginx -t && systemctl reload nginx
certbot --nginx -d API_DOMAIN
curl https://API_DOMAIN/health
```

## Every later deploy

```bash
/srv/heritage/deploy/update.sh
```

It fast-forwards the checked-out branch, runs `pip install`, takes a DB backup, runs `alembic upgrade head` as `heritage`, restarts the service, and checks `/health` on the socket. If the check fails, it prints the journal.

## Useful commands

```bash
systemctl status heritage
journalctl -u heritage -f
systemctl list-timers heritage-backup.timer
ls -lh /var/backups/heritage
```

**Restore a backup:** stop the service, then copy the backup over the database file and fix ownership:
```bash
systemctl stop heritage
gunzip -c /var/backups/heritage/heritage-<stamp>.db.gz > /var/lib/heritage/heritage.db
rm -f /var/lib/heritage/heritage.db-wal /var/lib/heritage/heritage.db-shm
chown heritage:www-data /var/lib/heritage/heritage.db
systemctl start heritage
```

## Why SQLite (and not PostGIS)

The game needs two spatial operations: "what's near the player" and "is the player within ~50 m". Spots and spawns are stored as plain `lat`/`lng` columns with an index. The query filters by bounding box in SQL, then checks the exact distance with haversine in Python (`server/app/core/geo.py`). At Riyadh scale (tens of spots, hundreds of live spawns), that is instant and needs no spatial extension. If the data ever outgrows this, the options are SpatiaLite (`libsqlite3-mod-spatialite`) or native PostgreSQL + PostGIS (~100–150 MB more RAM).
