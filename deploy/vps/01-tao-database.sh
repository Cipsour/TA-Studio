#!/usr/bin/env bash
# Tạo user + database PostgreSQL riêng cho TA Studio trên instance hiện có.
# Không đụng database của LMS. Chạy lại nhiều lần vẫn an toàn.
# Chạy: sudo bash deploy/vps/01-tao-database.sh
#       sudo bash deploy/vps/01-tao-database.sh --doi-mat-khau   (tạo mật khẩu mới)
#
# Kết quả: DATABASE_URL ghi vào $ENV_DIR/database.env (quyền 600), KHÔNG in ra màn hình.
set -euo pipefail

DB_NAME="${DB_NAME:-ta_studio}"
DB_USER="${DB_USER:-ta_studio}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
ENV_DIR="${ENV_DIR:-/srv/ta-studio/shared}"
APP_USER="${APP_USER:-${SUDO_USER:-$(whoami)}}"
RESET=0
[ "${1:-}" = "--doi-mat-khau" ] && RESET=1

if [ "$(id -u)" -ne 0 ]; then
  echo "Cần chạy bằng sudo." >&2; exit 1
fi

psql_pg() { sudo -u postgres psql -v ON_ERROR_STOP=1 -Atq "$@"; }

role_exists="$(psql_pg -c "select 1 from pg_roles where rolname='${DB_USER}'")"
db_exists="$(psql_pg -c "select 1 from pg_database where datname='${DB_NAME}'")"

PASSWORD=""
if [ -z "$role_exists" ] || [ "$RESET" -eq 1 ]; then
  PASSWORD="$(openssl rand -base64 32 | tr -d '/+=\n' | cut -c1-32)"
fi

if [ -z "$role_exists" ]; then
  psql_pg -c "create role ${DB_USER} login password '${PASSWORD}'"
  echo "Đã tạo role ${DB_USER}."
elif [ "$RESET" -eq 1 ]; then
  psql_pg -c "alter role ${DB_USER} password '${PASSWORD}'"
  echo "Đã đổi mật khẩu role ${DB_USER}."
else
  echo "Role ${DB_USER} đã có, giữ mật khẩu cũ."
fi

if [ -z "$db_exists" ]; then
  psql_pg -c "create database ${DB_NAME} owner ${DB_USER} encoding 'UTF8' template template0"
  echo "Đã tạo database ${DB_NAME}."
else
  echo "Database ${DB_NAME} đã có."
fi

# Chỉ ta_studio được kết nối DB này; ta_studio không vào được DB khác qua PUBLIC.
psql_pg -c "revoke connect on database ${DB_NAME} from public"
psql_pg -c "grant connect on database ${DB_NAME} to ${DB_USER}"
psql_pg -d "${DB_NAME}" -c "revoke create on schema public from public"
psql_pg -d "${DB_NAME}" -c "alter schema public owner to ${DB_USER}"

if [ -n "$PASSWORD" ]; then
  install -d -m 750 -o "$APP_USER" -g "$APP_USER" "$ENV_DIR"
  umask 077
  printf 'DATABASE_URL=postgresql://%s:%s@%s:%s/%s?schema=public\n' \
    "$DB_USER" "$PASSWORD" "$DB_HOST" "$DB_PORT" "$DB_NAME" > "$ENV_DIR/database.env"
  chown "$APP_USER":"$APP_USER" "$ENV_DIR/database.env"
  chmod 600 "$ENV_DIR/database.env"
  echo "DATABASE_URL đã ghi vào $ENV_DIR/database.env (chỉ $APP_USER đọc được)."
fi

echo "Kiểm tra kết nối..."
if [ -f "$ENV_DIR/database.env" ]; then
  url="$(sed -n 's/^DATABASE_URL=//p' "$ENV_DIR/database.env" | sed 's/?schema=public$//')"
  sudo -u "$APP_USER" psql "$url" -Atc "select 'OK: ' || current_user || ' @ ' || current_database()"
fi
