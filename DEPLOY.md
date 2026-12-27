# Hướng dẫn Deploy BeeE miễn phí (Hướng 3B: Vercel + Supabase)

Cấu hình này giữ nguyên **SQLite cục bộ** khi dev trên máy bạn (`npm run dev`, `npm test`), và tự động chuyển sang **PostgreSQL + Supabase Storage** khi deploy lên **Vercel**.

---

## Bước 1: Đẩy code lên GitHub
1. Tạo 1 repository mới (Private cũng được) trên [github.com](https://github.com/new), ví dụ `beee-edu-assign`.
2. Trên máy bạn (trong thư mục `E:\edu-assign`):
   ```powershell
   git remote add origin https://github.com/<ten-user>/beee-edu-assign.git
   git push -u origin main
   ```

---

## Bước 2: Tạo Database & Storage miễn phí trên Supabase
1. Đăng ký/đăng nhập [supabase.com](https://supabase.com) → **New project**.
2. Lấy **2 chuỗi kết nối PostgreSQL** trong **Connect → ORM (Prisma)**:
   - `DATABASE_URL` (Transaction pooler, cổng `6543`, có `?pgbouncer=true`)
   - `DIRECT_URL` (Direct / Session pooler, cổng `5432`)
3. Tạo **Storage Bucket**:
   - Vào **Storage → New bucket**.
   - Đặt tên: `beee-uploads`, **TẮT** mục *Public bucket* (giữ **Private** để học sinh không tải lậu file không có quyền).
4. Lấy **API keys** trong **Project Settings → API**:
   - `SUPABASE_URL` (Project URL)
   - `SUPABASE_SERVICE_ROLE_KEY` (`service_role` secret key — chỉ đặt trên server Vercel, không lộ ra frontend)

---

## Bước 3: Đẩy bảng (schema) lên PostgreSQL (chạy 1 lần từ máy bạn)
Tạo tạm biến môi trường trong PowerShell và push schema:
```powershell
$env:DATABASE_URL="postgresql://..."
$env:DIRECT_URL="postgresql://..."
npm run db:push:pg
```
Tạo 6 chuyên mục + tài khoản giáo viên ban đầu (nếu muốn seed dữ liệu mẫu, **không** dùng mật khẩu `123456` trên production):
- Hoặc mở Supabase **SQL Editor** và chèn 6 chuyên mục + tài khoản giáo viên đã băm mật khẩu bcrypt.

---

## Bước 4: Deploy lên Vercel
1. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub → **Add New → Project** → chọn repo `beee-edu-assign`.
2. Vercel sẽ tự nhận file `vercel.json` (`buildCommand`: `npm run build:vercel`).
3. Vào **Environment Variables** và thêm các biến:
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `JWT_SECRET` (tạo chuỗi ngẫu nhiên dài: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_STORAGE_BUCKET` = `beee-uploads`
4. Nhấn **Deploy**. Xong! Bạn sẽ nhận được link `https://<ten-project>.vercel.app` chạy 24/7 có HTTPS.

---

## Lưu ý bảo mật
- **Không** commit file `.env` lên GitHub.
- `SUPABASE_SERVICE_ROLE_KEY` chỉ lưu trong Vercel Environment Variables.
- Đổi mật khẩu tài khoản giáo viên ngay sau lần đăng nhập đầu tiên.
- Định kỳ vào Supabase bật backup hoặc export database khi có nhiều dữ liệu thật.
