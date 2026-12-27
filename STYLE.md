# UI/UX & Design System Guidelines — Academic & IELTS Platform

## 1. Design Philosophy
- **Academic & Trustworthy**: Giao diện sạch sẽ, có cấu trúc logic, tạo cảm giác chuyên môn cao và đáng tin cậy cho người học.
- **Reading-First & Low Eye-Strain**: Ưu tiên trải nghiệm đọc dài và làm bài tập tập trung; tránh màu neon gắt, hiệu ứng lòe loẹt hoặc chuyển động gây xao nhãng.
- **High Information Clarity**: Phân tách rõ ràng giữa nội dung bài học/đề thi, ghi chú/giải thích, và công cụ tương tác (timer, bảng câu hỏi, nút nộp bài).

## 2. Color Palette (Tokens)

### Brand & Accent
- `--color-primary: #1E3A8A` (Deep Academic Blue — tiêu đề chính, nút hành động quan trọng, thanh tiến độ)
- `--color-primary-hover: #172554`
- `--color-primary-soft: #EFF6FF` (Nền nhạt cho khối highlight, thẻ từ vựng, tab đang chọn)
- `--color-accent: #D97706` (hoặc `#DC2626` — dùng tiết chế cho badge, CTA nổi bật, cảnh báo hết giờ)

### Neutral & Surfaces
- `--bg-page: #F8FAFC`
- `--bg-surface: #FFFFFF`
- `--bg-subtle: #F1F5F9`
- `--border-default: #E2E8F0`
- `--border-strong: #CBD5E1`

### Typography Colors
- `--text-primary: #0F172A`
- `--text-secondary: #475569`
- `--text-muted: #94A3B8`

### Semantic / Grading Colors
- `--status-correct-bg: #ECFDF5` | `--status-correct-text: #065F46` | `--status-correct-border: #10B981`
- `--status-wrong-bg: #FEF2F2` | `--status-wrong-text: #991B1B` | `--status-wrong-border: #EF4444`
- `--status-flagged: #FEF3C7`

## 3. Typography
- UI & Headings: `Plus Jakarta Sans` hoặc `Inter`
- Reading Passage: `Inter` hoặc `Source Serif 4` / `Merriweather` (16–17px, line-height 1.75, max-width 68ch)
- Monospace (Timer / Band Score / Code): `JetBrains Mono` (`tabular-nums`)
- H1: 32–36px / 700 / 1.25; H2: 24px / 700 / 1.3; H3: 18px / 600 / 1.4; Body: 15–16px / 400 / 1.6
- Không viết hoa toàn bộ (ALL CAPS) cho đoạn văn dài; chỉ dùng `uppercase tracking-wider` cho nhãn nhỏ (11–12px).

## 4. Layout, Spacing & Elevation
- Container max-width: `1280px` cho tổng quan / khóa học; `100%` (split-screen) cho phòng thi.
- Spacing: bội số 4px.
- Radius: Card `12px` (`rounded-xl`), Button/Input/Select `8px` (`rounded-lg`), Badge/Pill/Tag `6px` hoặc `9999px`.
- Shadow tối giản, ưu tiên `1px solid var(--border-default)`.

## 5. Core Component Rules
- **Buttons**: Primary CTA `height 40–44px`, `padding 0 20px`, `font-weight 600`, `--color-primary`. Secondary CTA nền trắng, viền `1px solid var(--border-strong)`, chữ `--text-primary`. Luôn có `focus-visible:ring-2`.
- **CourseCard**: Tag kỹ năng -> Tiêu đề (tối đa 2 dòng) -> Metadata (tối đa 3 thông tin phụ) -> Thanh tiến độ hoặc nút bắt đầu.
- **Exam / Practice Workspace**: Split-pane desktop, 2 tab mobile (`[Bài đọc] | [Câu hỏi]`), sticky header (`tabular-nums`, A-/A+, Nộp bài), Question Palette 3 trạng thái.
- **Explanation / Vocabulary Callout**: Nền `--color-primary-soft`, viền trái `4px solid var(--color-primary)`, padding `16px`.

## 6. Anti-Patterns
- Cấm gradient tím/xanh bóng bẩy.
- Cấm glassmorphism đè lên văn bản học thuật.
- Cấm animation nảy (bounce), parallax, auto-play carousel.
- Cấm tự tạo màu hex ngoài bảng token trên.
