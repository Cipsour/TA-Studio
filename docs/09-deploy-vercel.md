# 09 · Hướng dẫn Deploy TA Studio lên Vercel + Neon (0 USD/tháng)

Hướng dẫn này giúp đưa `TA-Studio` chạy thật hoàn toàn tách biệt khỏi VPS `14.225.46.204`, dùng tên miền miễn phí `*.vercel.app` (hoặc gắn thêm `studio.tuananhtinhoc.info.vn` sau).

## Bước 1 · Tạo Database PostgreSQL miễn phí trên Neon (2 phút)

1. Vào **https://neon.tech** → đăng nhập bằng GitHub.
2. Bấm **New Project**:
   - Name: `ta-studio`
   - Region: **Singapore (`ap-southeast-1`)** cho tốc độ tốt từ Việt Nam.
3. Chép chuỗi kết nối **Connection string** (dạng `postgresql://...@...-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`).
4. Tạo 15 bảng và tài khoản admin từ máy của bạn (chạy 1 lần duy nhất):

```bash
# Đặt DATABASE_URL, ADMIN_EMAIL, ADMIN_INITIAL_PASSWORD vào file .env ở gốc repo
pnpm install
pnpm db:push
pnpm db:seed
```

## Bước 2 · Import repo lên Vercel (3 phút)

1. Vào **https://vercel.com** → đăng nhập bằng GitHub → **Add New → Project**.
2. Chọn repo **`Cipsour/TA-Studio`** (nhánh mặc định `claude/determined-mendel-oqgi4v`).
3. Vercel tự đọc [vercel.json](../vercel.json):
   - Build Command: `pnpm build`
   - Output Directory: `apps/web/dist`
   - API Serverless: `api/index.ts` (tự nhận mọi route `/api/v1/*`)
   - Cron Job J1: `/api/v1/cron/expire-drafts` (tự chạy hằng ngày 08:00 giờ VN)
   - Cron Job J2–J5 (đợt 2): `/api/v1/cron/daily-jobs` (08:30 giờ VN): đóng vòng góp ý quá hạn, nhắc thanh toán, tạm dừng dự án im lặng 14 ngày, tắt demo chờ tiền quá 30 ngày
4. Trong mục **Environment Variables**, thêm các biến sau:

| Biến | Bắt buộc? | Giá trị gợi ý |
|---|---|---|
| `DATABASE_URL` | **Bắt buộc** | Connection string từ Neon (Bước 1) |
| `PUBLIC_BASE_URL` | **Bắt buộc** | `https://<ten-project>.vercel.app` (hoặc `https://studio.tuananhtinhoc.info.vn`) |
| `SESSION_SECRET` | **Bắt buộc** | Chuỗi ngẫu nhiên ≥ 32 ký tự |
| `RESEND_API_KEY` | **Bắt buộc ở production** | Key từ resend.com (thiếu key thì app từ chối chạy ở production để tránh lộ link xác nhận) |
| `TURNSTILE_SITE_KEY` | **Bắt buộc ở production** | Site key từ Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | **Bắt buộc ở production** | Secret key thật từ Cloudflare Turnstile (không dùng key thử) |
| `CRON_SECRET` | **Bắt buộc từ đợt 2** | Chuỗi ngẫu nhiên ≥ 24 ký tự. Vercel tự gửi kèm khi gọi cron; thiếu thì `/cron/daily-jobs` từ chối chạy ở production |
| `ANTHROPIC_API_KEY` | Tuỳ chọn* | Key từ console.anthropic.com (*nếu để trống, chat tự chạy bộ 6 câu hỏi cố định, không lỗi*) |
| `EMAIL_FROM` | Khi dùng Resend | `TA Studio <studio@tuananhtinhoc.info.vn>` |
| `ADMIN_NOTIFY_EMAIL` | Nên có | `nguyentuananh.career@gmail.com` |
| `PUBLIC_ZALO_LINK` | Mặc định sẵn | `https://zalo.me/0901315275` |
| `VIETQR_BANK_BIN` | Đợt 2 | Mã 6 số NAPAS của ngân hàng nhận tiền, vd `970436` (Vietcombank) |
| `VIETQR_ACCOUNT_NO` | Đợt 2 | Số tài khoản nhận tiền của thầy (chỉ để tạo mã QR, không lưu DB) |
| `VIETQR_ACCOUNT_NAME` | Đợt 2 | Tên chủ tài khoản, viết hoa không dấu, vd `NGUYEN TUAN ANH` |

> **Lưu ý `SESSION_SECRET`:** từ đợt 2, link theo dõi trong email được mã hoá bằng khoá suy từ `SESSION_SECRET`. Đổi giá trị này thì email kế tiếp sẽ cấp link mới cho khách (link cũ hết hiệu lực) và mọi phiên admin phải đăng nhập lại.

> **Đổi schema đợt 2:** sau khi gộp nhánh `claude/dot-2`, chạy lại `pnpm db:push` với `DATABASE_URL` của Neon (thêm cột, không xoá dữ liệu).

5. Bấm **Deploy** và chờ ~1–2 phút.

## Bước 3 · Kiểm tra sau khi Deploy

1. Mở `https://<ten-project>.vercel.app/api/v1/health` → phải trả `{"ok":true,"db":"connected",...}`.
2. Mở trang chủ `/` trên điện thoại → bấm **Kể ý tưởng cho mình · 5 phút** (hoặc chọn 1 thẻ trong mục **Việc mình hay được nhờ**) → chat thử hết 6 mục → gửi yêu cầu và kiểm tra email xác nhận trong Gmail.
3. Mở `/admin/dang-nhap` → đăng nhập bằng `ADMIN_EMAIL` + `ADMIN_INITIAL_PASSWORD` đã seed ở Bước 1.

## Bước 4 · Gắn tên miền riêng `studio.tuananhtinhoc.info.vn` (khi muốn)

1. Trong Vercel Project → **Settings → Domains** → thêm `studio.tuananhtinhoc.info.vn`.
2. Ở nơi quản lý DNS của `tuananhtinhoc.info.vn`, thêm đúng bản ghi `CNAME studio → cname.vercel-dns.com` mà Vercel hiển thị.
3. Cập nhật `PUBLIC_BASE_URL=https://studio.tuananhtinhoc.info.vn` trong Vercel Environment Variables và bấm **Redeploy**.
