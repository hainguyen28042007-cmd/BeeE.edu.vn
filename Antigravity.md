# Antigravity.md — Kế hoạch & Quy chuẩn Xây dựng Website Giao Bài Tập (EduAssign)

## 1. Mục tiêu dự án
Xây dựng ứng dụng web full-stack **EduAssign** phục vụ giảng dạy và giao bài tập cho học sinh theo 6 chuyên mục chính:
1. **SAT**
2. **IELTS**
3. **Tiếng Anh cơ bản**
4. **Tiếng Anh Cambridge**
5. **Tiếng Anh HSG**
6. **Từ vựng chung** *(mục dùng chung cho toàn bộ học sinh)*

### Cơ chế phân quyền & truy cập cốt lõi
- **Tài khoản học sinh được Giáo viên/Admin cấp sẵn**: Giáo viên tạo tài khoản học sinh và chỉ định học sinh đó được học/làm bài ở một hoặc nhiều môn trong 5 môn chính.
- **Truy cập có chọn lọc (Subject-based Access Control)**:
  - Học sinh sau khi đăng nhập có thể nhìn thấy và truy cập vào giao diện của tất cả 6 mục.
  - **Với 5 môn chính (SAT, IELTS, Tiếng Anh cơ bản, Tiếng Anh Cambridge, Tiếng Anh HSG)**:
    - Nếu học sinh **được phân công** vào môn đó: được xem toàn bộ **Tài liệu học tập** và **làm/nộp Bài tập** của môn đó.
    - Nếu học sinh **chưa được phân công** vào môn đó: vẫn vào được trang giới thiệu của mục, nhưng **bị khóa quyền xem tài liệu và không được xem/làm bài tập** (hiển thị trạng thái chưa được cấp quyền; API backend bắt buộc chặn `403 Forbidden`).
  - **Với mục Từ vựng chung**:
    - **Mọi học sinh** (dù được phân công ở bất kỳ môn nào) đều có quyền truy cập, xem tài liệu từ vựng và làm bài tập từ vựng chung.

---

## 2. Tech Stack
- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database**: SQLite kết hợp Prisma ORM
- **Authentication**: Session cookie với JWT (`jose`) + mã hóa mật khẩu (`bcryptjs`)
- **Validation**: `zod`
- **Icons**: `lucide-react`

---

## 3. Quy tắc dành cho Agent (Agent Rules)
1. **Bám sát kế hoạch**: Thực hiện lần lượt theo từng Phase bên dưới; sau khi hoàn thành mỗi mục, cập nhật trạng thái `[x]` trong file `Antigravity.md` này.
2. **Bảo mật & Phân quyền nghiêm ngặt**:
   - Mọi API route (trừ `/api/auth/login`) phải xác thực session người dùng.
   - Không mở đăng ký tự do cho học sinh nếu không có quyền Teacher/Admin (học sinh dùng tài khoản do giáo viên cấp; giáo viên có giao diện tạo tài khoản học sinh và gán môn học).
   - **Kiểm tra quyền ở cả Backend & Frontend**: Học sinh không được phân công vào môn `X` (và `X` không phải `Từ vựng chung`) tuyệt đối không thể gọi API lấy danh sách tài liệu, chi tiết bài tập, hay nộp bài của môn `X`.
   - Không lưu mật khẩu plain-text; không trả về `passwordHash` trong API response.
3. **Chất lượng code**:
   - Tách biệt logic validation (`zod`), kiểm tra phân quyền (`lib/permissions.ts`), database queries (`lib/prisma.ts`), và UI components.
   - Sử dụng TypeScript strict, không dùng `any` bừa bãi.
   - Xử lý lỗi rõ ràng với HTTP status code chuẩn (`400`, `401`, `403`, `404`, `500`) và thông báo tiếng Việt thân thiện.
4. **UI/UX**:
   - Giao diện sạch sẽ, hiện đại, responsive (desktop & mobile), hiển thị rõ trạng thái **Đã mở khóa** / **Chưa được phân công (Khóa)** trên từng môn học.
   - Ngôn ngữ giao diện chính: Tiếng Việt.
5. **Kiểm thử bắt buộc**:
   - Trước khi kết thúc, phải chạy `npm run build` và kiểm tra thực tế các luồng: Giáo viên cấp tài khoản & phân công môn -> Học sinh vào môn được phân công (xem tài liệu & nộp bài được) -> Học sinh vào môn không được phân công (bị chặn xem tài liệu & bài tập) -> Học sinh vào Từ vựng chung (xem & làm bài bình thường) -> Giáo viên chấm điểm.

---

## 4. Tính năng cốt lõi theo Vai trò

### 4.1. Chung (Authentication)
- Đăng nhập bằng email/username và mật khẩu (tài khoản do giáo viên cấp hoặc tài khoản seed).
- Đăng xuất, đổi mật khẩu (tùy chọn).
- Tự động điều hướng về Dashboard tương ứng (`TEACHER` -> `/teacher`, `STUDENT` -> `/student`).

### 4.2. Giáo viên (`TEACHER`)
- **Quản lý Học sinh & Phân công môn**:
  - Tạo tài khoản học sinh mới (họ tên, email/mã đăng nhập, mật khẩu ban đầu).
  - Bật/tắt quyền truy cập các môn chính (`SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`) cho từng học sinh.
- **Quản lý Tài liệu học tập (Materials)**:
  - Đăng tải tài liệu (tiêu đề, mô tả/ghi chú, link hoặc file PDF/DOCX/ảnh) vào từng môn trong 6 mục (bao gồm cả **Từ vựng chung**).
- **Giao & Quản lý Bài tập (Assignments)**:
  - Tạo, sửa, xóa bài tập theo từng môn: tiêu đề, đề bài chi tiết, hạn nộp (`dueDate`), điểm tối đa (`maxScore`), file đề đính kèm (nếu có).
- **Theo dõi & Chấm bài (Submissions & Grading)**:
  - Xem danh sách bài nộp của học sinh theo từng bài tập (đã nộp, nộp muộn, chưa nộp).
  - Xem nội dung bài làm / tải file bài làm của học sinh.
  - Nhập điểm (`score`) và nhận xét (`feedback`), cập nhật trạng thái `GRADED`.

### 4.3. Học sinh (`STUDENT`)
- **Dashboard 6 chuyên mục**:
  - Hiển thị đầy đủ 6 mục: `SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, và `Từ vựng chung`.
  - Gắn nhãn rõ ràng mục nào **Đã được phân công**, mục nào **Chỉ xem giới thiệu (Chưa phân công)**, và mục **Từ vựng chung (Mở cho tất cả)**.
- **Truy cập chuyên mục**:
  - **Mục được phân công & Từ vựng chung**: Xem & tải tài liệu học tập, xem danh sách bài tập, lọc trạng thái (Chưa nộp, Đã nộp, Quá hạn, Đã chấm), làm bài trực tuyến / upload file và nộp bài, xem điểm & nhận xét.
  - **Mục chưa được phân công**: Chỉ xem được trang tổng quan/giới thiệu của môn; phần Tài liệu và Bài tập hiển thị trạng thái khóa kèm thông báo liên hệ giáo viên.

---

## 5. Thiết kế Database (Prisma + SQLite)
- `User`: `id`, `name`, `email` (unique), `passwordHash`, `role` (`TEACHER` | `STUDENT`), `createdAt`
- `Subject`: `id`, `slug` (unique: `sat`, `ielts`, `tieng-anh-co-ban`, `tieng-anh-cambridge`, `tieng-anh-hsg`, `tu-vung-chung`), `name`, `description`, `isPublic` (boolean — `true` cho `Từ vựng chung`, `false` cho 5 môn chính), `order` (int)
- `StudentSubject`: `id`, `studentId`, `subjectId`, `assignedAt` (unique `[studentId, subjectId]`) — bảng phân công môn học cho học sinh
- `Material`: `id`, `subjectId`, `title`, `description`, `content`, `fileUrl`, `fileName`, `createdById`, `createdAt`
- `Assignment`: `id`, `subjectId`, `title`, `description`, `dueDate`, `maxScore`, `fileUrl`, `fileName`, `createdById`, `createdAt`, `updatedAt`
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
│   └── uploads/              # Lưu tài liệu & bài nộp (local dev)
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/         # login, logout, me
    │   │   ├── students/     # Tạo tài khoản học sinh, gán môn học (TEACHER)
    │   │   ├── subjects/     # Lấy danh sách 6 môn & chi tiết theo quyền
    │   │   ├── materials/    # CRUD tài liệu học tập
    │   │   ├── assignments/  # CRUD bài tập
    │   │   ├── submissions/  # Nộp bài, chấm điểm
    │   │   └── upload/       # Upload file đính kèm
    │   ├── login/
    │   ├── teacher/          # Dashboard giáo viên: Học sinh, Môn học, Tài liệu, Bài tập, Chấm bài
    │   ├── student/          # Dashboard 6 mục & trang chi tiết từng môn/bài tập
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/           # UI components dùng chung
    └── lib/
        ├── auth.ts           # JWT session & password helpers
        ├── permissions.ts    # Kiểm tra quyền truy cập Subject (isPublic || StudentSubject)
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
- [ ] Chạy `npx prisma db push` để tạo SQLite database.
- [ ] Viết `prisma/seed.ts` tạo dữ liệu mẫu:
  - 6 môn học cố định: `SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, `Từ vựng chung` (`isPublic: true`).
  - 1 tài khoản Giáo viên (`teacher@eduassign.local` / `123456`).
  - 2 tài khoản Học sinh mẫu:
    - `student.ielts@eduassign.local` / `123456` (được phân công `IELTS` + `Từ vựng chung`).
    - `student.sat@eduassign.local` / `123456` (được phân công `SAT` + `Từ vựng chung`).
  - Tài liệu & bài tập mẫu cho các môn để kiểm thử phân quyền.

### Phase 3: Authentication & Middleware
- [ ] Xây dựng `src/lib/auth.ts` (hash/verify password, sign/verify JWT cookie, `getCurrentUser()`).
- [ ] Xây dựng `src/lib/permissions.ts` (`canAccessSubjectContent(user, subjectId)`).
- [ ] Tạo API `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- [ ] Tạo `src/middleware.ts` bảo vệ các route `/teacher/*` và `/student/*` theo role.
- [ ] Xây dựng trang `/login`.

### Phase 4: Backend API Routes
- [ ] API Quản lý học sinh & phân công môn (chỉ `TEACHER`): `GET/POST /api/students`, `PATCH /api/students/[id]/subjects`.
- [ ] API Môn học: `GET /api/subjects`, `GET /api/subjects/[slug]` (trả về metadata môn cho mọi học sinh, nhưng chỉ trả `materials` & `assignments` nếu học sinh được phân công hoặc môn là `isPublic`).
- [ ] API Tài liệu: `POST/DELETE /api/materials` (chỉ `TEACHER`).
- [ ] API Bài tập: `POST/PATCH/DELETE /api/assignments` (chỉ `TEACHER`), `GET /api/assignments/[id]` (kiểm tra quyền truy cập môn).
- [ ] API Upload file: `POST /api/upload` (kiểm tra dung lượng & định dạng an toàn).
- [ ] API Nộp bài & Chấm điểm: `POST /api/submissions` (kiểm tra quyền truy cập môn), `PATCH /api/submissions/[id]/grade` (chỉ `TEACHER`).

### Phase 5: Frontend UI/UX
- [ ] Trang chủ `/` (giới thiệu 6 chuyên mục + nút Đăng nhập / vào Dashboard).
- [ ] Navbar & Layout chung (hiển thị tên người dùng, vai trò, nút đăng xuất).
- [ ] **Giao diện Giáo viên (`/teacher`)**:
  - Tab/Trang **Quản lý Học sinh**: tạo tài khoản học sinh mới, tick chọn phân công 5 môn chính cho từng học sinh.
  - Tab/Trang **Quản lý 6 Môn học**: chọn môn -> quản lý Tài liệu học tập & Bài tập của môn đó.
  - Trang **Chấm bài**: xem danh sách bài nộp của học sinh theo bài tập, nhập điểm & nhận xét.
- [ ] **Giao diện Học sinh (`/student`)**:
  - Dashboard hiển thị 6 thẻ chuyên mục (`SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, `Từ vựng chung`) với trạng thái **Đã mở khóa** / **Chưa phân công** / **Truy cập chung**.
  - Trang chi tiết môn `/student/subjects/[slug]`:
    - Nếu có quyền (được phân công hoặc `Từ vựng chung`): hiển thị danh sách Tài liệu + danh sách Bài tập.
    - Nếu chưa được phân công: hiển thị giới thiệu môn + khung thông báo bị khóa (không hiển thị tài liệu & bài tập).
  - Trang làm & nộp bài `/student/assignments/[id]`: xem đề bài, nhập bài làm / upload file, nộp bài, xem điểm & nhận xét.

### Phase 6: Kiểm thử & Bàn giao
- [ ] Chạy `npm run build` và `npm run lint` để đảm bảo không có lỗi TypeScript/Next.js.
- [ ] Kiểm thử toàn bộ luồng phân quyền: Giáo viên cấp tài khoản & gán môn -> Học sinh xem được môn được gán & Từ vựng chung -> Học sinh bị chặn tài liệu/bài tập ở môn chưa gán -> Nộp bài -> Giáo viên chấm điểm.
- [ ] Cập nhật toàn bộ checklist `[x]` trong `Antigravity.md` và hướng dẫn người dùng sử dụng.
