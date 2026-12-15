import type { CustomerGroup } from "@ta-studio/shared";

export const BRAND = {
  name: "TA Studio",
  parent: "TA Tech Academy",
  domain: "studio.tuananhtinhoc.info.vn",
  zaloUrl: "https://zalo.me/0901315275",
  zaloLabel: "Zalo 0901 315 275",
  email: "nguyentuananh.career@gmail.com",
  lmsUrl: "https://tuananhtinhoc.info.vn/lms",
} as const;

export const HERO_CONTENT = {
  badge: "Xưởng app nhỏ theo ý tưởng của bạn",
  titleLine1: "Bạn kể ý tưởng.",
  titleLine2: "TA Studio làm thành app nhỏ dùng được ngay.",
  subtitle:
    "Không cần biết lập trình, không đăng ký tài khoản, không điền form dài. Trò chuyện với trợ lý AI khoảng 5 phút, nhận bản phác thảo miễn phí trong 48 giờ, rồi mới quyết định có làm hay không.",
  groupPrompt: "Tôi là:",
  groups: [
    { id: "TEACHER" as CustomerGroup, label: "Giáo viên" },
    { id: "SHOP" as CustomerGroup, label: "Chủ cửa hàng, quán" },
    { id: "ONLINE_SELLER" as CustomerGroup, label: "Bán hàng online" },
    { id: "PERSONAL" as CustomerGroup, label: "Cá nhân, hội nhóm" },
  ],
  ctaPrimary: "Chat kể ý tưởng – miễn phí",
  ctaSecondary: "Xem sản phẩm thật",
  authorNote:
    "Làm bởi thầy Nguyễn Tuấn Anh – giáo viên Tin học, kỹ sư phần mềm, tự dùng các công cụ này ở lớp học và cửa hàng của mình.",
  exampleQuote:
    "“Em có sẵn câu hỏi ôn tập trong file Excel. Muốn biến thành trò chơi để học sinh chơi trên điện thoại.”",
  exampleSpecs: [
    { label: "Màn hình", value: "3 (tải file · chơi · bảng điểm)" },
    { label: "Gói phù hợp", value: "Công cụ nhỏ" },
    { label: "Ước giá mẫu", value: "1.100.000 đ (không đặt cọc)" },
    { label: "Thời gian làm", value: "3–7 ngày" },
  ],
};

export const FOUR_STEPS = [
  {
    number: 1,
    title: "Chat với trợ lý AI",
    desc: "Bấm là chat, không cần đăng ký. Trợ lý hỏi từng câu ngắn, có nút gợi ý sẵn. Gõ hoặc nói bằng micro, tối đa 10 lượt.",
  },
  {
    number: 2,
    title: "Xác nhận qua email",
    desc: "Trợ lý phân tích nhu cầu, gửi bản yêu cầu về email. Bạn bấm nút xác nhận; phác thảo và báo giá có trong 48 giờ.",
  },
  {
    number: 3,
    title: "Đồng ý báo giá, xem tiến độ",
    desc: "Không cần đặt cọc. Phạm vi được khoá rõ ràng, có link riêng để xem bản chạy thử và góp ý theo vòng.",
  },
  {
    number: 4,
    title: "Nghiệm thu, nhận công cụ",
    desc: "Dùng thử ưng ý mới thanh toán 1 lần qua VietQR, nhận link chính thức, mã nguồn và hướng dẫn 1 trang chữ to.",
  },
] as const;

export const SHOWCASE_LMS = {
  eyebrow: "Hệ thống học tập · THCS",
  title: "LMS Tin học – TA Tech Academy",
  intro:
    "Mọi sản phẩm trưng bày ở đây đều do thầy Tuấn Anh tự dùng hằng ngày trước rồi mới giới thiệu.",
  desc: "Không gian học và kiểm tra môn Tin cho học sinh THCS: bài học, bài kiểm tra trắc nghiệm, tự chấm điểm và theo dõi tiến độ từng em.",
  bullets: [
    "Đang vận hành thật hằng ngày tại tuananhtinhoc.info.vn/lms",
    "Tiết kiệm nhiều giờ chấm bài và tổng hợp điểm mỗi tuần (đang cập nhật bảng số liệu thực tế B5)",
  ],
  cta: "Mở LMS thật",
  imageFallback: "Ảnh chụp màn hình LMS (đang cập nhật bản đã che tên học sinh)",
};

export const PACKAGES = [
  {
    id: "SKETCH",
    name: "Phác thảo",
    price: "Miễn phí",
    featured: false,
    desc: "Mô tả 1 trang + 2 màn hình mẫu + báo giá chi tiết. Có trong 48 giờ.",
    rounds: "Gồm 1 lần chỉnh phác thảo",
  },
  {
    id: "SMALL_TOOL",
    name: "Công cụ nhỏ",
    price: "0–2 triệu đ",
    featured: true,
    badge: "Phổ biến nhất",
    desc: "Một việc gọn, 2–3 màn hình: sổ nợ, thu quỹ, game ôn tập, đặt trước hàng. 3–7 ngày. Miễn phí nếu đồng ý dùng làm ví dụ giới thiệu.",
    rounds: "Gồm 2 vòng góp ý",
  },
  {
    id: "MINI_APP",
    name: "Mini app",
    price: "từ 1,5 triệu đ",
    featured: false,
    desc: "1–3 màn hình, có lưu dữ liệu, đăng nhập hoặc báo cáo tổng hợp, chạy mượt trên điện thoại. 5–7 ngày.",
    rounds: "Gồm 3 vòng góp ý",
  },
] as const;

export const SCOPE_LISTS = {
  accepted: [
    {
      group: "Giáo viên",
      items: "quiz từ Excel, chấm trắc nghiệm, điểm danh, nhắc học phí, chia nhóm.",
    },
    {
      group: "Cửa hàng, quán",
      items: "sổ nợ khách quen, đặt lịch hẹn, menu QR, sổ thu–chi, tích điểm.",
    },
    {
      group: "Bán hàng online",
      items: "trang đặt hàng nhanh, đặt trước theo mùa, bảng giá cộng tác viên.",
    },
    {
      group: "Cá nhân, hội nhóm",
      items: "thu quỹ lớp/CLB, chia tiền nhóm, đăng ký sự kiện nhỏ.",
    },
  ],
  notAccepted:
    "Hoá đơn điện tử, kê khai thuế, phần mềm bán hàng POS đầy đủ (đã có gói miễn phí của hãng lớn); app lên App Store / CH Play; thanh toán online tự động; sàn thương mại điện tử kiểu Shopee/Grab; hệ thống cả trường hoặc chuỗi cửa hàng; lưu dữ liệu nhạy cảm (CCCD, sức khoẻ, điểm số học sinh công khai).",
};

export const FAQS = [
  {
    q: "Tôi không rành công nghệ, có gửi ý tưởng được không?",
    a: "Được. Bạn chỉ cần kể việc đang làm thủ công và muốn nhanh hơn chỗ nào. Có sẵn nút gợi ý bấm chọn và nút micro để nói nếu ngại gõ.",
  },
  {
    q: "Dữ liệu của tôi và khách hàng có an toàn không?",
    a: "Trợ lý chat không yêu cầu tạo tài khoản và chủ động lọc thông tin nhạy cảm (CCCD, số tài khoản, tên kèm điểm học sinh). Yêu cầu chưa xác nhận tự xoá sau 30 ngày.",
  },
  {
    q: "Công cụ làm xong thuộc về ai?",
    a: "Thuộc về bạn. Sau khi nghiệm thu và thanh toán, bạn nhận link chính thức, mã nguồn và có thể xuất dữ liệu ra Excel bất cứ lúc nào.",
  },
  {
    q: "Chưa ưng thì sửa được mấy lần?",
    a: "Theo số vòng của gói (1, 2 hoặc 3 vòng). Một vòng là một danh sách góp ý gửi một lần, tối đa 10 mục, trong 3 ngày sau khi nhận bản chạy thử; quá hạn coi như đồng ý. Vượt số vòng: 20% giá gói mỗi vòng, tối thiểu 200.000 đ. Lỗi sai so với mô tả đã chốt được sửa miễn phí 30 ngày, không tính vòng.",
  },
  {
    q: "Muốn thêm tính năng giữa chừng thì sao?",
    a: "Yêu cầu nằm ngoài mô tả đã chốt là yêu cầu mới, được báo giá riêng trước khi làm và không tính vào số vòng góp ý.",
  },
  {
    q: "Khi nào cần thanh toán?",
    a: "Không cần đặt cọc. Bạn dùng thử bản chạy thử, góp ý theo vòng, bấm Nghiệm thu khi hài lòng rồi chuyển khoản 1 lần qua mã VietQR. Link chính thức và mã nguồn được giao ngay sau khi nhận tiền.",
  },
] as const;
