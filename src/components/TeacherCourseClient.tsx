"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Folder,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ALWAYS_OPEN_DATE_ISO,
  isTestAlwaysOpen,
  toLocalInputValue,
} from "@/lib/test-schedule";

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

interface CourseFolder {
  id: string;
  name: string;
  order: number;
}

interface Test {
  id: string;
  folderId?: string | null;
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
  isPublished?: boolean;
  _count: { questions: number; attempts: number; questionGroups?: number };
}

interface DictationItem {
  id: string;
  sentence: string;
  audioUrl: string | null;
}

interface Props {
  course: {
    id: string;
    title: string;
    description: string;
    subject: { name: string; slug: string };
    folders?: CourseFolder[];
    materials: Material[];
    flashcards: Flashcard[];
    dictationItems?: DictationItem[];
    tests: Test[];
  };
}

function sanitizeIntInput(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.replace(/^0+(?=\d)/, "");
}

export default function TeacherCourseClient({ course }: Props) {
  const [tab, setTab] = useState<"tests" | "materials" | "flashcards" | "dictation">("tests");
  const [materials, setMaterials] = useState<Material[]>(course.materials);
  const [flashcards, setFlashcards] = useState<Flashcard[]>(course.flashcards);
  const [dictations, setDictations] = useState<DictationItem[]>(course.dictationItems ?? []);
  const [folders, setFolders] = useState<CourseFolder[]>(course.folders ?? []);
  const [activeFolderId, setActiveFolderId] = useState<string>("ALL");
  const [newFolderName, setNewFolderName] = useState("");
  const [testFolderId, setTestFolderId] = useState<string>("");
  const [tests, setTests] = useState<Test[]>(course.tests);
  const [fcCsv, setFcCsv] = useState("");
  const [dicSentence, setDicSentence] = useState("");
  const [dicAudioUrl, setDicAudioUrl] = useState<string | null>(null);
  const [dicCsv, setDicCsv] = useState("");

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
  const [testFormat, setTestFormat] = useState<
    "MINI_TEST" | "FULL_LENGTH" | "WRITING_SINGLE" | "WRITING_FULL"
  >("MINI_TEST");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [alwaysOpen, setAlwaysOpen] = useState(false);
  const [openAt, setOpenAt] = useState(toLocalInputValue(now));
  const [closeAt, setCloseAt] = useState(toLocalInputValue(nextWeek));
  const [maxTabSwitches, setMaxTabSwitches] = useState("3");
  const [allowRetake, setAllowRetake] = useState(true);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleOptions, setShuffleOptions] = useState(false);
  const [reviewPolicy, setReviewPolicy] = useState<"IMMEDIATE" | "AFTER_CLOSE">(
    "IMMEDIATE"
  );

  // Schedule edit modal
  const [scheduleTarget, setScheduleTarget] = useState<Test | null>(null);
  const [schedAlwaysOpen, setSchedAlwaysOpen] = useState(false);
  const [schedOpenAt, setSchedOpenAt] = useState("");
  const [schedCloseAt, setSchedCloseAt] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);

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
        folderId: testFolderId || (activeFolderId !== "ALL" && activeFolderId !== "NONE" ? activeFolderId : null),
        title: testTitle,
        description: testDesc,
        format: testFormat,
        durationMinutes: Math.max(1, Number(durationMinutes) || (testFormat === "FULL_LENGTH" ? 60 : 20)),
        openAt: alwaysOpen
          ? ALWAYS_OPEN_DATE_ISO
          : new Date(openAt).toISOString(),
        closeAt: alwaysOpen
          ? null
          : closeAt
            ? new Date(closeAt).toISOString()
            : null,
        maxTabSwitches: Math.max(1, Number(maxTabSwitches) || 3),
        allowRetake,
        shuffleQuestions,
        shuffleOptions,
        reviewPolicy,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setTests((prev) => [
        {
          ...data.test,
          _count: data.test._count ?? {
            questions: 0,
            attempts: 0,
            questionGroups: testFormat === "FULL_LENGTH" ? 3 : 0,
          },
        },
        ...prev,
      ]);
      setTestTitle("");
      setTestDesc("");
    } else {
      alert(data.error || "Lỗi tạo bài kiểm tra");
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    const res = await fetch(`/api/courses/${course.id}/folders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed, order: folders.length + 1 }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.folder) {
      setFolders((prev) => [...prev, data.folder]);
      setNewFolderName("");
    } else {
      alert(data.error || "Không thể tạo thư mục");
    }
  }

  async function handleDeleteFolder(folderId: string, name: string) {
    if (!confirm(`Xóa thư mục "${name}"? Các bài kiểm tra bên trong sẽ không bị xóa.`)) return;
    const res = await fetch(`/api/courses/${course.id}/folders/${folderId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      setTests((prev) =>
        prev.map((t) => (t.folderId === folderId ? { ...t, folderId: null } : t))
      );
      if (activeFolderId === folderId) setActiveFolderId("ALL");
    } else {
      alert("Không thể xóa thư mục");
    }
  }

  async function handleMoveTestFolder(testId: string, nextFolderId: string) {
    const res = await fetch(`/api/tests/${testId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId: nextFolderId || null }),
    });
    if (res.ok) {
      setTests((prev) =>
        prev.map((t) =>
          t.id === testId ? { ...t, folderId: nextFolderId || null } : t
        )
      );
    } else {
      alert("Không thể chuyển thư mục");
    }
  }

  const visibleTests =
    activeFolderId === "ALL"
      ? tests
      : activeFolderId === "NONE"
        ? tests.filter((t) => !t.folderId)
        : tests.filter((t) => t.folderId === activeFolderId);

  async function handleDeleteTest(id: string) {
    if (!confirm("Xóa bài kiểm tra này?")) return;
    const res = await fetch(`/api/tests/${id}`, { method: "DELETE" });
    if (res.ok) setTests((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleTogglePublish(t: Test) {
    const nextPublished = !(t.isPublished ?? true);
    const res = await fetch(`/api/tests/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: nextPublished }),
    });
    if (res.ok) {
      setTests((prev) =>
        prev.map((item) =>
          item.id === t.id ? { ...item, isPublished: nextPublished } : item
        )
      );
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Không thể cập nhật trạng thái xuất bản");
    }
  }

  async function handleDuplicateTest(t: Test) {
    const res = await fetch(`/api/tests/${t.id}/duplicate`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.test) {
      setTests((prev) => [data.test, ...prev]);
    } else {
      alert(data.error || "Không thể nhân bản đề thi");
    }
  }

  function openScheduleModal(t: Test) {
    const isOpen = isTestAlwaysOpen(t.openAt, t.closeAt);
    const defaultNow = new Date();
    const defaultClose = new Date(defaultNow.getTime() + 7 * 24 * 60 * 60 * 1000);
    setScheduleTarget(t);
    setSchedAlwaysOpen(isOpen);
    setSchedOpenAt(
      isOpen
        ? toLocalInputValue(defaultNow)
        : toLocalInputValue(new Date(t.openAt))
    );
    setSchedCloseAt(
      t.closeAt
        ? toLocalInputValue(new Date(t.closeAt))
        : isOpen
          ? toLocalInputValue(defaultClose)
          : ""
    );
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!scheduleTarget) return;
    setSavingSchedule(true);
    try {
      const payload = schedAlwaysOpen
        ? { alwaysOpen: true }
        : {
            alwaysOpen: false,
            openAt: new Date(schedOpenAt).toISOString(),
            closeAt: schedCloseAt ? new Date(schedCloseAt).toISOString() : null,
          };
      const res = await fetch(`/api/tests/${scheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.test) {
        setTests((prev) =>
          prev.map((item) =>
            item.id === scheduleTarget.id
              ? {
                  ...item,
                  openAt: data.test.openAt,
                  closeAt: data.test.closeAt,
                }
              : item
          )
        );
        setScheduleTarget(null);
      } else {
        alert(data.error || "Không thể cập nhật lịch mở bài");
      }
    } finally {
      setSavingSchedule(false);
    }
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
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Loại bài kiểm tra (Chuẩn DOL / IELTS)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTestFormat("MINI_TEST");
                      setDurationMinutes("20");
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      testFormat === "MINI_TEST"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div className="text-xs font-bold">Mini Test</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Luyện nhanh • mặc định 20 phút
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestFormat("FULL_LENGTH");
                      setDurationMinutes("60");
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      testFormat === "FULL_LENGTH"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div className="text-xs font-bold">Full Length (3 Passage)</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Tự tạo sẵn 3 Passage • 60 phút
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestFormat("WRITING_SINGLE");
                      setDurationMinutes("40");
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      testFormat === "WRITING_SINGLE"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div className="text-xs font-bold">Writing (1 Task)</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Đề cố định bên trái • 40 phút
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestFormat("WRITING_FULL");
                      setDurationMinutes("60");
                    }}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      testFormat === "WRITING_FULL"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <div className="text-xs font-bold">Writing Full (2 Task)</div>
                    <div className="mt-0.5 text-[11px] opacity-80">
                      Task 1 (150w) + Task 2 (250w) • 60p
                    </div>
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={testTitle}
                onChange={(e) => setTestTitle(e.target.value)}
                placeholder="Tiêu đề bài kiểm tra"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 outline-none focus:border-[var(--color-primary)]"
              />
              {folders.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Thư mục trong khóa học
                  </label>
                  <select
                    value={testFolderId}
                    onChange={(e) => setTestFolderId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                  >
                    <option value="">Không phân thư mục</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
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
                    type="text"
                    inputMode="numeric"
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(sanitizeIntInput(e.target.value))}
                    placeholder="30"
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Giới hạn chuyển tab
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={maxTabSwitches}
                    onChange={(e) => setMaxTabSwitches(sanitizeIntInput(e.target.value))}
                    placeholder="3"
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Chế độ mở bài
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAlwaysOpen(false)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      !alwaysOpen
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    Đặt hạn giờ (mở/đóng)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlwaysOpen(true)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      alwaysOpen
                        ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    Mở thoải mái
                  </button>
                </div>
              </div>
              {!alwaysOpen ? (
                <>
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
                </>
              ) : (
                <div className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] p-3 text-xs text-[var(--status-correct-text)]">
                  Bài kiểm tra sẽ luôn mở cho học sinh vào làm bất cứ lúc nào (có thể chuyển lại sang đặt hạn giờ bất kỳ lúc nào).
                </div>
              )}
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
            {/* Folder filter & management bar */}
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3.5 shadow-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Folder className="h-4 w-4 text-[var(--color-primary)]" />
                  Thư mục con ({folders.length})
                </span>
                <form onSubmit={handleCreateFolder} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Tên thư mục mới..."
                    className="h-8 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs outline-none focus:border-[var(--color-primary)]"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--color-primary)] px-2.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm
                  </button>
                </form>
              </div>
              {folders.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveFolderId("ALL")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      activeFolderId === "ALL"
                        ? "border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                        : "border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    Tất cả ({tests.length})
                  </button>
                  {folders.map((f) => {
                    const count = tests.filter((t) => t.folderId === f.id).length;
                    return (
                      <div key={f.id} className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => setActiveFolderId(f.id)}
                          className={`rounded-l-lg px-2.5 py-1 text-xs font-semibold transition ${
                            activeFolderId === f.id
                              ? "border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                              : "border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {f.name} ({count})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFolder(f.id, f.name)}
                          title={`Xóa thư mục ${f.name}`}
                          className="rounded-r-lg border border-l-0 border-[var(--border-default)] bg-[var(--bg-surface)] px-1.5 py-1 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                  {tests.some((t) => !t.folderId) && (
                    <button
                      type="button"
                      onClick={() => setActiveFolderId("NONE")}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        activeFolderId === "NONE"
                          ? "border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                          : "border border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      Chưa phân loại ({tests.filter((t) => !t.folderId).length})
                    </button>
                  )}
                </div>
              )}
            </div>

            {visibleTests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa có bài kiểm tra nào trong mục này.
              </div>
            ) : (
              visibleTests.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-[var(--text-primary)]">{t.title}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            (t.isPublished ?? true)
                              ? "border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                              : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                          }`}
                        >
                          {(t.isPublished ?? true) ? "Đã xuất bản" : "Bản nháp"}
                        </span>
                        {(t._count.questionGroups ?? 0) >= 3 && (
                          <span className="rounded-full bg-[var(--color-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                            Full Length ({t._count.questionGroups} Passage)
                          </span>
                        )}
                        {folders.length > 0 && (
                          <select
                            value={t.folderId ?? ""}
                            onChange={(e) => handleMoveTestFolder(t.id, e.target.value)}
                            title="Chuyển thư mục"
                            className="rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)] outline-none"
                          >
                            <option value="">Chưa phân loại</option>
                            {folders.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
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
                        {isTestAlwaysOpen(t.openAt, t.closeAt) ? (
                          <span className="font-semibold text-[var(--status-correct-text)]">
                            Mở thoải mái (không giới hạn ngày giờ)
                          </span>
                        ) : (
                          <>
                            Mở: {new Date(t.openAt).toLocaleString("vi-VN")}
                            {t.closeAt
                              ? ` • Đóng: ${new Date(t.closeAt).toLocaleString("vi-VN")}`
                              : ""}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/student/tests/${t.id}/take`}
                        target="_blank"
                        title="Xem thử giao diện phòng thi giống học sinh"
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-2.5 py-2 text-xs font-semibold text-[var(--color-primary)] hover:opacity-90"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem thử
                      </Link>
                      <button
                        onClick={() => openScheduleModal(t)}
                        title="Đổi giữa Mở thoải mái và Đặt hạn giờ"
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Lịch mở
                      </button>
                      <button
                        onClick={() => handleTogglePublish(t)}
                        title={(t.isPublished ?? true) ? "Chuyển về bản nháp (ẩn khỏi học sinh)" : "Xuất bản cho học sinh"}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        {(t.isPublished ?? true) ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Ẩn (Nháp)
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Xuất bản
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDuplicateTest(t)}
                        title="Nhân bản đề thi (tạo bản nháp mới)"
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Nhân bản
                      </button>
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

            <div className="mt-6 border-t border-[var(--border-default)] pt-4">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Import nhanh CSV (word,phonetic,meaning,example)
              </p>
              <textarea
                rows={3}
                value={fcCsv}
                onChange={(e) => setFcCsv(e.target.value)}
                placeholder={"Resilient,/rɪˈzɪl.jənt/,Kiên cường,She is very resilient."}
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  const lines = fcCsv
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const items = lines.map((line) => {
                    const [word = "", phonetic = "", meaning = "", example = ""] =
                      line.split(",").map((c) => c.trim());
                    return { word, phonetic, meaning, example };
                  });
                  const res = await fetch("/api/flashcards", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ courseId: course.id, items }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    alert(`Đã import ${data.count} flashcard!`);
                    window.location.reload();
                  } else {
                    alert(data.error || "Lỗi import CSV");
                  }
                }}
                className="mt-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)]"
              >
                Import Flashcard CSV
              </button>
            </div>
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

      {tab === "dictation" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Thêm câu chép chính tả
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/dictation", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    courseId: course.id,
                    sentence: dicSentence,
                    audioUrl: dicAudioUrl,
                  }),
                });
                const data = await res.json();
                if (res.ok) {
                  setDictations((prev) => [...prev, data.item]);
                  setDicSentence("");
                  setDicAudioUrl(null);
                } else {
                  alert(data.error || "Lỗi thêm câu chính tả");
                }
              }}
              className="mt-4 space-y-3 text-sm"
            >
              <textarea
                rows={3}
                required
                value={dicSentence}
                onChange={(e) => setDicSentence(e.target.value)}
                placeholder="Nhập câu tiếng Anh (VD: The quick brown fox jumps over the lazy dog.)"
                className="w-full rounded-lg border border-[var(--border-strong)] p-3 text-sm outline-none focus:border-[var(--color-primary)]"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]">
                <Upload className="h-3.5 w-3.5" />
                {dicAudioUrl
                  ? "Đã tải Audio"
                  : "Upload Audio (tùy chọn — nếu bỏ trống sẽ dùng Web Speech)"}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const fd = new FormData();
                    fd.append("file", file);
                    const res = await fetch("/api/upload", {
                      method: "POST",
                      body: fd,
                    });
                    const data = await res.json();
                    if (res.ok) setDicAudioUrl(data.fileUrl);
                  }}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary)] py-2.5 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <Plus className="h-4 w-4" />
                Thêm câu chính tả
              </button>
            </form>

            <div className="mt-6 border-t border-[var(--border-default)] pt-4">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Import nhiều câu (mỗi dòng 1 câu)
              </p>
              <textarea
                rows={3}
                value={dicCsv}
                onChange={(e) => setDicCsv(e.target.value)}
                placeholder={"Practice makes perfect.\nConsistency is the key to success."}
                className="mt-2 w-full rounded-lg border border-[var(--border-strong)] p-2.5 font-mono text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  const items = dicCsv
                    .split(/\r?\n/)
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((sentence) => ({ sentence }));
                  const res = await fetch("/api/dictation", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ courseId: course.id, items }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    alert(`Đã import ${data.count} câu chính tả!`);
                    window.location.reload();
                  } else {
                    alert(data.error || "Lỗi import");
                  }
                }}
                className="mt-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)]"
              >
                Import danh sách câu
              </button>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {dictations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa có câu chép chính tả nào.
              </div>
            ) : (
              dictations.map((d, idx) => (
                <div
                  key={d.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 shadow-xs"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                      Câu {idx + 1}
                    </span>
                    <p className="mt-1 text-sm text-[var(--text-primary)]">
                      {d.sentence}
                    </p>
                    {d.audioUrl && (
                      <audio controls className="mt-2 h-8 w-64" src={d.audioUrl} />
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      const res = await fetch(`/api/dictation/${d.id}`, {
                        method: "DELETE",
                      });
                      if (res.ok) {
                        setDictations((prev) =>
                          prev.filter((item) => item.id !== d.id)
                        );
                      }
                    }}
                    className="rounded-lg border border-[var(--border-default)] p-2 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Schedule Edit Modal */}
      {scheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Điều chỉnh lịch mở bài kiểm tra
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Đề: <strong>{scheduleTarget.title}</strong>
            </p>
            <form onSubmit={handleSaveSchedule} className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSchedAlwaysOpen(false)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    !schedAlwaysOpen
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  Đặt hạn giờ (mở/đóng)
                </button>
                <button
                  type="button"
                  onClick={() => setSchedAlwaysOpen(true)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    schedAlwaysOpen
                      ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  Mở thoải mái
                </button>
              </div>

              {!schedAlwaysOpen ? (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Ngày giờ mở bài
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={schedOpenAt}
                      onChange={(e) => setSchedOpenAt(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Ngày giờ đóng bài (tùy chọn)
                    </label>
                    <input
                      type="datetime-local"
                      value={schedCloseAt}
                      onChange={(e) => setSchedCloseAt(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] p-3 text-xs text-[var(--status-correct-text)]">
                  Học sinh có thể vào làm bất cứ lúc nào (không giới hạn ngày mở/đóng).
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleTarget(null)}
                  className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingSchedule}
                  className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                >
                  {savingSchedule ? "Đang lưu..." : "Lưu lịch mở"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
