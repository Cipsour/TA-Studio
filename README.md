# TA Studio

Xưởng làm app nhỏ theo ý tưởng của khách: **studio.tuananhtinhoc.info.vn**.
Đây cũng là hồ sơ năng lực của TA Tech Academy.

Khách bấm link (Zalo/Facebook/QR) → chat với AI → AI phân tích → khách xác nhận qua email → thầy báo giá → khách đồng ý → build bằng Claude Code → demo, góp ý theo vòng → nghiệm thu rồi mới thanh toán 1 lần (không đặt cọc).

## Trạng thái

Đã hoàn thiện mã nguồn MVP Đợt 1 (`packages/shared`, `apps/api`, `apps/web`) và cấu hình deploy miễn phí lên **Vercel + Neon** (`vercel.json`, `api/index.ts`). Xem hướng dẫn deploy nhanh tại [`docs/09-deploy-vercel.md`](docs/09-deploy-vercel.md).

| Mốc | Ngày | Nội dung |
|---|---|---|
| Đợt 1 | 11/01/2027 | Landing, chat AI 6 mục, phân tích AI + công thức giá, email xác nhận, admin duyệt yêu cầu, deploy Vercel + Neon |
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
| [`docs/08-website-hien-tai.md`](docs/08-website-hien-tai.md) | Token thiết kế TA Tech Academy |
| [`docs/09-deploy-vercel.md`](docs/09-deploy-vercel.md) | Hướng dẫn deploy 0đ lên Vercel + Neon |
| [`deploy/`](deploy/) | Script VPS (tuỳ chọn nếu tự host) |
| [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma) | Schema PostgreSQL (15 bảng) |
| [`CLAUDE.md`](CLAUDE.md) | Quy chuẩn cho Claude Code |

## Stack

pnpm monorepo · React 19 + Vite + TypeScript strict + Tailwind 4 · Express + zod · Prisma + PostgreSQL (Neon/Supabase) · Claude API (Haiku) · Vercel (Frontend + Serverless API + Cron).
