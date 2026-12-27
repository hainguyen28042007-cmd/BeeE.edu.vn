"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudOff,
  Eraser,
  Flag,
  Highlighter,
  Send,
  ShieldAlert,
  Type,
  Volume2,
  Wifi,
  XCircle,
} from "lucide-react";

interface QuestionGroup {
  id: string;
  title: string;
  passageText: string;
  audioUrl: string | null;
  audioPlayLimit: number | null;
}

interface Question {
  id: string;
  groupId: string | null;
  type: string;
  prompt: string;
  points: number;
  skillTag?: string | null;
  options: { value: string; label: string }[] | null;
}

interface HighlightItem {
  id: string;
  groupId: string;
  text: string;
  note: string;
}

interface CheckFeedback {
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  evidence: string | null;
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

function TakeTestInner() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const testId = params.id;
  const requestedMode = searchParams.get("mode") === "PRACTICE" ? "PRACTICE" : "EXAM";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [mode, setMode] = useState<"EXAM" | "PRACTICE">(requestedMode);
  const [test, setTest] = useState<TestData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [audioPlayCounts, setAudioPlayCounts] = useState<Record<string, number>>({});
  const [checkedFeedback, setCheckedFeedback] = useState<Record<string, CheckFeedback>>({});
  const [textSize, setTextSize] = useState<"sm" | "base" | "lg">("base");
  const [mobileTab, setMobileTab] = useState<"passage" | "questions">("questions");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [warningModal, setWarningModal] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const flaggedRef = useRef<Record<string, boolean>>({});
  const attemptIdRef = useRef<string | null>(null);
  const isFinalizingRef = useRef(false);
  const lastTabEventRef = useRef(0);
  const dirtyRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    flaggedRef.current = flaggedIds;
  }, [flaggedIds]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  const flushProgress = useCallback(async () => {
    const aId = attemptIdRef.current;
    if (!aId || isFinalizingRef.current) return;
    if (!navigator.onLine) {
      setSaveState("offline");
      return;
    }

    setSaveState("saving");
    try {
      const res = await fetch(`/api/attempts/${aId}/save-progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answersRef.current,
          flaggedIds: flaggedRef.current,
        }),
      });
      const data = await res.json();
      if (data.autoSubmitted) {
        isFinalizingRef.current = true;
        router.replace(`/student/attempts/${aId}`);
        return;
      }
      if (res.ok) {
        dirtyRef.current = false;
        setSaveState("saved");
      } else {
        setSaveState("offline");
      }
    } catch {
      setSaveState("offline");
    }
  }, [router]);

  const submitTest = useCallback(
    async (reason: "MANUAL" | "TIME" | "TAB") => {
      const aId = attemptIdRef.current;
      if (!aId || isFinalizingRef.current) return;
      isFinalizingRef.current = true;
      setSubmitting(true);
      setShowSubmitModal(false);

      try {
        await fetch(`/api/attempts/${aId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: answersRef.current,
            flaggedIds: flaggedRef.current,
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

  // Start or resume attempt
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch(`/api/tests/${testId}/start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: requestedMode }),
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
        setMode(data.attempt.mode);
        setTest(data.test);
        setRemainingSeconds(data.attempt.remainingSeconds);
        setTabSwitchCount(data.attempt.tabSwitchCount);
        setFlaggedIds(data.attempt.flaggedIds ?? {});
        setHighlights(data.attempt.highlights ?? []);
        setAudioPlayCounts(data.attempt.audioPlayCounts ?? {});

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
  }, [testId, requestedMode, router]);

  // Countdown timer (EXAM mode only)
  useEffect(() => {
    if (loading || !attemptId || mode === "PRACTICE" || remainingSeconds === null || isFinalizingRef.current) return;
    if (remainingSeconds <= 0) {
      submitTest("TIME");
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          submitTest("TIME");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, attemptId, mode, remainingSeconds, submitTest]);

  // Auto-save every 8s when dirty + retry when back online
  useEffect(() => {
    if (loading || !attemptId) return;
    const saver = setInterval(() => {
      if (dirtyRef.current) flushProgress();
    }, 8000);

    const handleOnline = () => flushProgress();
    const handleOffline = () => setSaveState("offline");

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      clearInterval(saver);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [loading, attemptId, flushProgress]);

  // Anti-tab-switch monitor (EXAM mode only)
  useEffect(() => {
    if (loading || !attemptId || !test || mode === "PRACTICE") return;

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

    const handleVisibility = () => {
      if (document.hidden) recordTabViolation();
    };
    const handleBlur = () => recordTabViolation();

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [loading, attemptId, test, mode, router]);

  function updateAnswer(questionId: string, value: string) {
    dirtyRef.current = true;
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: value };
      if (attemptId) {
        localStorage.setItem(`eduassign_draft_${attemptId}`, JSON.stringify(next));
      }
      return next;
    });
  }

  function toggleMultiSelect(questionId: string, optVal: string) {
    const current = new Set(
      (answers[questionId] ?? "").split("|").filter(Boolean)
    );
    if (current.has(optVal)) current.delete(optVal);
    else current.add(optVal);
    updateAnswer(questionId, Array.from(current).sort().join("|"));
  }

  function toggleFlag(questionId: string) {
    dirtyRef.current = true;
    setFlaggedIds((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
    setTimeout(() => flushProgress(), 300);
  }

  async function handleCheckQuestion(q: Question) {
    if (!attemptId) return;
    const res = await fetch(`/api/attempts/${attemptId}/check-question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: q.id,
        answerValue: answers[q.id] ?? null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Không thể kiểm tra câu hỏi này");
      return;
    }
    setCheckedFeedback((prev) => ({
      ...prev,
      [q.id]: {
        isCorrect: data.isCorrect,
        correctAnswer: data.correctAnswer,
        explanation: data.explanation,
        evidence: data.evidence,
      },
    }));
  }

  async function handleHighlightSelection(groupId: string) {
    if (!attemptId) return;
    const selected = window.getSelection()?.toString().trim();
    if (!selected || selected.length < 2) {
      alert("Hãy bôi đen một đoạn chữ trong bài đọc trước khi bấm Highlight.");
      return;
    }
    const note = window.prompt("Ghi chú cho đoạn highlight (bỏ trống nếu không cần):") ?? "";
    const res = await fetch(`/api/attempts/${attemptId}/highlights`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId, text: selected, note }),
    });
    const data = await res.json();
    if (res.ok) {
      setHighlights((prev) => [...prev, data.highlight]);
    }
    window.getSelection()?.removeAllRanges();
  }

  async function handleClearHighlights(groupId: string) {
    if (!attemptId) return;
    await fetch(`/api/attempts/${attemptId}/highlights?groupId=${groupId}`, {
      method: "DELETE",
    });
    setHighlights((prev) => prev.filter((h) => h.groupId !== groupId));
  }

  async function handleAudioPlay(groupId: string, e: React.SyntheticEvent<HTMLAudioElement>) {
    if (!attemptId || mode === "PRACTICE") return;
    const audioEl = e.currentTarget;
    const res = await fetch(`/api/attempts/${attemptId}/audio-play`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId }),
    });
    const data = await res.json();
    if (!res.ok || data.allowed === false) {
      audioEl.pause();
      audioEl.currentTime = 0;
      alert(data.error || "Đã hết số lần nghe cho phép.");
      return;
    }
    setAudioPlayCounts((prev) => ({ ...prev, [groupId]: data.playCount }));
  }

  function renderHighlightedText(text: string, groupId: string) {
    const groupHighlights = highlights.filter((h) => h.groupId === groupId);
    if (groupHighlights.length === 0) return text;
    const terms = Array.from(new Set(groupHighlights.map((h) => h.text)));
    const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "g");
    const parts = text.split(regex);
    return parts.map((part, i) => {
      const match = groupHighlights.find((h) => h.text === part);
      return match ? (
        <mark
          key={i}
          title={match.note || undefined}
          className="rounded bg-[var(--status-flagged)] px-0.5 text-slate-900"
        >
          {part}
        </mark>
      ) : (
        part
      );
    });
  }

  function formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] text-sm text-slate-600">
        Đang chuẩn bị phòng {requestedMode === "PRACTICE" ? "luyện tập" : "thi"}...
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] p-4">
        <div className="max-w-md rounded-xl border border-[var(--status-wrong-border)] bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Không thể mở bài kiểm tra
          </h1>
          <p className="mt-1 text-sm text-slate-600">{error}</p>
          <Link
            href="/student"
            className="mt-5 inline-block rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Quay lại Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const groupMap = new Map(test.questionGroups.map((g) => [g.id, g]));
  const hasAnyGroup = test.questionGroups.length > 0;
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

  const answeredCount = test.questions.filter((q) => Boolean(answers[q.id]?.trim())).length;
  const unansweredCount = test.questions.length - answeredCount;
  const flaggedCount = test.questions.filter((q) => flaggedIds[q.id]).length;

  const textSizeClass =
    textSize === "sm"
      ? "max-w-[68ch] text-[14px] leading-[1.7]"
      : textSize === "lg"
        ? "max-w-[68ch] text-[18px] leading-[1.8]"
        : "max-w-[68ch] text-[16px] leading-[1.75]";

  function renderQuestionCard(q: Question, idx: number) {
    const isFlagged = Boolean(flaggedIds[q.id]);
    const fb = checkedFeedback[q.id];
    const selectedMulti = new Set((answers[q.id] ?? "").split("|").filter(Boolean));

    return (
      <div
        key={q.id}
        id={`question-card-${idx}`}
        className="scroll-mt-28 rounded-xl border border-[var(--border-default)] bg-white p-6 shadow-xs"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-bold text-[var(--color-primary)]">
              Câu {idx + 1} ({q.points} điểm)
            </span>
            {q.skillTag && (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {q.skillTag}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => toggleFlag(q.id)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              isFlagged
                ? "border-[var(--color-accent)] bg-[var(--status-flagged)] text-[var(--color-accent)]"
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

        {q.type === "MULTI_SELECT" && q.options ? (
          <div className="mt-4 space-y-2.5">
            {q.options.map((opt, oIdx) => {
              const selected = selectedMulti.has(opt.value);
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                    selected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]"
                      : "border-slate-200 hover:border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleMultiSelect(q.id, opt.value)}
                    className="h-4 w-4 text-[var(--color-primary)]"
                  />
                  <span>
                    <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt.label}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (q.type === "MULTIPLE_CHOICE" ||
            q.type === "TRUE_FALSE_NOT_GIVEN" ||
            q.type === "YES_NO_NOT_GIVEN") &&
          q.options ? (
          <div className="mt-4 space-y-2.5">
            {q.options.map((opt, oIdx) => {
              const selected = answers[q.id] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                    selected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]"
                      : "border-slate-200 hover:border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q_${q.id}`}
                    checked={selected}
                    onChange={() => updateAnswer(q.id, opt.value)}
                    className="h-4 w-4 text-[var(--color-primary)]"
                  />
                  <span>
                    {q.type === "MULTIPLE_CHOICE" && (
                      <strong>{String.fromCharCode(65 + oIdx)}. </strong>
                    )}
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
            className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-sky-100"
          />
        )}

        {/* Practice Mode: Per-question Check button & inline explanation */}
        {mode === "PRACTICE" && (
          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => handleCheckQuestion(q)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--status-correct-text)] hover:bg-[var(--status-correct-bg)]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Kiểm tra đáp án
            </button>

            {fb && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  fb.isCorrect
                    ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                    : "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                }`}
              >
                <p className="flex items-center gap-1.5 font-bold">
                  {fb.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-[var(--status-correct-text)]" />
                      Chính xác!
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-[var(--status-wrong-text)]" />
                      Chưa đúng. Đáp án đúng: {fb.correctAnswer}
                    </>
                  )}
                </p>
                {fb.evidence && (
                  <p className="mt-1.5 italic text-slate-700">
                    <strong>Bằng chứng:</strong> &ldquo;{fb.evidence}&rdquo;
                  </p>
                )}
                {fb.explanation && (
                  <p className="mt-1 text-slate-700">
                    <strong>Giải thích:</strong> {fb.explanation}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onCopy={(e) => {
        if (mode === "EXAM") e.preventDefault();
      }}
      onCut={(e) => {
        if (mode === "EXAM") e.preventDefault();
      }}
      onContextMenu={(e) => {
        if (mode === "EXAM") e.preventDefault();
      }}
      className="min-h-screen bg-[var(--bg-page)] pb-28"
    >
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                  mode === "PRACTICE"
                    ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                    : "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                }`}
              >
                {mode === "PRACTICE" ? "Luyện tập" : "Thi thử"}
              </span>
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {test.title}
              </h1>
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
              <span>
                Đã trả lời: <strong>{answeredCount}</strong> / {test.questions.length}
              </span>
              {saveState === "saving" && (
                <span className="inline-flex items-center gap-1 text-[var(--color-primary)]">
                  <Wifi className="h-3.5 w-3.5" /> Đang lưu...
                </span>
              )}
              {saveState === "saved" && (
                <span className="inline-flex items-center gap-1 text-[var(--status-correct-text)]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đã lưu
                </span>
              )}
              {saveState === "offline" && (
                <span className="inline-flex items-center gap-1 text-[var(--status-wrong-text)]">
                  <CloudOff className="h-3.5 w-3.5" /> Mất mạng (tự gửi lại khi có mạng)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:flex">
              <Type className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
              {(["sm", "base", "lg"] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTextSize(sz)}
                  className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                    textSize === sz
                      ? "bg-[var(--color-primary)] text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {i === 0 ? "A-" : i === 1 ? "A" : "A+"}
                </button>
              ))}
            </div>

            {mode === "EXAM" && (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    tabSwitchCount > 0
                      ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                      : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                  }`}
                >
                  <ShieldAlert className="h-4 w-4" />
                  Tab: {tabSwitchCount}/{test.maxTabSwitches}
                </span>

                {remainingSeconds !== null && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono text-sm font-bold tabular-nums ${
                      remainingSeconds <= 60
                        ? "bg-[var(--color-accent-danger)] text-white"
                        : "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    {formatTime(remainingSeconds)}
                  </span>
                )}
              </>
            )}

            <button
              onClick={() => setShowSubmitModal(true)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Đang nộp..." : "Nộp bài"}
            </button>
          </div>
        </div>

        {/* Mobile 2-Tab Switcher for Passage / Questions */}
        {hasAnyGroup && (
          <div className="flex border-t border-[var(--border-default)] bg-white lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("passage")}
              className={`flex-1 py-2.5 text-xs font-bold transition ${
                mobileTab === "passage"
                  ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]"
                  : "text-slate-500"
              }`}
            >
              Đề bài / Audio
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("questions")}
              className={`flex-1 py-2.5 text-xs font-bold transition ${
                mobileTab === "questions"
                  ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]"
                  : "text-slate-500"
              }`}
            >
              Câu hỏi ({answeredCount}/{test.questions.length})
            </button>
          </div>
        )}
      </header>

      {/* Main Split-Screen */}
      <main className="mx-auto mt-6 max-w-6xl space-y-8 px-4 sm:px-6">
        {blocks.map((block, bIdx) =>
          block.group ? (
            <div
              key={`grp_${block.group.id}_${bIdx}`}
              className="grid gap-6 lg:grid-cols-12 lg:items-start"
            >
              <div
                className={`rounded-xl border border-[var(--border-default)] bg-white p-6 shadow-xs lg:sticky lg:top-20 lg:col-span-6 lg:block lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto ${
                  mobileTab === "passage" ? "block" : "hidden"
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                  <h2 className="text-base font-bold text-[var(--color-primary)]">
                    {block.group.title || "Bài đọc / Nghe"}
                  </h2>
                  {block.group.passageText && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleHighlightSelection(block.group!.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--status-flagged)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--status-flagged)]"
                      >
                        <Highlighter className="h-3.5 w-3.5" />
                        Highlight
                      </button>
                      {highlights.some((h) => h.groupId === block.group!.id) && (
                        <button
                          type="button"
                          onClick={() => handleClearHighlights(block.group!.id)}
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
                  <div className="mb-4 rounded-xl bg-[var(--color-primary-soft)] p-3">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--color-primary)]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Volume2 className="h-4 w-4" /> Audio bài nghe
                      </span>
                      {mode === "EXAM" && block.group.audioPlayLimit && (
                        <span className="font-semibold">
                          Đã nghe: {audioPlayCounts[block.group.id] ?? 0} /{" "}
                          {block.group.audioPlayLimit} lần
                        </span>
                      )}
                    </div>
                    <audio
                      controls
                      onPlay={(e) => handleAudioPlay(block.group!.id, e)}
                      className="w-full"
                    >
                      <source src={block.group.audioUrl} />
                    </audio>
                  </div>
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

                {highlights.filter((h) => h.groupId === block.group!.id && h.note)
                  .length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-[var(--border-default)] pt-3">
                    <p className="text-xs font-bold text-slate-600">
                      Ghi chú Highlight:
                    </p>
                    {highlights
                      .filter((h) => h.groupId === block.group!.id && h.note)
                      .map((h) => (
                        <p
                          key={h.id}
                          className="rounded-lg bg-[var(--status-flagged)] px-2.5 py-1.5 text-xs text-slate-700"
                        >
                          <mark className="bg-[var(--status-flagged)] px-0.5">{h.text}</mark>:{" "}
                          {h.note}
                        </p>
                      ))}
                  </div>
                )}
              </div>

              <div
                className={`space-y-4 lg:col-span-6 lg:block ${
                  mobileTab === "questions" ? "block" : "hidden"
                }`}
              >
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

      {/* Bottom Question Navigator Palette */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-default)] bg-white/95 py-2.5 shadow-lg ">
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
                    setMobileTab("questions");
                    setTimeout(() => {
                      document
                        .getElementById(`question-card-${idx}`)
                        ?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 50);
                  }}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition ${
                    flagged
                      ? "bg-[var(--status-flagged)] text-slate-900 ring-2 ring-amber-200"
                      : answered
                        ? "bg-[var(--color-primary)] text-white"
                        : "border border-slate-300 bg-white text-slate-600 hover:border-[var(--color-primary)]"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center gap-3 text-[11px] font-medium text-slate-500 sm:flex">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-[var(--color-primary)]" /> Đã làm
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-[var(--status-flagged)]" /> Đánh dấu
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-slate-300 bg-white" /> Chưa làm
            </span>
          </div>
        </div>
      </footer>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-default)] bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">
              Xác nhận nộp bài?
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-[var(--color-primary-soft)] p-3">
                <p className="text-lg font-extrabold text-[var(--color-primary)]">{answeredCount}</p>
                <p className="text-slate-600">Đã làm</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-3">
                <p className="text-lg font-extrabold text-slate-700">{unansweredCount}</p>
                <p className="text-slate-600">Chưa làm</p>
              </div>
              <div className="rounded-xl bg-[var(--status-flagged)] p-3">
                <p className="text-lg font-extrabold text-amber-700">{flaggedCount}</p>
                <p className="text-slate-600">Đánh dấu</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={() => submitTest("MANUAL")}
                className="rounded-xl bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
              >
                Xác nhận nộp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Anti-Tab-Switch Warning Modal */}
      {warningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--status-wrong-border)] bg-white p-6 text-center shadow-2xl">
            <ShieldAlert className="mx-auto h-12 w-12 text-[var(--status-wrong-text)]" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">
              Cảnh báo chuyển tab!
            </h3>
            <p className="mt-2 text-sm text-slate-600">{warningModal}</p>
            <button
              onClick={() => setWarningModal(null)}
              className="mt-5 w-full rounded-xl bg-[var(--color-accent-danger)] py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Tôi đã hiểu, quay lại làm bài
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TakeTestPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] text-sm text-slate-600">
          Đang tải phòng thi...
        </div>
      }
    >
      <TakeTestInner />
    </Suspense>
  );
}
