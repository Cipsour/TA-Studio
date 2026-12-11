#!/usr/bin/env bash
# Kiểm tra VPS trước khi cài TA Studio. Chỉ ĐỌC, không sửa gì, không in secret.
# Chạy: bash deploy/vps/00-kiem-tra.sh   rồi dán kết quả cho Claude.
set -uo pipefail

DOMAIN="${1:-studio.tuananhtinhoc.info.vn}"
API_PORT="${API_PORT:-3001}"

line() { printf '%-22s %s\n' "$1" "$2"; }
ver() { command -v "$1" >/dev/null 2>&1 && "$@" 2>&1 | head -n1 || echo "CHƯA CÀI"; }

echo "== TA Studio · kiểm tra VPS =="
line "OS" "$(. /etc/os-release 2>/dev/null && echo "$PRETTY_NAME" || uname -a)"
line "CPU / RAM" "$(nproc) core / $(free -h | awk '/Mem:/ {print $2" tổng, "$7" còn trống"}')"
line "Ổ đĩa /" "$(df -h / | awk 'NR==2 {print $4" trống / "$2}')"
line "Node" "$(ver node -v)"
line "pnpm" "$(ver pnpm -v)"
line "PM2" "$(ver pm2 -v)"
line "Nginx" "$(ver nginx -v)"
line "PostgreSQL client" "$(ver psql --version)"
line "PostgreSQL server" "$(systemctl is-active postgresql 2>/dev/null || echo 'không thấy service')"
line "Certbot" "$(ver certbot --version)"
line "git" "$(ver git --version)"

echo
echo "== Cổng =="
if ss -ltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]${API_PORT}\$"; then
  line "Cổng ${API_PORT}" "ĐANG BỊ DÙNG – cần chọn cổng khác cho API"
else
  line "Cổng ${API_PORT}" "trống"
fi
ss -ltn 2>/dev/null | awk 'NR>1 {print $4}' | sed 's/.*://' | sort -n | uniq | tr '\n' ' ' | sed 's/^/Cổng đang mở: /'; echo

echo
echo "== DNS =="
PUBLIC_IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || echo '?')"
DNS_IP="$(getent ahostsv4 "$DOMAIN" 2>/dev/null | awk 'NR==1 {print $1}')"
line "IP public VPS" "$PUBLIC_IP"
line "$DOMAIN" "${DNS_IP:-CHƯA CÓ BẢN GHI}"
if [ -n "${DNS_IP:-}" ] && [ "$DNS_IP" = "$PUBLIC_IP" ]; then
  line "Kết luận DNS" "OK, đã trỏ đúng VPS"
else
  line "Kết luận DNS" "CHƯA ĐÚNG – thêm bản ghi A (xem docs/07)"
fi

echo
echo "== Ứng dụng đang chạy (để không đụng LMS) =="
if command -v pm2 >/dev/null 2>&1; then
  pm2 jlist 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{for(const p of JSON.parse(s))console.log(`PM2: ${p.name}  ${p.pm2_env.status}  port=${p.pm2_env.env?.PORT??"?"}`)}catch{console.log("PM2: không đọc được")}})' 2>/dev/null || pm2 ls
fi
ls /etc/nginx/sites-enabled 2>/dev/null | sed 's/^/Nginx site: /'

echo
echo "== Database (chỉ tên, cần sudo) =="
sudo -n -u postgres psql -Atc "select datname from pg_database where not datistemplate" 2>/dev/null \
  | sed 's/^/DB: /' || echo "Bỏ qua (cần quyền sudo, chạy lại bằng: sudo bash $0)"
