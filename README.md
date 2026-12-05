# Secret Feedback – Lầu Lâm Ba

Website feedback cá nhân cho 30–50 thành viên. Trang thành viên nhập mã 6 chữ số; trang Host đăng nhập, quản lý feedback và theo dõi lượt xem.

## Cấu trúc
- `index.html`: trang thành viên
- `host.html`: trang quản trị Host
- `assets/config.js`: Supabase Project URL và Publishable key
- `assets/app.js`, `assets/host.js`: chức năng frontend
- `supabase/schema.sql`: database, RLS, quyền Host
- `supabase/functions/lookup-feedback/index.ts`: xác thực mã phía máy chủ và ghi nhận lượt xem

## 1. Tạo Supabase project
1. Tạo project tại https://supabase.com/dashboard.
2. Mở SQL Editor, dán toàn bộ `supabase/schema.sql` và nhấn Run.
3. Vào Project Settings > API Keys, sao chép Project URL và Publishable key.
4. Mở `assets/config.js`, thay hai giá trị mẫu. Chỉ dùng Publishable key ở frontend; tuyệt đối không dùng Secret key hoặc service_role key tại đây.

## 2. Tạo tài khoản Host
1. Vào Authentication > Users > Add user, tạo email và mật khẩu Host.
2. Sao chép UUID của user vừa tạo.
3. Trong SQL Editor chạy:
   ```sql
   insert into public.host_admins(user_id) values ('UUID-THAT');
   ```
4. Chỉ user có UUID trong `host_admins` mới được phép quản trị.

## 3. Deploy Edge Function
Cài Supabase CLI theo hướng dẫn https://supabase.com/docs/guides/cli, mở terminal tại thư mục dự án và chạy:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy lookup-feedback --no-verify-jwt
```
Function cần server-side key. Supabase cung cấp secret key cho Edge Functions trong môi trường; nếu project của bạn không có biến `SUPABASE_SECRET_KEYS` tương thích, hãy thêm secret `SUPABASE_SERVICE_ROLE_KEY` trong Edge Functions > Secrets (hoặc dùng secret key server-side được Supabase cấp) và thêm `RATE_LIMIT_SALT` là chuỗi ngẫu nhiên dài. Không commit các giá trị này vào GitHub.

## 4. Cấu hình GitHub Pages
1. Mở repository Settings > Pages.
2. Chọn Deploy from a branch.
3. Chọn branch `main`, folder `/(root)`, rồi Save.
4. Sau khi GitHub Pages hoàn tất, trang thành viên là `https://ngofris.github.io/secret-feedback-lau-lam-ba/`; trang Host là `https://ngofris.github.io/secret-feedback-lau-lam-ba/host.html`.

## 5. Sử dụng
1. Host mở `/host.html` và đăng nhập.
2. Thêm thành viên, nhập nội dung feedback rồi lưu. Hệ thống tự sinh mã 6 chữ số.
3. Host sao chép mã và gửi riêng cho đúng thành viên.
4. Thành viên mở trang chính, nhập mã để xem feedback.
5. Host theo dõi trạng thái đã xem/chưa xem và tổng lượt xem.

## Bảo mật và kiểm thử
- Repository Public vì GitHub Pages Free yêu cầu repository public. Chỉ mã nguồn được lưu ở đây.
- Không commit feedback thật, danh sách mã, dữ liệu cá nhân hoặc Supabase secret key.
- Bảng dữ liệu bật RLS; không cấp quyền đọc cho role `anon`. Edge Function mới được phép tra cứu bằng server secret.
- Function giới hạn 12 lần thử trong 15 phút theo định danh IP đã băm. Đây là biện pháp giảm dò mã, không phải bảo đảm tuyệt đối.
- Mã 6 chữ số chỉ có một triệu tổ hợp. Gửi mã qua kênh riêng và kiểm thử truy cập chéo bằng hai thành viên thử nghiệm trước khi phát hành.
- Không dùng dữ liệu thật cho đến khi kiểm tra RLS, Edge Function và Host login trên project thật.
