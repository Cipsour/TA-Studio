# 04 · Kế hoạch task

Mỗi task ≤ 2 giờ, có tiêu chí "Xong khi". Task chỉ được coi là xong khi đạt mọi tiêu chí và `pnpm -r typecheck && pnpm -r test` không lỗi.

Quỹ thời gian: 8 giờ/tuần. Từ 10/12/2026 đến 10/01/2027 có khoảng 36 giờ, trong khi đợt 1 cần **37,5 giờ**, nên khá căng.
**Quy tắc cắt:** nếu đến cuối tuần 3 (03/01) bị trễ hơn 3 giờ thì dời T15 (micro) sang đợt 2.

## Đợt 1 · ra mắt 11/01/2027 (22 task, 37,5 giờ)

### Tuần 1 · 10–20/12 · Nền móng (7,5 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| T01 | Monorepo pnpm: `apps/web`, `apps/api`, `packages/shared`; tsconfig strict dùng chung, ESLint + Prettier, script `dev/typecheck/test` | 1,5 | `pnpm install && pnpm -r typecheck` chạy sạch trên Windows (PowerShell) và Linux |
| T02 | `packages/shared`: zod schema (IdeaSummary, Analysis, ContactForm), `estimatePrice()`, `transition()` trạng thái | 2 | Vitest ≥ 12 case: 2 ví dụ giá trong spec ra đúng 1.100.000 và 3.500.000; mọi cặp trạng thái sai ném `INVALID_TRANSITION` |
| T03 | `apps/api`: Express, parse env bằng zod, error handler chuẩn, `GET /health`, helmet, CORS theo `PUBLIC_BASE_URL` | 1 | Thiếu `DATABASE_URL` thì dừng với thông báo rõ; `/api/v1/health` trả 200 |
| T04 | Prisma: migrate schema, seed admin (argon2), Prisma client singleton | 1 | `prisma migrate dev` tạo đủ 15 bảng; seed chạy lại lần 2 không nhân đôi admin |
| T05 | `apps/web`: Vite + React 19 + Tailwind 4, design token (màu, chữ 16–18 px, nút ≥ 44 px, phông Be Vietnam Pro), router, layout | 2 | Màn trống hiển thị đúng ở 360 px; Lighthouse Accessibility ≥ 95 |

### Tuần 2 · 21–27/12 · Landing + lõi AI (8 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| T06 | Landing phần trên: menu, mở đầu + hàng "Tôi là", ví dụ ý tưởng, 4 bước không đặt cọc | 2 | Bấm "Tôi là: …" mở `/chat?nhom=...`; chữ lấy từ `content/` |
| T07 | Landing phần dưới: showcase LMS, bảng giá 3 gói + số vòng, Nhận/Chưa nhận, 6 hỏi đáp, footer Zalo | 2 | Không cuộn ngang ở 360 px; ảnh thiếu thì hiện khung chữ |
| T08 | Chat API (C1–C3): tạo phiên, gửi tin, gọi Haiku với system prompt 6 mục, giới hạn 10 lượt / 20.000 token, ghi `AiUsage` | 2 | Test với mock Claude: lượt 11 bị chặn; tin lệch chủ đề được đưa về câu đang hỏi; phản hồi sai format thì thử lại 1 lần |
| T09 | Tóm tắt + phân tích AI: tạo `IdeaSummary`, `AiAnalysis`, tính giá bằng `estimatePrice()`; A6 phân tích lại | 2 | Phân tích lưu đủ 6 trường; giá ước khớp công thức; AI lỗi thì `source = "manual"` |

### Tuần 3 · 28/12–03/01 · Chat UI + liên hệ (9 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| T10 | Bộ lọc dữ liệu nhạy cảm (CCCD 12 số, số thẻ/tài khoản 9–19 số, cặp tên + điểm) chạy trước khi lưu tin | 1,5 | ≥ 15 case test; số điện thoại 10 số không bị che nhầm |
| T11 | Trần chi phí AI: cộng chi phí tháng, chạm trần thì chuyển sang bộ 6 câu cố định; A18 | 1,5 | Đặt trần 0,0001 USD thì chat vẫn chạy bằng câu cố định, không báo lỗi cho khách |
| T12 | Chat UI: bong bóng, 1 câu/lượt, nút gợi ý theo nhóm, bộ đếm lượt, thanh 6 mục, trạng thái chờ/lỗi | 2 | Dùng một tay trên 360 px; bàn phím ảo không che ô nhập |
| T13 | Thẻ tóm tắt "Đúng ý / Sửa lại" (C4), lưu nháp + vào lại `/chat/:token` (C2) | 2 | Đóng tab rồi mở lại link thì hỏi tiếp đúng mục còn thiếu |
| T14 | Form cuối (C5): tên, email, Zalo tuỳ chọn, checkbox đồng ý, Turnstile, rate limit 5 phiên/IP/giờ | 2 | Email sai bị báo lỗi ngay dưới ô; phiên thứ 6 trong 1 giờ nhận thông báo tiếng Việt |

### Tuần 4 · 04–07/01 · Email + admin (8 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| T15 | Micro bằng Web Speech API (`vi-VN`), ẩn khi trình duyệt không hỗ trợ | 1,5 | Chạy trên Chrome Android; Firefox không hiện nút. *Dời sang đợt 2 nếu trễ* |
| T16 | Email xác nhận: template, token 128-bit hash, hết hạn 7 ngày, trang `/xac-nhan` có nút POST (C6, C7) | 2 | Mở link GET không đổi trạng thái; bấm nút 2 lần chỉ xác nhận 1 lần; token hết hạn hiện nút gửi lại |
| T17 | Email báo thầy khi có yêu cầu mới; gửi lại email (C8) giới hạn 3 lần/ngày; trang theo dõi tối thiểu (C9) | 1 | Thầy nhận email trong 1 phút; lần gửi lại thứ 4 bị chặn |
| T18 | Admin đăng nhập (A1–A3): argon2, cookie httpOnly, giới hạn 5 lần/15 phút | 1,5 | Sai mật khẩu 6 lần thì bị khoá 15 phút; mọi `/admin/*` không cookie trả 401 |
| T19 | Admin danh sách (A4): lọc trạng thái/nhóm, quá 48 giờ tô đỏ, thanh chi phí AI | 2 | Dùng được trên điện thoại; danh sách trống có hướng dẫn |

### Tuần 5 · 08–10/01 · Hoàn thiện + deploy (5 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| T20 | Admin chi tiết (A5, A7–A10): khối phân tích AI, cách tính giá, sửa giá, Hỏi thêm / Từ chối / Báo giá + nút chép tin Zalo; C10 khách trả lời | 2 | Nút chép tin Zalo hoạt động trên điện thoại; Từ chối không có lý do thì bị chặn |
| T21 | Deploy: DB `ta_studio`, PM2 ecosystem, Nginx `studio.tuananhtinhoc.info.vn`, Let's Encrypt, J1, backup `pg_dump` hằng ngày | 2 | HTTPS hoạt động; restart VPS thì app tự lên; LMS không bị ảnh hưởng |
| T22 | Playwright luồng chính (landing → chat → gửi → xác nhận → admin thấy) ở 360 px + chạy thử với 2 người thật | 1 | Test xanh; 2 người thật gửi được yêu cầu mà không cần hỏi lại thầy |

## Đợt 2 · ra mắt 08/02/2027 (16 task, ~32 giờ)

| Task | Việc | Giờ | Xong khi |
|---|---|---|---|
| U01 | Admin sửa giá, gói, số ngày; lịch sử báo giá | 2 | Sửa giá không mất bản cũ |
| U02 | Tạo PDF báo giá (tiếng Việt có dấu, logo, quy định góp ý) | 2 | PDF mở đúng trên Zalo điện thoại, không lỗi phông |
| U03 | Gửi email báo giá (A11); trang báo giá với nút Đồng ý / Từ chối (C11, C12) | 2 | Đồng ý 2 lần chỉ ghi 1 lần |
| U04 | Khoá SpecVersion v1 khi đồng ý báo giá; xem spec ở trang theo dõi | 2 | Spec v1 không sửa được qua API |
| U05 | Trang theo dõi đầy đủ: 6 bước, mọi trạng thái trong 02 | 2 | Mỗi trạng thái có ảnh chụp kiểm tra |
| U06 | Demo (A14, A15): thêm link, thầy xem trước, công bố, nhãn "Bản chạy thử" | 2 | Demo chưa công bố thì khách không thấy |
| U07 | Vòng góp ý (C13): ≤ 10 mục, hạn 3 ngày, bộ đếm "Vòng 1/2", vòng vượt gói ghi phí | 2 | Mục thứ 11 bị chặn; quá hạn không gửi được |
| U08 | AI phân loại góp ý: lỗi / trong phạm vi / ngoài phạm vi | 2 | Test với 10 góp ý mẫu, đúng ≥ 8 |
| U09 | Admin duyệt loại góp ý (A16); lỗi không tính vòng | 2 | Vòng chỉ có lỗi thì bộ đếm không tăng |
| U10 | Gói việc cho Claude Code (A12): zip SPEC.md, CLAUDE.md, TASKS.md từ template | 2 | Giải nén rồi mở Claude Code chạy được task đầu |
| U11 | Nghiệm thu (C14) + VietQR (mã QR có số tiền và nội dung chuyển khoản) | 2 | Quét bằng app ngân hàng thật thì điền đúng số tiền + nội dung |
| U12 | Admin xác nhận đã nhận tiền (A17) → giao link chính thức, mã nguồn, hướng dẫn 1 trang | 2 | Chưa xác nhận tiền thì không lộ link chính thức |
| U13 | Job J2–J5 | 2 | Test với đồng hồ giả: mỗi job chạy đúng 1 lần, chạy lại không gửi trùng email |
| U14 | Template email còn lại: báo giá, nhắc thanh toán, tạm dừng, từ chối, bàn giao | 2 | Xem đẹp trên Gmail điện thoại |
| U15 | Case study LMS có số liệu thật + ảnh; trang chính sách | 2 | Không còn dấu `[...]` nào trên trang |
| U16 | Playwright luồng đầy đủ + deploy đợt 2 + chạy với 1 khách thật | 2 | 1 dự án thật đi hết 7 bước |

## Tình trạng đợt 2 (cập nhật 17/12/2026, nhánh `claude/dot-2`)

| Task | Tình trạng | Tiêu chí "Xong khi" |
|---|---|---|
| U01 | Một phần | Báo giá mới tạo bản ghi mới, không mất bản cũ. Chưa có màn xem lịch sử báo giá |
| U02 | Chưa làm | Cần thêm thư viện tạo PDF + phông tiếng Việt: chờ thầy đồng ý dependency |
| U03 | ✅ | Đồng ý 2 lần (song song) chỉ ghi 1 lần: test `flow.test.ts` |
| U04 | ✅ | SPEC v1 khoá khi đồng ý; không có route sửa SPEC |
| U05 | Gần xong | Trang theo dõi đủ hành động đợt 2. Mới chụp kiểm tra 4 màn (góp ý, chờ tiền, bàn giao, admin), chưa đủ mọi trạng thái |
| U06 | ✅ | Demo chưa công bố khách không thấy: test API + E2E; nút Công bố phải tick "đã kiểm tra" |
| U07 | ✅ | Mục thứ 11 bị chặn (zod + API); quá hạn không gửi được (C13 trả 409, J2 đóng vòng) |
| U08 | Code xong, chưa đo | Cần `ANTHROPIC_API_KEY` để chạy 10 góp ý mẫu, đích đúng ≥ 8 |
| U09 | ✅ | Vòng chỉ có lỗi không tăng bộ đếm: test API + E2E |
| U10 | Chưa làm | Cần thư viện nén zip: chờ thầy đồng ý dependency |
| U11 | Code xong, chờ thầy | Link VietQR có số tiền + nội dung (test). Cần thầy quét bằng app ngân hàng thật với `VIETQR_*` thật |
| U12 | ✅ | Chưa xác nhận tiền thì `flow.delivery` = null: test API + E2E |
| U13 | ✅ | Đồng hồ giả: mỗi job chạy lại không đổi thêm, J3 chạy song song không nhắc trùng |
| U14 | Code xong, chờ thầy | Cần Resend thật để xem trên Gmail điện thoại |
| U15 | Chờ số liệu | Cần số liệu + ảnh LMS |
| U16 | Một phần | E2E luồng đầy đủ 15 bước ở 360 px xanh. Còn: deploy đợt 2 + 1 khách thật |

Chạy test tích hợp và E2E cần PostgreSQL: đặt `TEST_DATABASE_URL` (database riêng cho test) rồi `pnpm -r test`; E2E dùng `DATABASE_URL` của database test và `pnpm test:e2e`.
