import { describe, expect, it } from "vitest";
import {
  buildSpecMarkdown,
  buildTransferNote,
  buildVietQrImageUrl,
  computeAcceptanceAmount,
  computeRoundUsage,
  feedbackDueAt,
  FeedbackSubmitInputSchema,
  AdminAddDemoInputSchema,
  isPastDue,
  isRoundCounted,
} from "../index.js";

describe("vòng góp ý (U07, U09)", () => {
  it("vòng chỉ có lỗi hoặc chỉ có yêu cầu mới thì không tính vòng", () => {
    expect(isRoundCounted(["BUG", "BUG"])).toBe(false);
    expect(isRoundCounted(["OUT_OF_SCOPE"])).toBe(false);
    expect(isRoundCounted(["BUG", "IN_SCOPE"])).toBe(true);
    expect(isRoundCounted([null])).toBe(true);
  });

  it("gói 2 vòng: vòng 1 lỗi, vòng 2–3 trong phạm vi → dùng 2/2, chưa vượt", () => {
    const usage = computeRoundUsage(2, [
      { number: 1, itemKinds: ["BUG"] },
      { number: 2, itemKinds: ["IN_SCOPE"] },
      { number: 3, itemKinds: ["IN_SCOPE", "BUG"] },
    ]);
    expect(usage.countedRounds).toBe(2);
    expect(usage.extraRounds).toBe(0);
  });

  it("gói 1 vòng: vòng thứ 2 trong phạm vi bị tính phí", () => {
    const usage = computeRoundUsage(1, [
      { number: 2, itemKinds: ["IN_SCOPE"] },
      { number: 1, itemKinds: ["IN_SCOPE"] },
    ]);
    expect(usage.paidRoundNumbers).toEqual([2]);
    expect(usage.extraRounds).toBe(1);
  });

  it("vòng chưa có mục nào (khách chưa gửi) không tính", () => {
    expect(computeRoundUsage(2, [{ number: 1, itemKinds: [] }]).countedRounds).toBe(0);
  });

  it("hạn góp ý là 3 ngày sau khi công bố", () => {
    const published = new Date("2027-01-20T10:00:00Z");
    const due = feedbackDueAt(published);
    expect(due.toISOString()).toBe("2027-01-23T10:00:00.000Z");
    expect(isPastDue(due, new Date("2027-01-23T09:59:00Z"))).toBe(false);
    expect(isPastDue(due, new Date("2027-01-23T10:01:00Z"))).toBe(true);
  });

  it("mục thứ 11 bị chặn, mục rỗng bị chặn", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `Mục ${i + 1}`);
    expect(FeedbackSubmitInputSchema.safeParse({ items: eleven }).success).toBe(false);
    expect(FeedbackSubmitInputSchema.safeParse({ items: eleven.slice(0, 10) }).success).toBe(true);
    expect(FeedbackSubmitInputSchema.safeParse({ items: ["  "] }).success).toBe(false);
  });
});

describe("nghiệm thu và VietQR (U11)", () => {
  it("tổng tiền = giá báo giá + phí vòng vượt", () => {
    const r = computeAcceptanceAmount({ quotePrice: 1_100_000, extraRoundPrice: 220_000, extraRounds: 2 });
    expect(r.total).toBe(1_540_000);
    expect(r.lines).toHaveLength(2);
    expect(computeAcceptanceAmount({ quotePrice: 0, extraRoundPrice: 200_000, extraRounds: 0 }).total).toBe(0);
  });

  it("nội dung chuyển khoản chỉ còn chữ và số", () => {
    expect(buildTransferNote("TAS-2701-007")).toBe("TAS2701007");
  });

  it("link VietQR có số tiền và nội dung; thiếu cấu hình hoặc 0 đ thì null", () => {
    const bank = { bankBin: "970436", accountNo: "0123456789", accountName: "NGUYEN TUAN ANH" };
    const url = buildVietQrImageUrl(bank, 1_540_000, "TAS2701007");
    expect(url).toContain("https://img.vietqr.io/image/970436-0123456789-compact2.png?");
    expect(url).toContain("amount=1540000");
    expect(url).toContain("addInfo=TAS2701007");
    expect(buildVietQrImageUrl(null, 100_000, "X")).toBeNull();
    expect(buildVietQrImageUrl(bank, 0, "X")).toBeNull();
    expect(buildVietQrImageUrl({ ...bank, bankBin: "12" }, 100_000, "X")).toBeNull();
  });
});

describe("SPEC v1 (U04) và demo (U06)", () => {
  it("SPEC chứa bài toán, màn hình, giá và quy định góp ý", () => {
    const md = buildSpecMarkdown({
      projectCode: "TAS-2701-007",
      customerName: "Chị Lan",
      summary: {
        roleAndDomain: "Chủ tạp hoá",
        painPoint: "Sổ nợ ghi giấy",
        desiredTool: "Sổ nợ trên điện thoại",
        usersAndDevices: "1 người, điện thoại Android",
        referenceSample: "Chưa có mẫu cụ thể",
        deadlineAndBudget: "Trước Tết, 1 triệu",
        missing: [],
        outOfScope: false,
      },
      analysis: {
        screens: [{ name: "Danh sách khách nợ", purpose: "Xem ai nợ bao nhiêu" }],
        features: ["Gửi tin nhắc nợ kèm QR"],
        hasLogin: false,
        hasReport: true,
      },
      quote: {
        packageLabel: "Công cụ nhỏ",
        package: "SMALL_TOOL",
        price: 1_100_000,
        includedRounds: 2,
        extraRoundPrice: 220_000,
        deliveryDays: 5,
        note: null,
      },
      lockedAt: new Date("2027-01-15T00:00:00Z"),
    });
    expect(md).toContain("# SPEC TAS-2701-007 · v1");
    expect(md).toContain("1. **Danh sách khách nợ**");
    expect(md).toContain("1.100.000");
    expect(md).toContain("2 vòng, mỗi vòng tối đa 10 mục trong 3 ngày");
  });

  it("link demo phải là https", () => {
    expect(AdminAddDemoInputSchema.safeParse({ url: "http://demo.example.com" }).success).toBe(false);
    expect(AdminAddDemoInputSchema.safeParse({ url: "javascript:alert(1)" }).success).toBe(false);
    expect(AdminAddDemoInputSchema.safeParse({ url: "https://demo.example.com" }).success).toBe(true);
  });
});
