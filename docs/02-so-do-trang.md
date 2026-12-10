# 02 · Sơ đồ trang và màn hình

Wireframe chi tiết nằm trên canvas *TA Studio – Website MVP* (claude.ai). File này liệt kê URL, nội dung và các trạng thái cần dựng cho từng màn.

## Sơ đồ URL

```
/                          Trang chủ (landing)
/chat                      Màn 1 · Chat AI (tạo phiên mới)
/chat/:sessionToken        Màn 1 · Chat AI (vào lại nháp)
/xac-nhan/:emailToken      Màn 2b · Trang xác nhận (bấm nút mới tính)
/du-an/:projectToken       Màn 3 · Theo dõi dự án (link bí mật)
/du-an/:projectToken/bao-gia   Báo giá (đợt 2)
/chinh-sach                Chính sách góp ý, bảo hành, dữ liệu cá nhân
/admin/dang-nhap           Đăng nhập admin
/admin                     Màn 4 · Danh sách yêu cầu
/admin/yeu-cau/:id         Màn 4 · Chi tiết yêu cầu
```

Màn 2a là **email xác nhận** gửi vào hộp thư khách, không phải trang web.

Token trong URL là chuỗi ngẫu nhiên 128-bit (base64url). Không dùng id tăng dần.

## Trang chủ `/`

Thứ tự khối (mobile-first):

1. Thanh menu: logo TA Studio · nút "Kể ý tưởng" · Zalo.
2. Mở đầu: "Bạn kể ý tưởng. TA Studio làm thành app nhỏ dùng được ngay." Dòng phụ: không đăng ký tài khoản, không đặt cọc. Hàng nút "Tôi là: Giáo viên · Hộ kinh doanh · Bán online · Cá nhân/hội nhóm"; mỗi nút mở `/chat?nhom=...`.
3. Ví dụ một ý tưởng thật → kết quả.
4. "4 bước, không đặt cọc": Chat kể ý tưởng → Nhận báo giá qua email → Đồng ý báo giá, xem tiến độ → Nghiệm thu, nhận công cụ.
5. Sản phẩm thật: LMS (ảnh + [SỐ LỚP / SỐ HỌC SINH THẬT]).
6. Bảng giá 3 gói, mỗi gói ghi số vòng góp ý; dòng "Vượt số vòng góp ý của gói: 20%/vòng, tối thiểu 200.000 đ".
7. Nhận làm (chia 4 nhóm) / Chưa nhận.
8. Hỏi đáp (6 câu, có "Chưa ưng thì sửa được mấy lần?" và "Khi nào thanh toán?").
9. Kêu gọi cuối trang + Zalo + footer (chính sách dữ liệu).

Trạng thái: bình thường; không tải được ảnh showcase (hiện khung chữ).

## Màn 1 · Chat AI `/chat`

- Đầu trang: tên TA Studio, bộ đếm "Lượt 3/10", thanh 6 mục (đã xong / đang hỏi).
- Bong bóng chat; mỗi lượt AI hỏi 1 câu, kèm 2–4 nút gợi ý theo nhóm khách.
- Ô nhập + nút micro (ẩn khi trình duyệt không hỗ trợ) + nút gửi.
- Kết thúc: thẻ tóm tắt 6 mục với 2 nút "Đúng ý" / "Sửa lại".
- Bước cuối: ô Tên, Email, Zalo (không bắt buộc), checkbox đồng ý xử lý dữ liệu, Turnstile, nút "Gửi yêu cầu".
- Sau khi gửi: "Đã nhận. Kiểm tra email để xác nhận" + link theo dõi để lưu lại + nút "Gửi lại email".

Trạng thái cần dựng: trống (lời chào + 4 nút nhóm) · đang chờ AI (3 chấm) · lỗi mạng (nút thử lại) · AI tắt do chạm trần (câu hỏi cố định, không báo lỗi cho khách) · hết 10 lượt · vào lại nháp · cảnh báo dữ liệu nhạy cảm · bị giới hạn 5 cuộc/IP/giờ.

## Màn 2a · Email xác nhận

Tiêu đề: "Xác nhận yêu cầu của bạn – TA Studio". Nội dung: tóm tắt 6 mục, 1 nút "Xác nhận yêu cầu" (hiệu lực 7 ngày), quy định góp ý của gói đề xuất, câu "Đồng ý báo giá là bắt đầu làm, dùng thử ưng ý rồi mới thanh toán", link theo dõi.

## Màn 2b · Trang xác nhận `/xac-nhan/:emailToken`

Hiện tóm tắt + nút "Xác nhận" (POST). Trạng thái: hợp lệ · đã xác nhận rồi · hết hạn (nút gửi lại email) · token sai.

## Màn 3 · Theo dõi dự án `/du-an/:projectToken`

- Tiến độ 6 bước: Đã gửi → Đã xác nhận → Đã báo giá → Đã đồng ý báo giá (không cần đặt cọc) → Bản chạy thử → Nghiệm thu.
- Link bản chạy thử (nhãn "Bản chạy thử").
- Bộ đếm "Vòng góp ý 1/2", hạn gửi, ô góp ý tối đa 10 mục.
- Thanh toán: "Thanh toán 1 lần khi nghiệm thu: 1.200.000 đ" + nút "Nghiệm thu bản cuối". Mã VietQR chỉ hiện sau khi bấm nghiệm thu.

Trạng thái: chờ xác nhận email · chờ duyệt · cần trả lời thêm · đã báo giá · đang làm · có demo · hết vòng góp ý · chờ thanh toán · đã bàn giao · tạm dừng · từ chối.
Đợt 1 chỉ dựng 3 trạng thái đầu.

## Màn 4 · Admin `/admin`

- Danh sách: lọc theo trạng thái, mỗi dòng gồm tên khách, nhóm, gói đề xuất, giá ước, thời gian chờ (đỏ khi > 48 giờ).
- Thanh chi phí AI tháng này so với trần 5 USD.
- Chi tiết: khối **Phân tích AI** (gói đề xuất, màn hình, tính năng, độ khó, rủi ro, câu nên hỏi thêm), cách tính ra giá ước, ô sửa giá, lịch sử chat, các nút: "Gửi báo giá + chép tin Zalo" / "Hỏi thêm" / "Từ chối" (bắt buộc ghi lý do).

Trạng thái: danh sách trống · phân tích lỗi (nút "Phân tích lại") · AI tắt (form tự điền số màn/tính năng).
