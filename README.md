# TA Studio

Xưởng làm app nhỏ theo ý tưởng của khách: **studio.tuananhtinhoc.info.vn**.
Đây cũng là hồ sơ năng lực của TA Tech Academy.

Khách bấm link (Zalo/Facebook/QR) → chat với AI → AI phân tích → khách xác nhận qua email → thầy báo giá → khách đồng ý → build bằng Claude Code → demo, góp ý theo vòng → nghiệm thu rồi mới thanh toán 1 lần (không đặt cọc).

## Trạng thái

Mới có tài liệu thiết kế và schema dữ liệu, chưa có code. Phiên code đầu tiên làm task T01–T05, xem `docs/05-ban-giao.md`.

| Mốc | Ngày | Nội dung |
|---|---|---|
| Đợt 1 | 11/01/2027 | Landing, chat AI, phân tích AI, email xác nhận, admin tối thiểu, deploy |
| Đợt 2 | 08/02/2027 | Báo giá PDF, đồng ý báo giá, trang theo dõi + vòng góp ý, gói việc cho Claude, nghiệm thu + VietQR |

## Tài liệu

| File | Nội dung |
|---|---|
| [`docs/00-quyet-dinh.md`](docs/00-quyet-dinh.md) | Các quyết định đã chốt, kèm lý do |
| [`docs/01-spec.md`](docs/01-spec.md) | Spec MVP v1 |
| [`docs/02-so-do-trang.md`](docs/02-so-do-trang.md) | Sơ đồ URL, 5 màn hình, trạng thái từng màn |
| [`docs/03-du-lieu-va-api.md`](docs/03-du-lieu-va-api.md) | Vòng đời yêu cầu, danh sách API, job định kỳ, biến môi trường |
| [`docs/04-ke-hoach-task.md`](docs/04-ke-hoach-task.md) | Kế hoạch task ≤ 2 giờ, có tiêu chí "Xong khi" |
| [`docs/05-ban-giao.md`](docs/05-ban-giao.md) | Lời bàn giao để mở phiên Claude Code |
| [`docs/06-y-tuong.md`](docs/06-y-tuong.md) | 17 ý tưởng sản phẩm, gom vào 3 khối code dùng chung |
| [`docs/07-chuan-bi-ha-tang.md`](docs/07-chuan-bi-ha-tang.md) | Việc thầy chuẩn bị: API key, email, Turnstile, VPS, số liệu LMS |
| [`deploy/`](deploy/) | Script VPS (kiểm tra, tạo DB, sao lưu), Nginx, PM2 |
| [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma) | Schema PostgreSQL |
| [`CLAUDE.md`](CLAUDE.md) | Quy chuẩn cho Claude Code |

Thiết kế (canvas) và bản gốc spec nằm trên claude.ai: *TA Studio – Website MVP* và *TA Studio – Spec MVP v1*.

## Stack

pnpm monorepo · React 19 + Vite + TypeScript strict + Tailwind 4 · Express + zod · Prisma + PostgreSQL · Claude API (Haiku) · Nginx + PM2 trên VPS Ubuntu.
