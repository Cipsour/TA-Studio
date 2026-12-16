import type { CustomerGroup } from "@ta-studio/shared";

/**
 * Chữ hiển thị trang chủ. Bố cục và giọng văn theo design/canvas/Main.dc.html (Q20, đề xuất);
 * màu và phông theo Q17 (TA Tech Academy). Giá, số vòng, chính sách: giữ đúng docs/00-quyet-dinh.md.
 * Chỗ ghi [SỐ ...] là số liệu thật thầy cần điền (docs/07).
 */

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
  eyebrow: "App nhỏ theo yêu cầu · Không cọc trước",
  titleBefore: "Việc gì bạn đang ",
  titleMark: "làm tay",
  titleAfter: " mỗi ngày, mình làm thành app.",
  intro:
    "Mình là Tuấn Anh, giáo viên Tin học và kỹ sư phần mềm ở Gia Lai. Bạn kể việc đang tốn thời gian, mình làm thành công cụ nhỏ chạy trên điện thoại: sổ nợ, trang đặt hàng, game ôn tập, thu quỹ… Dùng thử ưng ý rồi mới trả tiền.",
  ctaPrimary: "Kể ý tưởng cho mình · 5 phút",
  ctaZalo: "Nhắn Zalo",
  stats: [
    { value: "48 giờ", label: "có bản phác thảo miễn phí" },
    { value: "0 đ", label: "trả trước khi bắt đầu" },
    { value: "[SỐ HỌC SINH]", label: "đang dùng app mình làm" },
  ],
  photoAlt: "Thầy Tuấn Anh đang dạy học",
  photoPlaceholder: "Ảnh thật của thầy, đang dạy hoặc đang làm",
  photoCaption:
    "Mình tự dùng app đầu tiên ở lớp mình dạy và ở cửa hàng nhà mình, rồi mới nhận làm cho người khác.",
} as const;

export interface UseCase {
  who: string;
  pain: string;
  result: string;
  group: CustomerGroup;
}

export const USE_CASES_CONTENT = {
  title: "Việc mình hay được nhờ",
  subtitle: "Không cần biết công nghệ. Chỉ cần kể đúng việc đang mệt.",
  items: [
    {
      who: "Chủ tạp hoá",
      pain: "Sổ nợ ghi giấy, cuối tháng cộng sai, ngại nhắc khách.",
      result: "Sổ nợ trên điện thoại, gửi tin nhắc kèm mã QR.",
      group: "SHOP",
    },
    {
      who: "Người bán online",
      pain: "Chốt đơn qua inbox, chép tay, mùa Tết sót đơn.",
      result: "Trang đặt hàng 1 link, đơn tự về một chỗ.",
      group: "ONLINE_SELLER",
    },
    {
      who: "Giáo viên",
      pain: "Có 35 câu ôn tập trong Excel mà phải chiếu từng câu.",
      result: "Game quiz học sinh chơi bằng điện thoại.",
      group: "TEACHER",
    },
    {
      who: "Tiệm tóc, sửa xe",
      pain: "Khách nhắn hỏi giờ trống cả ngày, có người quên hẹn.",
      result: "Trang đặt lịch, tự nhắc trước giờ hẹn.",
      group: "SHOP",
    },
    {
      who: "Ban phụ huynh, CLB",
      pain: "Thu quỹ qua 3 tài khoản, không biết ai đóng rồi.",
      result: "Danh sách thu quỹ, mỗi người một mã QR.",
      group: "PERSONAL",
    },
  ] satisfies UseCase[],
  ownCase: {
    who: "Việc của bạn",
    text: "Chưa thấy ở đây? Cứ kể, mình nói thật làm được hay không.",
    cta: "Kể ý tưởng",
  },
} as const;

export interface Showcase {
  id: string;
  status: string;
  live: boolean;
  title: string;
  desc: string;
  metrics?: string;
  imagePlaceholder: string;
  link?: { href: string; label: string };
}

export const SHOWCASE_CONTENT = {
  eyebrow: "Đã làm, đang dùng thật",
  title: "Mình chỉ giới thiệu thứ mình đã tự dùng.",
  subtitle:
    "Không có app mẫu dựng cho đẹp. Mỗi sản phẩm dưới đây đang chạy hằng ngày, có người dùng thật.",
  items: [
    {
      id: "lms",
      status: "Đang chạy · tuananhtinhoc.info.vn/lms",
      live: true,
      title: "LMS Tin học cho lớp mình dạy",
      desc: "Trước đây mình chấm bài và nhắc bài từng em bằng giấy. Giờ học sinh làm bài trên điện thoại, máy tự chấm, mình xem ai chưa nộp trong một màn hình.",
      metrics:
        "[SỐ LỚP] lớp · [SỐ HỌC SINH] học sinh · tiết kiệm khoảng [SỐ GIỜ] giờ chấm bài mỗi tuần",
      imagePlaceholder: "Ảnh chụp màn hình LMS (bản đã che tên học sinh)",
      link: { href: BRAND.lmsUrl, label: "Mở LMS" },
    },
    {
      id: "lily",
      status: "Đang làm · dùng thật trước Tết",
      live: false,
      title: "Trang đặt hàng cho Tiệm Nhà Lily",
      desc: "Cửa hàng đặc sản Gia Lai nhà mình. Khách bấm 1 link trên Zalo, chọn hàng, chuyển khoản bằng mã QR; đơn về một danh sách thay vì nằm rải trong inbox.",
      imagePlaceholder: "Ảnh trang đặt hàng Tiệm Nhà Lily",
    },
  ] satisfies Showcase[],
} as const;

export const STEPS_CONTENT = {
  eyebrow: "Cách làm việc",
  title: "Ba bước. Bạn chỉ trả tiền ở bước cuối.",
  items: [
    {
      number: 1,
      title: "Kể ý tưởng",
      desc: "Trợ lý AI hỏi bạn 6 câu, có nút bấm sẵn, gõ hoặc nói đều được. Không cần tạo tài khoản, chỉ để lại tên và email.",
    },
    {
      number: 2,
      title: "Xem phác thảo và giá",
      desc: "Trong 48 giờ mình gửi mô tả 1 trang, 2 màn hình mẫu và giá cố định. Đồng ý thì mình bắt đầu làm, không cần đặt cọc.",
    },
    {
      number: 3,
      title: "Dùng thử rồi mới trả",
      desc: "Bạn dùng bản chạy thử, góp ý theo vòng. Ưng ý thì bấm nghiệm thu, chuyển khoản 1 lần qua VietQR, nhận app kèm hướng dẫn chữ to.",
    },
  ],
} as const;

/** Giá và số vòng: không tự sửa, nguồn là docs/00-quyet-dinh.md. */
export const PRICING_CONTENT = {
  eyebrow: "Giá",
  title: "Giá chốt trước khi làm, không phát sinh.",
  subtitle:
    "Giá chính xác nằm trong bản phác thảo. Muốn thêm việc ngoài phác thảo thì mình báo giá riêng trước, bạn đồng ý mới làm.",
  packages: [
    {
      id: "SKETCH",
      name: "Phác thảo",
      desc: "Mô tả 1 trang, 2 màn hình mẫu, giá cố định. Có trong 48 giờ. Gồm 1 lần chỉnh.",
      price: "Miễn phí",
      featured: false,
    },
    {
      id: "SMALL_TOOL",
      name: "Công cụ nhỏ",
      desc: "Một việc, 2–3 màn hình: sổ nợ, thu quỹ, game ôn tập, đặt trước hàng. Giao trong 3–7 ngày. Gồm 2 vòng góp ý.",
      price: "0–2 triệu",
      featured: true,
    },
    {
      id: "MINI_APP",
      name: "Mini app",
      desc: "1–3 màn hình, có lưu dữ liệu, nhiều người cùng dùng: đặt lịch, trang đặt hàng, menu QR. Giao trong 5–7 ngày. Gồm 3 vòng góp ý.",
      price: "từ 1,5 triệu",
      featured: false,
    },
  ],
  note: "Cho phép mình giới thiệu app của bạn làm ví dụ: gói Công cụ nhỏ có thể miễn phí. Vượt số vòng góp ý: 20% giá gói mỗi vòng, tối thiểu 200.000 đ.",
  accepted: {
    title: "Mình nhận",
    text: "Công cụ làm đúng một việc cho cá nhân, cửa hàng, lớp học, hội nhóm. Chạy trên trình duyệt điện thoại, không cần cài.",
  },
  notAccepted: {
    title: "Mình nói thật là không nhận",
    text: "Hoá đơn điện tử, kê khai thuế, phần mềm bán hàng đầy đủ (hãng lớn đã có gói miễn phí, dùng họ tốt hơn); app lên App Store / CH Play; thanh toán online tự động; sàn thương mại điện tử; hệ thống cả trường hay chuỗi cửa hàng; lưu CCCD, sức khoẻ, điểm số học sinh.",
  },
} as const;

export const FAQS = [
  {
    q: "Mình không rành công nghệ, có kể ý tưởng được không?",
    a: "Được. Bạn chỉ cần kể việc đang làm tay và muốn nhanh hơn chỗ nào. Có nút gợi ý bấm sẵn, ngại gõ thì bấm micro để nói.",
  },
  {
    q: "Không đặt cọc thì sao mình tin được?",
    a: "Bạn dùng thử bản chạy thật trước. Chỉ khi bạn bấm nghiệm thu mới chuyển khoản 1 lần qua mã VietQR. Link chính thức và mã nguồn giao ngay sau khi nhận tiền.",
  },
  {
    q: "Chưa ưng thì sửa được mấy lần?",
    a: "Theo số vòng của gói (1, 2 hoặc 3). Một vòng là một danh sách góp ý gửi một lần, tối đa 10 mục, trong 3 ngày sau khi nhận bản chạy thử; quá hạn coi như đồng ý. Vượt số vòng: 20% giá gói mỗi vòng, tối thiểu 200.000 đ. Lỗi làm sai so với phác thảo đã chốt thì sửa miễn phí, bảo hành 30 ngày, không tính vòng.",
  },
  {
    q: "Muốn thêm tính năng giữa chừng thì sao?",
    a: "Việc nằm ngoài phác thảo đã chốt là yêu cầu mới, mình báo giá riêng trước khi làm và không tính vào số vòng góp ý.",
  },
  {
    q: "Dữ liệu của tôi và khách hàng có an toàn không?",
    a: "Trợ lý chat không cần tạo tài khoản và tự lọc thông tin nhạy cảm (CCCD, số tài khoản, tên kèm điểm học sinh). Yêu cầu chưa xác nhận tự xoá sau 30 ngày. App làm ra chỉ lưu những gì cần, bạn xuất ra Excel bất cứ lúc nào.",
  },
  {
    q: "App làm xong thuộc về ai?",
    a: "Thuộc về bạn, gồm cả dữ liệu và mã nguồn.",
  },
] as const;

export const FINAL_CTA = {
  title: "Kể mình nghe việc bạn đang làm tay.",
  subtitle: "Mất khoảng 5 phút. Trong 48 giờ bạn có phác thảo, không mất gì.",
  cta: "Kể ý tưởng",
} as const;
