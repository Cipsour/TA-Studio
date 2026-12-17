import { describe, expect, it } from "vitest";
import { splitFeedbackLines } from "../useProjectFlowActions";

describe("splitFeedbackLines", () => {
  it("bỏ dòng trống và gạch đầu dòng, giữ nội dung", () => {
    expect(splitFeedbackLines("- Chữ to hơn\n\n• Nút lệch\n1. Thêm cột\n2) Đổi màu\n   ")).toEqual([
      "Chữ to hơn",
      "Nút lệch",
      "Thêm cột",
      "Đổi màu",
    ]);
  });

  it("không cắt số đầu câu nếu không phải đánh số", () => {
    expect(splitFeedbackLines("35 câu hỏi hiện chậm")).toEqual(["35 câu hỏi hiện chậm"]);
  });
});
