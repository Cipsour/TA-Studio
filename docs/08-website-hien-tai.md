# 08 · Website hiện tại của thầy (12/12/2026)

Chụp bằng Playwright ở 1440 px (desktop) và 390 px (điện thoại). Số đo lấy từ CSS đã render của trang.

## 3 địa chỉ đang chạy

| URL | Là gì | Công nghệ | Nhận diện |
|---|---|---|---|
| `www.tuananhtinhoc.info.vn/` | Landing TA Tech Academy: tuyển sinh, test đầu vào, lớp đang mở | SPA Vite (`/assets/index-*.js`) | Xanh lục đậm + chanh, Inter |
| `tuananhtinhoc.info.vn/lms` | Đăng nhập học sinh bằng mã → bài tập Tin học | SPA | **Xanh dương**, Inter (lệch với landing) |
| `www.tuananhtinhoc.info.vn/date/` | "Student Birthday Manager", quản lý cá nhân | Streamlit | Tím, Quicksand (lệch hẳn) |

## Thiết kế cốt lõi (giữ nguyên khi làm TA Studio)

| Token | Giá trị | Dùng ở |
|---|---|---|
| Phông | **Inter**, đậm 700, letter-spacing âm (−0,035em) | Mọi tiêu đề và thân bài |
| Chữ đậm (ink) | `#193E38` | Tiêu đề, chữ chính |
| Chữ phụ | `#425E56` | Đoạn văn |
| Primary | `#126352` | Nút chính, link, chip đang chọn |
| Nền | trắng ngà có **lưới ô vuông mờ** + gradient xanh nhạt ở hero | Toàn trang |
| Nền nhấn nhẹ | `#E5F0E9`, `#F1F6F2` | Thẻ số liệu, chip, khung giảng viên |
| Accent | chanh `#D8F6AD` | Nút trong footer, điểm nhấn trên nền tối |
| Khối tối | `#173E35` → `#254F43` (gradient) | Hero game, footer |
| Thẻ | trắng, viền 1 px `#D5DFD6`, bo **16 px**, padding 24, không đổ bóng | Mọi card |
| Nút | bo **10 px**, padding 13×22, chữ 16/650 | CTA |
| Cỡ chữ | H1 76 px · H2 28–40 px · H3 20 px · thân 18 px / line-height 1,65 | |
| Khung | max-width **1180 px**, ngăn section bằng đường kẻ mảnh | |
| Khác | Có chế độ tối, nút nổi "Nhắn tin tư vấn", icon nét mảnh (kiểu Lucide) | |

Nhận xét: phong cách **tối giản, nghiêm túc, giống "edtech"**, tông xanh lục tạo cảm giác tin cậy. Đây là bộ nhận diện TA Tech Academy mà Q17 đã chốt dùng cho TA Studio. Palette tạm trên canvas (xanh lục đậm + vàng) cần đổi accent vàng → chanh `#D8F6AD`, phông Be Vietnam Pro → Inter.

## Bố cục trang chủ (theo thứ tự)

1. Header: logo "TA" vuông + 6 mục menu + Cổng học viên + nút Tối + CTA "Đăng ký tư vấn".
2. Hero 2 cột: H1 lớn + 3 CTA bên trái; **mini game "Phi thuyền né thiên thạch"** bên phải (điểm khác biệt mạnh).
3. "Chọn mục tiêu học tập": 3 thẻ.
4. Test đầu vào 5 câu: chọn khối lớp (chip) → chọn định hướng (4 thẻ).
5. Thành tựu: 3 thẻ số liệu + 3 thẻ sản phẩm học viên (tag công nghệ).
6. Lớp đang mở: chip lọc + bộ lọc nâng cao + lịch tháng + danh sách lớp.
7. Thông tin phụ huynh + khung giảng viên (trái) / FAQ dạng accordion (phải).
8. Footer xanh tối 3 cột.

## Lỗi và chỗ nên sửa (ưu tiên từ cao xuống)

| # | Vấn đề | Ảnh hưởng | Sửa |
|---|---|---|---|
| 1 | **Menu desktop bị gãy chữ thành 2–3 dòng** ("Lớp / đang / mở") ở 1440 px | Trông lỗi ngay màn đầu | `white-space: nowrap`, gom bớt mục vào "Thêm", hoặc giảm gap |
| 2 | **"Lớp đang mở" trống**: lịch tháng 12 không có ca, "Chưa có ca được công bố" | Phụ huynh vào xem lớp thì thấy trống, mất khách | Ẩn lịch khi không có ca; hiện "Lớp khai giảng tiếp theo" + form "Báo tôi khi mở lớp" |
| 3 | Nút nổi "Nhắn tin tư vấn" **che mini game** trên điện thoại | Không bấm được game, che nội dung | Thu thành nút tròn 56 px, hoặc ẩn khi cuộn qua hero |
| 4 | Header điện thoại: CTA rơi xuống dòng 2, menu bị cắt còn 3 mục | Header cao ~145 px, chiếm 1/6 màn | Menu hamburger + 1 CTA |
| 5 | H1 desktop 76 px chiếm 5 dòng | Đẩy CTA xuống thấp | Giảm còn ~56–60 px hoặc nới cột trái |
| 6 | Có 3 CTA cùng lúc ở hero (Xem lớp / Test / Đăng ký) | Khách phân vân | 1 nút chính + 1 nút phụ |
| 7 | Footer có khoảng trống lớn + chữ "Giao diện tối" lẻ loi | Cảm giác chưa xong | Thu footer, chuyển nút tối/sáng lên header |
| 8 | `/lms` dùng tông xanh dương, `/date/` tím Quicksand | 3 trang trông như 3 thương hiệu | Áp chung token ở bảng trên |
| 9 | Thẻ sản phẩm học viên ghi **họ tên + tuổi** trẻ vị thành niên | Rủi ro dữ liệu cá nhân | Chỉ ghi tên + chữ cái họ, hoặc có xác nhận đồng ý của phụ huynh |

## Áp vào TA Studio

TA Studio sẽ dùng chung token và "ngôn ngữ" của trang chủ: nền lưới, thẻ viền 16 px, khối tối gradient, Inter. Bố cục chi tiết chờ mẫu tham khảo thầy gửi (website "Nhật Anh AI").
