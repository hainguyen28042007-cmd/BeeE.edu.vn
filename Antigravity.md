# Antigravity.md — Kế hoạch & Quy chuẩn Xây dựng Website Giao Bài Tập (EduAssign)

## 1. Mục tiêu dự án
Xây dựng ứng dụng web full-stack **EduAssign** giúp giáo viên tạo lớp học, giao bài tập, theo dõi tiến độ và chấm điểm; đồng thời giúp học sinh tham gia lớp học, làm bài, nộp bài trực tuyến và xem nhận xét/điểm số.

---

## 2. Tech Stack
- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database**: SQLite kết hợp Prisma ORM (dễ cài đặt, chạy cục bộ không cần dịch vụ DB ngoài)
- **Authentication**: Session cookie với JWT (`jose`) + mã hóa mật khẩu (`bcryptjs`)
- **Validation**: `zod`
- **Icons**: `lucide-react`

---

## 3. Quy tắc dành cho Agent (Agent Rules)
1. **Bám sát kế hoạch**: Thực hiện lần lượt theo từng Phase bên dưới; sau khi hoàn thành mỗi mục, cập nhật trạng thái `[x]` trong file `Antigravity.md` này.
2. **Bảo mật & Phân quyền**:
   - Mọi API route (trừ `/api/auth/login`, `/api/auth/register`) phải xác thực session người dùng.
   - Kiểm tra chặt chẽ vai trò (`TEACHER` / `STUDENT`) và quyền sở hữu dữ liệu (ví dụ: giáo viên chỉ chấm bài trong lớp mình tạo; học sinh chỉ nộp bài trong lớp mình đã tham gia).
   - Không lưu mật khẩu dạng plain-text; không trả về `passwordHash` trong API response.
3. **Chất lượng code**:
   - Tách biệt logic validation (`zod`), database queries (`lib/db.ts` / services), và UI components.
   - Sử dụng TypeScript strict, không dùng `any` bừa bãi.
   - Xử lý lỗi rõ ràng với HTTP status code chuẩn (`400`, `401`, `403`, `404`, `500`) và thông báo thân thiện cho người dùng (tiếng Việt).
4. **UI/UX**:
   - Giao diện sạch sẽ, hiện đại, responsive (desktop & mobile), hỗ trợ trạng thái loading, empty state và thông báo lỗi/thành công.
   - Ngôn ngữ giao diện chính: Tiếng Việt.
5. **Kiểm thử bắt buộc**:
   - Trước khi kết thúc, phải chạy `npm run build` (hoặc typecheck + lint) và kiểm tra thực tế các luồng API/UI chính hoạt động không lỗi.

---

## 4. Tính năng cốt lõi theo Vai trò

### 4.1. Chung (Authentication)
- Đăng ký tài khoản (chọn vai trò: Giáo viên hoặc Học sinh).
- Đăng nhập / Đăng xuất.
- Tự động điều hướng về Dashboard tương ứng theo vai trò.

### 4.2. Giáo viên (`TEACHER`)
- **Quản lý lớp học**: Tạo lớp mới, sinh mã tham gia lớp (`code` 6 ký tự duy nhất), xem danh sách học sinh trong lớp.
- **Giao bài tập**: Tạo, chỉnh sửa, xóa bài tập với các thông tin:
  - Tiêu đề, mô tả/đề bài chi tiết
  - Hạn nộp (`dueDate`)
  - Điểm tối đa (`maxScore`, mặc định 10 hoặc 100)
  - Loại bài: Tự luận / Nộp tệp đính kèm (`ESSAY` / `FILE`) hoặc Trắc nghiệm (`QUIZ` - nếu mở rộng)
- **Theo dõi & Chấm bài**:
  - Xem danh sách học sinh đã nộp, nộp muộn, hoặc chưa nộp.
  - Xem nội dung bài làm / tải file đính kèm của học sinh.
  - Nhập điểm (`score`) và nhận xét (`feedback`), lưu trạng thái `GRADED`.

### 4.3. Học sinh (`STUDENT`)
- **Tham gia lớp học**: Nhập mã lớp để tham gia lớp học.
- **Xem danh sách bài tập**: Xem tất cả bài tập theo lớp, lọc theo trạng thái (Chưa nộp, Đã nộp, Quá hạn, Đã chấm điểm).
- **Làm & Nộp bài**:
  - Nhập nội dung bài làm trực tiếp và/hoặc đính kèm file (PDF, DOCX, ảnh, ZIP...).
  - Cho phép nộp lại nếu chưa quá hạn (hoặc đánh dấu nộp muộn theo quy định).
- **Xem kết quả**: Xem điểm số và nhận xét từ giáo viên sau khi được chấm.

---

## 5. Thiết kế Database (Prisma + SQLite)
- `User`: `id`, `name`, `email` (unique), `passwordHash`, `role` (`TEACHER` | `STUDENT`), `createdAt`
- `Classroom`: `id`, `name`, `description`, `code` (unique), `teacherId`, `createdAt`
- `Enrollment`: `id`, `classroomId`, `studentId`, `joinedAt` (unique `[classroomId, studentId]`)
- `Assignment`: `id`, `classroomId`, `title`, `description`, `dueDate`, `maxScore`, `createdAt`, `updatedAt`
- `Submission`: `id`, `assignmentId`, `studentId`, `content`, `fileUrl`, `fileName`, `status` (`SUBMITTED` | `GRADED`), `score`, `feedback`, `submittedAt`, `gradedAt` (unique `[assignmentId, studentId]`)

---

## 6. Cấu trúc thư mục dự kiến
```text
edu-assign/
├── Antigravity.md
├── package.json
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── public/
│   └── uploads/              # Lưu file học sinh nộp (local dev)
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/         # login, register, logout, me
    │   │   ├── classrooms/   # CRUD lớp học, join lớp
    │   │   ├── assignments/  # CRUD bài tập
    │   │   ├── submissions/  # Nộp bài, chấm điểm
    │   │   └── upload/       # Upload file đính kèm
    │   ├── login/
    │   ├── register/
    │   ├── teacher/          # Dashboard & quản lý của giáo viên
    │   ├── student/          # Dashboard & làm bài của học sinh
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/           # UI components dùng chung
    └── lib/
        ├── auth.ts           # JWT session & password helpers
        ├── prisma.ts         # Prisma client singleton
        └── validators.ts     # Zod schemas
```

---

## 7. Kế hoạch thực hiện (Execution Plan)

### Phase 1: Khởi tạo dự án & Cấu hình môi trường
- [ ] Khởi tạo dự án Next.js (TypeScript, Tailwind CSS, App Router, `src/` directory).
- [ ] Cài đặt dependencies: `prisma`, `@prisma/client`, `bcryptjs`, `jose`, `zod`, `lucide-react` (và `@types/bcryptjs`).
- [ ] Cấu hình `.env` (`DATABASE_URL`, `JWT_SECRET`).

### Phase 2: Database & Seed Data
- [ ] Viết `prisma/schema.prisma` theo thiết kế ở Mục 5.
- [ ] Chạy `npx prisma db push` (hoặc `migrate dev`) để tạo SQLite database.
- [ ] Viết `prisma/seed.ts` tạo dữ liệu mẫu:
  - 1 tài khoản Giáo viên (`teacher@eduassign.local` / `123456`)
  - 2 tài khoản Học sinh (`student1@eduassign.local`, `student2@eduassign.local` / `123456`)
  - 1 lớp học mẫu + 2 bài tập mẫu + 1 bài nộp mẫu.

### Phase 3: Authentication & Middleware
- [ ] Xây dựng `src/lib/auth.ts` (hash/verify password, sign/verify JWT cookie, `getCurrentUser()`).
- [ ] Tạo API `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- [ ] Tạo `src/middleware.ts` bảo vệ các route `/teacher/*` và `/student/*` theo role.
- [ ] Xây dựng trang `/login` và `/register`.

### Phase 4: Backend API Routes
- [ ] API Lớp học: `GET/POST /api/classrooms`, `GET /api/classrooms/[id]`, `POST /api/classrooms/join`.
- [ ] API Bài tập: `GET/POST /api/assignments`, `GET/PATCH/DELETE /api/assignments/[id]`.
- [ ] API Upload file: `POST /api/upload` (kiểm tra dung lượng & định dạng an toàn).
- [ ] API Nộp bài & Chấm điểm: `POST /api/submissions`, `PATCH /api/submissions/[id]/grade`.

### Phase 5: Frontend UI/UX
- [ ] Trang chủ `/` (giới thiệu ngắn gọn + điều hướng nhanh đến Đăng nhập / Dashboard).
- [ ] Navbar & Layout chung (hiển thị tên người dùng, vai trò, nút đăng xuất).
- [ ] **Giao diện Giáo viên (`/teacher`)**:
  - Danh sách lớp học + modal tạo lớp + copy mã lớp.
  - Chi tiết lớp: danh sách bài tập, danh sách học sinh, form tạo/sửa bài tập.
  - Chi tiết bài tập: bảng danh sách bài nộp của học sinh + modal/form chấm điểm & nhận xét.
- [ ] **Giao diện Học sinh (`/student`)**:
  - Danh sách lớp đã tham gia + form nhập mã lớp.
  - Danh sách bài tập với badge trạng thái (Chưa nộp, Đã nộp, Nộp muộn, Đã chấm).
  - Trang chi tiết bài tập: xem đề bài, làm bài/upload file, nộp bài, xem điểm & nhận xét.

### Phase 6: Kiểm thử & Bàn giao
- [ ] Chạy `npm run build` và `npm run lint` để đảm bảo không có lỗi TypeScript/Next.js.
- [ ] Khởi động server và kiểm tra các luồng chính: Đăng nhập Giáo viên -> Tạo lớp/Bài tập -> Đăng nhập Học sinh -> Tham gia lớp & Nộp bài -> Giáo viên chấm điểm -> Học sinh xem điểm.
- [ ] Cập nhật toàn bộ checklist trong `Antigravity.md` và hướng dẫn người dùng cách chạy.
