# TEST_UPLOAD_GUIDE.md — Quy chuẩn Upload Đề Thi cho BeeE

> **Bắt buộc:** Agent **phải đọc file này trước mỗi lần upload / tạo / chỉnh sửa đề thi** trên database (Supabase PostgreSQL hoặc SQLite local).

---

## 1. Quy chuẩn chung cho mọi đề thi
1. **Xác nhận đúng khóa học (`courseId`)** trước khi insert (ví dụ: `Hoàng Anh IELTS`, `Bi IELTS`, ...). Không tự đoán khóa học nếu người dùng chưa chỉ rõ.
2. **Thiết lập mặc định khi người dùng không yêu cầu khác:**
   - `mode`: `'EXAM'` *(hệ thống chỉ chạy Thi thử tính giờ, đã bỏ chế độ Luyện tập)*
   - `isPublished`: `true`
   - `allowRetake`: `true` *(không giới hạn số lần làm — trừ khi giáo viên yêu cầu chỉ thi 1 lần)*
   - `openAt`: `'2020-01-01T00:00:00.000Z'`, `closeAt`: `NULL` *(Mở thoải mái)*
   - `maxTabSwitches`: `3`
   - `reviewPolicy`: `'IMMEDIATE'`
   - **Full Test IELTS**: `durationMinutes = 60`, `3 Passage`, `40 câu hỏi`, gắn sẵn bảng quy đổi Band (`bandConversionJson`).
   - **Mini Test**: `durationMinutes = 20` (mặc định).
3. **Bảng quy đổi Band chuẩn (IELTS Academic Reading):**
   ```json
   [{"minScore":39,"band":9.0},{"minScore":37,"band":8.5},{"minScore":35,"band":8.0},{"minScore":33,"band":7.5},{"minScore":30,"band":7.0},{"minScore":27,"band":6.5},{"minScore":23,"band":6.0},{"minScore":19,"band":5.5},{"minScore":15,"band":5.0},{"minScore":13,"band":4.5},{"minScore":10,"band":4.0}]
   ```
4. **Quy tắc viết hoa / viết thường (BẮT BUỘC):**
   - **Đáp án dạng chữ cái (`A`, `B`, `C`, `D`, `E`, `F`, `G`)**: luôn **VIẾT HOA** khi hiển thị trên nút bấm và lựa chọn.
   - **Đáp án dạng số La Mã (`i`, `ii`, `iii`, `iv`, `v`, `vi`, `vii`, `viii`, `ix`, `x`)** (*List of Headings*): giữ **viết thường** đúng chuẩn IELTS.
   - **Câu hỏi (`prompt`)**: luôn **viết hoa chữ cái đầu câu** (kể cả khi PDF gốc viết thường đầu dòng, ví dụ: `"The part of cacao trees..."` thay vì `"the part of cacao trees..."`).
   - **Đáp án `TRUE / FALSE / NOT GIVEN` và `YES / NO / NOT GIVEN`**: luôn **IN HOA** toàn bộ (`TRUE`, `FALSE`, `NOT GIVEN`, `YES`, `NO`).
   - **Đáp án `FILL_BLANK`**: chấm không phân biệt hoa/thường; **liệt kê sẵn các biến thể hợp lệ cách nhau bằng `|`** (ví dụ: `tram|tramway`, `waste water|wastewater`, `20|twenty`).
5. **Tôn trọng bản quyền / dữ liệu PDF:**
   - Giữ đúng nội dung gốc của tài liệu giáo viên cung cấp.
   - Đối chiếu **100% đáp án** với trang **Answer Key** trước khi insert.
   - Sau khi insert, chạy query kiểm tra `COUNT(q.id)` theo từng `QuestionGroup` để đảm bảo **không thiếu/trùng câu**.

---

## 2. Quy chuẩn chi tiết — IELTS Reading

### 2.1. Cấu trúc `QuestionGroup.passageText`
- **Tách riêng `List of Headings` / `List of Options` / `List of Sentence Endings` ra khỏi `passageText`!**
  - `passageText` **chỉ chứa** Tiêu đề, Phụ đề (nếu có), và nội dung các đoạn văn đọc (`A ...`, `B ...`, `C ...`).
  - Cách dòng chuẩn: **1 dòng trống (`\n\n`)** giữa Tiêu đề/Phụ đề và giữa mỗi đoạn văn để renderer tự động format:
    - Tiêu đề in đậm, phụ đề in nghiêng.
    - Nhãn đoạn tự động nổi bật dạng **`A.`**, **`B.`**, **`C.`** (màu vàng ong `var(--color-accent)`).
  - **Không** giữ nhãn thừa kiểu `Chapter 1`, `Chapter 2` trong bài đọc trừ khi đề hỏi trực tiếp theo tên Chapter.

### 2.2. Chuẩn phân loại `type` & `skillTag` (để UI tự gom đúng nhóm câu hỏi)
Component `src/components/IeltsReadingSection.tsx` tự động đọc `type` + `skillTag` để gom nhóm (`Questions 1–7`, `Questions 29–32`, ...), hiển thị đúng hướng dẫn chuẩn IELTS và đặt hộp lựa chọn ngay trên đúng nhóm câu tương ứng:

| Dạng bài | `type` | `skillTag` chuẩn | `optionsJson` | Quy tắc hiển thị |
| --- | --- | --- | --- | --- |
| True / False / Not Given | `TRUE_FALSE_NOT_GIVEN` | `TFNG` | `NULL` | 3 nút ngang `TRUE` / `FALSE` / `NOT GIVEN` |
| Yes / No / Not Given | `YES_NO_NOT_GIVEN` | `YNNG` | `NULL` | 3 nút ngang `YES` / `NO` / `NOT GIVEN` |
| Multiple Choice (1 đáp án) | `MULTIPLE_CHOICE` | `Multiple Choice` | `["...", "...", "...", "..."]` | `correctAnswer`: index `"0"`–`"3"` |
| Multiple Choice (nhiều đáp án) | `MULTI_SELECT` | `Multiple Choice (Multi)` | `["...", ...]` | `correctAnswer`: `"0|2"` |
| **Matching Headings** | `MATCHING` | `Matching Headings` | `["i. ...", "ii. ...", ...]` | Hộp **`List of Headings`**, gạch mờ khi đã chọn, nút `i`–`vi` thường |
| **Matching Sentence Endings** | `MATCHING` | `Matching Sentence Endings` | `["A. ...", "B. ...", ...]` | Hộp **`List of Sentence Endings`**, gạch mờ khi đã chọn, nút `A`–`F` **HOA** |
| **Matching Features** | `MATCHING` | `Matching Features` | `["A. ...", "B. ...", ...]` | Hộp **`List of Categories`**, **KHÔNG** gạch mờ (cho phép dùng lại), nút `A`–`E` **HOA** |
| **Matching Information** | `MATCHING` | `Matching Information` | `["A. Paragraph A", ...]` | **Ẩn hộp thừa**, **KHÔNG** gạch mờ (cho phép dùng lại), nút `A`–`G` **HOA** |
| Summary Completion | `FILL_BLANK` | `Summary Completion` | `NULL` | Ghi rõ ngữ cảnh câu tóm tắt & `[số câu] _______` |
| Flow Chart Completion | `FILL_BLANK` | `Flow Chart` | `NULL` | Ghi rõ luồng `→` & `[số câu] _______` |
| Note / Table Completion | `FILL_BLANK` | `Note Completion` / `Table Completion` | `NULL` | Ghi rõ ngữ cảnh & giới hạn từ |
| Short Answer | `FILL_BLANK` | `Short Answer` | `NULL` | Ghi rõ `(NO MORE THAN X WORDS)` |

---

## 3. IELTS Listening *(chưa triển khai — sẽ bổ sung sau)*
- *Dự kiến:* `audioUrl`, `transcript`, `audioPlayLimit`, phân nhóm `Part 1–4`, giao diện Audio-First sticky.

## 4. IELTS Writing *(chưa triển khai — sẽ bổ sung sau)*
- *Dự kiến:* `type = 'WRITING'`, ảnh biểu đồ Task 1, rubric chấm điểm, mốc từ 150 / 250.

## 5. IELTS Speaking *(chưa triển khai — sẽ bổ sung sau)*
- *Dự kiến:* `type = 'SPEAKING'`, Cue Card Part 2, đồng hồ chuẩn bị 1:00 / nói 2:00.
