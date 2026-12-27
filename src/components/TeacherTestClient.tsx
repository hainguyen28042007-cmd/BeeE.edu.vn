"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileUp,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { isTestAlwaysOpen, toLocalInputValue } from "@/lib/test-schedule";

interface QuestionGroup {
  id: string;
  title: string;
  passageText: string;
  audioUrl: string | null;
  transcript?: string;
  audioPlayLimit?: number | null;
}

interface Question {
  id: string;
  groupId: string | null;
  order: number;
  type: string;
  prompt: string;
  optionsJson: string | null;
  correctAnswer: string;
  points: number;
  explanation: string;
  evidence?: string | null;
  skillTag?: string | null;
}

interface Attempt {
  id: string;
  mode?: string;
  status: string;
  score: number;
  maxScore: number;
  tabSwitchCount: number;
  startedAt: string;
  submittedAt: string | null;
  student: { id: string; name: string; email: string };
  answers?: { questionId: string; isCorrect: boolean }[];
}

interface TestVocab {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
}

interface Props {
  test: {
    id: string;
    title: string;
    description: string;
    durationMinutes: number;
    maxTabSwitches: number;
    openAt: string;
    closeAt: string | null;
    isPublished?: boolean;
    bandConversionJson?: string | null;
    course: { id: string; title: string; subject: { name: string } };
    questionGroups: QuestionGroup[];
    questions: Question[];
    vocabList?: TestVocab[];
    attempts: Attempt[];
  };
}

export default function TeacherTestClient({ test }: Props) {
  const router = useRouter();
  const [isPublished, setIsPublished] = useState(test.isPublished ?? true);
  const [openAt, setOpenAt] = useState(test.openAt);
  const [closeAt, setCloseAt] = useState<string | null>(test.closeAt);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [schedAlwaysOpen, setSchedAlwaysOpen] = useState(
    isTestAlwaysOpen(test.openAt, test.closeAt)
  );
  const [schedOpenAt, setSchedOpenAt] = useState("");
  const [schedCloseAt, setSchedCloseAt] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [tab, setTab] = useState<"questions" | "results" | "settings">("questions");
  const [groups, setGroups] = useState<QuestionGroup[]>(test.questionGroups);
  const [questions, setQuestions] = useState<Question[]>(test.questions);
  const [vocabList, setVocabList] = useState<TestVocab[]>(test.vocabList ?? []);
  const [vWord, setVWord] = useState("");
  const [vPhonetic, setVPhonetic] = useState("");
  const [vMeaning, setVMeaning] = useState("");
  const [vExample, setVExample] = useState("");
  const [bandJson, setBandJson] = useState(
    test.bandConversionJson ||
      '[\n  { "minScore": 35, "band": 8.0 },\n  { "minScore": 30, "band": 7.0 },\n  { "minScore": 23, "band": 6.0 },\n  { "minScore": 15, "band": 5.0 }\n]'
  );

  // Group form
  const [groupTitle, setGroupTitle] = useState("");
  const [passageText, setPassageText] = useState("");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [audioPlayLimit, setAudioPlayLimit] = useState<string>("");
  const [uploadingAudio, setUploadingAudio] = useState(false);

  // Single question form
  const [groupId, setGroupId] = useState<string>("");
  const [qType, setQType] = useState<
    | "MULTIPLE_CHOICE"
    | "MULTI_SELECT"
    | "TRUE_FALSE_NOT_GIVEN"
    | "YES_NO_NOT_GIVEN"
    | "MATCHING"
    | "FILL_BLANK"
    | "WRITING"
    | "SPEAKING"
  >("MULTIPLE_CHOICE");
  const [prompt, setPrompt] = useState("");
  const [opts, setOpts] = useState(["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState("0");
  const [points, setPoints] = useState(1);
  const [explanation, setExplanation] = useState("");
  const [evidence, setEvidence] = useState("");
  const [skillTag, setSkillTag] = useState("");

  // Bulk import
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState("");

  async function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok) setAudioUrl(data.fileUrl);
      else alert(data.error || "Lỗi upload audio");
    } finally {
      setUploadingAudio(false);
    }
  }

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/tests/${test.id}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: groupTitle,
        passageText,
        audioUrl,
        transcript,
        audioPlayLimit: audioPlayLimit ? Number(audioPlayLimit) : null,
        order: groups.length + 1,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setGroups((prev) => [...prev, data.group]);
      setGroupTitle("");
      setPassageText("");
      setAudioUrl(null);
      setTranscript("");
      setAudioPlayLimit("");
    } else {
      alert(data.error || "Lỗi tạo nhóm câu hỏi");
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/tests/${test.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        groupId: groupId || null,
        order: questions.length + 1,
        type: qType,
        prompt,
        options:
          qType === "MULTIPLE_CHOICE" || qType === "MULTI_SELECT" ? opts : null,
        correctAnswer,
        points: Number(points),
        explanation,
        evidence: evidence || null,
        skillTag: skillTag || null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setQuestions((prev) => [...prev, data.question]);
      setPrompt("");
      setOpts(["", "", "", ""]);
      setCorrectAnswer(qType === "MULTIPLE_CHOICE" ? "0" : "");
      setExplanation("");
      setEvidence("");
      setSkillTag("");
    } else {
      alert(data.error || "Lỗi thêm câu hỏi");
    }
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    try {
      const parsed = JSON.parse(importText);
      const list = Array.isArray(parsed) ? parsed : parsed.questions;
      const res = await fetch(`/api/tests/${test.id}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: list }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Đã import thành công ${data.count} câu hỏi!`);
        window.location.reload();
      } else {
        alert(data.error || "Lỗi import");
      }
    } catch {
      alert("JSON không hợp lệ. Vui lòng kiểm tra lại cú pháp.");
    }
  }

  async function handleDeleteQuestion(qId: string) {
    const res = await fetch(`/api/tests/${test.id}/questions/${qId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== qId));
    }
  }

  function statusLabel(status: string) {
    if (status === "SUBMITTED") return "Đã nộp / Đã chấm";
    if (status === "PENDING_REVIEW") return "Chờ chấm";
    if (status === "AUTO_SUBMITTED_TIME") return "Hết giờ (Tự nộp)";
    if (status === "AUTO_SUBMITTED_TAB") return "Vi phạm chuyển tab (Tự nộp)";
    return "Đang làm";
  }

  async function handleTogglePublish() {
    const nextPublished = !isPublished;
    const res = await fetch(`/api/tests/${test.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: nextPublished }),
    });
    if (res.ok) {
      setIsPublished(nextPublished);
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Không thể cập nhật trạng thái xuất bản");
    }
  }

  function openScheduleModal() {
    const isOpen = isTestAlwaysOpen(openAt, closeAt);
    const defaultNow = new Date();
    const defaultClose = new Date(defaultNow.getTime() + 7 * 24 * 60 * 60 * 1000);
    setSchedAlwaysOpen(isOpen);
    setSchedOpenAt(
      isOpen ? toLocalInputValue(defaultNow) : toLocalInputValue(new Date(openAt))
    );
    setSchedCloseAt(
      closeAt
        ? toLocalInputValue(new Date(closeAt))
        : isOpen
          ? toLocalInputValue(defaultClose)
          : ""
    );
    setShowScheduleModal(true);
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      const payload = schedAlwaysOpen
        ? { alwaysOpen: true }
        : {
            alwaysOpen: false,
            openAt: new Date(schedOpenAt).toISOString(),
            closeAt: schedCloseAt ? new Date(schedCloseAt).toISOString() : null,
          };
      const res = await fetch(`/api/tests/${test.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.test) {
        setOpenAt(data.test.openAt);
        setCloseAt(data.test.closeAt);
        setShowScheduleModal(false);
      } else {
        alert(data.error || "Không thể cập nhật lịch mở bài");
      }
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleDuplicateTest() {
    setIsDuplicating(true);
    try {
      const res = await fetch(`/api/tests/${test.id}/duplicate`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.test?.id) {
        router.push(`/teacher/tests/${data.test.id}`);
      } else {
        alert(data.error || "Không thể nhân bản đề thi");
      }
    } finally {
      setIsDuplicating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/teacher/courses/${test.course.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại {test.course.title}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{test.title}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isPublished
                  ? "border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                  : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
              }`}
            >
              {isPublished ? "Đã xuất bản" : "Bản nháp"}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {test.course.subject.name} • {test.durationMinutes} phút • Tối đa{" "}
            {test.maxTabSwitches} lần chuyển tab •{" "}
            {isTestAlwaysOpen(openAt, closeAt) ? (
              <span className="font-semibold text-[var(--status-correct-text)]">
                Mở thoải mái
              </span>
            ) : (
              <span>
                Mở: {new Date(openAt).toLocaleString("vi-VN")}
                {closeAt ? ` — Đóng: ${new Date(closeAt).toLocaleString("vi-VN")}` : ""}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/student/tests/${test.id}/take?mode=PRACTICE`}
            target="_blank"
            title="Mở giao diện phòng thi giống học sinh (chế độ xem thử)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] hover:opacity-90"
          >
            <Eye className="h-4 w-4" />
            Xem thử như học sinh
          </Link>
          <button
            onClick={openScheduleModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <CalendarClock className="h-4 w-4" />
            Chỉnh lịch mở
          </button>
          <button
            onClick={handleTogglePublish}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            {isPublished ? (
              <>
                <EyeOff className="h-4 w-4" />
                Chuyển về nháp
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Xuất bản đề
              </>
            )}
          </button>
          <button
            onClick={handleDuplicateTest}
            disabled={isDuplicating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--color-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] hover:opacity-90 disabled:opacity-60"
          >
            <Copy className="h-4 w-4" />
            {isDuplicating ? "Đang nhân bản..." : "Nhân bản đề"}
          </button>
        </div>
      </div>

      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Điều chỉnh lịch mở bài kiểm tra
            </h3>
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
                  onClick={() => setShowScheduleModal(false)}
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("questions")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "questions"
                ? "bg-[var(--color-primary)] text-white"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Câu hỏi ({questions.length})
          </button>
          <button
            onClick={() => setTab("results")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "results"
                ? "bg-[var(--color-primary)] text-white"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Kết quả học sinh ({test.attempts.length})
          </button>
          <button
            onClick={() => setTab("settings")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "settings"
                ? "bg-[var(--color-primary)] text-white"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Từ vựng & Quy đổi Band ({vocabList.length})
          </button>
        </div>

        {tab === "questions" && (
          <button
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--color-primary-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
          >
            <FileUp className="h-4 w-4" />
            Import nhanh JSON
          </button>
        )}
      </div>

      {showImport && tab === "questions" && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--color-primary-soft)] p-5">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Import hàng loạt câu hỏi (JSON Array)
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Mẫu: <code>{`[{"type":"MULTIPLE_CHOICE","prompt":"...","options":["A","B","C","D"],"correctAnswer":"0","points":1,"explanation":"..."}]`}</code>
          </p>
          <form onSubmit={handleBulkImport} className="mt-3 space-y-3">
            <textarea
              rows={5}
              required
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='[{"type":"MULTIPLE_CHOICE","prompt":"...","options":["...","...","...","..."],"correctAnswer":"1","points":1,"explanation":"..."}]'
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 font-mono text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
            >
              Import ngay
            </button>
          </form>
        </div>
      )}

      {tab === "questions" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: Add Group & Add Question */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                1. Thêm Nhóm Reading / Audio (tùy chọn)
              </h2>
              <form onSubmit={handleCreateGroup} className="mt-3 space-y-3 text-sm">
                <input
                  type="text"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="Tiêu đề đoạn văn / bài nghe"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                />
                <textarea
                  rows={3}
                  value={passageText}
                  onChange={(e) => setPassageText(e.target.value)}
                  placeholder="Nội dung đoạn văn Reading..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-page)]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingAudio
                    ? "Đang tải audio..."
                    : audioUrl
                      ? "Đã đính kèm Audio"
                      : "Upload Audio (MP3/WAV)"}
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={audioPlayLimit}
                  onChange={(e) => setAudioPlayLimit(e.target.value)}
                  placeholder="Giới hạn số lần nghe trong chế độ Thi (trống = không giới hạn)"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Transcript audio (chỉ hiện sau khi nộp bài)..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="block w-full rounded-xl border border-[var(--color-primary)] py-2 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                >
                  + Thêm nhóm câu hỏi
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                2. Thêm Câu hỏi mới
              </h2>
              <form onSubmit={handleAddQuestion} className="mt-3 space-y-3 text-sm">
                {groups.length > 0 && (
                  <select
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                  >
                    <option value="">-- Câu hỏi độc lập --</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        Nhóm: {g.title || "Reading/Listening"}
                      </option>
                    ))}
                  </select>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={qType}
                    onChange={(e) => {
                      const next = e.target.value as typeof qType;
                      setQType(next);
                      if (next === "MULTIPLE_CHOICE") setCorrectAnswer("0");
                      else if (next === "TRUE_FALSE_NOT_GIVEN") setCorrectAnswer("TRUE");
                      else if (next === "YES_NO_NOT_GIVEN") setCorrectAnswer("YES");
                      else setCorrectAnswer("");
                    }}
                    className="rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                  >
                    <option value="MULTIPLE_CHOICE">Trắc nghiệm A/B/C/D</option>
                    <option value="MULTI_SELECT">Chọn nhiều đáp án</option>
                    <option value="TRUE_FALSE_NOT_GIVEN">TRUE / FALSE / NOT GIVEN</option>
                    <option value="YES_NO_NOT_GIVEN">YES / NO / NOT GIVEN</option>
                    <option value="MATCHING">Matching (Nối / Điền mã)</option>
                    <option value="FILL_BLANK">Điền từ / Đáp án ngắn</option>
                    <option value="WRITING">IELTS Writing (Tự luận, GV chấm)</option>
                    <option value="SPEAKING">IELTS Speaking (Ghi âm, GV chấm)</option>
                  </select>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                    placeholder="Điểm"
                    className="rounded-xl border border-[var(--border-strong)] px-3 py-2"
                  />
                </div>

                <textarea
                  rows={2}
                  required
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Nội dung câu hỏi..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                />

                {qType === "MULTIPLE_CHOICE" || qType === "MULTI_SELECT" ? (
                  <div className="space-y-2">
                    {["A", "B", "C", "D"].map((letter, idx) => {
                      const selectedSet = new Set(
                        correctAnswer.split("|").filter(Boolean)
                      );
                      const checked =
                        qType === "MULTIPLE_CHOICE"
                          ? correctAnswer === String(idx)
                          : selectedSet.has(String(idx));
                      return (
                        <div key={letter} className="flex items-center gap-2">
                          <input
                            type={
                              qType === "MULTIPLE_CHOICE" ? "radio" : "checkbox"
                            }
                            name="correctIdx"
                            checked={checked}
                            onChange={() => {
                              if (qType === "MULTIPLE_CHOICE") {
                                setCorrectAnswer(String(idx));
                              } else {
                                const next = new Set(selectedSet);
                                if (next.has(String(idx)))
                                  next.delete(String(idx));
                                else next.add(String(idx));
                                setCorrectAnswer(
                                  Array.from(next).sort().join("|")
                                );
                              }
                            }}
                          />
                          <input
                            type="text"
                            required
                            value={opts[idx]}
                            onChange={(e) => {
                              const copy = [...opts];
                              copy[idx] = e.target.value;
                              setOpts(copy);
                            }}
                            placeholder={`Đáp án ${letter}`}
                            className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs"
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : qType === "TRUE_FALSE_NOT_GIVEN" ? (
                  <select
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                  >
                    <option value="TRUE">TRUE</option>
                    <option value="FALSE">FALSE</option>
                    <option value="NOT GIVEN">NOT GIVEN</option>
                  </select>
                ) : qType === "YES_NO_NOT_GIVEN" ? (
                  <select
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                  >
                    <option value="YES">YES</option>
                    <option value="NO">NO</option>
                    <option value="NOT GIVEN">NOT GIVEN</option>
                  </select>
                ) : qType === "WRITING" || qType === "SPEAKING" ? (
                  <div className="rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-3 text-xs text-[var(--color-primary)]">
                    {qType === "WRITING"
                      ? "Câu hỏi tự luận Writing sẽ có khung đếm số từ và chuyển sang trạng thái Chờ chấm để giáo viên chấm điểm & nhận xét theo rubric."
                      : "Câu hỏi Speaking sẽ hiển thị Cue Card, đồng hồ 1:00/2:00 và nút ghi âm trực tiếp trên trình duyệt."}
                  </div>
                ) : (
                  <input
                    type="text"
                    required
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    placeholder="Đáp án đúng (nhiều đáp án cách nhau bằng |)"
                    className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2"
                  />
                )}

                <input
                  type="text"
                  value={skillTag}
                  onChange={(e) => setSkillTag(e.target.value)}
                  placeholder="Dạng câu / kỹ năng (VD: TFNG, Main Idea, Vocab)"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />

                <textarea
                  rows={2}
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="Vị trí bằng chứng (trích đoạn trong passage/transcript)..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />

                <textarea
                  rows={2}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Giải thích lỗi sai (hiện khi học sinh xem lại bài)..."
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] py-2.5 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  <Plus className="h-4 w-4" />
                  Thêm câu hỏi
                </button>
              </form>
            </div>
          </div>

          {/* Right column: Question List */}
          <div className="space-y-4 lg:col-span-7">
            {questions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                Bài kiểm tra chưa có câu hỏi nào.
              </div>
            ) : (
              questions.map((q, idx) => {
                const parsedOpts = q.optionsJson
                  ? (JSON.parse(q.optionsJson) as string[])
                  : null;
                const grp = groups.find((g) => g.id === q.groupId);
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 font-bold text-[var(--color-primary)]">
                            Câu {idx + 1} ({q.points}đ)
                          </span>
                          {grp && (
                            <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                              Nhóm: {grp.title || "Passage"}
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-[var(--text-primary)]">{q.prompt}</p>
                        {parsedOpts ? (
                          <ul className="space-y-1 text-xs">
                            {parsedOpts.map((opt, oIdx) => (
                              <li
                                key={oIdx}
                                className={`rounded-lg px-2.5 py-1.5 ${
                                  String(oIdx) === q.correctAnswer
                                    ? "bg-[var(--status-correct-bg)] font-semibold text-[var(--status-correct-text)]"
                                    : "text-[var(--text-secondary)]"
                                }`}
                              >
                                {String.fromCharCode(65 + oIdx)}. {opt}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs font-semibold text-[var(--status-correct-text)]">
                            Đáp án đúng: {q.correctAnswer}
                          </p>
                        )}
                        {q.explanation && (
                          <p className="rounded-lg bg-[var(--bg-page)] p-2 text-xs text-[var(--text-secondary)]">
                            <strong>Giải thích:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="rounded-xl border border-[var(--border-default)] p-2 text-[var(--text-muted)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Analytics Summary & Export CSV */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
            <div className="text-sm text-[var(--text-secondary)] tabular-nums">
              Đã nộp:{" "}
              <strong className="text-[var(--text-primary)]">
                {test.attempts.filter((a) => a.status !== "IN_PROGRESS").length}
              </strong>{" "}
              lượt làm bài
            </div>
            <a
              href={`/api/tests/${test.id}/export-csv`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
            >
              Xuất bảng điểm CSV
            </a>
          </div>

          {(() => {
            const doneAttempts = test.attempts.filter(
              (a) => a.status !== "IN_PROGRESS"
            );
            const qStats = questions
              .map((q, idx) => {
                let total = 0;
                let wrong = 0;
                for (const a of doneAttempts) {
                  const ans = a.answers?.find((x) => x.questionId === q.id);
                  if (ans) {
                    total++;
                    if (!ans.isCorrect) wrong++;
                  }
                }
                const wrongPct = total > 0 ? Math.round((wrong / total) * 100) : 0;
                return { qId: q.id, idx, prompt: q.prompt, wrong, total, wrongPct };
              })
              .filter((s) => s.wrong > 0)
              .sort((a, b) => b.wrongPct - a.wrongPct)
              .slice(0, 5);

            const needSupport = doneAttempts.filter(
              (a) =>
                (a.maxScore > 0 && a.score / a.maxScore < 0.6) ||
                a.tabSwitchCount > 0
            );

            if (qStats.length === 0 && needSupport.length === 0) return null;

            return (
              <div className="grid gap-4 md:grid-cols-2">
                {qStats.length > 0 && (
                  <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                    <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                      Top câu học sinh sai nhiều nhất
                    </h3>
                    <div className="space-y-2.5 text-xs">
                      {qStats.map((s) => (
                        <div key={s.qId} className="space-y-1">
                          <div className="flex justify-between gap-2">
                            <span className="line-clamp-1 font-medium text-[var(--text-primary)]">
                              Câu {s.idx + 1}: {s.prompt}
                            </span>
                            <span className="shrink-0 font-mono font-semibold text-[var(--status-wrong-text)] tabular-nums">
                              {s.wrongPct}% sai
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                            <div
                              className="h-full rounded-full bg-[var(--status-wrong-border)]"
                              style={{ width: `${s.wrongPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {needSupport.length > 0 && (
                  <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                    <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
                      Học sinh cần lưu ý / hỗ trợ
                    </h3>
                    <div className="space-y-2 text-xs">
                      {needSupport.slice(0, 5).map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3 py-2"
                        >
                          <span className="font-semibold text-[var(--text-primary)]">
                            {a.student.name}
                          </span>
                          <span className="tabular-nums text-[var(--text-secondary)]">
                            {a.score}/{a.maxScore}đ
                            {a.tabSwitchCount > 0
                              ? ` • Chuyển tab ${a.tabSwitchCount}`
                              : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-page)] text-xs font-semibold uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3.5">Học sinh</th>
                  <th className="px-4 py-3.5">Điểm số</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-center">Chuyển tab</th>
                  <th className="px-4 py-3.5">Thời gian nộp</th>
                  <th className="px-4 py-3.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {test.attempts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[var(--text-secondary)]"
                    >
                      Chưa có học sinh nào làm bài kiểm tra này.
                    </td>
                  </tr>
                ) : (
                  test.attempts.map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-page)]">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {a.student.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {a.student.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[var(--color-primary)]">
                        {a.score} / {a.maxScore}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            a.status === "AUTO_SUBMITTED_TAB"
                              ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                              : a.status === "SUBMITTED"
                                ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                                : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                          }`}
                        >
                          {a.status === "SUBMITTED" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {statusLabel(a.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            a.tabSwitchCount > 0
                              ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {a.tabSwitchCount} lần
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {a.submittedAt
                          ? new Date(a.submittedAt).toLocaleString("vi-VN")
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {a.status !== "IN_PROGRESS" && (
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/teacher/attempts/${a.id}`}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                a.status === "PENDING_REVIEW"
                                  ? "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
                                  : "border border-[var(--border-default)] text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                              }`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {a.status === "PENDING_REVIEW" ? "Chấm bài" : "Chấm / Xem"}
                            </Link>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Curated Vocabulary for Test */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Từ vựng kèm theo đề
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Hiển thị trên trang kết quả để học sinh lưu nhanh vào sổ từ.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch(`/api/tests/${test.id}/vocabulary`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    word: vWord,
                    phonetic: vPhonetic,
                    meaning: vMeaning,
                    example: vExample,
                  }),
                });
                const data = await res.json();
                if (res.ok) {
                  setVocabList((p) => [...p, data.item]);
                  setVWord("");
                  setVPhonetic("");
                  setVMeaning("");
                  setVExample("");
                }
              }}
              className="mt-4 space-y-2.5 text-sm"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={vWord}
                  onChange={(e) => setVWord(e.target.value)}
                  placeholder="Từ vựng"
                  className="rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={vPhonetic}
                  onChange={(e) => setVPhonetic(e.target.value)}
                  placeholder="Phiên âm"
                  className="rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={vMeaning}
                onChange={(e) => setVMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt"
                className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={vExample}
                onChange={(e) => setVExample(e.target.value)}
                placeholder="Câu ví dụ..."
                className="w-full rounded-xl border border-[var(--border-strong)] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                + Thêm từ vựng
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {vocabList.map((v) => (
                <div
                  key={v.id}
                  className="flex items-start justify-between rounded-xl bg-[var(--bg-page)] p-3 text-xs"
                >
                  <div>
                    <strong>{v.word}</strong>{" "}
                    <span className="text-[var(--text-secondary)]">{v.phonetic}</span> —{" "}
                    <span className="text-[var(--color-primary)]">{v.meaning}</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch(
                        `/api/tests/${test.id}/vocabulary/${v.id}`,
                        { method: "DELETE" }
                      );
                      if (res.ok) {
                        setVocabList((p) => p.filter((item) => item.id !== v.id));
                      }
                    }}
                    className="text-[var(--text-muted)] hover:text-[var(--status-wrong-text)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Band Conversion Table */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Bảng quy đổi điểm → Band (ước tính)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Cấu hình mảng JSON gồm <code>minScore</code> và <code>band</code>. Hệ thống luôn ghi rõ đây là điểm ước tính.
            </p>
            <textarea
              rows={8}
              value={bandJson}
              onChange={(e) => setBandJson(e.target.value)}
              className="mt-4 w-full rounded-xl border border-[var(--border-strong)] p-3 font-mono text-xs"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    JSON.parse(bandJson);
                  } catch {
                    alert("JSON không hợp lệ");
                    return;
                  }
                  const res = await fetch(`/api/tests/${test.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ bandConversionJson: bandJson }),
                  });
                  if (res.ok) alert("Đã lưu bảng quy đổi band!");
                }}
                className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                Lưu bảng quy đổi
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch(`/api/tests/${test.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ bandConversionJson: null }),
                  });
                  if (res.ok) alert("Đã xóa bảng quy đổi band");
                }}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-page)]"
              >
                Tắt quy đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
