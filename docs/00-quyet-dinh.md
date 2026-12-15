# 00 · Quyết định đã chốt

Nhật ký quyết định. Muốn đổi thì ghi thêm dòng mới, không xoá dòng cũ.

| # | Quyết định | Lý do | Trạng thái |
|---|---|---|---|
| Q1 | Nhận khách mọi nhóm: giáo viên, hộ kinh doanh, người bán online, cá nhân và hội nhóm | Thị trường giáo viên hẹp; hộ kinh doanh phải tự ghi sổ từ 2026 nên cần công cụ nhỏ | Chốt |
| Q2 | Showcase chỉ gồm sản phẩm thầy tự dùng thật. Đợt 1 chỉ có LMS (`tuananhtinhoc.info.vn/lms`) | Sản phẩm dùng thật thuyết phục hơn demo dựng cho có | Chốt |
| Q3 | 3 gói: Phác thảo (miễn phí), Công cụ nhỏ (0–2 triệu), Mini app (từ 1,5 triệu). Web ghi giá dạng "từ…" | Giá đầu cần chỉnh sau 5 khách đầu, tránh khách bám vào con số máy tính | Chốt |
| Q4 | Số vòng góp ý có trong giá: 1 / 2 / 3. Vượt số vòng: 20% giá gói mỗi vòng, tối thiểu 200.000 đ. Một vòng tối đa 10 mục, hạn 3 ngày | Cho khách biết không sửa mãi được | Chốt |
| Q5 | Chat có khung thay cho form: 6 mục, mỗi lượt 1 câu, có nút gợi ý và micro, tối đa 10 lượt, khoảng 20.000 token mỗi cuộc | Khách ít tự điền form; chat tự do thì lan man, tốn token, không biết khi nào dừng | Chốt |
| Q6 | Haiku cho chat, tóm tắt, phân tích. Trần 5 USD/tháng; chạm trần thì chuyển sang câu hỏi cố định | Vài cent mỗi cuộc, cần đo thật tuần đầu | Chốt |
| Q7 | Cửa vào là link chat gửi qua Zalo/Facebook/QR. Chatbot trong Zalo OA để sau MVP | Zalo OA cần xác thực và API riêng | Chốt |
| Q8 | Không đặt cọc. Đồng ý báo giá là bắt đầu làm; thanh toán 100% qua VietQR khi nghiệm thu | Giảm rào cản cho khách mới | Chốt |
| Q9 | Bảo vệ khi không cọc: demo nằm trên server của thầy, gắn nhãn "Bản chạy thử"; link chính thức và mã nguồn giao sau khi nhận tiền; nhắc sau 7 ngày (tối đa 2 lần); demo tắt sau 30 ngày; khách im lặng quá 14 ngày thì tạm dừng | Bù cho việc không có cọc | Đề xuất, chờ thầy xem |
| Q10 | Khách chỉ điền tên + email (Zalo tuỳ chọn), không tạo tài khoản; truy cập bằng link bí mật | Đăng ký càng dễ càng tốt | Chốt |
| Q11 | Xác nhận email: mở link chỉ mở trang, phải bấm nút (POST) mới tính | Bộ quét email tự mở link sẽ xác nhận thay khách | Chốt |
| Q12 | Claude Code nhận gói việc (repo template, SPEC.md, CLAUDE.md, task). Thầy xem demo trước khi khách thấy; Claude không tự gửi | Một lỗi lọt tới khách là mất uy tín | Chốt |
| Q13 | Repo `ta-studio`, pnpm monorepo, subdomain `studio`, database `ta_studio` riêng trên instance PostgreSQL hiện có, Nginx + PM2, không Docker, không wildcard `*.demo` | Tách riêng để lỗi bên này không làm sập LMS | Chốt |
| Q14 | Ra mắt 2 đợt: 11/01/2027 và 08/02/2027, 8 giờ/tuần | Kịp đầu HK2 | Chốt |
| Q15 | Không nhận: hoá đơn điện tử, kê khai thuế, POS đầy đủ, app lên store, thanh toán online tự động, sàn TMĐT, hệ thống cả trường/chuỗi | Đã có gói miễn phí hoặc rẻ của hãng lớn; TA Studio chỉ làm công cụ nhỏ đúng một việc | Chốt |
| Q16 | Gói Công cụ nhỏ lấy 50% kết quả công thức ước giá | Công thức cho game quiz 3 màn ra 2,2 triệu, vượt khung 0–2 triệu | Chốt (11/12/2026) |
| Q17 | Dùng bộ nhận diện TA Tech Academy (màu, logo). Đến khi có file thì tạm dùng xanh lục đậm + vàng, phông Be Vietnam Pro; màu chỉ nằm trong design token | Thống nhất thương hiệu với TA Tech Academy | Chốt, chờ thầy gửi mã màu + logo |
| Q18 | Nếu cuối tuần 3 trễ hơn 3 giờ thì dời micro (T15) sang đợt 2 | Đợt 1 cần 37,5 giờ, quỹ thời gian khoảng 36 giờ | Chốt |
| Q19 | Triển khai TA Studio trên Vercel (web + Serverless API + Cron J1) và Neon/Supabase PostgreSQL thay vì VPS `14.225.46.204` | VPS đang gánh sẵn LMS/Mathos và ổ đĩa còn ít (~3,8 GB); Vercel + Neon miễn phí, tự cấp HTTPS và cô lập 100% | Chốt (15/12/2026) |
| Q20 | Trang chủ viết lại theo giọng cá nhân (xem `design/README.md`). Đề xuất thêm: tiêu đề dùng phông có chân Lora, tên hiển thị "Tuấn Anh Studio" | Bản cũ trông như AI làm; tham khảo nhatanh.ai, designjoy.co | Bố cục + chữ: chốt (15/12/2026). Phông + tên: chờ thầy |
