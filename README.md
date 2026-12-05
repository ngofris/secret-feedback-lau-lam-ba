# Secret Feedback – Lầu Lâm Ba

Website feedback cá nhân cho 30–50 thành viên. Trang thành viên nhập mã 6 chữ số; trang Host đăng nhập, quản lý feedback và theo dõi lượt xem.

## Cấu trúc
- `index.html`: trang thành viên
- `host.html`: trang quản trị Host
- `assets/config.js`: Supabase Project URL và Publishable key
- `supabase/schema.sql`: database, RLS, quyền Host
- `supabase/functions/lookup-feedback/index.ts`: xác thực mã phía máy chủ và ghi nhận lượt xem

## Cài đặt
1. Tạo Supabase project tại https://supabase.com/dashboard.
2. Chạy toàn bộ `supabase/schema.sql` trong SQL Editor.
3. Tạo Host user trong Authentication > Users; chép UUID và chạy `insert into public.host_admins(user_id) values ('UUID');`.
4. Điền Project URL và Publishable key vào `assets/config.js`. Không bao giờ đưa Secret/Service Role key vào frontend.
5. Deploy Edge Function theo README trong thư mục `supabase` (xem hướng dẫn Supabase CLI: https://supabase.com/docs/guides/cli).
6. Bật GitHub Pages ở Settings > Pages, branch `main`, folder `/ (root)`.

## Bảo mật
Repository này Public vì GitHub Pages Free yêu cầu public repository. Chỉ mã nguồn được lưu ở đây. Không commit feedback thật, danh sách mã, dữ liệu cá nhân hay Supabase secret key. Bảng dữ liệu không cấp quyền cho `anon`; Edge Function mới được phép tra cứu bằng server secret. Mã 6 chữ số cần gửi riêng và kiểm thử giới hạn dò mã trước khi phát hành.
