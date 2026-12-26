# Antigravity.md — Kế hoạch & Quy chuẩn Xây dựng Website Học tập, Giao Bài Tập & Kiểm Tra (EduAssign)

## 1. Mục tiêu dự án
Xây dựng ứng dụng web full-stack **EduAssign** phục vụ giảng dạy Tiếng Anh: quản lý khóa học, tài liệu, flashcard từ vựng, luyện đề, giao bài và kiểm tra trực tuyến theo 6 chuyên mục:
1. **SAT**
2. **IELTS**
3. **Tiếng Anh cơ bản**
4. **Tiếng Anh Cambridge**
5. **Tiếng Anh HSG**
6. **Từ vựng chung** *(dùng chung cho toàn bộ học sinh)*

### Định hướng sản phẩm
Vòng học cốt lõi: **Làm bài → Xem giải thích → Lưu từ mới & lỗi sai → Ôn lại → Theo dõi tiến bộ**.

Tham khảo trải nghiệm của DOL Tự Học (giải thích chi tiết, từ vựng theo bài, chép chính tả) và IELTS Online Tests (chế độ Luyện tập / Thi thử, định vị đáp án, theo dõi tiến độ).

> Chỉ tham khảo ý tưởng tính năng. **Không** sao chép đề thi, bài giải, âm thanh, logo hay giao diện của các trang này. Nội dung đăng tải phải do giáo viên tự soạn hoặc được phép sử dụng.

### Cấu trúc nội dung & Phân quyền cốt lõi
- **Phân cấp nội dung**: `Chuyên mục (Subject)` -> `Khóa học (Course)` -> `Tài liệu (Material)`, `Flashcard` & `Bài kiểm tra (Test)`.
- **Tài khoản học sinh do Giáo viên/Admin cấp sẵn**: Giáo viên tạo tài khoản, cấp lại mật khẩu, và phân công học sinh vào 5 chuyên mục chính.
- **Truy cập có chọn lọc (Subject-based Access Control)**:
  - Học sinh đăng nhập xem được giao diện của cả 6 chuyên mục.
  - **5 chuyên mục chính**:
    - **Được phân công**: xem khóa học, **Tài liệu**, làm **Bài kiểm tra**, xem lại kết quả/lỗi sai.
    - **Chưa được phân công**: chỉ xem trang giới thiệu và danh sách tên khóa học; **khóa tài liệu và bài kiểm tra** (API trả `403 Forbidden`).
  - **Từ vựng chung**: mọi học sinh đều được học khóa từ vựng, ôn **Flashcard**, xem tài liệu và làm bài kiểm tra.

---

## 2. Tech Stack
- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database**: SQLite + Prisma ORM
- **Authentication**: Session cookie với JWT (`jose`) + `bcryptjs`
- **Validation**: `zod`
- **Icons**: `lucide-react`
- **Triển khai**: SQLite và file upload cần ổ đĩa lưu trữ lâu dài (VPS hoặc host có persistent volume). Nếu dùng nền tảng serverless thì phải chuyển sang PostgreSQL và object storage.

---

## 3. Quy tắc dành cho Agent (Agent Rules)
1. **Bám sát kế hoạch**: Làm lần lượt từng Phase; xong mục nào cập nhật `[x]` mục đó. Phase 1–6 đã đánh dấu xong: **không viết lại từ đầu**, chỉ sửa khi Phase mới yêu cầu.
2. **Không phá dữ liệu**: Thay đổi schema bằng `prisma migrate`, sao lưu file database trước khi migrate. Không dùng `--force-reset`. Nếu project đang dùng `db push`, tạo migration baseline trước.
3. **Bảo mật & Phân quyền**:
   - Mọi API route (trừ `/api/auth/login`) phải xác thực session.
   - Không mở đăng ký tự do.
   - **Kiểm tra quyền ở cả Backend & Frontend**: học sinh không được phân công vào chuyên mục `X` (khác `Từ vựng chung`) không được gọi API lấy tài liệu, file, flashcard, chi tiết bài test, hay nộp bài của `X`.
   - Mỗi học sinh chỉ đọc/sửa được dữ liệu của chính mình (attempt, ghi chú, sổ lỗi sai, tiến độ).
   - **Bảo mật đáp án**: Khi `IN_PROGRESS`, **không** trả về `correctAnswer`, `explanation`, `evidence`, `transcript`. Chỉ trả về ở trang kết quả khi thỏa `reviewPolicy` (`IMMEDIATE` hoặc đã qua `closeAt`). Ngoại lệ duy nhất: chế độ Luyện tập (Phase 8).
   - Không lưu mật khẩu plain-text; không trả `passwordHash` trong response.
4. **Cơ chế Bài kiểm tra (Test Engine)**:
   - **Tính giờ**: Hạn nộp = `startedAt + durationMinutes` (không vượt `closeAt`), tính trên server. Server từ chối lưu đáp án sau hạn. Bài quá hạn được chốt ở lần truy cập tiếp theo, kể cả khi học sinh đã đóng trình duyệt.
   - **Tự lưu nháp** (`save-progress`) để F5/mất mạng vẫn làm tiếp được.
   - **Lịch mở/đóng**: Chỉ được bắt đầu trong khoảng `[openAt, closeAt]`.
   - **Hạn chế gian lận** (chỉ mang tính răn đe, không chặn được tuyệt đối):
     - Giám sát `visibilitychange` & `window.blur`, đếm `tabSwitchCount` (gộp 2 sự kiện của cùng một lần rời tab), tự nộp khi vượt `maxTabSwitches` (mặc định 3).
     - Chặn copy/chuột phải trong vùng đề thi.
     - Xáo trộn câu hỏi và đáp án.
   - **Câu hỏi & nhóm Reading/Listening**: nhóm dùng chung `passageText` hoặc `audioUrl`; `FILL_BLANK` chấm không phân biệt hoa/thường và khoảng trắng thừa.
   - **Chấm điểm**: tự chấm khi nộp, lưu `TestAttempt` & `AttemptAnswer` vĩnh viễn.
   - **Sửa đề đã có người làm**: không xóa/đổi câu hỏi làm sai lệch kết quả cũ; nhân bản thành đề mới.
5. **Chất lượng code & UI/UX**:
   - Tách validation (`zod`), phân quyền (`lib/permissions.ts`), chấm điểm (`lib/grading.ts`) và UI components.
   - Giao diện tiếng Việt, responsive (desktop & mobile), dùng được bằng bàn phím, có trạng thái tải/rỗng/lỗi.
6. **Kiểm thử bắt buộc**: Cuối mỗi Phase chạy `npm run build`, chạy test, và kiểm tra thực tế luồng chính. Chỉ đánh `[x]` khi đạt tiêu chí nghiệm thu.

---

## 4. Tính năng theo Vai trò

### 4.1. Chung
- Đăng nhập bằng email/mật khẩu; đăng xuất; điều hướng `TEACHER` -> `/teacher`, `STUDENT` -> `/student`.
- Đổi mật khẩu; bắt buộc đổi sau lần đăng nhập đầu hoặc sau khi được reset.

### 4.2. Giáo viên (`TEACHER`)
- **Học sinh**: tạo tài khoản, phân công 5 chuyên mục, reset mật khẩu, khóa/mở tài khoản.
- **Lớp học & Giao bài**: tạo lớp, thêm học sinh, giao bài cho lớp/cá nhân kèm hạn nộp.
- **Nội dung**: CRUD khóa học, tài liệu (text/link/PDF/DOCX/ảnh/MP3), flashcard.
- **Bài kiểm tra**: cấu hình `durationMinutes`, `openAt`, `closeAt`, `maxTabSwitches`, `allowRetake`, `shuffleQuestions`, `shuffleOptions`, `reviewPolicy`, `mode`; tạo nhóm câu hỏi & câu hỏi kèm `points`, `explanation`; import từ JSON/CSV/text (có xem trước và báo lỗi từng dòng); xem thử đề; bản nháp/đã xuất bản.
- **Kết quả**: bảng điểm, thời gian làm, số lần chuyển tab, chi tiết đúng/sai, thống kê câu sai nhiều, xuất CSV.

### 4.3. Học sinh (`STUDENT`)
- **Dashboard**: 6 chuyên mục (Mở khóa / Khóa / Truy cập chung), bài được giao sắp đến hạn, từ cần ôn hôm nay, bài đang làm dở.
- **Khóa học**: tài liệu, flashcard, chép chính tả, danh sách bài test & lịch sử.
- **Phòng thi**: đồng hồ, tự lưu, bảng điều hướng câu hỏi, đánh dấu câu cần xem lại, màn hình chia đôi, highlight & ghi chú.
- **Kết quả**: điểm, đáp án đã chọn vs đáp án đúng, giải thích, vị trí bằng chứng, transcript, lưu từ mới, sổ lỗi sai.
- **Tiến độ**: điểm theo thời gian, tỷ lệ đúng theo dạng câu hỏi, chuỗi ngày học.

---

## 5. Thiết kế Database (Prisma + SQLite)

### 5.1. Đã có
- `User`: `id`, `name`, `email` (unique), `passwordHash`, `role`, `createdAt`
- `Subject`: `id`, `slug` (unique), `name`, `description`, `isPublic`, `order`
- `StudentSubject`: `id`, `studentId`, `subjectId`, `assignedAt` (unique `[studentId, subjectId]`)
- `Course`: `id`, `subjectId`, `title`, `description`, `order`, `createdById`, `createdAt`
- `Material`: `id`, `courseId`, `title`, `description`, `content`, `fileUrl`, `fileName`, `createdById`, `createdAt`
- `Flashcard`: `id`, `courseId`, `word`, `phonetic`, `meaning`, `example`, `order`, `createdAt`
- `Test`: `id`, `courseId`, `title`, `description`, `durationMinutes`, `openAt`, `closeAt`, `maxTabSwitches`, `allowRetake`, `shuffleQuestions`, `shuffleOptions`, `reviewPolicy` (`IMMEDIATE` | `AFTER_CLOSE`), `createdById`, `createdAt`
- `QuestionGroup`: `id`, `testId`, `order`, `title`, `passageText`, `audioUrl`
- `Question`: `id`, `testId`, `groupId?`, `order`, `type`, `prompt`, `optionsJson?`, `correctAnswer` (index `"0".."3"` hoặc các đáp án cách nhau bởi `|`), `points`, `explanation`
- `TestAttempt`: `id`, `testId`, `studentId`, `startedAt`, `submittedAt`, `status` (`IN_PROGRESS` | `SUBMITTED` | `AUTO_SUBMITTED_TIME` | `AUTO_SUBMITTED_TAB`), `score`, `maxScore`, `tabSwitchCount`, `questionOrderJson`, `createdAt`
- `AttemptAnswer`: `id`, `attemptId`, `questionId`, `answerValue?`, `isCorrect` (unique `[attemptId, questionId]`)

### 5.2. Bổ sung
- `User`: thêm `isActive`, `mustChangePassword`, `sessionVersion` (để vô hiệu session cũ khi reset/khóa).
- `Test`: thêm `mode` (`EXAM` | `PRACTICE`), `isPublished`.
- `QuestionGroup`: thêm `transcript`, `audioPlayLimit?`.
- `Question`: thêm `evidence?` (đoạn trích trong passage/transcript), `skillTag?`; `type` thêm `MULTI_SELECT`, `TRUE_FALSE_NOT_GIVEN`, `YES_NO_NOT_GIVEN`, `MATCHING`.
- `AttemptAnswer`: thêm `isFlagged`.
- `Highlight`: `attemptId`, `groupId`, `startOffset`, `endOffset`, `note?`
- `Class`, `ClassMember`, `Assignment` (`testId`, `classId?`, `studentId?`, `dueAt`)
- `FlashcardProgress`: `studentId`, `flashcardId`, `box`, `nextReviewAt`, `lastReviewedAt` (unique `[studentId, flashcardId]`)
- `SavedWord`: `studentId`, `word`, `meaning`, `sourceQuestionId?`
- `MistakeNote`: `studentId`, `questionId`, `note`, `resolved` (unique `[studentId, questionId]`)
- `DictationItem` (`courseId`, `audioUrl`, `sentence`, `order`), `DictationProgress`

---

## 6. Cấu trúc thư mục
```text
edu-assign/
├── Antigravity.md
├── prisma/            # schema.prisma, migrations/, seed.ts
├── storage/uploads/   # NGOÀI public/, tải qua API có kiểm tra quyền
└── src/
    ├── app/
    │   ├── api/       # auth, students, classes, assignments, subjects, courses,
    │   │              # materials, flashcards, dictation, tests, attempts,
    │   │              # mistakes, progress, upload, files
    │   ├── login/
    │   ├── teacher/
    │   └── student/
    ├── components/
    └── lib/           # auth, permissions, grading, srs, prisma, validators
```

---

## 7. Kế hoạch thực hiện

### Phase 1–6: Nền tảng (đã hoàn thành)
- [x] Phase 1: Khởi tạo Next.js, dependencies, `.env`.
- [x] Phase 2: Schema Prisma & seed (6 chuyên mục; `teacher@eduassign.local`, `student.ielts@eduassign.local`, `student.sat@eduassign.local`, mật khẩu `123456`; dữ liệu mẫu).
- [x] Phase 3: Auth, phân quyền, middleware, trang `/login`.
- [x] Phase 4: API học sinh, nội dung, upload, bài kiểm tra, làm bài, kết quả.
- [x] Phase 5: Giao diện giáo viên và học sinh.
- [x] Phase 6: Build & kiểm thử luồng chính.

### Phase 7: Rà soát bảo mật & độ tin cậy (LÀM TRƯỚC TIÊN)
- [x] Chuyển file upload ra khỏi `public/`, phục vụ qua `/api/files/[id]` có kiểm tra quyền (hỗ trợ Range để tua audio); di chuyển file cũ.
- [x] Giới hạn loại và dung lượng file upload; đổi tên file ngẫu nhiên.
- [x] Giới hạn số lần đăng nhập sai.
- [x] Vô hiệu session khi reset mật khẩu/khóa tài khoản.
- [x] Không chạy seed tài khoản `123456` trên production; `JWT_SECRET` ngẫu nhiên, thiếu thì báo lỗi.
- [x] Kiểm tra server chặn nộp/lưu sau hạn và chốt bài bị bỏ dở.
- [x] Đề cho làm lại + `IMMEDIATE` sẽ lộ đáp án trước lần sau: cảnh báo giáo viên khi cấu hình.
- [x] Sao lưu định kỳ database và file upload.
- [x] Nếu dùng Next.js 16 trở lên: đổi `middleware.ts` thành `proxy.ts`. Không chỉ dựa vào file này để phân quyền.
- [x] Viết test tự động cho `permissions.ts`, `grading.ts` và tính giờ.

**Nghiệm thu**: học sinh SAT không lấy được bất kỳ tài liệu/file/đề IELTS nào dù có link trực tiếp.

### Phase 8: Nâng cấp phòng thi
- [ ] Chế độ **Thi thử** (`EXAM`): giữ toàn bộ quy tắc ở Mục 3.
- [ ] Chế độ **Luyện tập** (`PRACTICE`): không giới hạn giờ, không đếm chuyển tab, làm từng nhóm, bấm "Kiểm tra" mới trả đáp án của câu đó. Điểm tách riêng khỏi điểm thi. Không dùng cho đề `AFTER_CLOSE` chưa đóng.
- [ ] Màn hình chia đôi (passage | câu hỏi); mobile chuyển thành 2 tab.
- [ ] Bảng điều hướng câu hỏi, đánh dấu xem lại, xác nhận trước khi nộp.
- [ ] Highlight & ghi chú trên passage.
- [ ] Audio: giới hạn số lần nghe trong chế độ Thi.
- [ ] Thêm các dạng câu hỏi mới (form tạo, import, chấm điểm, test).
- [ ] Trạng thái lưu rõ ràng (đang lưu / đã lưu / mất mạng) và tự gửi lại khi có mạng.

**Nghiệm thu**: làm trọn một đề Reading và Listening trên cả điện thoại và máy tính; F5 không mất đáp án, highlight hay số lần nghe.

### Phase 9: Học từ lỗi sai
- [ ] Giải thích theo từng câu; nút **Định vị** tô sáng `evidence`; transcript cho Listening.
- [ ] Bôi đen từ trong trang kết quả để lưu vào sổ từ (nghĩa do học sinh/giáo viên nhập).
- [ ] Danh sách từ vựng kèm theo mỗi đề do giáo viên soạn.
- [ ] Sổ lỗi sai: lọc theo chuyên mục/dạng câu, ghi chú, làm lại câu sai.
- [ ] Bảng quy đổi điểm thô → band (IELTS) do giáo viên cấu hình theo từng đề; ghi rõ là **ước tính**.

### Phase 10: Ôn từ vựng & Chép chính tả
- [ ] Spaced repetition kiểu Leitner 5 hộp (ôn sau 1, 2, 4, 7, 14 ngày).
- [ ] Chế độ ôn: lật thẻ, trắc nghiệm, gõ lại từ; phát âm bằng Web Speech API.
- [ ] Chép chính tả: nghe từng câu, chỉnh tốc độ, so sánh và tô màu từ đúng/sai.
- [ ] Import flashcard và câu chính tả từ CSV.

### Phase 11: Lớp học, giao bài & tiến độ
- [ ] Lớp học, giao bài, hạn nộp, trạng thái (chưa làm / đã nộp / trễ). Giao bài không vượt quyền chuyên mục.
- [ ] Dashboard học sinh: việc cần làm hôm nay, biểu đồ tiến bộ, chuỗi ngày học.
- [ ] Dashboard giáo viên: tỷ lệ nộp bài, câu sai nhiều nhất, học sinh cần hỗ trợ.

### Phase 12: Mở rộng (chỉ làm khi được yêu cầu)
- [ ] Writing/Speaking: học sinh nộp bài viết hoặc ghi âm, giáo viên chấm theo rubric và nhận xét (cần thêm trạng thái chờ chấm).
- [ ] SAT: cấu trúc module, hiển thị công thức toán (KaTeX), module 2 thích ứng.
- [ ] AI gợi ý nhận xét Writing (giáo viên duyệt trước khi gửi).

---

## 8. Ngoài phạm vi hiện tại
- Đăng ký tự do, thanh toán, bán khóa học.
- Bảng xếp hạng công khai, diễn đàn, chat.
- Giám sát bằng webcam.

## 9. Kết thúc mỗi Phase, Agent phải báo cáo
1. Đã làm gì, file nào thay đổi.
2. Lệnh đã chạy và kết quả thật (build, test).
3. Mục nào chưa xong hoặc chưa kiểm tra được.
4. Cách người dùng tự kiểm tra trên giao diện.
