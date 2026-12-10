# 01 · TA Studio – Spec MVP v1

> Chép từ Claude Doc "TA Studio – Spec MVP v1" (10/12/2026). Khi hai bản lệch nhau, sửa cả hai.

TA Studio (studio.tuananhtinhoc.info.vn) nhận ý tưởng app nhỏ từ mọi khách (giáo viên, hộ kinh doanh, người bán online, cá nhân và hội nhóm). Khách bấm link là chat ngay. AI tìm hiểu nhu cầu và phân tích, khách xác nhận qua email, thầy dựa vào phân tích để báo giá, khách đồng ý thì gói việc chuyển sang Claude Code. Không đặt cọc; khách thanh toán 1 lần khi nghiệm thu. Showcase chỉ gồm sản phẩm thầy tự dùng thật. Ra mắt 2 đợt: 11/01/2027 và 08/02/2027, 8 giờ/tuần.

## 1. Mục tiêu và người dùng

Mục tiêu đến 31/03/2027: nhận yêu cầu từ mọi nhóm khách qua chat thay vì form, mỗi yêu cầu có bản xác nhận bằng email trước khi làm, và có ít nhất 3 dự án hoàn thành làm hồ sơ năng lực cho TA Tech Academy.

| Người dùng | Làm gì trên TA Studio | Thiết bị |
|---|---|---|
| Giáo viên, trung tâm nhỏ | Công cụ dạy học: quiz, chấm bài, điểm danh, học phí | Điện thoại, mở từ link Zalo/Facebook/QR |
| Hộ kinh doanh (tạp hoá, quán ăn, tiệm tóc, sửa chữa) | Sổ nợ, đặt lịch, menu QR, tích điểm, sổ thu–chi | Điện thoại, thường là người lớn tuổi |
| Người bán online, đặc sản | Trang đặt hàng, đặt trước theo mùa, bảng giá CTV | Điện thoại |
| Cá nhân, hội nhóm, CLB | Thu quỹ, chia tiền, đăng ký sự kiện | Điện thoại |
| Thầy Tuấn Anh (admin) | Duyệt yêu cầu, chỉnh giá, nhận gói việc cho Claude Code | Điện thoại + máy tính |

**Không nhận:** hoá đơn điện tử, kê khai thuế, POS đầy đủ, app lên App Store/CH Play, thanh toán online tự động, sàn TMĐT, lưu dữ liệu nhạy cảm, hệ thống cả trường/chuỗi. Lý do: hoá đơn và POS đã có gói miễn phí của hãng lớn; TA Studio chỉ làm công cụ nhỏ đúng một việc.

## 2. Gói, giá và chính sách góp ý

Web hiện giá dạng "từ…". Phân tích AI và số ước tính chỉ thầy thấy; thầy chỉnh rồi mới gửi báo giá cho khách.

| Gói | Phạm vi | Giá | Thời gian | Vòng góp ý có trong giá |
|---|---|---|---|---|
| Phác thảo | Mô tả 1 trang + 2 màn hình mẫu + báo giá | Miễn phí | 48 giờ | 1 lần chỉnh phác thảo |
| Công cụ nhỏ | 1 việc, 2–3 màn: quiz, sổ nợ, thu quỹ, đặt trước, tích điểm | 0–2 triệu đ (miễn phí nếu cho làm case study) | 3–7 ngày | 2 |
| Mini app | 1–3 màn hình, có lưu dữ liệu | từ 1,5 triệu đ | 5–7 ngày | 3 |

**Công thức ước giá:** `1.000.000 + 400.000 × số màn hình + 800.000 nếu có đăng nhập + 500.000 nếu có báo cáo`. Gói Công cụ nhỏ lấy 50% kết quả công thức *(đề xuất, chưa chốt)*.

Ví dụ: quiz 3 màn, không đăng nhập, không báo cáo → 2.200.000 × 50% = **1.100.000 đ**. Mini app 3 màn, có đăng nhập và báo cáo → **3.500.000 đ**.

**Quy định góp ý:**

- Một vòng = một danh sách góp ý gửi một lần, tối đa 10 mục, trong 3 ngày sau khi nhận bản chạy thử. Quá hạn thì coi như khách đồng ý.
- Vượt số vòng của gói: 20% giá gói mỗi vòng, tối thiểu 200.000 đ.
- Lỗi (làm sai so với spec đã khoá): sửa miễn phí, không tính vòng, bảo hành 30 ngày.
- Yêu cầu ngoài spec là yêu cầu mới: báo giá riêng, không tính vòng.
- Không đặt cọc: khách bấm "Đồng ý báo giá" là bắt đầu làm; thanh toán 100% qua VietQR khi khách bấm "Nghiệm thu" bản cuối. Bản chạy thử nằm trên server của thầy, gắn nhãn "Bản chạy thử"; link chính thức và mã nguồn giao sau khi nhận tiền.

## 3. Quy trình và phạm vi

Mỗi dự án đi qua 7 bước; từ bước 3 đến bước 7 chỉ chuyển tiếp khi có người bấm quyết định.

1. **Chat AI tìm hiểu nhu cầu.** Không đăng ký, không tài khoản: bấm link (Zalo/Facebook/QR) là chat. AI hỏi đủ 6 mục: (1) bạn là ai, lĩnh vực; (2) việc đang tốn thời gian; (3) công cụ mong muốn; (4) người dùng và thiết bị; (5) mẫu tham khảo; (6) hạn và ngân sách. Câu 1 có nút chọn nhóm, các nút gợi ý sau đổi theo nhóm. Mỗi lượt 1 câu, có nút gợi ý và micro, tối đa 10 lượt. Kết thúc bằng thẻ tóm tắt "Đúng ý / Sửa lại", rồi chỉ xin tên + email (Zalo tuỳ chọn).
2. **AI phân tích.** Khách bấm "Đúng ý" thì 1 lượt Haiku phân tích: gói đề xuất, danh sách màn hình, tính năng, độ khó, rủi ro, câu nên hỏi thêm (tối đa 3). Hệ thống tính giá ước tính theo công thức. Chỉ thầy thấy.
3. **Khách xác nhận qua email.** Email gửi khách (1 nút, hiệu lực 7 ngày) và báo thầy. Chưa xác nhận thì không vào hàng duyệt.
4. **Thầy duyệt trong 48 giờ và báo giá.** Xem phân tích, chỉnh giá, rồi chọn: Nhận + gửi báo giá / Hỏi thêm / Từ chối (email báo lý do).
5. **Khách đồng ý báo giá.** Spec khoá thành v1. Hệ thống tạo gói việc cho Claude (repo từ template, SPEC.md, CLAUDE.md, danh sách task). Thầy chạy Claude Code và xem demo trước khi khách thấy.
6. **Demo và góp ý theo vòng.** Bộ đếm "Vòng 1/2". AI phân loại góp ý thành lỗi / chỉnh trong phạm vi / ngoài phạm vi để thầy duyệt.
7. **Nghiệm thu, thanh toán, bàn giao.** Khách bấm "Nghiệm thu" và chuyển khoản 1 lần qua VietQR. Thầy xác nhận đã nhận tiền thì giao link chính thức, mã nguồn và hướng dẫn 1 trang. Bảo hành lỗi 30 ngày.

| Đợt | Ra mắt | Gồm | Giờ ước tính |
|---|---|---|---|
| 1 | 11/01/2027 | Landing; chat AI (bước 1); phân tích AI (bước 2); email xác nhận (bước 3); admin tối thiểu: danh sách, chi tiết, Nhận/Hỏi thêm/Từ chối, chép tin Zalo; deploy | 37,5 (xem 04) |
| 2 | 08/02/2027 | Admin sửa giá + PDF báo giá; khách đồng ý báo giá; trang theo dõi với bộ đếm vòng góp ý; xuất gói việc cho Claude; nghiệm thu + VietQR | ~32 |

Sau MVP: chatbot trong Zalo OA, Claude Code tự chạy trên VPS, kho ý tưởng cộng đồng, bán mẫu dựng sẵn. Showcase đợt 1 chỉ có LMS; sản phẩm khác chỉ lên khi thầy đã dùng thật.

## 4. Kỹ thuật và dữ liệu

| Phần | Chọn |
|---|---|
| Repo | `ta-studio`, pnpm monorepo: `apps/web`, `apps/api`, `packages/shared` (zod schema, type, hàm tính giá) |
| Frontend | React 19 + Vite + TypeScript strict + Tailwind 4; mobile-first, chữ ≥ 16 px, nút ≥ 44 px, tương phản ≥ 4.5:1 |
| API | Express + zod validate mọi input; Prisma + PostgreSQL (database `ta_studio` riêng trên instance hiện có) |
| AI | Claude API gọi phía server, key trong `.env`; Haiku cho chat, tóm tắt và phân tích (thêm 1 lượt/yêu cầu); tối đa 10 lượt, ~20.000 token mỗi cuộc; trần 5 USD/tháng, chạm trần thì chat chuyển sang câu hỏi cố định không gọi AI |
| Email | Gửi giao dịch qua Resend hoặc SMTP; link xác nhận dùng token ngẫu nhiên 128-bit, hết hạn 7 ngày, dùng 1 lần |
| Truy cập | Khách: link bí mật theo dự án, không tài khoản. Admin: 1 tài khoản, mật khẩu băm argon2, cookie httpOnly |
| Hạ tầng | `studio.tuananhtinhoc.info.vn`, Nginx + PM2 + Let's Encrypt trên VPS hiện có; không Docker, không wildcard `*.demo` |

Dữ liệu lưu: tên, email, Zalo, nội dung chat, bản yêu cầu, báo giá, góp ý. Không lưu dữ liệu nhạy cảm (tên + điểm học sinh, CCCD, sức khoẻ, số thẻ/tài khoản ngân hàng): AI nhắc trong chat và server lọc trước khi lưu. Chống spam: Cloudflare Turnstile + 5 cuộc chat/IP/giờ. Có checkbox đồng ý xử lý dữ liệu cá nhân; yêu cầu không xác nhận sau 30 ngày thì xoá.

## 5. Edge case cần chặn từ đầu

| Tình huống | Xử lý |
|---|---|
| Ý tưởng quá lớn (hệ thống cả trường) | AI gắn cờ "vượt phạm vi", đề xuất cắt còn 3 màn hình |
| Khách bỏ chat giữa chừng | Lưu nháp 7 ngày; vào lại link thì hỏi tiếp từ mục còn thiếu |
| Hết 10 lượt mà chưa đủ 6 mục | AI tóm tắt phần đã có, đánh dấu mục thiếu để thầy hỏi qua Zalo |
| Khách lái chat sang chủ đề khác hoặc cố ra lệnh cho AI | System prompt chỉ cho phép hỏi 6 mục; câu trả lời lệch được đưa về câu đang hỏi |
| Khách dán tên/điểm học sinh, CCCD, số tài khoản | AI nhắc, server lọc trước khi lưu |
| Email không tới / link hết hạn | Nút "Gửi lại email" trên trang theo dõi; thầy nhắn Zalo nếu sau 24 giờ vẫn chưa xác nhận |
| Trình duyệt không hỗ trợ nhận giọng nói | Ẩn nút micro, vẫn gõ được |
| Chạm trần 5 USD/tháng | Tắt AI, bỏ qua phân tích; chat chạy bộ 6 câu cố định, thầy tự điền số màn/tính năng |
| Góp ý quá 10 mục hoặc quá 3 ngày | Chặn gửi; quá hạn thì vòng đó tự đóng là đồng ý |
| Chưa đồng ý báo giá | Chỉ giao phác thảo, không tạo gói việc cho Claude |
| Khách nghiệm thu nhưng chưa chuyển khoản | Giữ link chính thức + mã nguồn; nhắc sau 7 ngày (tối đa 2 lần); bản chạy thử tắt sau 30 ngày |
| Khách im lặng > 14 ngày sau khi đồng ý báo giá hoặc sau demo | Tạm dừng dự án, email báo; giữ dữ liệu 30 ngày |

## 6. Chỉ số đo và việc còn bỏ ngỏ

Chỉ số đề xuất, đo đến 31/03/2027:

| Chỉ số | Đích |
|---|---|
| Cuộc chat hoàn tất (có bản yêu cầu) | ≥ 10/tháng |
| Tỷ lệ xác nhận email / chat hoàn tất | ≥ 60% |
| Tỷ lệ đồng ý báo giá / xác nhận | ≥ 25% |
| Phác thảo gửi đúng hạn 48 giờ | 100% |
| Số vòng góp ý trung bình mỗi dự án | ≤ 2 |
| Chi phí Claude API | ≤ 5 USD/tháng |

Còn bỏ ngỏ:

- [ ] Hệ số 50% cho gói Công cụ nhỏ: đề xuất, chưa chốt.
- [ ] Màu, logo TA Studio: canvas đang dùng xanh lục đậm + vàng, phông Be Vietnam Pro.
- [ ] Số liệu thật của LMS cho showcase (số lớp, số học sinh, giờ tiết kiệm) + ảnh chụp.
- [ ] Game quiz từ Excel: không nằm trong đợt 1; thêm vào showcase khi thầy đã dùng trên lớp.
- [ ] Tài liệu `claude/ai-kit/INDEX.md` chưa có trong repo.
