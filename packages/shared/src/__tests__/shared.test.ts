import { describe, expect, it } from "vitest";
import {
  calculateExtraRoundPrice,
  canTransition,
  estimatePrice,
  InvalidTransitionError,
  sanitizeSensitiveText,
  transition,
} from "../index.js";

describe("estimatePrice (Q3, Q4, Q16)", () => {
  it("tính đúng ví dụ 1 trong spec: quiz 3 màn, Công cụ nhỏ (50%) = 1.100.000 đ", () => {
    const res = estimatePrice({
      packageType: "SMALL_TOOL",
      screenCount: 3,
      hasLogin: false,
      hasReport: false,
    });
    expect(res.subtotal).toBe(2_200_000);
    expect(res.multiplier).toBe(0.5);
    expect(res.estimatedPrice).toBe(1_100_000);
    expect(res.includedRounds).toBe(2);
    expect(res.extraRoundPrice).toBe(220_000);
  });

  it("tính đúng ví dụ 2 trong spec: Mini app 3 màn, có đăng nhập và báo cáo = 3.500.000 đ", () => {
    const res = estimatePrice({
      packageType: "MINI_APP",
      screenCount: 3,
      hasLogin: true,
      hasReport: true,
    });
    expect(res.subtotal).toBe(3_500_000);
    expect(res.multiplier).toBe(1);
    expect(res.estimatedPrice).toBe(3_500_000);
    expect(res.includedRounds).toBe(3);
    expect(res.extraRoundPrice).toBe(700_000);
  });

  it("gói Phác thảo luôn miễn phí và có 1 vòng chỉnh", () => {
    const res = estimatePrice({
      packageType: "SKETCH",
      screenCount: 2,
      hasLogin: true,
      hasReport: true,
    });
    expect(res.estimatedPrice).toBe(0);
    expect(res.includedRounds).toBe(1);
    expect(res.extraRoundPrice).toBe(200_000);
  });

  it("phí vượt vòng tối thiểu 200.000 đ khi 20% nhỏ hơn 200.000", () => {
    expect(calculateExtraRoundPrice(700_000)).toBe(200_000);
    expect(calculateExtraRoundPrice(1_500_000)).toBe(300_000);
  });

  it("Công cụ nhỏ 1 màn không đăng nhập không báo cáo = 700.000 đ", () => {
    const res = estimatePrice({
      packageType: "SMALL_TOOL",
      screenCount: 1,
      hasLogin: false,
      hasReport: false,
    });
    expect(res.estimatedPrice).toBe(700_000);
    expect(res.extraRoundPrice).toBe(200_000);
  });
});

describe("transition (state machine)", () => {
  it("cho phép luồng chuẩn từ CHATTING → DELIVERED", () => {
    expect(transition("CHATTING", "PENDING_EMAIL", "customer")).toBe("PENDING_EMAIL");
    expect(transition("PENDING_EMAIL", "CONFIRMED", "customer")).toBe("CONFIRMED");
    expect(transition("CONFIRMED", "QUOTED", "admin")).toBe("QUOTED");
    expect(transition("QUOTED", "QUOTE_ACCEPTED", "customer")).toBe("QUOTE_ACCEPTED");
    expect(transition("QUOTE_ACCEPTED", "IN_PROGRESS", "admin")).toBe("IN_PROGRESS");
    expect(transition("IN_PROGRESS", "DEMO", "admin")).toBe("DEMO");
    expect(transition("DEMO", "ACCEPTED_UNPAID", "customer")).toBe("ACCEPTED_UNPAID");
    expect(transition("ACCEPTED_UNPAID", "DELIVERED", "admin")).toBe("DELIVERED");
  });

  it("cho phép hỏi thêm NEED_INFO và khách trả lời quay lại CONFIRMED", () => {
    expect(transition("CONFIRMED", "NEED_INFO", "admin")).toBe("NEED_INFO");
    expect(transition("NEED_INFO", "CONFIRMED", "customer")).toBe("CONFIRMED");
  });

  it("cho phép ACCEPTED_UNPAID quay lại DEMO khi thầy phát hiện lỗi", () => {
    expect(transition("ACCEPTED_UNPAID", "DEMO", "admin")).toBe("DEMO");
  });

  it("cho phép PAUSED quay lại trạng thái làm việc cũ", () => {
    expect(transition("DEMO", "PAUSED", "system")).toBe("PAUSED");
    expect(transition("PAUSED", "DEMO", "customer")).toBe("DEMO");
  });

  it("chặn nhảy cóc từ PENDING_EMAIL sang QUOTED", () => {
    expect(() => transition("PENDING_EMAIL", "QUOTED", "admin")).toThrowError(
      InvalidTransitionError,
    );
  });

  it("chặn customer tự chuyển CONFIRMED sang QUOTED", () => {
    expect(canTransition("CONFIRMED", "QUOTED", "customer")).toBe(false);
    try {
      transition("CONFIRMED", "QUOTED", "customer");
      expect.unreachable("phải ném lỗi");
    } catch (err) {
      expect(err).toBeInstanceOf(InvalidTransitionError);
      expect((err as InvalidTransitionError).code).toBe("INVALID_TRANSITION");
      expect((err as InvalidTransitionError).httpStatus).toBe(409);
    }
  });

  it("chặn chuyển trạng thái từ DELIVERED hoặc REJECTED", () => {
    expect(canTransition("DELIVERED", "DEMO", "admin")).toBe(false);
    expect(canTransition("REJECTED", "CONFIRMED", "admin")).toBe(false);
    expect(canTransition("EXPIRED", "CONFIRMED", "customer")).toBe(false);
  });
});

describe("sanitizeSensitiveText (T10)", () => {
  it("che CCCD 12 chữ số viết liền", () => {
    const res = sanitizeSensitiveText("CCCD của tôi là 079095012345 nhé");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("cccd");
    expect(res.sanitized).not.toContain("079095012345");
    expect(res.sanitized).toContain("[ĐÃ CHE CCCD]");
  });

  it("che CCCD 12 chữ số có khoảng trắng", () => {
    const res = sanitizeSensitiveText("Số 079 095 012 345");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("cccd");
  });

  it("che số thẻ 16 chữ số có gạch nối", () => {
    const res = sanitizeSensitiveText("Thẻ 4111-1111-2222-3333 của anh");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("bank_or_card");
    expect(res.sanitized).toContain("[ĐÃ CHE SỐ TÀI KHOẢN/THẺ]");
  });

  it("che số tài khoản ngân hàng 10 số không phải SĐT VN", () => {
    const res = sanitizeSensitiveText("STK Vietcombank 1029384756");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("bank_or_card");
  });

  it("che số tài khoản 13 chữ số", () => {
    const res = sanitizeSensitiveText("TK 1903456789012");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("bank_or_card");
  });

  it("che số tài khoản 9 chữ số", () => {
    const res = sanitizeSensitiveText("STK 123456789");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("bank_or_card");
  });

  it("KHÔNG che nhầm số điện thoại di động VN 10 chữ số viết liền", () => {
    const res = sanitizeSensitiveText("Liên hệ Zalo 0901315275 giúp mình");
    expect(res.redacted).toBe(false);
    expect(res.sanitized).toContain("0901315275");
  });

  it("KHÔNG che nhầm số điện thoại di động VN 10 chữ số có khoảng trắng", () => {
    const res = sanitizeSensitiveText("SĐT 0912 345 678 hoặc 0389-123-456");
    expect(res.redacted).toBe(false);
    expect(res.sanitized).toContain("0912 345 678");
    expect(res.sanitized).toContain("0389-123-456");
  });

  it("KHÔNG che nhầm các đầu số 05x, 07x, 08x", () => {
    const res = sanitizeSensitiveText("Zalo 0561234567, 0709876543, 0862345678");
    expect(res.redacted).toBe(false);
  });

  it("KHÔNG che nhầm số tiền hoặc số lượng nhỏ", () => {
    const res = sanitizeSensitiveText("Ngân sách 1.500.000 đ cho 35 câu hỏi lớp 7");
    expect(res.redacted).toBe(false);
    expect(res.sanitized).toBe("Ngân sách 1.500.000 đ cho 35 câu hỏi lớp 7");
  });

  it("che cặp tên học sinh kèm điểm số (dấu chấm)", () => {
    const res = sanitizeSensitiveText("Ví dụ Nguyễn Văn An - 8.5 điểm");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("student_score");
    expect(res.sanitized).not.toContain("Nguyễn Văn An");
  });

  it("che cặp tên học sinh kèm điểm số (dấu phẩy và từ 'được')", () => {
    const res = sanitizeSensitiveText("Em Trần Minh Bảo được 9,5 điểm giữa kỳ");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("student_score");
  });

  it("che cặp HS + điểm viết tắt 'đ'", () => {
    const res = sanitizeSensitiveText("HS Lê Thị Cúc: 10đ");
    expect(res.redacted).toBe(true);
    expect(res.categories).toContain("student_score");
  });

  it("giữ nguyên mô tả ý tưởng lớp học bình thường", () => {
    const text = "Muốn làm app ôn tập 35 câu Tin học lớp 7 có bảng xếp hạng";
    const res = sanitizeSensitiveText(text);
    expect(res.redacted).toBe(false);
    expect(res.sanitized).toBe(text);
  });

  it("che đồng thời nhiều loại nhạy cảm trong cùng 1 tin nhắn", () => {
    const res = sanitizeSensitiveText(
      "Em Phạm Gia Huy - 7.5 điểm, CCCD 079200123456, STK 19034567890123, Zalo 0901315275",
    );
    expect(res.redacted).toBe(true);
    expect(res.categories).toEqual(
      expect.arrayContaining(["student_score", "cccd", "bank_or_card"]),
    );
    expect(res.sanitized).toContain("0901315275");
  });
});
