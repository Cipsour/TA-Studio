export type SensitiveCategory = "cccd" | "bank_or_card" | "student_score";

export interface SanitizeResult {
  sanitized: string;
  redacted: boolean;
  categories: SensitiveCategory[];
}

// Số điện thoại di động Việt Nam 10 chữ số (03x, 05x, 07x, 08x, 09x) hoặc dạng +84/84
const VN_MOBILE_10_RE = /^0[35789]\d{8}$/;

// Chuỗi số dài có thể ngăn cách bởi khoảng trắng hoặc dấu gạch ngang (9..19 chữ số)
const DIGIT_SEQ_RE = /(?<!\d)(?:\d[\s-]?){9,19}(?!\d)/g;

// Mẫu tên học sinh kèm điểm số (vd: "Nguyễn Văn A - 8.5 điểm", "em Trần Minh B: 9,5đ", "HS Lê C được 7 điểm")
const STUDENT_SCORE_RE =
  /((?:em|bạn|học sinh|hs)\s+)?([A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯĂẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ][a-zàáâãèéêìíòóôõùúăđĩũơưăạảấầẩẫậắằẳẵặẹẻẽềềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵýỷỹ]+(?:\s+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯĂẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴÝỶỸ][a-zàáâãèéêìíòóôõùúăđĩũơưăạảấầẩẫậắằẳẵặẹẻẽềềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵýỷỹ]*){1,3})\s*(?:[:\-–]|được|đạt)?\s*(?:10(?:[.,]0)?|[0-9](?:[.,][0-9]{1,2})?)\s*(?:điểm|đ)(?![\p{L}\p{N}])/giu;

/**
 * Lọc dữ liệu nhạy cảm trước khi lưu vào DB (T10):
 * - CCCD 12 chữ số
 * - Số thẻ / số tài khoản ngân hàng (9–19 chữ số, không che nhầm số điện thoại VN 10 chữ số)
 * - Cặp tên học sinh + điểm số
 */
export function sanitizeSensitiveText(input: string): SanitizeResult {
  const categories = new Set<SensitiveCategory>();

  let result = input.replace(STUDENT_SCORE_RE, () => {
    categories.add("student_score");
    return "[ĐÃ CHE TÊN & ĐIỂM]";
  });

  result = result.replace(DIGIT_SEQ_RE, (match) => {
    const trimmed = match.trim();
    const digitsOnly = trimmed.replace(/[\s-]/g, "");

    // Không che nhầm số điện thoại di động VN 10 số (vd 0901 315 275 hoặc 0912345678)
    if (VN_MOBILE_10_RE.test(digitsOnly)) {
      return match;
    }

    if (digitsOnly.length === 12) {
      categories.add("cccd");
      return match.replace(trimmed, "[ĐÃ CHE CCCD]");
    }

    if (digitsOnly.length >= 9 && digitsOnly.length <= 19) {
      categories.add("bank_or_card");
      return match.replace(trimmed, "[ĐÃ CHE SỐ TÀI KHOẢN/THẺ]");
    }

    return match;
  });

  return {
    sanitized: result,
    redacted: categories.size > 0,
    categories: Array.from(categories),
  };
}
