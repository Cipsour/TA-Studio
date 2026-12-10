# CLAUDE.md – TA Studio

Đọc trước khi code: `docs/01-spec.md`, `docs/03-du-lieu-va-api.md`, task đang làm trong `docs/04-ke-hoach-task.md`.
Quy chuẩn chung theo skill `ta-chuan-code`. Phần dưới đây là quy định riêng của repo này.

## Ngôn ngữ

- Trả lời và viết tài liệu bằng tiếng Việt, giữ thuật ngữ kỹ thuật tiếng Anh.
- Tên biến, hàm, bảng dữ liệu viết bằng tiếng Anh. Chữ hiển thị cho khách viết bằng tiếng Việt, gom vào `apps/web/src/content/`.

## Cấu trúc

```
apps/web         React 19 + Vite + Tailwind 4 (khách + admin)
apps/api         Express + Prisma (REST, job định kỳ)
packages/shared  zod schema, type dùng chung, hàm tính giá (pure, có unit test)
docs/            spec, API, kế hoạch
```

## Quy tắc code

- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. Không dùng `any`; khi bắt buộc thì dùng `unknown` rồi parse bằng zod.
- Mọi input từ request, env và phản hồi của Claude API đều validate bằng zod trong `packages/shared`.
- Tách logic khỏi UI: component chỉ hiển thị, logic nằm trong hook hoặc `lib/`. Hàm tính giá, lọc dữ liệu nhạy cảm và chuyển trạng thái là hàm pure, có test.
- Chuyển trạng thái yêu cầu chỉ đi qua `transition()` trong `packages/shared/src/status.ts`. Không ghi thẳng `status` ở chỗ khác.
- Secret chỉ lấy từ `.env`, không hardcode, không log. Giá token Claude cũng đặt trong `.env`.
- UI: mobile-first từ 360 px, chữ thân ≥ 16 px, nút cao ≥ 44 px, tương phản ≥ 4.5:1, có focus ring, mọi input có label. Người dùng gồm cả khách lớn tuổi.
- Test: Vitest cho `shared` và `api`, Playwright cho luồng chính. Chạy `pnpm -r typecheck && pnpm -r test` trước khi báo xong task.
- Commit nhỏ, mỗi task một hoặc vài commit, message dạng `T08: chat API giới hạn 10 lượt`.

## Claude KHÔNG được tự làm

- Gửi email, tin Zalo hoặc link demo cho khách thật. Thầy luôn xem trước khi khách thấy.
- Deploy production, chạy migration trên DB production, sửa Nginx/PM2 trên VPS khi chưa được hỏi.
- Đổi giá, số vòng góp ý, chính sách thanh toán hoặc nội dung pháp lý. Những mục này nằm trong `docs/00-quyet-dinh.md`, chỉ thầy được sửa.
- Thêm dependency lớn (ORM khác, UI kit, state manager) khi chưa hỏi.
- Lưu dữ liệu nhạy cảm: tên kèm điểm học sinh, số CCCD, thông tin sức khỏe, số thẻ hoặc số tài khoản ngân hàng.
- Đánh dấu task xong khi chưa kiểm hết tiêu chí "Xong khi" của task đó.

## Lệnh (sau khi xong T01)

```bash
pnpm install
pnpm dev            # web :5173, api :3001
pnpm -r typecheck
pnpm -r test
pnpm --filter api prisma migrate dev
```
