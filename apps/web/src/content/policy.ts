export const POLICY_SECTIONS = [
  {
    title: "1. Chính sách không đặt cọc và thanh toán",
    items: [
      "Bạn không cần đặt cọc trước khi bắt đầu. Khi bạn bấm Đồng ý báo giá, phạm vi công việc được khoá lại và TA Studio tiến hành làm ngay.",
      "Bản chạy thử được đặt trên máy chủ của TA Studio và gắn nhãn “Bản chạy thử”.",
      "Bạn chỉ thanh toán 1 lần (100%) qua VietQR sau khi bấm Nghiệm thu bản cuối. Link chính thức, mã nguồn và hướng dẫn 1 trang được bàn giao ngay sau khi nhận tiền.",
      "Nếu sau khi nghiệm thu quá 7 ngày chưa thanh toán, hệ thống gửi tối đa 2 lần nhắc; bản chạy thử tự tắt sau 30 ngày.",
    ],
  },
  {
    title: "2. Chính sách vòng góp ý và bảo hành 30 ngày",
    items: [
      "Số vòng góp ý có trong giá: Phác thảo (1 lần chỉnh), Công cụ nhỏ (2 vòng), Mini app (3 vòng).",
      "Một vòng góp ý gồm tối đa 10 mục gửi trong 1 lần, trong vòng 3 ngày kể từ khi nhận bản chạy thử. Quá 3 ngày không phản hồi được coi là đồng ý vòng đó.",
      "Vượt số vòng của gói: 20% giá gói mỗi vòng, tối thiểu 200.000 đ.",
      "Lỗi kỹ thuật (làm sai so với mô tả đã khoá) được sửa miễn phí, không tính vào vòng góp ý, bảo hành 30 ngày kể từ ngày bàn giao.",
      "Yêu cầu tính năng mới ngoài phạm vi đã khoá sẽ được báo giá riêng trước khi làm.",
    ],
  },
  {
    title: "3. Chính sách bảo vệ dữ liệu cá nhân",
    items: [
      "TA Studio chỉ lưu thông tin cần thiết để liên hệ và thực hiện dự án: tên/cách xưng hô, email, số Zalo (tuỳ chọn) và nội dung yêu cầu.",
      "Hệ thống chủ động nhắc và tự động che dữ liệu nhạy cảm (số CCCD, số thẻ/tài khoản ngân hàng, cặp tên kèm điểm số học sinh) trước khi lưu.",
      "Bản nháp trò chuyện chưa gửi tự xoá sau 7 ngày. Yêu cầu chưa xác nhận email tự xoá sau 30 ngày.",
      "Nếu dự án đang triển khai mà khách im lặng quá 14 ngày, dự án sẽ chuyển sang Tạm dừng và giữ dữ liệu thêm 30 ngày.",
    ],
  },
] as const;
