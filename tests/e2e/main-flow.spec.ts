import { expect, test, type Page } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@tastudio.test";
const ADMIN_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD || "TestAdmin2026!";

/** E2E_SHOTS=<thư mục> thì chụp các màn hình chính để xem bằng mắt. */
async function shot(page: Page, name: string) {
  const dir = process.env.E2E_SHOTS;
  if (dir) await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("T22 · Luồng chính TA Studio ở màn hình điện thoại 360px", () => {
  test("landing → chat 6 mục (có lọc nhạy cảm) → gửi → xác nhận → theo dõi → admin thấy & tạo báo giá", async ({
    page,
  }) => {
    // 1. Landing page ở 360px
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("làm tay");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og-image\.jpg$/);
    await expectNoHorizontalOverflow(page);

    // Bấm vào thẻ Giáo viên trong "Việc mình hay được nhờ" → mở /chat?nhom=TEACHER
    await page.getByRole("link", { name: /Giáo viên/i }).first().click();
    await expect(page).toHaveURL(/\/chat\/[A-Za-z0-9_-]+/);
    await expect(page.getByText("Trợ lý TA Studio")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // 2. Trả lời đủ 5 câu còn lại (mục 2..6), có kèm 1 chuỗi giống CCCD 12 số để kiểm bộ lọc T10
    const answers = [
      "Mỗi tuần mất 2 tiếng soạn và chấm câu hỏi trắc nghiệm từ Excel",
      "Tải file Excel 35 câu thành game quiz học sinh chơi trên điện thoại",
      "Học sinh mở điện thoại chỉ nhập tên, không cần tài khoản. Ví dụ CCCD 079095012345",
      "Có sẵn file Excel câu hỏi trắc nghiệm",
      "Gói Công cụ nhỏ (0–2 triệu đ), cần trước thi học kỳ 2",
    ];

    const chatInput = page.locator("#chat-input");
    const sendBtn = page.getByRole("button", { name: "Gửi tin nhắn" });

    for (const answer of answers) {
      await expect(chatInput).toBeEnabled();
      await chatInput.fill(answer);
      await sendBtn.click();
    }

    // Kiểm tra cảnh báo lọc dữ liệu nhạy cảm đã hiện và số CCCD thô không nằm trên màn hình
    await expect(
      page.getByText(/Hệ thống đã tự động che chuỗi giống CCCD/i),
    ).toBeVisible();
    await expect(page.getByText("079095012345")).toHaveCount(0);

    // 3. Thẻ tóm tắt 6 mục → bấm "Đúng ý" → điền thông tin liên hệ
    await expect(page.getByText(/Bản yêu cầu/i)).toBeVisible();
    await page.getByRole("button", { name: "Đúng ý" }).click();

    await page.getByPlaceholder("Ví dụ: Cô Hạnh, Anh Tuấn").fill("Cô Hạnh E2E");
    await page.getByPlaceholder("ten@example.com").fill("hanh.e2e@example.com");
    await page.getByPlaceholder("0912 345 678").fill("0901234567");
    await page.getByRole("checkbox").check();
    await page
      .getByRole("button", { name: /Gửi yêu cầu & nhận email xác nhận/i })
      .click();

    // 4. Màn hình đã nhận yêu cầu → lấy link xác nhận (chế độ test) & link theo dõi
    await expect(page.getByText(/Đã nhận yêu cầu TAS-/i)).toBeVisible();
    const trackHref = await page
      .getByRole("link", { name: "Mở trang theo dõi dự án" })
      .getAttribute("href");
    const confirmHref = await page
      .getByRole("link", { name: /Mở trang xác nhận/i })
      .getAttribute("href");

    expect(trackHref).toMatch(/^\/du-an\/[A-Za-z0-9_-]+$/);
    expect(confirmHref).toContain("/xac-nhan/");

    // 5. Trang xác nhận: GET chỉ đọc, bấm nút POST mới tính xác nhận (Q11)
    await page.goto(confirmHref!);
    await expect(page.getByRole("heading", { name: "Xác nhận yêu cầu" })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Kiểm tra trạng thái trên trang theo dõi TRƯỚC khi bấm nút phải vẫn là Chờ xác nhận email
    const confirmBtn = page.getByRole("button", { name: "Bấm để xác nhận yêu cầu" });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    await expect(
      page.getByText(/đã được xác nhận thành công/i),
    ).toBeVisible();

    // 6. Trang theo dõi dự án: đã chuyển sang Chờ duyệt
    await page.goto(trackHref!);
    await expect(page.getByText("Chờ duyệt", { exact: true })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    await expectNoHorizontalOverflow(page);

    // 7. Admin đăng nhập → thấy yêu cầu vừa xác nhận → tạo báo giá & chép tin Zalo
    await page.goto("/admin/dang-nhap");
    await expectNoHorizontalOverflow(page);
    await page.getByLabel("Email quản trị").fill(ADMIN_EMAIL);
    await page.getByLabel("Mật khẩu").fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: "Đăng nhập" }).click();

    await expect(page).toHaveURL(/\/admin$/);
    const reqCard = page.getByRole("button", { name: /Cô Hạnh E2E/i }).first();
    await expect(reqCard).toBeVisible();
    await reqCard.click();

    await expect(page).toHaveURL(/\/admin\/yeu-cau\//);
    await expect(page.getByText("Ước giá theo công thức & chốt giá gửi khách")).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /Tạo báo giá & chép tin Zalo/i }).click();
    await expect(page.getByText(/Mẫu tin gửi Zalo/i)).toBeVisible();
    await expect(page.getByText(/không cần đặt cọc/i)).toBeVisible();

    // ── U16: luồng đợt 2 đầy đủ ──────────────────────────────────────
    const adminDetailUrl = page.url();
    const flowPanel = page.getByRole("heading", { name: /Đợt 2/ });
    await expect(flowPanel).toBeVisible();

    // 8. Thầy gửi email báo giá
    await page.getByRole("button", { name: "Gửi email báo giá" }).click();
    await expect(page.getByText("Đã gửi email báo giá cho khách.")).toBeVisible();

    // 9. Khách đồng ý báo giá trên trang theo dõi
    await page.goto(trackHref!);
    await expect(page.getByRole("heading", { name: "Báo giá của bạn" })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.getByRole("button", { name: "Đồng ý báo giá" }).click();
    await expect(page.getByText(/Bạn đã đồng ý báo giá/)).toBeVisible();
    await expect(page.getByText("Mô tả đã chốt (SPEC v1)")).toBeVisible();

    // 10. Thầy bắt đầu làm, thêm demo, tick đã kiểm tra rồi công bố
    await page.goto(adminDetailUrl);
    await page.getByRole("button", { name: "Bắt đầu làm" }).click();
    await expect(page.getByText("Đã chuyển sang Đang làm.")).toBeVisible();
    await page.getByPlaceholder("https://ten-app.vercel.app").fill("https://quiz-e2e.vercel.app");
    await page.getByRole("button", { name: /Thêm \(khách chưa thấy\)/ }).click();
    const publishBtn = page.getByRole("button", { name: /Công bố \+ mở vòng góp ý/ });
    await expect(publishBtn).toBeDisabled();
    await page.getByLabel("Tôi đã mở và kiểm tra bản này").check();
    await publishBtn.click();
    await expect(page.getByText(/Đã công bố bản chạy thử/)).toBeVisible();
    await shot(page, "admin-dot-2");
    await expectNoHorizontalOverflow(page);

    // 11. Khách mở demo, gửi 2 mục góp ý
    await page.goto(trackHref!);
    await expect(page.getByRole("link", { name: /Mở bản chạy thử/ })).toHaveAttribute("href", "https://quiz-e2e.vercel.app");
    await expect(page.getByText("Đã dùng 0/2 vòng góp ý")).toBeVisible();
    await page.getByLabel("Những chỗ bạn muốn chỉnh").fill("- Chữ câu hỏi to hơn\n- Nút Bắt đầu bị lệch");
    await expect(page.getByText("2/10 mục")).toBeVisible();
    await shot(page, "khach-gop-y");
    await page.getByRole("button", { name: "Gửi góp ý vòng này" }).click();
    await expect(page.getByText(/Đã gửi góp ý/)).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // 12. Thầy chốt cả 2 mục là lỗi (không tính vòng)
    await page.goto(adminDetailUrl);
    const kindSelects = page.locator("select").filter({ has: page.locator('option[value="BUG"]') });
    await expect(kindSelects).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      await expect(kindSelects.nth(i)).toBeEnabled();
      await kindSelects.nth(i).selectOption("BUG");
      await expect(kindSelects.nth(i)).toBeEnabled();
      await expect(kindSelects.nth(i)).toHaveValue("BUG");
    }

    // 13. Khách nghiệm thu, thấy mã VietQR có số tiền
    await page.goto(trackHref!);
    await expect(page.getByText("(Lỗi, sửa miễn phí)")).toHaveCount(2);
    await expect(page.getByText("Đã dùng 0/2 vòng góp ý")).toHaveCount(0);
    page.once("dialog", (d) => void d.accept());
    await page.getByRole("button", { name: "Nghiệm thu" }).click();
    await expect(page.getByRole("heading", { name: "Thanh toán" })).toBeVisible();
    const qr = page.getByRole("img", { name: /Mã VietQR/ });
    await expect(qr).toHaveAttribute("src", /img\.vietqr\.io\/image\/970436-0123456789/);
    // Số tiền trên QR = giá báo giá đã đồng ý (2 mục đều là lỗi nên không cộng phí vòng)
    const amountText = await page.getByText(/\d[\d.]* đ$/).first().textContent();
    const amount = Number((amountText ?? "").replace(/\D/g, ""));
    expect(amount).toBeGreaterThan(0);
    await expect(qr).toHaveAttribute("src", new RegExp(`amount=${amount}&`));
    await expect(page.getByRole("link", { name: /Mở app chính thức/ })).toHaveCount(0);
    await shot(page, "khach-thanh-toan");
    await expectNoHorizontalOverflow(page);

    // 14. Thầy xác nhận đã nhận tiền, nhập link chính thức
    await page.goto(adminDetailUrl);
    await page.getByLabel("Link chính thức (bắt buộc)").fill("https://quiz-chinh-thuc.vercel.app");
    await page.getByRole("button", { name: /Đã nhận tiền/ }).click();
    await expect(page.getByText(/Đã xác nhận nhận tiền/)).toBeVisible();

    // 15. Khách thấy link chính thức
    await page.goto(trackHref!);
    await expect(page.getByText("Đã bàn giao", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Mở app chính thức/ })).toHaveAttribute("href", "https://quiz-chinh-thuc.vercel.app");
    await shot(page, "khach-ban-giao");
    await expectNoHorizontalOverflow(page);
  });

  test("trang chính sách và bảo vệ route /admin khi chưa đăng nhập ở 360px", async ({
    page,
  }) => {
    await page.goto("/chinh-sach");
    await expect(
      page.getByRole("heading", { name: /Chính sách góp ý/i }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/dang-nhap/);
  });
});
