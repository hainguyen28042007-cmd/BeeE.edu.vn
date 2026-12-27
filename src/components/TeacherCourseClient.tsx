"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

interface Material {
  id: string;
  title: string;
  description: string;
  content: string;
  fileUrl: string | null;
  fileName: string | null;
}

interface Flashcard {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
}

interface Test {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  openAt: string;
  closeAt: string | null;
  maxTabSwitches: number;
  allowRetake: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  reviewPolicy: string;
  _count: { questions: number; attempts: number };
}

interface Props {
  course: {
    id: string;
    title: string;
    description: string;
    subject: { name: string; slug: string };
    materials: Material[];
    flashcards: Flashcard[];
    tests: Test[];
  };
}

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TeacherCourseClient({ course }: Props) {
  const [tab, setTab] = useState<"tests" | "materials" | "flashcards">("tests");
  const [materials, setMaterials] = useState<Material[]>(course.materials);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(course.flashcards);
  const [tests, setTests] = useState<Test[]>(course.tests);

  // Material form
  const [matTitle, setMatTitle] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matContent, setMatContent] = useState("");
  const [matFile, setMatFile] = useState<{ url: string; name: string } | null>(
    null
  );
  const [uploading, setUploading] = useState(false);

  // Flashcard form
  const [fcWord, setFcWord] = useState("");
  const [fcPhonetic, setFcPhonetic] = useState("");
  const [fcMeaning, setFcMeaning] = useState("");
  const [fcExample, setFcExample] = useState("");

  // Test form
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const [testTitle, setTestTitle] = useState("");
  const [testDesc, setTestDesc] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [openAt, setOpenAt] = useState(toLocalInputValue(now));
  const [closeAt, setCloseAt] = useState(toLocalInputValue(nextWeek));
  const [maxTabSwitches, setMaxTabSwitches] = useState(3);
  const [allowRetake, setAllowRetake] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [reviewPolicy, setReviewPolicy] = useState<"IMMEDIATE" | "AFTER_CLOSE">(
    "IMMEDIATE"
  );

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) {
        setMatFile({ url: data.fileUrl, name: data.fileName });
      } else {
        alert(data.error || "Upload thất bại");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleAddMaterial(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        title: matTitle,
        description: matDesc,
        content: matContent,
        fileUrl: matFile?.url ?? null,
        fileName: matFile?.name ?? null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMaterials((prev) => [data.material, ...prev]);
      setMatTitle("");
      setMatDesc("");
      setMatContent("");
      setMatFile(null);
    } else {
      alert(data.error || "Lỗi thêm tài liệu");
    }
  }

  async function handleDeleteMaterial(id: string) {
    const res = await fetch(`/api/materials/${id}`, { method: "DELETE" });
    if (res.ok) setMaterials((prev) => prev.filter((m) => m.id !== id));
  }

  async function handleAddFlashcard(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        word: fcWord,
        phonetic: fcPhonetic,
        meaning: fcMeaning,
        example: fcExample,
        order: flashcards.length + 1,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFlashcards((prev) => [...prev, data.flashcard]);
      setFcWord("");
      setFcPhonetic("");
      setFcMeaning("");
      setFcExample("");
    } else {
      alert(data.error || "Lỗi thêm flashcard");
    }
  }

  async function handleDeleteFlashcard(id: string) {
    const res = await fetch(`/api/flashcards/${id}`, { method: "DELETE" });
    if (res.ok) setFlashcards((prev) => prev.filter((f) => f.id !== id));
  }

  async function handleCreateTest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        title: testTitle,
        description: testDesc,
        durationMinutes: Number(durationMinutes),
        openAt: new Date(openAt).toISOString(),
        closeAt: closeAt ? new Date(closeAt).toISOString() : null,
        maxTabSwitches: Number(maxTabSwitches),
        allowRetake,
        shuffleQuestions,
        shuffleOptions,
        reviewPolicy,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTests((prev) => [
        { ...data.test, _count: { questions: 0, attempts: 0 } },
        ...prev,
      ]);
      setTestTitle("");
      setTestDesc("");
    } else {
      alert(data.error || "Lỗi tạo bài kiểm tra");
    }
  }

  async function handleDeleteTest(id: string) {
    if (!confirm("Xóa bài kiểm tra này?")) return;
    const res = await fetch(`/api/tests/${id}`, { method: "DELETE" });
    if (res.ok) setTests((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/teacher"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Dashboard
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <span className="rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-primary)]">
            {course.subject.name}
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{course.title}</h1>
        </div>
        {course.description && (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{course.description}</p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-default)] pb-3">
        <button
          onClick={() => setTab("tests")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "tests"
              ? "bg-[var(--color-primary)] text-white"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <Clock className="h-4 w-4" />
          Bài kiểm tra ({tests.length})
        </button>
        <button
          onClick={() => setTab("materials")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "materials"
              ? "bg-[var(--color-primary)] text-white"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <FileText className="h-4 w-4" />
          Tài liệu học tập ({materials.length})
        </button>
        <button
          onClick={() => setTab("flashcards")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "flashcards"
              ? "bg-[var(--color-primary)] text-white"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Flashcard ({flashcards.length})
        </button>
      </div>

      {tab === "tests" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Tạo bài kiểm tra mới
            </h2>
            <form onSubmit={handleCreateTest} className="mt-4 space-y-3 text-sm">
              <input
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="Tiêu đề bài kiểm tra"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <textarea
                rows={2}
                value={testDesc}
                onChange={(e) => setTestDesc(e.target.value)}
                placeholder="Hướng dẫn / mô tả bài kiểm tra"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Thời gian làm (phút)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Giới hạn chuyển tab
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxTabSwitches}
                    onChange={(e) => setMaxTabSwitches(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Ngày giờ mở bài
                </label>
                <input
                  type="datetime-local"
                  required
                  value={openAt}
                  onChange={(e) => setOpenAt(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Ngày giờ đóng bài (tùy chọn)
                </label>
                <input
                  type="datetime-local"
                  value={closeAt}
                  onChange={(e) => setCloseAt(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Xem lại lỗi sai & đáp án đúng
                </label>
                <select
                  value={reviewPolicy}
                  onChange={(e) =>
                    setReviewPolicy(
                      e.target.value as "IMMEDIATE" | "AFTER_CLOSE"
                    )
                  }
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                >
                  <option value="IMMEDIATE">Xem ngay sau khi nộp bài</option>
                  <option value="AFTER_CLOSE">
                    Chỉ mở xem đáp án sau giờ đóng bài
                  </option>
                </select>
              </div>
              <div className="space-y-1.5 pt-1 text-xs text-[var(--text-primary)]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={allowRetake}
                    onChange={(e) => setAllowRetake(e.target.checked)}
                  />
                  Cho phép học sinh làm lại nhiều lần
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={(e) => setShuffleQuestions(e.target.checked)}
                  />
                  Xáo trộn thứ tự câu hỏi
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={shuffleOptions}
                    onChange={(e) => setShuffleOptions(e.target.checked)}
                  />
                  Xáo trộn thứ tự đáp án A/B/C/D
                </label>
              </div>
              {allowRetake && reviewPolicy === "IMMEDIATE" && (
                <div className="rounded-xl border border-[var(--color-accent)] bg-[var(--status-flagged)] p-3 text-xs text-[var(--text-primary)]">
                  <strong>Cảnh báo cấu hình:</strong> Cho phép làm lại nhiều lần kết hợp với &ldquo;Xem ngay sau khi nộp&rdquo; sẽ khiến học sinh biết đáp án đúng trước khi làm lại lần sau.
                </div>
              )}
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] py-2.5 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <Plus className="h-4 w-4" />
                Tạo bài kiểm tra
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {tests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa có bài kiểm tra nào trong khóa học này.
              </div>
            ) : (
              tests.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[var(--text-primary)]">{t.title}</h3>
                      {t.description && (
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {t.description}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">
                          {t.durationMinutes} phút
                        </span>
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-1">
                          {t._count.questions} câu hỏi
                        </span>
                        <span className="rounded-md bg-[var(--status-flagged)] px-2 py-1 text-[var(--color-accent)]">
                          Tối đa {t.maxTabSwitches} lần chuyển tab
                        </span>
                        <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-1 text-[var(--color-primary)]">
                          {t._count.attempts} lượt làm
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Mở: {new Date(t.openAt).toLocaleString("vi-VN")}
                        {t.closeAt
                          ? ` • Đóng: ${new Date(t.closeAt).toLocaleString("vi-VN")}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/teacher/tests/${t.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        Soạn đề & Điểm
                      </Link>
                      <button
                        onClick={() => handleDeleteTest(t.id)}
                        className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "materials" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Đăng tài liệu học tập
            </h2>
            <form onSubmit={handleAddMaterial} className="mt-4 space-y-3 text-sm">
              <input
                type="text"
                required
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                placeholder="Tiêu đề tài liệu"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <input
                type="text"
                value={matDesc}
                onChange={(e) => setMatDesc(e.target.value)}
                placeholder="Mô tả ngắn"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <textarea
                rows={4}
                value={matContent}
                onChange={(e) => setMatContent(e.target.value)}
                placeholder="Nội dung ghi chú / bài giảng..."
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-page)]">
                  <Upload className="h-4 w-4" />
                  {uploading
                    ? "Đang tải lên..."
                    : matFile
                      ? `Đã chọn: ${matFile.name}`
                      : "Đính kèm file (PDF, DOCX, Ảnh, MP3)"}
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] py-2.5 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <Plus className="h-4 w-4" />
                Thêm tài liệu
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {materials.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa có tài liệu nào.
              </div>
            ) : (
              materials.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[var(--text-primary)]">{m.title}</h3>
                      {m.description && (
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          {m.description}
                        </p>
                      )}
                      {m.content && (
                        <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--bg-page)] p-3 font-sans text-xs text-[var(--text-primary)]">
                          {m.content}
                        </pre>
                      )}
                      {m.fileUrl && (
                        <a
                          href={m.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Tải xuống: {m.fileName || "Tệp đính kèm"}
                        </a>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteMaterial(m.id)}
                      className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "flashcards" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Thêm Flashcard từ vựng
            </h2>
            <form onSubmit={handleAddFlashcard} className="mt-4 space-y-3 text-sm">
              <input
                type="text"
                required
                value={fcWord}
                onChange={(e) => setFcWord(e.target.value)}
                placeholder="Từ vựng (VD: Ubiquitous)"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <input
                type="text"
                value={fcPhonetic}
                onChange={(e) => setFcPhonetic(e.target.value)}
                placeholder="Phiên âm (VD: /juːˈbɪk.wɪ.təs/)"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <input
                type="text"
                required
                value={fcMeaning}
                onChange={(e) => setFcMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <textarea
                rows={2}
                value={fcExample}
                onChange={(e) => setFcExample(e.target.value)}
                placeholder="Câu ví dụ minh họa..."
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] py-2.5 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <Plus className="h-4 w-4" />
                Thêm Flashcard
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {flashcards.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa có flashcard nào.
              </div>
            ) : (
              flashcards.map((fc) => (
                <div
                  key={fc.id}
                  className="flex items-start justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{fc.word}</span>
                      {fc.phonetic && (
                        <span className="text-xs text-[var(--text-secondary)]">
                          {fc.phonetic}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--color-primary)]">
                      {fc.meaning}
                    </p>
                    {fc.example && (
                      <p className="mt-1 text-xs italic text-[var(--text-secondary)]">
                        &ldquo;{fc.example}&rdquo;
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteFlashcard(fc.id)}
                    className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
