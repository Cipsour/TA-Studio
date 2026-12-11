#!/usr/bin/env bash
# Kiểm tra VPS trước khi cài TA Studio. CHỈ ĐỌC: không sửa file, không restart, không in secret.
# Chạy: sudo bash deploy/vps/00-kiem-tra.sh > ~/ta-studio-kiem-tra.txt 2>&1
#       rồi dán nội dung file đó cho Claude.
set -uo pipefail

DOMAIN_ROOT="${DOMAIN_ROOT:-tuananhtinhoc.info.vn}"
DOMAIN_STUDIO="${DOMAIN_STUDIO:-studio.tuananhtinhoc.info.vn}"

h() { printf '\n== %s ==\n' "$1"; }
ver() { command -v "$1" >/dev/null 2>&1 && "$@" 2>&1 | head -n1 || echo "CHƯA CÀI"; }

h "Máy"
echo "OS:        $(. /etc/os-release 2>/dev/null && echo "$PRETTY_NAME")"
echo "CPU/RAM:   $(nproc) core / $(free -h | awk '/Mem:/ {print $2" tổng, "$7" khả dụng"}')"
echo "Swap:      $(free -h | awk '/Swap:/ {print $2}')"
echo "Ổ đĩa /:   $(df -h / | awk 'NR==2 {print $4" trống / "$2}')"
echo "Node:      $(ver node -v)   pnpm: $(ver pnpm -v)   PM2: $(ver pm2 -v)"
echo "Docker:    $(ver docker --version)"
echo "Compose:   $(docker compose version 2>/dev/null | head -n1 || echo 'CHƯA CÀI')"
echo "Nginx host:$(ver nginx -v)  (systemd: $(systemctl is-active nginx 2>/dev/null))"
echo "Certbot:   $(ver certbot --version)"

h "Firewall"
ufw status 2>/dev/null | sed -n '1,20p'

h "Cổng đang lắng nghe (không gồm dữ liệu)"
ss -ltnp 2>/dev/null | awk 'NR>1 {print $4, $6}' | sed 's/users:((//; s/,pid=[0-9]*,fd=[0-9]*))//' | sort -u

h "Docker: container"
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}' 2>/dev/null
h "Docker: compose project"
docker compose ls 2>/dev/null
h "Docker: network"
docker network ls --format '{{.Name}}' 2>/dev/null

h "Nginx: các file site (chỉ server_name, listen, location, proxy_pass, root)"
for f in /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf /opt/mathos/nginx/*.conf; do
  [ -f "$f" ] || continue
  echo "--- $f"
  grep -nE '^\s*(server_name|listen|location|proxy_pass|root|alias|include|ssl_certificate )' "$f" 2>/dev/null
done
echo "--- Nginx đang chạy trong container?"
docker ps --format '{{.Names}} {{.Image}}' 2>/dev/null | grep -i nginx || echo "không thấy container nginx"

h "Chứng chỉ TLS"
certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry' || echo "không đọc được (cần sudo hoặc certbot nằm trong container)"

h "DNS"
PUBLIC_IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
echo "IP VPS:                 $PUBLIC_IP"
for d in "$DOMAIN_ROOT" "www.$DOMAIN_ROOT" "$DOMAIN_STUDIO"; do
  ip="$(getent ahostsv4 "$d" 2>/dev/null | awk 'NR==1 {print $1}')"
  printf '%-30s %s\n' "$d" "${ip:-CHƯA CÓ BẢN GHI}"
done

h "Website đang chạy (mã HTTP)"
for u in "https://www.$DOMAIN_ROOT/" "https://www.$DOMAIN_ROOT/date/" "https://$DOMAIN_ROOT/mathos/" "https://$DOMAIN_ROOT/mathos/api/health" "https://$DOMAIN_ROOT/mathos/health"; do
  printf '%-50s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code} (%{time_total}s)' --max-time 10 "$u")"
done

h "PostgreSQL (tên database, không có dữ liệu)"
PG="$(docker ps --format '{{.Names}} {{.Image}}' 2>/dev/null | awk '/postgres/ {print $1; exit}')"
if [ -n "$PG" ]; then
  echo "Container: $PG"
  docker exec "$PG" sh -c 'psql -U "${POSTGRES_USER:-postgres}" -Atc "select version()"' 2>/dev/null | head -n1
  docker exec "$PG" sh -c 'psql -U "${POSTGRES_USER:-postgres}" -Atc "select datname from pg_database where not datistemplate"' 2>/dev/null | sed 's/^/DB: /'
else
  echo "Không thấy container postgres"
fi

h "Backup"
ls -1 /etc/cron.d 2>/dev/null | sed 's/^/cron.d: /'
crontab -l 2>/dev/null | grep -v '^#' | sed 's/^/crontab: /'

h "Thư mục ứng dụng"
ls -la /opt 2>/dev/null
ls -la /opt/mathos 2>/dev/null | grep -v '\.env$' ; [ -f /opt/mathos/.env ] && echo "(/opt/mathos/.env có tồn tại – không đọc)"
