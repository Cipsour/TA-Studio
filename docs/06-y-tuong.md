# 06 · Ý tưởng sản phẩm

17 ý tưởng cho 4 nhóm khách. Mỗi ý tưởng dùng lại một trong 3 khối code chung, nên đơn sau rẻ hơn đơn trước.

## Bối cảnh

- Cả nước có khoảng 5,2–6,1 triệu hộ kinh doanh (các nguồn chênh nhau).
- Từ 01/01/2026 bỏ thuế khoán: hộ kinh doanh phải tự ghi sổ và kê khai.
- Khảo sát VCCI: 73,7% hộ chỉ lãi ít, nên cần công cụ rẻ và thấy lợi ngay.
- Phần hoá đơn điện tử, kê khai, POS đã có hãng lớn làm, có gói miễn phí hoặc từ khoảng 170.000 đ/tháng. TA Studio **không** cạnh tranh ở đó; chỉ làm công cụ nhỏ đúng một việc mà phần mềm lớn làm thừa hoặc làm không vừa.

> Các mốc thuế lấy từ báo chí và bài tư vấn, chưa đối chiếu văn bản luật gốc. Không đưa con số này lên web khi chưa kiểm.

## 3 khối code dùng chung

| Khối | Gồm | Dùng cho ý tưởng |
|---|---|---|
| **A · Sổ** | Danh sách người/khoản, số tiền, trạng thái đã trả, mã VietQR theo từng khoản, tin nhắc chép sang Zalo, xuất Excel | 2, 4, 5, 8, 9, 10, 14, 15, 16 |
| **B · Trang một trang** | Trang công khai từ link/QR, danh sách mục có giá, form đặt/đăng ký, trang quản lý đơn | 6, 7, 11, 12, 13, 17 |
| **C · Quiz** | Nhập câu hỏi từ Excel/Google Sheet, làm bài, chấm, bảng xếp hạng, xuất điểm | 1, 3 |

Làm mỗi khối một lần thật chắc. Đơn sau chỉ còn đổi giao diện, trường dữ liệu và chữ.

## Danh sách 17 ý tưởng

Giá gợi ý theo công thức trong spec; gói Công cụ nhỏ tính 50%. Cần chỉnh lại sau 5 khách đầu.

### Giáo viên, trung tâm nhỏ

| # | Ý tưởng | Màn hình | Khối | Giá gợi ý | Thầy tự dùng? |
|---|---|---|---|---|---|
| 1 | **Game quiz từ file Excel**: dán file câu hỏi, học sinh vào bằng mã phòng, có bảng xếp hạng | Tạo phòng · Làm bài · Xếp hạng | C | Công cụ nhỏ · 1,1 triệu | Có, lớp Tin |
| 2 | Điểm danh bằng QR: học sinh quét mã ở cửa lớp, GV xem vắng ngay | Mã QR · Danh sách hôm nay · Thống kê tháng | A | Công cụ nhỏ · 1,1 triệu | Có, lớp chủ nhiệm |
| 3 | Ngân hàng đề + trộn đề: nhập câu hỏi theo chủ đề, sinh N mã đề, xuất Word/PDF | Ngân hàng · Tạo đề · Xuất | C | Mini app · 2,2 triệu | Có |
| 4 | Sổ học phí lớp học thêm: tháng này ai đã đóng, gửi mã VietQR riêng từng phụ huynh | Danh sách · Chi tiết HS · Báo cáo tháng | A | Mini app · 2,7 triệu | — |

### Hộ kinh doanh

| # | Ý tưởng | Màn hình | Khối | Giá gợi ý | Thầy tự dùng? |
|---|---|---|---|---|---|
| 5 | **Sổ nợ khách quen**: ghi nợ bằng 2 lần chạm, tổng nợ từng người, gửi tin nhắc kèm QR | Danh sách · Ghi nợ/trả · Chi tiết khách | A | Công cụ nhỏ · 1,1 triệu | Làm lại từ #15 |
| 6 | Menu QR cho quán ăn: khách quét xem món + giá, chủ quán bật/tắt món hết | Menu công khai · Sửa món | B | Công cụ nhỏ · 0,9 triệu | — |
| 7 | **Đặt lịch hẹn + nhắc lịch** cho tiệm tóc, nail, sửa xe | Chọn giờ · Lịch trong ngày · Cài đặt | B | Mini app · 2,2 triệu | — |
| 8 | Tích điểm khách quen bằng số điện thoại, đủ 10 lần tặng 1 | Tra SĐT · Cộng điểm · Danh sách | A | Công cụ nhỏ · 1,1 triệu | — |
| 9 | Sổ thu–chi hằng ngày (ghi nhanh, tổng theo tuần/tháng). Chỉ để xem lãi lỗ, **không** thay sổ kê khai thuế | Ghi khoản · Tổng hợp | A | Công cụ nhỏ · 0,9 triệu | — |
| 10 | Phiếu sửa chữa/bảo hành: khách tra tình trạng máy bằng SĐT | Tạo phiếu · Tra cứu · Danh sách | A | Mini app · 2,2 triệu | — |

### Người bán online, đặc sản

| # | Ý tưởng | Màn hình | Khối | Giá gợi ý | Thầy tự dùng? |
|---|---|---|---|---|---|
| 11 | **Trang đặt hàng một trang**: mở từ link Zalo/Facebook, đơn về trang quản lý, khách chuyển khoản bằng QR | Trang sản phẩm · Giỏ + đặt · Quản lý đơn | B | Mini app · 3,0 triệu | Có, Tiệm Nhà Lily |
| 12 | Đặt trước theo mùa (cà phê mới, sầu riêng, quà Tết): chốt số lượng trước ngày thu hoạch | Trang đặt trước · Danh sách · Tổng số lượng | B | Công cụ nhỏ · 1,1 triệu | Có, Tiệm Nhà Lily |
| 13 | Bảng giá cho cộng tác viên: mỗi CTV một link, giá sỉ riêng, xem đơn của mình | Bảng giá CTV · Đơn CTV · Quản lý CTV | B | Mini app · 3,0 triệu | Có thể |
| 14 | Sổ giao hàng: đơn nào đã gửi, mã vận đơn, đã nhận tiền COD chưa | Danh sách đơn · Cập nhật | A | Công cụ nhỏ · 0,9 triệu | Có thể |

### Cá nhân, hội nhóm, CLB

| # | Ý tưởng | Màn hình | Khối | Giá gợi ý | Thầy tự dùng? |
|---|---|---|---|---|---|
| 15 | **Thu quỹ lớp / hội nhóm**: ai đã đóng, QR riêng từng người, công khai thu–chi | Danh sách · Thu–chi · Trang công khai | A | Công cụ nhỏ · 1,1 triệu | Có, lớp chủ nhiệm |
| 16 | Chia tiền chuyến đi: ai trả gì, tự tính ai nợ ai | Thêm khoản · Kết quả chia | A | Công cụ nhỏ · 0,9 triệu | — |
| 17 | Đăng ký sự kiện + check-in QR (giải đấu, hội thảo, họp lớp) | Trang đăng ký · Danh sách · Check-in | B | Mini app · 2,2 triệu | Có, sự kiện trường |

## 5 ý tưởng nên làm trước

| Thứ tự | # | Lý do |
|---|---|---|
| 1 | 11 · Trang đặt hàng | Dùng ngay cho Tiệm Nhà Lily trước Tết; có số liệu bán hàng thật để làm case study; dựng khối B |
| 2 | 1 · Game quiz từ Excel | Dùng ngay cho lớp Tin; dựng khối C; đúng nhóm giáo viên |
| 3 | 15 · Thu quỹ | Dùng cho lớp chủ nhiệm; dựng khối A |
| 4 | 5 · Sổ nợ | Làm lại từ code của #15, chỉ đổi trường dữ liệu; thị trường tạp hoá lớn |
| 5 | 7 · Đặt lịch | Dùng lại khối B; tiệm dịch vụ trả tiền vì giảm khách bỏ hẹn |

## Lộ trình gợi ý

| Thời gian | Việc |
|---|---|
| Tháng 1–2/2027 | #11 cho Tiệm Nhà Lily trước Tết, #1 cho lớp. Lấy số liệu thật (đơn/tuần, giờ tiết kiệm) đưa lên showcase |
| Tháng 2–3/2027 | #15, rồi dùng lại thành #5 |
| Từ tháng 4/2027 | Bán dạng **mẫu dựng sẵn**: khách chọn mẫu, đổi tên + màu + trường dữ liệu, giao trong 48 giờ |

## Không làm (dù khách hỏi)

Hoá đơn điện tử, kê khai thuế, POS đầy đủ, app lên store, thanh toán online tự động, sàn TMĐT, hệ thống cả trường/chuỗi, bất cứ thứ gì phải lưu CCCD, sức khoẻ, điểm học sinh kèm tên.

## Nguồn

- VOH – Từ 1/1/2026 bỏ thuế khoán
- Thư viện pháp luật – Bỏ thuế khoán 2026
- VietnamPlus – Hộ kinh doanh bước vào cuộc chơi mới
- Nhân Dân – Thúc đẩy chuyển đổi hộ kinh doanh
- VCCI – Sức khỏe hộ kinh doanh suy giảm
- Sapo – bảng giá phần mềm bán hàng / F&B
