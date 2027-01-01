import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const createStudentSchema = z.object({
  name: z.string().min(2, "Họ tên tối thiểu 2 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
  subjectIds: z.array(z.string()).default([]),
});

export const assignSubjectsSchema = z.object({
  subjectIds: z.array(z.string()),
});

export const assignCoursesSchema = z.object({
  courseIds: z.array(z.string()),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự"),
});

export const courseSchema = z.object({
  subjectId: z.string().min(1),
  title: z.string().min(2, "Tên khóa học tối thiểu 2 ký tự"),
  description: z.string().default(""),
  order: z.number().int().default(0),
});

export const materialSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().min(2, "Tiêu đề tài liệu tối thiểu 2 ký tự"),
  description: z.string().default(""),
  content: z.string().default(""),
  fileUrl: z.string().nullable().optional(),
  fileName: z.string().nullable().optional(),
});

export const flashcardSchema = z.object({
  courseId: z.string().min(1),
  word: z.string().min(1, "Vui lòng nhập từ vựng"),
  phonetic: z.string().default(""),
  meaning: z.string().min(1, "Vui lòng nhập nghĩa"),
  example: z.string().default(""),
  order: z.number().int().default(0),
});

export const courseFolderSchema = z.object({
  name: z.string().min(1, "Tên thư mục không được trống").max(80),
  order: z.number().int().default(0),
});

export const testSchema = z.object({
  courseId: z.string().min(1),
  folderId: z.string().nullable().optional(),
  title: z.string().min(2, "Tên bài kiểm tra tối thiểu 2 ký tự"),
  description: z.string().default(""),
  mode: z.enum(["EXAM", "PRACTICE"]).default("EXAM"),
  isPublished: z.boolean().default(true),
  durationMinutes: z.number().int().min(1).max(300),
  openAt: z.string().min(1),
  closeAt: z.string().nullable().optional(),
  maxTabSwitches: z.number().int().min(1).max(20).default(3),
  allowRetake: z.boolean().default(true),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
  reviewPolicy: z.enum(["IMMEDIATE", "AFTER_CLOSE"]).default("IMMEDIATE"),
  format: z
    .enum(["MINI_TEST", "FULL_LENGTH", "WRITING_SINGLE", "WRITING_FULL"])
    .default("MINI_TEST"),
});

export const questionGroupSchema = z.object({
  title: z.string().default(""),
  passageText: z.string().default(""),
  audioUrl: z.string().nullable().optional(),
  transcript: z.string().default(""),
  audioPlayLimit: z.number().int().min(1).max(20).nullable().optional(),
  order: z.number().int().default(0),
});

export const questionTypeEnum = z.enum([
  "MULTIPLE_CHOICE",
  "MULTI_SELECT",
  "TRUE_FALSE_NOT_GIVEN",
  "YES_NO_NOT_GIVEN",
  "MATCHING",
  "FILL_BLANK",
  "WRITING",
  "SPEAKING",
]);

export const questionSchema = z.object({
  groupId: z.string().nullable().optional(),
  order: z.number().int().default(0),
  type: questionTypeEnum.default("MULTIPLE_CHOICE"),
  prompt: z.string().min(1, "Nội dung câu hỏi không được trống"),
  options: z.array(z.string()).nullable().optional(),
  correctAnswer: z.string().default(""),
  points: z.number().positive().default(1),
  explanation: z.string().default(""),
  evidence: z.string().nullable().optional(),
  skillTag: z.string().nullable().optional(),
}).refine(
  (data) =>
    data.type === "WRITING" ||
    data.type === "SPEAKING" ||
    data.correctAnswer.trim().length > 0,
  { message: "Vui lòng nhập đáp án đúng", path: ["correctAnswer"] }
);

export const bulkImportQuestionsSchema = z.object({
  questions: z.array(questionSchema).min(1, "Cần ít nhất 1 câu hỏi"),
});
