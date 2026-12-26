"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Eraser,
  Flag,
  Highlighter,
  Send,
  ShieldAlert,
  Type,
} from "lucide-react";

interface QuestionGroup {
  id: string;
  title: string;
  passageText: string;
  audioUrl: string | null;
}

interface Question {
  id: string;
  groupId: string | null;
  type: string;
  prompt: string;
  points: number;
  options: { value: string; label: string }[] | null;
}

interface TestData {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  maxTabSwitches: number;
  courseId: string;
  questionGroups: QuestionGroup[];
  questions: Question[];
}

export default function TakeTestPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const testId = params.id;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [test, setTest] = useState<TestData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [highlights, setHighlights] = useState<Record<string, string[]>>({});
  const [textSize, setTextSize] = useState<"sm" | "base" | "lg">("base");
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [warningModal, setWarningModal] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const attemptIdRef = useRef<string | null>(null);
  const isFinalizingRef = useRef(false);
  const lastTabEventRef = useRef(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  const submitTest = useCallback(
    async (reason: "MANUAL" | "TIME" | "TAB") => {
      const aId = attemptIdRef.current;
      if (!aId || isFinalizingRef.current) return;
      isFinalizingRef.current = true;
      setSubmitting(true);

      try {
        await fetch(`/api/attempts/${aId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answersRef.current,
            reason,
          }),
        });
        localStorage.removeItem(`eduassign_draft_${aId}`);
        router.replace(`/student/attempts/${aId}`);
      } catch {
        isFinalizingRef.current = false;
        setSubmitting(false);
        alert("Lỗi khi nộp bài, vui lòng thử lại.");
      }
    },
    [router]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch(`/api/tests/${testId}/start`, {
          method: "POST",
        });
        const data = await res.json();
        if (!active) return;

        if (data.expiredAttemptId) {
          router.replace(`/student/attempts/${data.expiredAttemptId}`);
          return;
        }

        if (!res.ok) {
          setError(data.error || "Không thể bắt đầu bài kiểm tra");
          setLoading(false);
          return;
        }

        const aId = data.attempt.id as string;
        setAttemptId(aId);
        setTest(data.test);
        setRemainingSeconds(data.attempt.remainingSeconds);
        setTabSwitchCount(data.attempt.tabSwitchCount);

        const localRaw = localStorage.getItem(`eduassign_draft_${aId}`);
        const localDraft = localRaw
          ? (JSON.parse(localRaw) as Record<string, string>)
          : {};
        setAnswers({ ...data.attempt.savedAnswers, ...localDraft });
        setLoading(false);
      } catch {
        if (active) {
          setError("Lỗi kết nối máy chủ");
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [testId, router]);

  useEffect(() => {
    if (loading || !attemptId || isFinalizingRef.current) return;
    if (remainingSeconds <= 0) {
      submitTest("TIME");
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          submitTest("TIME");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attemptId, remainingSeconds, submitTest]);

  useEffect(() => {
    if (loading || !attemptId) return;
    const saver = setInterval(async () => {
      if (isFinalizingRef.current) return;
      try {
        const res = await fetch(`/api/attempts/${attemptId}/save-progress`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersRef.current }),
        });
        const data = await res.json();
        if (data.autoSubmitted) {
          isFinalizingRef.current = true;
          router.replace(`/student/attempts/${attemptId}`);
        }
      } catch {
        // silent retry
      }
    }, 10000);

    return () => clearInterval(saver);
  }, [loading, attemptId, router]);

  useEffect(() => {
    if (loading || !attemptId || !test) return;

    async function recordTabViolation() {
      if (isFinalizingRef.current) return;
      const now = Date.now();
      if (now - lastTabEventRef.current < 1200) return;
      lastTabEventRef.current = now;

      try {
        const res = await fetch(`/api/attempts/${attemptId}/tab-switch`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersRef.current }),
        });
        const data = await res.json();
        setTabSwitchCount(data.tabSwitchCount);

        if (data.autoSubmitted) {
          isFinalizingRef.current = true;
          alert(
            `Bạn đã chuyển tab quá ${test?.maxTabSwitches} lần. Hệ thống đã tự động nộp bài!`
          );
          router.replace(`/student/attempts/${attemptId}`);
        } else {
          setWarningModal(
            `Cảnh báo! Không được phép chuyển tab hoặc rời cửa sổ làm bài. Vi phạm lần ${data.tabSwitchCount}/${test?.maxTabSwitches}.`
          );
        }
      } catch {
        // ignore
      }
    }

    function handleVisibility() {
      if (document.hidden) recordTabViolation();
    }
    function handleBlur() {
      recordTabViolation();
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [loading, attemptId, test, router]);

  function updateAnswer(questionId: string, value: string) {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      if (attemptId) {
        localStorage.setItem(`eduassign_draft_${attemptId}`, JSON.stringify(next));
      }
      return next;
    });
  }

  function toggleFlag(questionId: string) {
    setFlaggedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }

  function handleHighlightSelection(groupId: string) {
    const selected = window.getSelection()?.toString().trim();
    if (!selected || selected.length < 2) {
      alert("Hãy bôi đen một đoạn chữ trong bài đọc trước khi bấm Highlight.");
      return;
    }
    setHighlights((prev) => {
      const list = prev[groupId] ?? [];
      if (list.includes(selected)) return prev;
      return { ...prev, [groupId]: [...list, selected] };
    });
    window.getSelection()?.removeAllRanges();
  }

  function renderHighlightedText(text: string, groupId: string) {
    const terms = highlights[groupId] ?? [];
    if (terms.length === 0) return text;
    const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "g");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      terms.includes(part) ? (
        <mark key={i} className="rounded bg-amber-200 px-0.5 text-slate-900">
          {part}
        </mark>
      ) : (
        part
      )
    );
  }

  function formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-50/40 text-sm text-slate-600">
        Đang chuẩn bị phòng thi...
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-50/40 p-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Không thể mở bài kiểm tra
          </h1>
          <p className="mt-1 text-sm text-slate-600">{error}</p>
          <Link
            href="/student"
            className="mt-5 inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Quay lại Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const groupMap = new Map(test.questionGroups.map((g) => [g.id, g]));
  const blocks: {
    group: QuestionGroup | null;
    items: { q: Question; idx: number }[];
  }[] = [];

  test.questions.forEach((q, idx) => {
    const grp = q.groupId ? groupMap.get(q.groupId) ?? null : null;
    const last = blocks[blocks.length - 1];
    if (last && last.group?.id === grp?.id && grp !== null) {
      last.items.push({ q, idx });
    } else {
      blocks.push({ group: grp, items: [{ q, idx }] });
    }
  });

  const textSizeClass =
    textSize === "sm"
      ? "text-xs leading-relaxed"
      : textSize === "lg"
        ? "text-base leading-loose"
        : "text-sm leading-relaxed";

  function renderQuestionCard(q: Question, idx: number) {
    const isFlagged = Boolean(flaggedIds[q.id]);
    return (
      <div
        key={q.id}
        id={`question-card-${idx}`}
        className="scroll-mt-24 rounded-2xl border border-sky-100 bg-white p-6 shadow-xs"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700">
            Câu {idx + 1} ({q.points} điểm)
          </span>
          <button
            type="button"
            onClick={() => toggleFlag(q.id)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              isFlagged
                ? "border-amber-400 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {isFlagged ? "Đã đánh dấu" : "Đánh dấu"}
          </button>
        </div>

        <p
          className={`font-medium text-slate-900 ${
            textSize === "lg" ? "text-lg" : textSize === "sm" ? "text-sm" : "text-base"
          }`}
        >
          {q.prompt}
        </p>

        {q.type === "MULTIPLE_CHOICE" && q.options ? (
          <div className="mt-4 space-y-2.5">
            {q.options.map((opt, oIdx) => {
              const selected = answers[q.id] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                    selected
                      ? "border-sky-500 bg-sky-50 font-medium text-sky-900"
                      : "border-slate-200 hover:border-sky-200 hover:bg-sky-50/30"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    checked={selected}
                    onChange={() => updateAnswer(q.id, opt.value)}
                    className="h-4 w-4 text-sky-600"
                  />
                  <span>
                    <strong>{String.fromCharCode(65 + oIdx)}.</strong>{" "}
                    {opt.label}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <input
            type="text"
            value={answers[q.id] ?? ""}
            onChange={(e) => updateAnswer(q.id, e.target.value)}
            placeholder="Nhập câu trả lời của bạn..."
            className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
          />
        )}
      </div>
    );
  }

  return (
    <div
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="min-h-screen bg-sky-50/40 pb-28"
    >
      {/* Sticky Proctoring Header */}
      <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/95 shadow-xs backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {test.title}
            </h1>
            <p className="text-xs text-slate-500">
              Đã trả lời:{" "}
              <strong>
                {Object.keys(answers).filter((k) => answers[k]).length}
              </strong>{" "}
              / {test.questions.length} câu
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Text Size Controls */}
            <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:flex">
              <Type className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
              {(["sm", "base", "lg"] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTextSize(sz)}
                  className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                    textSize === sz
                      ? "bg-sky-600 text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {i === 0 ? "A-" : i === 1 ? "A" : "A+"}
                </button>
              ))}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                tabSwitchCount > 0
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              Chuyển tab: {tabSwitchCount}/{test.maxTabSwitches}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono text-sm font-bold ${
                remainingSeconds <= 60
                  ? "bg-red-600 text-white"
                  : "bg-sky-100 text-sky-800"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatTime(remainingSeconds)}
            </span>

            <button
              onClick={() => {
                if (confirm("Bạn chắc chắn muốn nộp bài ngay bây giờ?")) {
                  submitTest("MANUAL");
                }
              }}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Đang nộp..." : "Nộp bài"}
            </button>
          </div>
        </div>
      </header>

      {/* Questions (Bluebook Split-Screen for Passage/Audio groups) */}
      <main className="mx-auto mt-6 max-w-6xl space-y-8 px-4 sm:px-6">
        {blocks.map((block, bIdx) =>
          block.group ? (
            <div
              key={`grp_${block.group.id}_${bIdx}`}
              className="grid gap-6 lg:grid-cols-12 lg:items-start"
            >
              <div className="rounded-2xl border border-sky-200 bg-white p-6 shadow-xs lg:sticky lg:top-20 lg:col-span-6 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
                  <h2 className="text-base font-bold text-sky-800">
                    {block.group.title || "Bài đọc / Nghe"}
                  </h2>
                  {block.group.passageText && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleHighlightSelection(block.group!.id)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                        title="Bôi đen chữ rồi bấm để Highlight"
                      >
                        <Highlighter className="h-3.5 w-3.5" />
                        Highlight
                      </button>
                      {(highlights[block.group.id]?.length ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setHighlights((prev) => ({
                              ...prev,
                              [block.group!.id]: [],
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                          title="Xóa highlight"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {block.group.audioUrl && (
                  <audio controls className="mb-4 w-full">
                    <source src={block.group.audioUrl} />
                  </audio>
                )}
                {block.group.passageText && (
                  <p
                    className={`select-text whitespace-pre-wrap text-slate-800 ${textSizeClass}`}
                  >
                    {renderHighlightedText(
                      block.group.passageText,
                      block.group.id
                    )}
                  </p>
                )}
              </div>
              <div className="space-y-4 lg:col-span-6">
                {block.items.map(({ q, idx }) => renderQuestionCard(q, idx))}
              </div>
            </div>
          ) : (
            <div key={`solo_${bIdx}`} className="mx-auto max-w-4xl space-y-4">
              {block.items.map(({ q, idx }) => renderQuestionCard(q, idx))}
            </div>
          )
        )}
      </main>

      {/* Bottom Question Navigator Palette (IELTS Online Tests style) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-sky-200 bg-white/95 py-2.5 shadow-lg backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6">
          <div className="flex items-center gap-1.5">
            {test.questions.map((q, idx) => {
              const answered = Boolean(answers[q.id]?.trim());
              const flagged = Boolean(flaggedIds[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    document
                      .getElementById(`question-card-${idx}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                    flagged
                      ? "bg-amber-400 text-slate-900 ring-2 ring-amber-200"
                      : answered
                        ? "bg-sky-600 text-white"
                        : "border border-slate-300 bg-white text-slate-600 hover:border-sky-400"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center gap-3 text-[11px] font-medium text-slate-500 sm:flex">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-sky-600" /> Đã làm
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-amber-400" /> Đánh dấu
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-slate-300 bg-white" />{" "}
              Chưa làm
            </span>
          </div>
        </div>
      </footer>

      {/* Anti-Tab-Switch Warning Modal */}
      {warningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-2xl">
            <ShieldAlert className="mx-auto h-12 w-12 text-red-600" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">
              Cảnh báo chuyển tab!
            </h3>
            <p className="mt-2 text-sm text-slate-600">{warningModal}</p>
            <button
              onClick={() => setWarningModal(null)}
              className="mt-5 w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Tôi đã hiểu, quay lại làm bài
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
