# Antigravity.md — Kế hoạch & Quy chuẩn Xây dựng Website Giao Bài Tập & Kiểm Tra (EduAssign)

## 1. Mục tiêu dự án
Xây dựng ứng dụng web full-stack **EduAssign** phục vụ giảng dạy, quản lý khóa học, giao tài liệu và tổ chức bài kiểm tra trực tuyến theo 6 chuyên mục chính:
1. **SAT**
2. **IELTS**
3. **Tiếng Anh cơ bản**
4. **Tiếng Anh Cambridge**
5. **Tiếng Anh HSG**
6. **Từ vựng chung** *(mục dùng chung cho toàn bộ học sinh)*

### Cấu trúc nội dung & Phân quyền cốt lõi
- **Phân cấp nội dung**: `Chuyên mục (Subject)` -> `Khóa học (Course)` -> `Tài liệu (Material)` & `Bài kiểm tra (Test/Quiz)`.
- **Tài khoản học sinh được Giáo viên/Admin cấp sẵn**: Giáo viên tạo tài khoản học sinh và chỉ định học sinh được phân công vào chuyên mục nào trong 5 chuyên mục chính.
- **Truy cập có chọn lọc (Subject-based Access Control)**:
  - Học sinh sau khi đăng nhập có thể truy cập giao diện của tất cả 6 chuyên mục.
  - **Với 5 chuyên mục chính (SAT, IELTS, Tiếng Anh cơ bản, Tiếng Anh Cambridge, Tiếng Anh HSG)**:
    - Nếu học sinh **được phân công**: được xem các khóa học, xem **Tài liệu**, làm **Bài kiểm tra** và xem lại kết quả/lỗi sai.
    - Nếu học sinh **chưa được phân công**: chỉ xem được trang giới thiệu chuyên mục (và tên các khóa học), **bị khóa quyền xem tài liệu và không được làm bài kiểm tra** (hiển thị trạng thái khóa; API backend trả `403 Forbidden`).
  - **Với mục Từ vựng chung**:
    - **Mọi học sinh** đều có quyền truy cập các khóa học từ vựng, xem tài liệu và làm bài kiểm tra từ vựng chung.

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
   - Học sinh dùng tài khoản do giáo viên cấp (không mở đăng ký tự do làm học sinh).
   - **Kiểm tra quyền ở cả Backend & Frontend**: Học sinh không được phân công vào chuyên mục `X` (và `X` không phải `Từ vựng chung`) tuyệt đối không thể gọi API lấy tài liệu, chi tiết bài test, hay nộp bài test của `X`.
   - **Bảo mật đáp án bài kiểm tra**: Khi học sinh đang làm bài (`GET /api/tests/[id]/start`), **không** trả về `correctAnswer` và `explanation` trong payload; chỉ trả về khi đã nộp bài xong (ở trang kết quả/xem lại lỗi sai).
   - Không lưu mật khẩu plain-text; không trả về `passwordHash` trong API response.
3. **Cơ chế Bài kiểm tra (Test Engine)**:
   - **Tính giờ làm bài (`durationMinutes`)**: Có đồng hồ đếm ngược; hết giờ hệ thống tự động nộp bài. Backend cũng kiểm tra `startedAt + durationMinutes` để chống gian lận thời gian.
   - **Lịch mở/đóng bài (`openAt`, `closeAt`)**: Chỉ cho phép bắt đầu làm bài khi thời gian hiện tại nằm trong khoảng `[openAt, closeAt]` (nếu có `closeAt`).
   - **Chống chuyển tab ra ngoài**: Theo dõi sự kiện `visibilitychange` và `blur` khi học sinh đang làm bài; hiển thị cảnh báo ngay lập tức, đếm số lần vi phạm (`tabSwitchCount`). Nếu vượt quá ngưỡng cho phép (`maxTabSwitches`, mặc định 3 lần), tự động nộp bài và ghi nhận trạng thái vi phạm.
   - **Kết quả & Xem lại lỗi sai**: Ngay sau khi nộp bài, tự động chấm điểm, lưu kết quả (`TestAttempt` + `AttemptAnswer`) vĩnh viễn và chuyển sang màn hình kết quả chi tiết: tổng điểm, số câu đúng/sai, số lần chuyển tab, đáp án đã chọn vs đáp án đúng, kèm giải thích lỗi sai (`explanation`).
4. **Chất lượng code & UI/UX**:
   - Tách biệt logic validation (`zod`), phân quyền (`lib/permissions.ts`), chấm điểm (`lib/grading.ts`), và UI components.
   - Giao diện tiếng Việt, sạch sẽ, responsive (desktop & mobile).
5. **Kiểm thử bắt buộc**:
   - Trước khi kết thúc, phải chạy `npm run build` và kiểm tra thực tế toàn bộ luồng: Giáo viên cấp tài khoản & gán môn -> Tạo khóa học & bài test có lịch mở + câu hỏi -> Học sinh vào làm bài (kiểm tra timer, cảnh báo chuyển tab, tự chấm, xem lại lỗi sai & lịch sử) -> Học sinh bị chặn ở môn chưa phân công.

---

## 4. Tính năng cốt lõi theo Vai trò

### 4.1. Chung (Authentication)
- Đăng nhập bằng email và mật khẩu (tài khoản do giáo viên cấp hoặc tài khoản mẫu).
- Đăng xuất, tự động điều hướng về Dashboard tương ứng (`TEACHER` -> `/teacher`, `STUDENT` -> `/student`).

### 4.2. Giáo viên (`TEACHER`)
- **Quản lý Học sinh & Phân công chuyên mục**:
  - Tạo tài khoản học sinh mới (họ tên, email, mật khẩu).
  - Bật/tắt quyền phân công vào 5 chuyên mục chính cho từng học sinh.
- **Quản lý Khóa học (Courses) trong 6 Chuyên mục**:
  - Tạo, sửa, xóa khóa học thuộc từng chuyên mục (`SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, `Từ vựng chung`).
- **Quản lý Tài liệu học tập (Materials)**:
  - Đăng tải tài liệu (tiêu đề, mô tả, nội dung/link hoặc file PDF/DOCX/ảnh) vào từng khóa học.
- **Tạo & Quản lý Bài kiểm tra (Tests/Quizzes)** trong từng khóa học:
  - Thông tin bài test: Tiêu đề, mô tả, thời lượng làm bài (`durationMinutes`), ngày giờ mở bài (`openAt`), ngày giờ đóng bài (`closeAt`, tùy chọn), giới hạn chuyển tab (`maxTabSwitches`), cho phép làm lại hay không (`allowRetake`).
  - Ngân hàng câu hỏi trong bài test: Câu hỏi trắc nghiệm (4 đáp án A/B/C/D), đáp án đúng (`correctAnswer`), điểm từng câu (`points`), giải thích chi tiết (`explanation`) để học sinh xem lại lỗi sai.
- **Theo dõi kết quả & Lịch sử làm bài**:
  - Xem danh sách học sinh đã làm bài test, điểm số, thời gian nộp, số lần chuyển tab (`tabSwitchCount`), và xem chi tiết từng câu đúng/sai của học sinh.

### 4.3. Học sinh (`STUDENT`)
- **Dashboard 6 chuyên mục**:
  - Hiển thị 6 chuyên mục chính với trạng thái **Đã phân công (Mở khóa)**, **Chưa phân công (Khóa)**, và **Từ vựng chung (Truy cập chung)**.
- **Trang Chuyên mục & Khóa học**:
  - Nếu có quyền: xem danh sách khóa học -> vào từng khóa học xem Tài liệu và danh sách Bài kiểm tra (hiển thị rõ trạng thái: *Sắp mở*, *Đang mở*, *Đã đóng*, *Đã hoàn thành*).
  - Nếu chưa được phân công: hiển thị thông báo bị khóa, không xem được tài liệu và không mở được bài kiểm tra.
- **Phòng làm bài kiểm tra (`/student/tests/[id]/take`)**:
  - Hiển thị đồng hồ đếm ngược thời gian làm bài.
  - Bật cơ chế giám sát không cho chuyển tab (`visibilitychange` / `window.blur`), cảnh báo popup khi rời tab, tự động nộp bài khi hết giờ hoặc vượt quá số lần chuyển tab cho phép.
- **Trang Kết quả & Xem lại lỗi sai (`/student/attempts/[attemptId]`)**:
  - Xem ngay điểm số, số câu đúng/sai, thời gian làm, số lần chuyển tab.
  - Xem lại từng câu hỏi: câu nào làm sai được đánh dấu đỏ, hiển thị đáp án đã chọn, đáp án đúng và phần giải thích lỗi sai.
  - Xem lại lịch sử tất cả các lần làm bài đã lưu trong khóa học.

---

## 5. Thiết kế Database (Prisma + SQLite)
- `User`: `id`, `name`, `email` (unique), `passwordHash`, `role` (`TEACHER` | `STUDENT`), `createdAt`
- `Subject`: `id`, `slug` (unique), `name`, `description`, `isPublic` (boolean — `true` cho `Từ vựng chung`), `order`
- `StudentSubject`: `id`, `studentId`, `subjectId`, `assignedAt` (unique `[studentId, subjectId]`)
- `Course`: `id`, `subjectId`, `title`, `description`, `order`, `createdById`, `createdAt`
- `Material`: `id`, `courseId`, `title`, `description`, `content`, `fileUrl`, `fileName`, `createdById`, `createdAt`
- `Test`: `id`, `courseId`, `title`, `description`, `durationMinutes`, `openAt`, `closeAt`, `maxTabSwitches`, `allowRetake`, `createdById`, `createdAt`
- `Question`: `id`, `testId`, `order`, `prompt`, `optionsJson` (JSON array 4 đáp án), `correctIndex` (0..3), `points`, `explanation`
- `TestAttempt`: `id`, `testId`, `studentId`, `startedAt`, `submittedAt`, `status` (`IN_PROGRESS` | `SUBMITTED` | `AUTO_SUBMITTED_TIME` | `AUTO_SUBMITTED_TAB`), `score`, `maxScore`, `tabSwitchCount`, `createdAt`
- `AttemptAnswer`: `id`, `attemptId`, `questionId`, `selectedIndex` (nullable), `isCorrect` (boolean) (unique `[attemptId, questionId]`)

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
│   └── uploads/
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── auth/         # login, logout, me
    │   │   ├── students/     # Tạo tài khoản học sinh, phân công chuyên mục
    │   │   ├── subjects/     # Danh sách 6 chuyên mục & khóa học theo quyền
    │   │   ├── courses/      # CRUD khóa học, chi tiết khóa học (tài liệu + bài test)
    │   │   ├── materials/    # CRUD tài liệu học tập
    │   │   ├── tests/        # CRUD bài test + câu hỏi, start attempt, submit attempt
    │   │   ├── attempts/     # Xem kết quả & xem lại lỗi sai, ghi nhận chuyển tab
    │   │   └── upload/       # Upload file tài liệu
    │   ├── login/
    │   ├── teacher/          # Dashboard giáo viên: Học sinh, Chuyên mục/Khóa học, Bài test & Kết quả
    │   ├── student/          # Dashboard 6 chuyên mục, Khóa học, Phòng thi, Xem lại lỗi sai
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/           # Navbar, TestRunner (Timer + Anti-tab), ReviewErrors, v.v.
    └── lib/
        ├── auth.ts           # JWT session & password helpers
        ├── permissions.ts    # Kiểm tra quyền truy cập Subject/Course/Test
        ├── grading.ts        # Logic tự chấm điểm & tính kết quả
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
  - 6 chuyên mục cố định (`SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, `Từ vựng chung` với `isPublic: true`).
  - 1 tài khoản Giáo viên (`teacher@eduassign.local` / `123456`).
  - 2 tài khoản Học sinh mẫu (`student.ielts@eduassign.local` được phân công `IELTS`; `student.sat@eduassign.local` được phân công `SAT`).
  - Các khóa học mẫu trong từng chuyên mục, tài liệu mẫu, và bài kiểm tra mẫu (có câu hỏi trắc nghiệm + giải thích lỗi sai + lịch mở).

### Phase 3: Authentication & Phân quyền
- [ ] Xây dựng `src/lib/auth.ts` (hash/verify password, sign/verify JWT cookie, `getCurrentUser()`).
- [ ] Xây dựng `src/lib/permissions.ts` (`canAccessSubjectContent(user, subjectId)`).
- [ ] Tạo API `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- [ ] Tạo `src/middleware.ts` bảo vệ route `/teacher/*` và `/student/*`.
- [ ] Xây dựng trang `/login`.

### Phase 4: Backend API Routes
- [ ] API Học sinh & Phân công (chỉ `TEACHER`): `GET/POST /api/students`, `PATCH /api/students/[id]/subjects`.
- [ ] API Chuyên mục & Khóa học: `GET /api/subjects`, `GET /api/subjects/[slug]`, `POST/PATCH/DELETE /api/courses`, `GET /api/courses/[id]` (chặn `403` tài liệu & bài test nếu chưa phân công).
- [ ] API Tài liệu & Upload: `POST/DELETE /api/materials`, `POST /api/upload`.
- [ ] API Bài kiểm tra & Câu hỏi: `POST/PATCH/DELETE /api/tests`, `POST/DELETE /api/tests/[id]/questions`.
- [ ] API Làm bài, Chống chuyển tab, Chấm điểm & Lưu kết quả:
  - `POST /api/tests/[id]/start`: kiểm tra quyền môn, kiểm tra `openAt`/`closeAt`, tạo `TestAttempt`, trả câu hỏi (ẩn đáp án đúng).
  - `POST /api/attempts/[id]/tab-switch`: tăng `tabSwitchCount` và tự nộp bài nếu vượt ngưỡng.
  - `POST /api/attempts/[id]/submit`: kiểm tra thời gian, chấm điểm tự động, lưu `AttemptAnswer` & điểm vào `TestAttempt`.
  - `GET /api/attempts/[id]`: trả kết quả chi tiết kèm đáp án đúng & giải thích lỗi sai (sau khi đã nộp).

### Phase 5: Frontend UI/UX
- [ ] Trang chủ `/` (giới thiệu 6 chuyên mục + nút Đăng nhập / vào Dashboard).
- [ ] Navbar & Layout chung (hiển thị tên người dùng, vai trò, nút đăng xuất).
- [ ] **Giao diện Giáo viên (`/teacher`)**:
  - Quản lý Học sinh: tạo tài khoản, tick phân công 5 chuyên mục chính.
  - Quản lý Chuyên mục & Khóa học: tạo/sửa khóa học trong từng chuyên mục, đăng tài liệu.
  - Quản lý Bài kiểm tra: cấu hình thời gian làm bài (`durationMinutes`), ngày giờ mở/đóng (`openAt`, `closeAt`), giới hạn chuyển tab (`maxTabSwitches`), thêm/xóa câu hỏi + giải thích.
  - Xem bảng kết quả học sinh: điểm, thời gian làm, số lần chuyển tab, chi tiết câu đúng/sai.
- [ ] **Giao diện Học sinh (`/student`)**:
  - Dashboard 6 chuyên mục với trạng thái Mở khóa / Khóa / Truy cập chung.
  - Trang chuyên mục & khóa học: xem tài liệu, xem danh sách bài kiểm tra (trạng thái *Sắp mở*, *Đang mở*, *Đã đóng*) và lịch sử kết quả đã lưu.
  - Phòng làm bài kiểm tra: đồng hồ đếm ngược, chặn/cảnh báo chuyển tab (`visibilitychange` / `blur`), tự động nộp khi hết giờ hoặc vi phạm chuyển tab.
  - Trang kết quả & xem lại lỗi sai: hiển thị điểm, câu đúng/sai, đáp án đã chọn, đáp án đúng, giải thích chi tiết.

### Phase 6: Kiểm thử & Bàn giao
- [ ] Chạy `npm run build` và kiểm tra lỗi TypeScript/Next.js.
- [ ] Kiểm thử thực tế toàn bộ luồng: phân công chuyên mục -> khóa học -> lịch mở bài test -> làm bài có timer & chống chuyển tab -> tự chấm & xem lại lỗi sai -> lưu kết quả.
- [ ] Cập nhật toàn bộ checklist `[x]` trong `Antigravity.md` và hướng dẫn người dùng sử dụng.
