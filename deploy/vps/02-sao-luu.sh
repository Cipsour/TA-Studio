#!/usr/bin/env bash
# Sao lưu database ta_studio, giữ 14 bản gần nhất.
# Cài lịch (chạy 02:15 hằng ngày):
#   sudo cp deploy/vps/02-sao-luu.sh /usr/local/bin/ta-studio-backup && sudo chmod 755 /usr/local/bin/ta-studio-backup
#   echo '15 2 * * * postgres /usr/local/bin/ta-studio-backup' | sudo tee /etc/cron.d/ta-studio-backup
set -euo pipefail

DB_NAME="${DB_NAME:-ta_studio}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/ta-studio}"
KEEP_DAYS="${KEEP_DAYS:-14}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
file="$BACKUP_DIR/${DB_NAME}-$(date +%Y%m%d-%H%M).dump"

pg_dump --format=custom --no-owner "$DB_NAME" > "$file.tmp"
mv "$file.tmp" "$file"
find "$BACKUP_DIR" -name "${DB_NAME}-*.dump" -mtime +"$KEEP_DAYS" -delete

echo "Đã sao lưu: $file ($(du -h "$file" | cut -f1))"
# Khôi phục: pg_restore --clean --if-exists -d ta_studio <file.dump>
