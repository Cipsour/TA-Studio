# 03 · Dữ liệu và API

Schema: `apps/api/prisma/schema.prisma` (15 model, đã chạy `prisma validate`).
Zod schema cho mọi body/response nằm trong `packages/shared/src/schemas/`.

## Vòng đời yêu cầu (`RequestStatus`)

```
CHATTING ──(gửi tên+email)──▶ PENDING_EMAIL ──(bấm xác nhận)──▶ CONFIRMED
   │                              │                                 │
   └─(7 ngày)─▶ EXPIRED ◀─(30 ngày)┘           ┌──── Hỏi thêm ─────┤
                                               ▼                   │
                                           NEED_INFO ──(khách trả lời)──▶ CONFIRMED
CONFIRMED ──(Từ chối)──▶ REJECTED
CONFIRMED ──(Gửi báo giá)──▶ QUOTED ──(khách từ chối)──▶ REJECTED
QUOTED ──(Đồng ý báo giá)──▶ QUOTE_ACCEPTED ──(thầy bắt đầu)──▶ IN_PROGRESS
IN_PROGRESS ──(thầy công bố demo)──▶ DEMO ──(sửa xong vòng)──▶ DEMO (vòng mới)
DEMO ──(khách Nghiệm thu)──▶ ACCEPTED_UNPAID ──(thầy xác nhận tiền)──▶ DELIVERED
QUOTE_ACCEPTED | IN_PROGRESS | DEMO ──(14 ngày khách im lặng)──▶ PAUSED ──(khách quay lại)──▶ trạng thái cũ
```

Quy tắc:

- Mọi chuyển trạng thái đi qua `transition(from, to, actor)` trong `packages/shared/src/status.ts`; cặp không hợp lệ thì ném lỗi `INVALID_TRANSITION` (409).
- Mỗi lần chuyển ghi 1 dòng `ProjectEvent`.
- `ACCEPTED_UNPAID` có thể quay về `DEMO` nếu thầy phát hiện lỗi trước khi nhận tiền.

## Quy ước chung

- Prefix: `/api/v1`. JSON. Lỗi trả về `{ error: { code, message } }`, `message` bằng tiếng Việt để hiện cho khách.
- Token khách (`sessionToken`, `projectToken`, `emailToken`) nằm trong path, server so khớp bằng SHA-256 hash.
- Admin: cookie `ta_admin` httpOnly, Secure, SameSite=Lax; mọi route `/api/v1/admin/*` cần cookie hợp lệ. Có kiểm CSRF bằng header `X-Requested-With`.
- Rate limit: chat 5 phiên/IP/giờ, 30 tin/phiên/giờ; email gửi lại 3 lần/ngày/yêu cầu; đăng nhập admin 5 lần/15 phút.

## API khách (14)

| # | Method | Path | Đợt | Mô tả |
|---|---|---|---|---|
| C1 | POST | `/chat/sessions` | 1 | Tạo phiên chat. Body `{ group?, turnstileToken }`. Trả `sessionToken` + câu chào + nút nhóm |
| C2 | GET | `/chat/sessions/:sessionToken` | 1 | Lấy lại nháp: tin nhắn, mục đã xong, lượt còn lại |
| C3 | POST | `/chat/sessions/:sessionToken/messages` | 1 | Gửi câu trả lời. Body `{ text }` (≤ 1.000 ký tự). Lọc nhạy cảm → gọi Haiku → trả câu hỏi kế + gợi ý. Hết lượt hoặc đủ 6 mục thì trả `summary` |
| C4 | PUT | `/chat/sessions/:sessionToken/summary` | 1 | Khách sửa thẻ tóm tắt ("Sửa lại") rồi lưu |
| C5 | POST | `/chat/sessions/:sessionToken/submit` | 1 | Bấm "Đúng ý" + gửi `{ name, email, zalo?, consent: true }`. Tạo `Customer`, `ProjectRequest` (PENDING_EMAIL), chạy phân tích AI (bất đồng bộ), gửi email xác nhận. Trả `projectToken` |
| C6 | GET | `/confirm/:emailToken` | 1 | Đọc trạng thái token để hiện trang xác nhận (không đổi gì) |
| C7 | POST | `/confirm/:emailToken` | 1 | Xác nhận: PENDING_EMAIL → CONFIRMED, đánh dấu token đã dùng, báo thầy |
| C8 | POST | `/projects/:projectToken/resend-email` | 1 | Gửi lại email xác nhận (tạo token mới, vô hiệu token cũ) |
| C9 | GET | `/projects/:projectToken` | 1 | Trang theo dõi: trạng thái, các bước, báo giá đã gửi, demo đã công bố, vòng góp ý |
| C10 | POST | `/projects/:projectToken/reply` | 1 | Trả lời khi thầy "Hỏi thêm": NEED_INFO → CONFIRMED |
| C11 | POST | `/projects/:projectToken/quote/accept` | 2 | Đồng ý báo giá: QUOTED → QUOTE_ACCEPTED, khoá SpecVersion v1 |
| C12 | POST | `/projects/:projectToken/quote/decline` | 2 | Từ chối báo giá, kèm lý do tuỳ chọn |
| C13 | POST | `/projects/:projectToken/feedback` | 2 | Gửi vòng góp ý `{ items: string[] }` (1–10 mục, trước `dueAt`). AI phân loại |
| C14 | POST | `/projects/:projectToken/accept` | 2 | Nghiệm thu: DEMO → ACCEPTED_UNPAID, tạo `Payment`, trả dữ liệu VietQR |
| C15 | POST | `/projects/:projectToken/resume` | 2 | Khách tiếp tục sau khi tạm dừng: PAUSED → `pausedFromStatus` |

## API admin (18)

| # | Method | Path | Đợt | Mô tả |
|---|---|---|---|---|
| A1 | POST | `/admin/login` | 1 | `{ email, password }` → cookie |
| A2 | POST | `/admin/logout` | 1 | Xoá cookie |
| A3 | GET | `/admin/me` | 1 | Kiểm phiên |
| A4 | GET | `/admin/requests?status=&group=&page=` | 1 | Danh sách, mặc định lọc CONFIRMED, sắp theo `reviewDueAt` |
| A5 | GET | `/admin/requests/:id` | 1 | Chi tiết: tóm tắt, chat, phân tích AI mới nhất, cách tính giá, lịch sử sự kiện |
| A6 | POST | `/admin/requests/:id/reanalyze` | 1 | Chạy lại phân tích AI |
| A7 | PUT | `/admin/requests/:id/analysis` | 1 | Thầy tự điền/sửa số màn, đăng nhập, báo cáo (khi AI tắt) → tính lại giá ước |
| A8 | POST | `/admin/requests/:id/ask` | 1 | Hỏi thêm `{ questions[] }` → NEED_INFO, trả sẵn tin Zalo để chép |
| A9 | POST | `/admin/requests/:id/reject` | 1 | Từ chối `{ reason }` (bắt buộc) → REJECTED, email báo khách |
| A10 | POST | `/admin/requests/:id/quotes` | 1 | Tạo báo giá `{ package, price, deliveryDays, note }`. Đợt 1: trả tin Zalo để chép, chưa gửi email |
| A11 | POST | `/admin/quotes/:id/send` | 2 | Tạo PDF, gửi email báo giá → QUOTED |
| A12 | GET | `/admin/requests/:id/work-package` | 2 | Tải zip gói việc cho Claude Code: SPEC.md, CLAUDE.md, TASKS.md |
| A13 | POST | `/admin/requests/:id/start` | 2 | QUOTE_ACCEPTED → IN_PROGRESS |
| A14 | POST | `/admin/requests/:id/demos` | 2 | Thêm demo `{ url }`; chưa công bố |
| A15 | POST | `/admin/demos/:id/publish` | 2 | Thầy đã xem demo → công bố cho khách, mở vòng góp ý mới → DEMO |
| A16 | PUT | `/admin/feedback-items/:id` | 2 | Duyệt loại góp ý `{ finalKind }` |
| A17 | POST | `/admin/payments/:id/confirm` | 2 | Xác nhận đã nhận tiền `{ deliveryUrl, sourceCodeUrl?, guideUrl? }` (https) → DELIVERED, mở link chính thức |
| A19 | GET | `/admin/requests/:id/flow` | 2 | Dữ liệu đợt 2: SPEC, demo, vòng góp ý (kèm loại AI), số vòng đã dùng, thanh toán, link theo dõi để chép gửi Zalo |
| A18 | GET | `/admin/ai-usage?month=` | 1 | Chi phí AI tháng, theo `purpose`, so với trần |

Thêm 1 route không thuộc nhóm trên: `GET /api/v1/health` (dùng cho PM2/uptime).

Ghi chú đợt 2 (code ở `apps/api/src/routes/delivery.ts`, quy tắc thuần ở `packages/shared/src/delivery.ts`):

- C9 trả thêm `flow`: báo giá đã đồng ý, SPEC v1, demo đã công bố, vòng góp ý, số vòng đã dùng, thanh toán (kèm `qrImageUrl`), link bàn giao (chỉ khi DELIVERED), các nút được phép bấm.
- Khách chỉ thấy loại góp ý thầy đã duyệt (`finalKind`); loại AI đề xuất chỉ admin thấy.
- Vòng được tính khi có ≥ 1 mục IN_SCOPE (hoặc chưa phân loại). Vòng toàn lỗi hoặc toàn yêu cầu mới không tính.
- Số tiền nghiệm thu = giá báo giá đã đồng ý + số vòng vượt × `extraRoundPrice`. Thầy đổi loại góp ý khi đang chờ tiền thì số tiền tự tính lại.
- Email đợt 2 cần link theo dõi: `ProjectRequest.trackTokenEnc` lưu token mã hoá AES-256-GCM (khoá suy từ `SESSION_SECRET`). Yêu cầu cũ chưa có thì cấp token mới, link cũ hết hiệu lực. Đổi `SESSION_SECRET` cũng làm lần gửi email kế tiếp cấp link mới.
- Bấm 2 lần (Đồng ý, Nghiệm thu) chỉ ghi 1 lần: đổi trạng thái bằng `updateMany` có điều kiện trạng thái cũ.

## Job định kỳ (5)

Chạy bằng `node-cron` trong process API (PM2 1 instance). Mỗi job idempotent, ghi log.

| Job | Lịch | Việc |
|---|---|---|
| J1 `expire-drafts` | mỗi giờ | CHATTING quá `expiresAt` (7 ngày) → EXPIRED; PENDING_EMAIL quá 30 ngày → EXPIRED, xoá mềm Customer |
| J2 `close-feedback-rounds` | mỗi giờ | Vòng OPEN quá `dueAt` → AUTO_CLOSED (coi như đồng ý) |
| J3 `payment-reminders` | 08:30 hằng ngày | Payment PENDING ≥ 7 ngày kể từ lần nhắc trước, `reminderCount < 2` → gửi email nhắc |
| J4 `pause-silent` | 08:45 hằng ngày | QUOTE_ACCEPTED/IN_PROGRESS/DEMO có `lastCustomerActivityAt` > 14 ngày → PAUSED, email báo |
| J5 `disable-demos` | 09:00 hằng ngày | Demo của ACCEPTED_UNPAID quá 30 ngày → `disabledAt`; dữ liệu PAUSED quá 30 ngày → xoá mềm |

Đợt 1 chỉ cần J1.

## AI: lời gọi và giới hạn

| Lượt | Model | Đầu vào | Đầu ra (zod) | Trần |
|---|---|---|---|---|
| Chat | Haiku | system prompt 6 mục + nhóm khách + lịch sử | `{ reply, suggestions[≤4], topic, done }` | 10 lượt, ~20.000 token/phiên |
| Tóm tắt | Haiku | lịch sử chat | `IdeaSummary` 6 mục + `missing[]` + `outOfScope` | 1 lượt |
| Phân tích | Haiku | `IdeaSummary` | `Analysis` (gói, màn hình, tính năng, hasLogin, hasReport, độ khó, rủi ro, ≤ 3 câu hỏi) | 1 lượt, chạy lại tối đa 3 lần |
| Phân loại góp ý | Haiku | spec v1 + danh sách góp ý | `[{ index, kind }]` | 1 lượt/vòng |

- Phản hồi AI luôn parse bằng zod; parse lỗi thì thử lại 1 lần, vẫn lỗi thì để thầy tự điền (`source = "manual"`).
- Trước mỗi lời gọi: cộng `AiUsage` của tháng; ≥ `AI_MONTHLY_CAP_USD` thì bật chế độ câu hỏi cố định.
- Giá ước tính **không** do AI tính: AI chỉ trả số màn/đăng nhập/báo cáo, hàm `estimatePrice()` trong `packages/shared` tính tiền.

## Biến môi trường

Xem `.env.example`. Tất cả parse bằng zod lúc khởi động; thiếu biến thì process dừng với thông báo rõ ràng.
