# 07 · Chuẩn bị hạ tầng và dữ liệu (phần B)

Phần này là những việc chỉ thầy làm được, vì cần tài khoản và quyền trên VPS của thầy. Mỗi mục có các bước làm, thứ cần gửi lại cho Claude, và task đang chờ mục đó.

**Quy tắc chung về secret:** API key, mật khẩu, token **không dán vào chat** và không commit lên repo. Có hai chỗ để chúng:
- Máy Windows (để dev): file `.env` ở gốc repo, chép từ `.env.example`.
- VPS: file `/srv/ta-studio/shared/.env`, quyền 600.

Thầy chỉ cần nhắn cho Claude câu "đã điền X", không gửi giá trị.

| # | Việc | Thời gian | Chờ trước task | Trạng thái |
|---|---|---|---|---|
| B1 | Claude API key + giới hạn chi tiêu | 10 phút | T08 | ☐ |
| B2 | Email gửi đi (Resend) + DNS xác minh | 20 phút (+ chờ DNS) | T16 | ☐ |
| B3 | Cloudflare Turnstile | 5 phút | T14 | ☐ |
| B4 | VPS: kiểm tra, DNS, database, sao lưu | 30 phút | T21 (DB dùng được từ T04) | ☐ |
| B5 | Số liệu + ảnh LMS cho showcase | 30 phút | T07 | ☐ |
| B6 | Chốt hệ số giá, màu, logo | 5 phút | T05, T07 | Hệ số 50% ✅ · chờ mã màu + logo TA Tech Academy |

---

## B1 · Claude API key

1. Vào **console.anthropic.com**. Tài khoản Console tách riêng với claude.ai, cần đăng ký nếu chưa có.
2. **Settings → Workspaces → Create workspace**, đặt tên `ta-studio`. Tách workspace riêng để key và chi phí của TA Studio không lẫn với việc khác.
3. Trong workspace đó, đặt **spend limit 5 USD/tháng**. Đây là chốt chặn thứ hai: kể cả khi code đếm chi phí bị lỗi, hóa đơn cũng không vượt 5 USD.
4. **Billing:** nạp tối thiểu (5 USD là đủ dùng nhiều tháng).
5. **API keys → Create key** trong workspace `ta-studio`, đặt tên `ta-studio-prod`. Tạo thêm key `ta-studio-dev` cho máy Windows.
6. Dán key vào `ANTHROPIC_API_KEY` trong `.env` của từng nơi.

Giá đã điền trong `.env.example`: **Claude Haiku 5.5** (`claude-haiku-5-5`) tốn 0,10 USD / 1 triệu token input và 0,50 USD / 1 triệu token output (với prompt ≤ 100K token, giá tháng 12/2026).
Ước tính một cuộc chat 10 lượt dùng khoảng 20.000 token input và 2.000 token output, tức khoảng 0,003 USD. Như vậy 5 USD đủ cho khoảng 1.500 cuộc chat/tháng, gấp nhiều lần đích ≥ 10 cuộc/tháng. Con số này cần đo lại trong tuần đầu chạy thật.

**Gửi lại Claude:** "B1 xong".

## B2 · Email gửi đi (Resend)

Chọn Resend vì: có API, gói miễn phí đủ cho MVP (ở mức vài nghìn email/tháng; kiểm hạn mức thực tế trên trang giá Resend), và tự kiểm SPF/DKIM giúp. SMTP riêng (Zoho, Google Workspace) **chưa được cài trong code**: production đặt `EMAIL_PROVIDER=smtp` sẽ báo lỗi khi khởi động. Muốn dùng SMTP thì cần thêm 1 task.

1. Đăng ký **resend.com**, chọn **Domains → Add domain**, nhập `tuananhtinhoc.info.vn`, region gần nhất (Singapore hoặc Tokyo nếu có).
2. Resend hiện 3–4 bản ghi DNS, thường gồm: TXT `resend._domainkey` (DKIM), MX và TXT SPF trên subdomain `send`. Thêm **đúng các bản ghi đó** ở nơi quản lý DNS của domain.
   - **Không** sửa hay xóa bản ghi SPF/MX đang có ở domain gốc. Resend dùng subdomain `send` nên không đụng vào email hiện tại.
   - Nếu domain chưa có DMARC thì thêm: TXT `_dmarc` với giá trị `v=DMARC1; p=none; rua=mailto:<email của thầy>`.
3. Bấm **Verify**. DNS có thể mất từ vài phút đến 24 giờ.
4. **API Keys → Create**, quyền "Sending access", chỉ cho domain này. Điền vào `RESEND_API_KEY`.
5. Địa chỉ gửi đã đặt sẵn: `EMAIL_FROM="TA Studio <studio@tuananhtinhoc.info.vn>"`. Điền `ADMIN_NOTIFY_EMAIL` là email thầy muốn nhận báo yêu cầu mới.

**Gửi lại Claude:** "B2 xong", kèm nơi quản lý DNS (ví dụ Cloudflare, Tenten, Mắt Bão, PA) nếu bước 3 bị kẹt.

## B3 · Cloudflare Turnstile

Turnstile miễn phí, không bắt khách bấm chọn ảnh, và domain không cần chuyển sang Cloudflare.

1. Vào **dash.cloudflare.com** (tạo tài khoản miễn phí nếu chưa có), chọn **Turnstile → Add widget**.
2. Tên: `TA Studio`. Hostname: `studio.tuananhtinhoc.info.vn` và `localhost` (để dev).
3. Widget mode: **Managed**.
4. Chép **Site key** vào `TURNSTILE_SITE_KEY`, **Secret key** vào `TURNSTILE_SECRET_KEY`.

Khi dev chưa có key thì dùng key thử của Cloudflare (luôn cho qua). T14 sẽ cấu hình sẵn phần này.

**Gửi lại Claude:** "B3 xong".

## B4 · VPS

### B4.1 Kiểm tra VPS (chỉ đọc, không sửa gì)

```bash
git clone https://github.com/Cipsour/TA-Studio.git ~/ta-studio-setup
```
```bash
sudo bash ~/ta-studio-setup/deploy/vps/00-kiem-tra.sh
```

Script in ra phiên bản OS, Node, pnpm, PM2, Nginx, PostgreSQL, Certbot; cổng 3001 còn trống không; DNS đã trỏ đúng chưa; danh sách app PM2, site Nginx và tên các database đang có. Script không in secret.
**Gửi lại Claude:** dán toàn bộ kết quả. Claude cần nó để chọn cổng và chắc chắn không đụng vào LMS.

Yêu cầu tối thiểu: Node ≥ 20.6 (PM2 dùng `--env-file`), PostgreSQL ≥ 14, Nginx, Certbot.

### B4.2 DNS cho subdomain

Ở nơi quản lý DNS, thêm bản ghi:

| Type | Name | Value | TTL |
|---|---|---|---|
| A | `studio` | IP public của VPS | Auto / 300 |

Nếu DNS nằm trên Cloudflare: để **DNS only** (mây xám) cho tới khi certbot cấp chứng chỉ xong. Sau đó mới bật proxy nếu muốn.
Kiểm tra: chạy lại `00-kiem-tra.sh`, dòng "Kết luận DNS" phải là OK.

### B4.3 Database riêng

```bash
sudo bash ~/ta-studio-setup/deploy/vps/01-tao-database.sh
```

Script làm các việc sau:
- Tạo role và database `ta_studio` trên instance PostgreSQL hiện có, với mật khẩu ngẫu nhiên 32 ký tự.
- Khóa quyền kết nối từ PUBLIC vào database này. Database của LMS không bị đụng tới.
- Ghi `DATABASE_URL` vào `/srv/ta-studio/shared/database.env` (quyền 600). Mật khẩu không in ra màn hình.
- Chạy lại nhiều lần vẫn an toàn. Muốn đổi mật khẩu thì thêm `--doi-mat-khau`.

Script này đã chạy thử trên PostgreSQL 16 (Ubuntu 24.04): tạo được DB, chạy lại lần 2 không lỗi, Prisma tạo đủ 15 bảng bằng user `ta_studio`.

### B4.4 Sao lưu hằng ngày

```bash
sudo install -m 755 ~/ta-studio-setup/deploy/vps/02-sao-luu.sh /usr/local/bin/ta-studio-backup
```
```bash
echo '15 2 * * * postgres /usr/local/bin/ta-studio-backup' | sudo tee /etc/cron.d/ta-studio-backup
```

Script chạy lúc 02:15 mỗi ngày, giữ 14 bản trong `/var/backups/ta-studio`.

### B4.5 Để dành cho T21 (chưa làm bây giờ)

Nginx (`deploy/nginx/studio.tuananhtinhoc.info.vn.conf`), certbot và PM2 (`deploy/pm2/ecosystem.config.cjs`) chỉ cài khi đã có code build được. Lúc đó Claude soạn từng lệnh, thầy xem rồi mới chạy.

## B5 · Số liệu LMS cho showcase

Điền bảng này. Số ước lượng cũng được, nhưng ghi rõ là ước lượng.

| Mục | Ví dụ | Số thật |
|---|---|---|
| Bắt đầu dùng từ | 09/2025 | |
| Số lớp đang dùng | 8 lớp | |
| Số học sinh | 320 HS | |
| Số bài/bài tập trên LMS | 120 | |
| Lượt làm bài mỗi tuần | ~500 | |
| Giờ thầy tiết kiệm mỗi tuần (chấm, tổng hợp điểm) | ~4 giờ | |
| 1 câu nhận xét của HS hoặc đồng nghiệp (bỏ tên, hoặc có đồng ý) | | |

Ảnh: 3 ảnh chụp màn hình (trang chủ LMS, một bài làm, trang thống kê), chụp trên điện thoại.
**Che hết tên và điểm học sinh** trước khi gửi, vì repo đang là public.

## B6 · Quyết định

1. Gói Công cụ nhỏ tính **50%** giá theo công thức: đồng ý, hay đổi số khác?
2. Màu và logo: giữ xanh lục đậm + vàng và phông Be Vietnam Pro, hay dùng bộ nhận diện của TA Tech Academy (gửi mã màu + file logo SVG/PNG)?

Sau khi chốt, Claude ghi vào `docs/00-quyet-dinh.md` (Q16, Q17).
