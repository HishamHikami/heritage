#!/usr/bin/env bash
# Consistent online backup of the SQLite DB (safe while the API is running, WAL mode).
# Run as root by heritage-backup.timer (daily) and by update.sh before migrations.
set -euo pipefail

DB=/var/lib/heritage/heritage.db
DEST=/var/backups/heritage
KEEP_DAYS=14
PY=/srv/heritage/.venv/bin/python

[ -f "$DB" ] || { echo "No database at $DB"; exit 1; }
install -d -m 0700 "$DEST"

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$DEST/heritage-$STAMP.db"

# sqlite3's backup API copies a consistent snapshot without stopping writers.
"$PY" - "$DB" "$OUT" <<'PY'
import sqlite3, sys
src = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
dst = sqlite3.connect(sys.argv[2])
with dst:
    src.backup(dst)
ok = dst.execute("PRAGMA integrity_check").fetchone()[0]
dst.close(); src.close()
if ok != "ok":
    sys.exit(f"integrity_check failed: {ok}")
PY

gzip -9 "$OUT"
chmod 0600 "$OUT.gz"
find "$DEST" -name 'heritage-*.db.gz' -mtime +"$KEEP_DAYS" -delete
echo "Backup written: $OUT.gz"
