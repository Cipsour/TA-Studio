# design/ · Bản thiết kế MVP (wireframe)

Chép từ canvas Claude Design *TA Studio – Website MVP* (bản `1796891232-e9a1`, 14/12/2026; `Main.dc.html` cập nhật bản `1797318421-8abe`, 15/12/2026).
Bản gốc vẫn sửa trên claude.ai; file ở đây là bản lưu để Claude Code đọc khi code giao diện.

| File | Màn |
|---|---|
| `canvas/Main.dc.html` | Trang chủ `/` (1280 px) |
| `canvas/Chat.dc.html` | Màn 1 · Chat AI (390 px) |
| `canvas/Email.dc.html` | Màn 2 · Email xác nhận |
| `canvas/TheoDoi.dc.html` | Màn 3 · Theo dõi dự án + vòng góp ý |
| `canvas/Admin.dc.html` | Màn 4 · Admin: phân tích AI + báo giá |
| `canvas/canvas.json` | Vị trí các màn trên canvas |

Lưu ý: các file `.dc.html` cần runtime của Claude Design (`support.js`), mở thẳng bằng trình duyệt sẽ không đúng.
Màu và phông trong wireframe (Be Vietnam Pro, xanh + vàng) là **tạm**. Theo Q17, khi code dùng token TA Tech Academy trong `docs/08-website-hien-tai.md` (Inter, `#126352`, chanh `#D8F6AD`).

## Trang chủ viết lại (15/12/2026)

`canvas/Main.dc.html` đã viết lại vì bản cũ "trông như AI làm". Tham khảo nhatanh.ai và designjoy.co:

- Giọng ngôi thứ nhất "mình – bạn", thầy tự giới thiệu; ảnh thật của thầy ở hero (khung `data-picture-slot`).
- 3 con số cụ thể dưới hero: 48 giờ phác thảo · 0 đ trả trước · [SỐ HỌC SINH].
- "Việc mình hay được nhờ": 6 câu than đúng giọng từng nhóm khách → app tương ứng (thay cho lưới thẻ đều nhau).
- "Đã làm, đang dùng thật": LMS (đang chạy) + Trang đặt hàng Tiệm Nhà Lily (đang làm), có trạng thái rõ.
- 3 bước, trả tiền ở bước cuối; giá dạng bảng 3 dòng; "Mình nói thật là không nhận".
- Bỏ thẻ bo tròn xếp đều, vòng tròn đánh số, huy hiệu viên thuốc; dùng đường kẻ, chữ số lớn, khoảng trắng.

Khi code `apps/web/src/pages/LandingPage.tsx` + `content/landing.ts`: lấy **bố cục và chữ** từ bản này, **màu và phông theo Q17** (token TA Tech Academy). Tiêu đề chữ có chân (Lora) và tên hiển thị "Tuấn Anh Studio" là đề xuất Q20, chờ thầy chốt.
