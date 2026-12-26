# Antigravity.md — Kế hoạch & Quy chuẩn Xây dựng Website Giao Bài Tập & Kiểm Tra (EduAssign)

## 1. Mục tiêu dự án
Xây dựng ứng dụng web full-stack **EduAssign** phục vụ giảng dạy Tiếng Anh, quản lý khóa học, tài liệu, flashcard từ vựng và tổ chức bài kiểm tra trực tuyến theo 6 chuyên mục chính:
1. **SAT**
2. **IELTS**
3. **Tiếng Anh cơ bản**
4. **Tiếng Anh Cambridge**
5. **Tiếng Anh HSG**
6. **Từ vựng chung** *(mục dùng chung cho toàn bộ học sinh)*

### Cấu trúc nội dung & Phân quyền cốt lõi
- **Phân cấp nội dung**: `Chuyên mục (Subject)` -> `Khóa học (Course)` -> `Tài liệu (Material)`, `Flashcard từ vựng (Flashcard)` & `Bài kiểm tra (Test)`.
- **Tài khoản học sinh được Giáo viên/Admin cấp sẵn**: Giáo viên tạo tài khoản học sinh, cấp lại mật khẩu khi cần, và chỉ định học sinh được phân công vào chuyên mục nào trong 5 chuyên mục chính.
- **Truy cập có chọn lọc (Subject-based Access Control)**:
  - Học sinh sau khi đăng nhập có thể truy cập giao diện của tất cả 6 chuyên mục.
  - **Với 5 chuyên mục chính**:
    - Nếu học sinh **được phân công**: được xem các khóa học, xem **Tài liệu**, làm **Bài kiểm tra** và xem lại kết quả/lỗi sai.
    - Nếu học sinh **chưa được phân công**: chỉ xem được trang giới thiệu chuyên mục (và danh sách tên khóa học), **bị khóa quyền xem tài liệu và không được làm bài kiểm tra** (API backend trả `403 Forbidden`).
  - **Với mục Từ vựng chung**:
    - **Mọi học sinh** đều có quyền truy cập các khóa học từ vựng, ôn tập **Flashcard**, xem tài liệu và làm bài kiểm tra từ vựng chung.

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
   - Học sinh dùng tài khoản do giáo viên cấp (không mở đăng ký tự do).
   - **Kiểm tra quyền ở cả Backend & Frontend**: Học sinh không được phân công vào chuyên mục `X` (và `X` không phải `Từ vựng chung`) tuyệt đối không thể gọi API lấy tài liệu, flashcard, chi tiết bài test, hay nộp bài test của `X`.
   - **Bảo mật đáp án bài kiểm tra**: Khi học sinh đang làm bài (`IN_PROGRESS`), **không** trả về `correctAnswer` và `explanation`; chỉ trả về ở trang xem kết quả khi thỏa mãn `reviewPolicy` (`IMMEDIATE` hoặc đã qua `closeAt`).
   - Không lưu mật khẩu plain-text; không trả về `passwordHash` trong API response.
3. **Cơ chế Bài kiểm tra (Test Engine)**:
   - **Tính giờ & Khôi phục bài làm**: Đồng hồ đếm ngược tính theo `startedAt + durationMinutes` trên server; tự động lưu nháp câu trả lời (`save-progress`) để học sinh F5/mất mạng vẫn vào làm tiếp được với thời gian còn lại. Hết giờ tự động nộp bài.
   - **Lịch mở/đóng bài (`openAt`, `closeAt`)**: Chỉ cho phép bắt đầu làm bài khi thời gian hiện tại nằm trong khoảng `[openAt, closeAt]`.
   - **Chống gian lận**:
     - Giám sát `visibilitychange` & `window.blur` để chống chuyển tab ra ngoài, đếm `tabSwitchCount` và tự động nộp bài nếu vượt `maxTabSwitches` (mặc định 3).
     - Chặn copy / menu chuột phải trong vùng đề thi.
     - Hỗ trợ xáo trộn câu hỏi (`shuffleQuestions`) và xáo trộn đáp án (`shuffleOptions`).
   - **Đa dạng câu hỏi & Nhóm Reading/Listening**:
     - Hỗ trợ nhóm câu hỏi dùng chung đoạn văn (`passageText`) hoặc file âm thanh (`audioUrl`).
     - Hỗ trợ câu hỏi Trắc nghiệm (`MULTIPLE_CHOICE`) và Điền từ (`FILL_BLANK`, tự chấm không phân biệt hoa/thường & khoảng trắng thừa).
   - **Kết quả & Xem lại lỗi sai**: Tự động chấm điểm ngay sau khi nộp, lưu `TestAttempt` & `AttemptAnswer` vĩnh viễn. Hiển thị kết quả và chi tiết lỗi sai (theo `reviewPolicy`).
4. **Chất lượng code & UI/UX**:
   - Tách biệt logic validation (`zod`), phân quyền (`lib/permissions.ts`), chấm điểm (`lib/grading.ts`), và UI components.
   - Giao diện tiếng Việt, sạch sẽ, responsive (desktop & mobile).
5. **Kiểm thử bắt buộc**:
   - Trước khi kết thúc, phải chạy `npm run build` và kiểm tra thực tế toàn bộ luồng chính hoạt động không lỗi.

---

## 4. Tính năng cốt lõi theo Vai trò

### 4.1. Chung (Authentication)
- Đăng nhập bằng email và mật khẩu.
- Đăng xuất, tự động điều hướng về Dashboard tương ứng (`TEACHER` -> `/teacher`, `STUDENT` -> `/student`).

### 4.2. Giáo viên (`TEACHER`)
- **Quản lý Học sinh & Phân công chuyên mục**:
  - Tạo tài khoản học sinh mới (họ tên, email, mật khẩu).
  - Bật/tắt quyền phân công vào 5 chuyên mục chính cho từng học sinh.
  - Nút **Đặt lại mật khẩu (Reset Password)** cho học sinh.
- **Quản lý Khóa học & Tài liệu & Flashcard**:
  - Tạo/sửa/xóa Khóa học thuộc 6 chuyên mục.
  - Đăng tải Tài liệu (text/link/file PDF, DOCX, ảnh, MP3).
  - Tạo/quản lý **Flashcard từ vựng** trong các khóa học (đặc biệt ở mục **Từ vựng chung**).
- **Tạo & Quản lý Bài kiểm tra**:
  - Cấu hình `durationMinutes`, `openAt`, `closeAt`, `maxTabSwitches`, `allowRetake`, `shuffleQuestions`, `shuffleOptions`, `reviewPolicy` (`IMMEDIATE` | `AFTER_CLOSE`).
  - Tạo Nhóm câu hỏi (Passage / Audio) & Câu hỏi (`MULTIPLE_CHOICE` / `FILL_BLANK`) kèm `points` và `explanation`.
  - **Import nhanh câu hỏi** từ JSON/CSV/text theo mẫu.
- **Theo dõi kết quả**:
  - Xem bảng điểm học sinh theo từng bài test, thời gian làm, số lần chuyển tab, và chi tiết từng câu đúng/sai.

### 4.3. Học sinh (`STUDENT`)
- **Dashboard 6 chuyên mục**: Hiển thị trạng thái **Đã phân công (Mở khóa)**, **Chưa phân công (Khóa)**, **Từ vựng chung (Truy cập chung)**.
- **Trang Chuyên mục & Khóa học**:
  - Xem Tài liệu, ôn tập **Flashcard lật thẻ** (với mục Từ vựng chung hoặc khóa học có flashcard), xem danh sách Bài kiểm tra & lịch sử kết quả đã lưu.
  - Mục chưa phân công bị khóa tài liệu & bài kiểm tra.
- **Phòng làm bài kiểm tra**:
  - Đồng hồ đếm ngược, tự lưu nháp đáp án, chặn copy/chuột phải, cảnh báo & tự nộp khi chuyển tab quá giới hạn hoặc hết giờ.
- **Trang Kết quả & Xem lại lỗi sai**:
  - Xem điểm ngay, xem lại câu đúng/sai, đáp án đã chọn vs đáp án đúng, giải thích lỗi sai (hoặc thông báo chờ đến sau `closeAt` nếu `reviewPolicy = AFTER_CLOSE`).

---

## 5. Thiết kế Database (Prisma + SQLite)
- `User`: `id`, `name`, `email` (unique), `passwordHash`, `role` (`TEACHER` | `STUDENT`), `createdAt`
- `Subject`: `id`, `slug` (unique), `name`, `description`, `isPublic`, `order`
- `StudentSubject`: `id`, `studentId`, `subjectId`, `assignedAt` (unique `[studentId, subjectId]`)
- `Course`: `id`, `subjectId`, `title`, `description`, `order`, `createdById`, `createdAt`
- `Material`: `id`, `courseId`, `title`, `description`, `content`, `fileUrl`, `fileName`, `createdById`, `createdAt`
- `Flashcard`: `id`, `courseId`, `word`, `phonetic`, `meaning`, `example`, `order`, `createdAt`
- `Test`: `id`, `courseId`, `title`, `description`, `durationMinutes`, `openAt`, `closeAt`, `maxTabSwitches`, `allowRetake`, `shuffleQuestions`, `shuffleOptions`, `reviewPolicy` (`IMMEDIATE` | `AFTER_CLOSE`), `createdById`, `createdAt`
- `QuestionGroup`: `id`, `testId`, `order`, `title`, `passageText`, `audioUrl`
- `Question`: `id`, `testId`, `groupId` (nullable), `order`, `type` (`MULTIPLE_CHOICE` | `FILL_BLANK`), `prompt`, `optionsJson` (nullable, JSON array 4 đáp án), `correctAnswer` (index `"0".."3"` hoặc chuỗi đáp án chấp nhận cách nhau bởi `|`), `points`, `explanation`
- `TestAttempt`: `id`, `testId`, `studentId`, `startedAt`, `submittedAt`, `status` (`IN_PROGRESS` | `SUBMITTED` | `AUTO_SUBMITTED_TIME` | `AUTO_SUBMITTED_TAB`), `score`, `maxScore`, `tabSwitchCount`, `questionOrderJson`, `createdAt`
- `AttemptAnswer`: `id`, `attemptId`, `questionId`, `answerValue` (nullable), `isCorrect` (boolean) (unique `[attemptId, questionId]`)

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
    │   │   ├── students/     # Tạo học sinh, phân công chuyên mục, reset mật khẩu
    │   │   ├── subjects/     # 6 chuyên mục & khóa học theo quyền
    │   │   ├── courses/      # CRUD khóa học, chi tiết khóa học
    │   │   ├── materials/    # CRUD tài liệu
    │   │   ├── flashcards/   # CRUD flashcard
    │   │   ├── tests/        # CRUD bài test, nhóm câu hỏi, câu hỏi, import, start
    │   │   ├── attempts/     # save-progress, tab-switch, submit, chi tiết kết quả
    │   │   └── upload/       # Upload file (PDF, DOCX, ảnh, MP3)
    │   ├── login/
    │   ├── teacher/
    │   ├── student/
    │   ├── layout.tsx
    │   └── page.tsx
    ├── components/
    └── lib/
        ├── auth.ts
        ├── permissions.ts
        ├── grading.ts
        ├── prisma.ts
        └── validators.ts
```

---

## 7. Kế hoạch thực hiện (Execution Plan)

### Phase 1: Khởi tạo dự án & Cấu hình môi trường
- [x] Khởi tạo dự án Next.js (TypeScript, Tailwind CSS, App Router, `src/` directory).
- [x] Cài đặt dependencies: `prisma`, `@prisma/client`, `bcryptjs`, `jose`, `zod`, `lucide-react` (và `@types/bcryptjs`).
- [x] Cấu hình `.env` (`DATABASE_URL`, `JWT_SECRET`).

### Phase 2: Database & Seed Data
- [x] Viết `prisma/schema.prisma` theo thiết kế ở Mục 5.
- [x] Chạy `npx prisma db push` để tạo SQLite database.
- [x] Viết `prisma/seed.ts` tạo dữ liệu mẫu:
  - 6 chuyên mục cố định (`SAT`, `IELTS`, `Tiếng Anh cơ bản`, `Tiếng Anh Cambridge`, `Tiếng Anh HSG`, `Từ vựng chung` với `isPublic: true`).
  - 1 tài khoản Giáo viên (`teacher@eduassign.local` / `123456`).
  - 2 tài khoản Học sinh mẫu (`student.ielts@eduassign.local` được phân công `IELTS`; `student.sat@eduassign.local` được phân công `SAT`).
  - Khóa học mẫu, tài liệu mẫu, bộ Flashcard ở `Từ vựng chung`, và bài kiểm tra mẫu (có nhóm Reading passage, câu hỏi trắc nghiệm + điền từ, giải thích lỗi sai).

### Phase 3: Authentication & Phân quyền
- [x] Xây dựng `src/lib/auth.ts` và `src/lib/permissions.ts`.
- [x] Tạo API `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
- [x] Tạo `src/middleware.ts` bảo vệ route `/teacher/*` và `/student/*`.
- [x] Xây dựng trang `/login`.

### Phase 4: Backend API Routes
- [x] API Học sinh, Phân công & Reset mật khẩu (chỉ `TEACHER`).
- [x] API Chuyên mục, Khóa học, Tài liệu, Flashcard & Upload file (chặn `403` nếu học sinh chưa phân công).
- [x] API Bài kiểm tra, Nhóm câu hỏi, Câu hỏi & Import hàng loạt.
- [x] API Làm bài (`start`), Lưu nháp (`save-progress`), Chống chuyển tab (`tab-switch`), Chấm điểm (`submit`) & Xem kết quả (`attempts/[id]`).

### Phase 5: Frontend UI/UX
- [x] Trang chủ `/`, Navbar & Layout chung.
- [x] **Giao diện Giáo viên (`/teacher`)**: Quản lý học sinh & phân công & reset mật khẩu; Quản lý khóa học, tài liệu, flashcard; Tạo bài test (lịch mở/đóng, timer, chống chuyển tab, import câu hỏi); Bảng kết quả & vi phạm chuyển tab.
- [x] **Giao diện Học sinh (`/student`)**: Dashboard 6 chuyên mục; Trang khóa học (Tài liệu, Flashcard lật thẻ, Danh sách bài test & lịch sử); Phòng thi (Timer, Auto-save, Chống chuyển tab & copy); Trang kết quả & Xem lại lỗi sai.

### Phase 6: Kiểm thử & Bàn giao
- [x] Chạy `npm run build` và kiểm tra lỗi TypeScript/Next.js.
- [x] Kiểm thử thực tế toàn bộ luồng chính.
- [x] Cập nhật toàn bộ checklist `[x]` trong `Antigravity.md` và hướng dẫn người dùng sử dụng.
