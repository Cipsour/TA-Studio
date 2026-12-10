# 05 · Bàn giao sang phiên Claude Code

## Lời nhắn dán vào phiên mới

Mở Claude Code trong repo `ta-studio` (có Superpowers + skill `ta-chuan-code`), rồi dán:

```
Dự án TA Studio – xưởng làm app theo ý tưởng (studio.tuananhtinhoc.info.vn).
Thiết kế và spec đã chốt, chưa có code.

Đọc theo thứ tự: CLAUDE.md → docs/00-quyet-dinh.md → docs/01-spec.md →
docs/03-du-lieu-va-api.md → docs/04-ke-hoach-task.md.
Schema DB đã có: apps/api/prisma/schema.prisma (đừng đổi cấu trúc khi chưa hỏi).

Phiên này làm task T01–T05 trong docs/04-ke-hoach-task.md.
Cách làm:
1. Nêu kế hoạch ngắn cho từng task trước khi code.
2. Mỗi task: viết test trước với logic thuần (shared), code, chạy
   `pnpm -r typecheck && pnpm -r test`, kiểm từng tiêu chí "Xong khi", commit "T0x: ...".
3. Máy của tôi là Windows + PowerShell 5.1, chỉ có pnpm (không có npm): script phải chạy được trên đó.
4. Hết phiên: liệt kê task xong, tiêu chí nào chưa đạt, và việc cho phiên sau.
Không deploy, không gửi email thật, không đổi giá/chính sách.
```

## Thứ tự 5 phiên code

| Phiên | Task | Giờ | Kết quả cần thấy |
|---|---|---|---|
| 1 | T01–T05 | 7,5 | Monorepo chạy, hàm giá + trạng thái có test, DB có 15 bảng, web trống đúng token thiết kế |
| 2 | T06–T09 | 8 | Landing xem được trên điện thoại; chat API trả lời bằng Haiku; phân tích AI ra giá ước |
| 3 | T10–T14 | 9 | Chat dùng được từ đầu đến cuối, có lọc nhạy cảm, có trần chi phí |
| 4 | T15–T19 | 8 | Email xác nhận chạy thật (môi trường dev); admin đăng nhập, xem danh sách |
| 5 | T20–T22 | 5 | Admin xử lý yêu cầu; deploy lên VPS; luồng chính có E2E |

## Việc thầy cần chuẩn bị trước phiên 2

- `ANTHROPIC_API_KEY` và giá token Haiku hiện hành (điền vào `.env`, không dán vào chat).
- Tài khoản Resend (hoặc SMTP) + xác minh domain `tuananhtinhoc.info.vn` (SPF, DKIM).
- Cloudflare Turnstile site key/secret.
- Số liệu thật + ảnh chụp LMS cho showcase.
- Chốt 2 điểm còn mở: hệ số 50% gói Công cụ nhỏ, màu và logo.

## Đường dẫn liên quan

- Spec gốc (Claude Doc): *TA Studio – Spec MVP v1*
- Wireframe (Claude Design): *TA Studio – Website MVP*
- Showcase: `https://tuananhtinhoc.info.vn/lms`
