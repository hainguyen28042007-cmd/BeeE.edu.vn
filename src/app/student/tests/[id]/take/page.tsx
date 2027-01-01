"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Maximize2,
  Minimize2,
  Send,
  ShieldAlert,
  Type,
  Volume2,
  Wifi,
  X,
  XCircle,
} from "lucide-react";

type HighlightColorKey = "yellow" | "green" | "blue" | "pink" | "orange";

const HIGHLIGHT_COLORS: Record<
  HighlightColorKey,
  { label: string; dot: string; mark: string; chip: string }
> = {
  yellow: {
    label: "Vàng",
    dot: "bg-[#FACC15]",
    mark: "bg-[#FEF08A] text-[#111827] ring-[#FACC15]/70",
    chip: "border-l-[#FACC15] bg-[#FEF9C3]/70 text-[#111827]",
  },
  green: {
    label: "Xanh lá",
    dot: "bg-[#34D399]",
    mark: "bg-[#A7F3D0] text-[#064E3B] ring-[#10B981]/60",
    chip: "border-l-[#10B981] bg-[#ECFDF5] text-[#064E3B]",
  },
  blue: {
    label: "Xanh dương",
    dot: "bg-[#60A5FA]",
    mark: "bg-[#BFDBFE] text-[#1E3A8A] ring-[#3B82F6]/60",
    chip: "border-l-[#3B82F6] bg-[#EFF6FF] text-[#1E3A8A]",
  },
  pink: {
    label: "Hồng",
    dot: "bg-[#F472B6]",
    mark: "bg-[#FBCFE8] text-[#831843] ring-[#EC4899]/60",
    chip: "border-l-[#EC4899] bg-[#FDF2F8] text-[#831843]",
  },
  orange: {
    label: "Cam",
    dot: "bg-[#FB923C]",
    mark: "bg-[#FED7AA] text-[#7C2D12] ring-[#F97316]/60",
    chip: "border-l-[#F97316] bg-[#FFF7ED] text-[#7C2D12]",
  },
};

const HIGHLIGHT_COLOR_LIST: HighlightColorKey[] = [
  "yellow",
  "green",
  "blue",
  "pink",
  "orange",
];

function parseHighlightMeta(rawNote: string): {
  color: HighlightColorKey;
  textNote: string;
} {
  const m = rawNote.match(/^\[c:(yellow|green|blue|pink|orange)\]\s*/);
  if (m) {
    return {
      color: m[1] as HighlightColorKey,
      textNote: rawNote.slice(m[0].length),
    };
  }
  return { color: "yellow", textNote: rawNote };
}

function encodeHighlightNote(color: HighlightColorKey, textNote: string): string {
  const clean = textNote.trim();
  if (color === "yellow" && !clean) return "";
  return clean ? `[c:${color}] ${clean}` : `[c:${color}]`;
}
import SpeakingRecorder from "@/components/SpeakingRecorder";
import IeltsWritingPane from "@/components/IeltsWritingPane";
import {
  groupReadingQuestions,
  IeltsSectionHeader,
} from "@/components/IeltsReadingSection";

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
  // Only timed EXAM mode is enabled
  const requestedMode: "EXAM" = "EXAM";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [mode, setMode] = useState<"EXAM" | "PRACTICE">(requestedMode);
  const [test, setTest] = useState<TestData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [highlightColor, setHighlightColor] = useState<HighlightColorKey>("yellow");
  const [selPopover, setSelPopover] = useState<{
    groupId: string;
    text: string;
    x: number;
    y: number;
    noteOpen: boolean;
    noteDraft: string;
  } | null>(null);
  const [activeHighlightMenu, setActiveHighlightMenu] = useState<{
    id: string;
    groupId: string;
    text: string;
    color: HighlightColorKey;
    textNote: string;
    x: number;
    y: number;
  } | null>(null);
  const [audioPlayCounts, setAudioPlayCounts] = useState<Record<string, number>>({});
  const [checkedFeedback, setCheckedFeedback] = useState<Record<string, CheckFeedback>>({});
  const [textSize, setTextSize] = useState<"sm" | "base" | "lg">("base");
  const [mobileTab, setMobileTab] = useState<"passage" | "questions">("questions");
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);
  const [audioSpeed, setAudioSpeed] = useState(1);
  const [passageWidthPct, setPassageWidthPct] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [warningModal, setWarningModal] = useState<string | null>(null);
  const [warningTitle, setWarningTitle] = useState("Cảnh báo rời phòng thi!");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isWindowFocused, setIsWindowFocused] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef<Record<string, string>>({});
  const flaggedRef = useRef<Record<string, boolean>>({});
  const attemptIdRef = useRef<string | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isFinalizingRef = useRef(false);
  const blockCountRef = useRef(0);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("beee_passage_split_pct"));
      if (saved >= 35 && saved <= 80) setPassageWidthPct(saved);
      const savedHl = localStorage.getItem("beee_hl_color") as HighlightColorKey | null;
      if (savedHl && HIGHLIGHT_COLOR_LIST.includes(savedHl)) {
        setHighlightColor(savedHl);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: MouseEvent) => {
      const el = splitContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const raw = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.round(Math.max(35, Math.min(80, raw)));
      setPassageWidthPct(clamped);
    };
    const handleUp = () => {
      setIsResizing(false);
      try {
        localStorage.setItem("beee_passage_split_pct", String(passageWidthPct));
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, passageWidthPct]);

  function applySplitPreset(pct: number) {
    setPassageWidthPct(pct);
    try {
      localStorage.setItem("beee_passage_split_pct", String(pct));
    } catch {
      // ignore storage errors
    }
  }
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

  // Anti-tab-switch, anti-window-switch & fullscreen monitor (EXAM mode only)
  useEffect(() => {
    if (loading || !attemptId || !test || mode === "PRACTICE") return;

    let enteredFullscreen = Boolean(document.fullscreenElement);

    async function recordTabViolation(reason: "TAB" | "WINDOW" | "FULLSCREEN") {
      if (isFinalizingRef.current) return;
      const now = Date.now();
      if (now - lastTabEventRef.current < 1200) return;
      lastTabEventRef.current = now;

      const reasonLabel =
        reason === "TAB"
          ? "Chuyển sang tab khác"
          : reason === "FULLSCREEN"
            ? "Thoát chế độ toàn màn hình"
            : "Chuyển sang cửa sổ Chrome / ứng dụng khác";

      const titleLabel =
        reason === "TAB"
          ? "Cảnh báo chuyển tab!"
          : reason === "FULLSCREEN"
            ? "Cảnh báo thoát toàn màn hình!"
            : "Cảnh báo rời cửa sổ làm bài!";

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
            `Bạn đã vi phạm (${reasonLabel}) quá ${test?.maxTabSwitches} lần. Hệ thống đã tự động nộp bài!`
          );
          router.replace(`/student/attempts/${attemptId}`);
        } else {
          setWarningTitle(titleLabel);
          setWarningModal(
            `Phát hiện: ${reasonLabel}. Khi đang làm bài thi, bạn không được phép chuyển tab, đổi cửa sổ Chrome hoặc rời khỏi màn hình làm bài. Vi phạm lần ${data.tabSwitchCount}/${test?.maxTabSwitches}.`
          );
        }
      } catch {
        // ignore
      }
    }

    const handleVisibility = () => {
      if (document.hidden) {
        setIsWindowFocused(false);
        recordTabViolation("TAB");
      }
    };
    const handleBlur = () => {
      setIsWindowFocused(false);
      // Wait briefly to distinguish tab switch (document.hidden) from window switch
      setTimeout(() => {
        if (!document.hasFocus()) {
          recordTabViolation(document.hidden ? "TAB" : "WINDOW");
        }
      }, 80);
    };
    const handleFocus = () => {
      setIsWindowFocused(true);
    };
    const handleFullscreenChange = () => {
      const activeFs = Boolean(document.fullscreenElement);
      setIsFullscreen(activeFs);
      if (enteredFullscreen && !activeFs) {
        enteredFullscreen = false;
        recordTabViolation("FULLSCREEN");
      } else if (activeFs) {
        enteredFullscreen = true;
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [loading, attemptId, test, mode, router]);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser may block fullscreen if not triggered by user gesture
    }
  }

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

  async function createHighlight(
    groupId: string,
    text: string,
    color: HighlightColorKey,
    textNote = ""
  ) {
    if (!attemptId) return;
    const cleanText = text.trim();
    if (cleanText.length < 2) return;

    const encodedNote = encodeHighlightNote(color, textNote);
    const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setHighlights((prev) => [
      ...prev,
      { id: tempId, groupId, text: cleanText, note: encodedNote },
    ]);
    setSelPopover(null);
    window.getSelection()?.removeAllRanges();

    try {
      const res = await fetch(`/api/attempts/${attemptId}/highlights`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, text: cleanText, note: encodedNote }),
      });
      const data = await res.json();
      if (res.ok && data.highlight) {
        setHighlights((prev) =>
          prev.map((h) => (h.id === tempId ? data.highlight : h))
        );
      }
    } catch {
      setHighlights((prev) => prev.filter((h) => h.id !== tempId));
    }
  }

  function handlePassageSelection(groupId: string) {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setSelPopover(null);
        return;
      }
      const selected = sel.toString().trim();
      if (selected.length < 2 || selected.length > 500) {
        setSelPopover(null);
        return;
      }
      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        const clampedX = Math.min(Math.max(rect.left + rect.width / 2, 130), window.innerWidth - 130);
        const clampedY = Math.max(rect.top - 10, 64);
        setActiveHighlightMenu(null);
        setSelPopover({
          groupId,
          text: selected,
          x: clampedX,
          y: clampedY,
          noteOpen: false,
          noteDraft: "",
        });
      } catch {
        setSelPopover(null);
      }
    }, 10);
  }

  async function handleDeleteSingleHighlight(highlightId: string) {
    if (!attemptId) return;
    const prevList = highlights;
    setHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    setActiveHighlightMenu(null);
    if (highlightId.startsWith("tmp_")) return;
    try {
      await fetch(
        `/api/attempts/${attemptId}/highlights?highlightId=${encodeURIComponent(highlightId)}`,
        { method: "DELETE" }
      );
    } catch {
      setHighlights(prevList);
    }
  }

  async function handleRecolorHighlight(
    item: { id: string; groupId: string; text: string; textNote: string },
    newColor: HighlightColorKey
  ) {
    setHighlightColor(newColor);
    try {
      localStorage.setItem("beee_hl_color", newColor);
    } catch {
      // ignore
    }
    await handleDeleteSingleHighlight(item.id);
    await createHighlight(item.groupId, item.text, newColor, item.textNote);
  }

  async function handleClearHighlights(groupId: string) {
    if (!attemptId) return;
    setActiveHighlightMenu(null);
    setSelPopover(null);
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

  function renderFormattedPassage(rawText: string, groupId: string) {
    const blocks = rawText
      .replace(/\r\n/g, "\n")
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    return (
      <div className={`select-text space-y-4 text-[var(--text-primary)] ${textSizeClass}`}>
        {blocks.map((block, i) => {
          // Title / Subtitle block at the top (short lines without paragraph label)
          if (i === 0 && !/^(Paragraph\s+[A-Z]|[A-Z](\.\s|\s+Chapter\s+\d+\s|\s+[A-Z"‘“]))/.test(block)) {
            const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
            if (lines.length <= 2 && lines[0].length <= 100) {
              return (
                <div
                  key={i}
                  className="border-b border-[var(--border-default)] pb-3"
                >
                  <h3 className="text-[1.2em] font-bold leading-snug text-[var(--text-primary)]">
                    {renderHighlightedText(lines[0], groupId)}
                  </h3>
                  {lines[1] && (
                    <p className="mt-1 text-[0.9em] italic text-[var(--text-secondary)]">
                      {renderHighlightedText(lines[1], groupId)}
                    </p>
                  )}
                </div>
              );
            }
          }

          // ALL-CAPS section subheading (e.g. "THE FIVE PRINCIPLES OF PERSUASION")
          if (block.length <= 80 && block === block.toUpperCase() && /[A-Z]/.test(block)) {
            return (
              <h4
                key={i}
                className="pt-2 text-[0.85em] font-bold uppercase tracking-wider text-[var(--color-accent)]"
              >
                {renderHighlightedText(block, groupId)}
              </h4>
            );
          }

          // "Paragraph A\nText..." format
          const paraLabelMatch = block.match(/^Paragraph\s+([A-Z])[:.]?\s*\n?([\s\S]+)$/);
          if (paraLabelMatch) {
            return (
              <p key={i} className="leading-[1.8]">
                <span className="mr-2 font-bold text-[var(--color-accent)]">
                  Paragraph {paraLabelMatch[1]}.
                </span>
                {renderHighlightedText(paraLabelMatch[2].trim(), groupId)}
              </p>
            );
          }

          // "A Chapter 1 Text..." format -> display cleanly as "A. Text..." (or keep Chapter subtle)
          const chapterMatch = block.match(/^([A-Z])\s+Chapter\s+\d+\s+([\s\S]+)$/);
          if (chapterMatch) {
            return (
              <p key={i} className="leading-[1.8]">
                <span className="mr-1.5 font-bold text-[var(--color-accent)]">
                  {chapterMatch[1]}.
                </span>
                {renderHighlightedText(chapterMatch[2].trim(), groupId)}
              </p>
            );
          }

          // "A Vicenza is a pleasant..." format (single capital letter label)
          const letterMatch = block.match(/^([A-Z])\.?\s+([A-Z"‘“'\(\[][\s\S]+)$/);
          if (letterMatch) {
            return (
              <p key={i} className="leading-[1.8]">
                <span className="mr-1.5 font-bold text-[var(--color-accent)]">
                  {letterMatch[1]}.
                </span>
                {renderHighlightedText(letterMatch[2].trim(), groupId)}
              </p>
            );
          }

          return (
            <p key={i} className="whitespace-pre-wrap leading-[1.8]">
              {renderHighlightedText(block, groupId)}
            </p>
          );
        })}
      </div>
    );
  }

  // Precompute highlight lookup + regex per group so the 1s countdown timer
  // doesn't recompile regexes on every tick.
  const highlightIndexByGroup = useMemo(() => {
    const map = new Map<
      string,
      { regex: RegExp; byText: Map<string, HighlightItem> }
    >();
    const grouped = new Map<string, HighlightItem[]>();
    for (const h of highlights) {
      const list = grouped.get(h.groupId);
      if (list) list.push(h);
      else grouped.set(h.groupId, [h]);
    }
    for (const [groupId, list] of grouped.entries()) {
      const byText = new Map<string, HighlightItem>();
      for (const h of list) {
        if (!byText.has(h.text)) byText.set(h.text, h);
      }
      const terms = Array.from(byText.keys()).sort((a, b) => b.length - a.length);
      if (terms.length === 0) continue;
      const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      map.set(groupId, {
        regex: new RegExp(`(${escaped.join("|")})`, "g"),
        byText,
      });
    }
    return map;
  }, [highlights]);

  function renderHighlightedText(text: string, groupId: string) {
    const entry = highlightIndexByGroup.get(groupId);
    if (!entry) return text;
    const parts = text.split(entry.regex);
    return parts.map((part, i) => {
      const match = entry.byText.get(part);
      if (!match) return part;
      const meta = parseHighlightMeta(match.note);
      const style = HIGHLIGHT_COLORS[meta.color];
      return (
        <mark
          key={`${match.id}-${i}`}
          title={meta.textNote ? `${meta.textNote} (bấm để đổi màu / xóa)` : "Bấm để đổi màu hoặc xóa highlight"}
          onClick={(e) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const clampedX = Math.min(Math.max(rect.left + rect.width / 2, 125), window.innerWidth - 125);
            const clampedY = Math.max(rect.top - 10, 64);
            setSelPopover(null);
            setActiveHighlightMenu({
              id: match.id,
              groupId: match.groupId,
              text: match.text,
              color: meta.color,
              textNote: meta.textNote,
              x: clampedX,
              y: clampedY,
            });
          }}
          className={`cursor-pointer rounded-[4px] px-0.5 transition-all duration-150 hover:ring-2 ${style.mark}`}
        >
          {part}
        </mark>
      );
    });
  }

  function formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // Keyboard shortcuts: Alt + ArrowLeft/ArrowRight to switch Passages/Parts
  // (Must live BEFORE any early return to preserve React hook ordering.)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelPopover(null);
        setActiveHighlightMenu(null);
        return;
      }
      if (!e.altKey || blockCountRef.current <= 1) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelPopover(null);
        setActiveHighlightMenu(null);
        setActiveBlockIdx((prev) => Math.min(blockCountRef.current - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelPopover(null);
        setActiveHighlightMenu(null);
        setActiveBlockIdx((prev) => Math.max(0, prev - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] text-sm text-[var(--text-secondary)]">
        Đang chuẩn bị phòng thi...
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] p-4">
        <div className="max-w-md rounded-xl border border-[var(--status-wrong-border)] bg-[var(--bg-surface)] p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
            Không thể mở bài kiểm tra
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{error}</p>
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

  const isAudioOnlyTest =
    test.questionGroups.length > 0 &&
    test.questionGroups.every((g) => Boolean(g.audioUrl) && !g.passageText.trim());
  const hasWriting = test.questions.some((q) => q.type === "WRITING");
  const hasSpeaking = test.questions.some((q) => q.type === "SPEAKING");
  const isWritingOnlyTest =
    test.questions.length > 0 &&
    test.questions.every((q) => q.type === "WRITING");
  const isReadingTest =
    !isWritingOnlyTest &&
    test.questionGroups.length > 0 &&
    test.questionGroups.some((g) => Boolean(g.passageText.trim()));
  blockCountRef.current = blocks.length;
  const safeBlockIdx = Math.min(activeBlockIdx, Math.max(0, blocks.length - 1));
  const activeBlock = blocks[safeBlockIdx];

  const widthCap = passageWidthPct > 55 ? "max-w-none" : "max-w-[68ch]";
  const textSizeClass =
    textSize === "sm"
      ? `${widthCap} text-[14px] leading-[1.7]`
      : textSize === "lg"
        ? `${widthCap} text-[18px] leading-[1.8]`
        : `${widthCap} text-[16px] leading-[1.75]`;

  function renderQuestionCard(q: Question, idx: number) {
    const isFlagged = Boolean(flaggedIds[q.id]);
    const fb = checkedFeedback[q.id];
    const selectedMulti = new Set((answers[q.id] ?? "").split("|").filter(Boolean));

    return (
      <div
        key={q.id}
        id={`question-card-${idx}`}
        className="scroll-mt-28 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-bold text-[var(--color-primary)]">
              Câu {idx + 1} ({q.points} điểm)
            </span>
            {q.skillTag && (
              <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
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
                : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {isFlagged ? "Đã đánh dấu" : "Đánh dấu"}
          </button>
        </div>

        <p
          className={`font-medium text-[var(--text-primary)] ${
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
                      : "border-[var(--border-default)] hover:border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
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
        ) : (q.type === "TRUE_FALSE_NOT_GIVEN" ||
            q.type === "YES_NO_NOT_GIVEN") &&
          q.options ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {q.options.map((opt) => {
              const selected = answers[q.id] === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateAnswer(q.id, opt.value)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    selected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                      : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        ) : q.type === "MULTIPLE_CHOICE" && q.options ? (
          <div className="mt-4 space-y-2.5">
            {q.options.map((opt, oIdx) => {
              const selected = answers[q.id] === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                    selected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]"
                      : "border-[var(--border-default)] hover:border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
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
        ) : q.type === "MATCHING" && q.options && q.options.length > 0 ? (
          (() => {
            const currentKey = (answers[q.id] ?? "").trim().toLowerCase();
            const selectedOpt = q.options.find(
              (o) => o.value.toLowerCase() === currentKey
            );
            return (
              <div className="mt-4 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {q.options.map((opt) => {
                    const active = opt.value.toLowerCase() === currentKey;
                    const isRoman = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/i.test(
                      opt.value.trim()
                    );
                    const displayKey = isRoman
                      ? opt.value.toLowerCase()
                      : opt.value.toUpperCase();
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateAnswer(q.id, active ? "" : opt.value)}
                        className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                          active
                            ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                            : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                        }`}
                      >
                        {displayKey}
                      </button>
                    );
                  })}
                </div>
                {selectedOpt && (
                  <p className="rounded-lg border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-correct-text)]">
                    Đã chọn: {selectedOpt.label}
                  </p>
                )}
              </div>
            );
          })()
        ) : q.type === "WRITING" ? (
          <div className="mt-4 space-y-2">
            <textarea
              rows={12}
              value={answers[q.id] ?? ""}
              onChange={(e) => updateAnswer(q.id, e.target.value)}
              placeholder="Viết bài luận của bạn tại đây..."
              className="min-h-[260px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-[15px] leading-[1.7] text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]"
            />
            {(() => {
              const words = (answers[q.id] ?? "").trim()
                ? (answers[q.id] ?? "").trim().split(/\s+/).length
                : 0;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-[var(--text-muted)]">
                    Gợi ý IELTS: Task 1 ≥ 150 từ • Task 2 ≥ 250 từ
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      words >= 250
                        ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                        : words >= 150
                          ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Số từ: {words}
                  </span>
                </div>
              );
            })()}
          </div>
        ) : q.type === "SPEAKING" && attemptId ? (
          <SpeakingRecorder
            attemptId={attemptId}
            currentAudioUrl={answers[q.id] ?? ""}
            onUploaded={(url) => updateAnswer(q.id, url)}
          />
        ) : (
          <input
            type="text"
            value={answers[q.id] ?? ""}
            onChange={(e) => updateAnswer(q.id, e.target.value)}
            placeholder="Nhập câu trả lời của bạn..."
            className="mt-4 w-full rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-sm outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-sky-100"
          />
        )}

        {/* Practice Mode: Per-question Check button & inline explanation */}
        {mode === "PRACTICE" && q.type !== "WRITING" && q.type !== "SPEAKING" && (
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
                  <p className="mt-1.5 italic text-[var(--text-primary)]">
                    <strong>Bằng chứng:</strong> &ldquo;{fb.evidence}&rdquo;
                  </p>
                )}
                {fb.explanation && (
                  <p className="mt-1 text-[var(--text-primary)]">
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
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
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
              {isAudioOnlyTest && (
                <span className="rounded-md bg-[var(--status-flagged)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-accent)]">
                  Listening
                </span>
              )}
              {!isAudioOnlyTest && isReadingTest && (
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                  Reading
                </span>
              )}
              {hasWriting && (
                <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-primary)]">
                  Writing
                </span>
              )}
              {hasSpeaking && (
                <span className="rounded-md bg-[var(--status-correct-bg)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--status-correct-text)]">
                  Speaking
                </span>
              )}
              {blocks.length >= 3 && !isAudioOnlyTest && (
                <span className="rounded-md bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Full Test
                </span>
              )}
              <h1 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {test.title}
              </h1>
            </div>
            <div className="mt-0.5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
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
            <div className="hidden items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)] p-1 sm:flex">
              <Type className="ml-1.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
              {(["sm", "base", "lg"] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setTextSize(sz)}
                  className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${
                    textSize === sz
                      ? "bg-[var(--color-primary)] text-white"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
                  }`}
                >
                  {i === 0 ? "A-" : i === 1 ? "A" : "A+"}
                </button>
              ))}
            </div>

            {mode === "EXAM" && (
              <>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Thoát toàn màn hình" : "Chế độ toàn màn hình"}
                  className="hidden items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--color-primary)] hover:text-[var(--text-primary)] sm:inline-flex"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                  {isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
                </button>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    tabSwitchCount > 0
                      ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                      : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                  }`}
                >
                  <ShieldAlert className="h-4 w-4" />
                  Vi phạm: {tabSwitchCount}/{test.maxTabSwitches}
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
        {hasAnyGroup && !isAudioOnlyTest && (
          <div className="flex border-t border-[var(--border-default)] bg-[var(--bg-surface)] lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("passage")}
              className={`flex-1 py-2.5 text-xs font-bold transition ${
                mobileTab === "passage"
                  ? "border-b-2 border-[var(--color-primary)] text-[var(--color-primary)]"
                  : "text-[var(--text-secondary)]"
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
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Câu hỏi ({answeredCount}/{test.questions.length})
            </button>
          </div>
        )}
      </header>

      {/* Main Adaptive Exam Workspace (Listening Audio-First vs Reading Split-Screen) */}
      <main className="mx-auto mt-5 max-w-[1440px] space-y-5 px-4 sm:px-6">
        {/* Part / Passage Switcher Tabs */}
        {blocks.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-2">
            {blocks.map((b, bIdx) => {
              const blockAnswered = b.items.filter(({ q }) =>
                Boolean(answers[q.id]?.trim())
              ).length;
              const label = b.group?.title
                ? b.group.title
                : isAudioOnlyTest
                  ? `Part ${bIdx + 1}`
                  : `Passage ${bIdx + 1}`;
              return (
                <button
                  key={`tab_${bIdx}`}
                  type="button"
                  onClick={() => setActiveBlockIdx(bIdx)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    safeBlockIdx === bIdx
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span className="max-w-[200px] truncate">{label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                      safeBlockIdx === bIdx
                        ? "bg-[var(--bg-surface)]/20 text-white"
                        : "bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    {blockAnswered}/{b.items.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeBlock && activeBlock.group ? (
          activeBlock.items.length === 1 &&
          activeBlock.items[0].q.type === "WRITING" ? (
            /* WRITING: Fixed Prompt Left + Distraction-Free Editor Right */
            <IeltsWritingPane
              attemptId={attemptId}
              group={activeBlock.group}
              question={activeBlock.items[0].q}
              taskIndex={safeBlockIdx}
              totalTasks={blocks.length}
              value={answers[activeBlock.items[0].q.id] ?? ""}
              onChange={(val) => updateAnswer(activeBlock.items[0].q.id, val)}
              leftWidthPct={passageWidthPct}
              onSetWidth={applySplitPreset}
              isResizing={isResizing}
              onStartResize={() => setIsResizing(true)}
              fontSizeClass={
                textSize === "sm"
                  ? "text-[14px]"
                  : textSize === "lg"
                    ? "text-[18px]"
                    : "text-[16px]"
              }
              isExamMode={mode === "EXAM"}
              onPrevTask={() => {
                setActiveBlockIdx((p) => Math.max(0, p - 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onNextTask={() => {
                setActiveBlockIdx((p) => Math.min(blocks.length - 1, p + 1));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : activeBlock.group.audioUrl && !activeBlock.group.passageText.trim() ? (
            /* LISTENING: Audio-First sticky bar + Full-width questions */
            <div className="mx-auto max-w-4xl space-y-5">
              <div className="sticky top-[72px] z-20 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4 shadow-xs">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-primary)]">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Volume2 className="h-4 w-4" />
                    {activeBlock.group.title || `Part ${safeBlockIdx + 1} — Audio`}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {mode === "PRACTICE" && (
                      <div className="flex items-center gap-1">
                        {[0.75, 1, 1.25, 1.5].map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => {
                              setAudioSpeed(sp);
                              const el = document.getElementById(
                                `listening-audio-${activeBlock.group!.id}`
                              ) as HTMLAudioElement | null;
                              if (el) el.playbackRate = sp;
                            }}
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                              audioSpeed === sp
                                ? "bg-[var(--color-primary)] text-white"
                                : "bg-[var(--bg-surface)] text-[var(--color-primary)]"
                            }`}
                          >
                            {sp}x
                          </button>
                        ))}
                      </div>
                    )}
                    {mode === "EXAM" && activeBlock.group.audioPlayLimit && (
                      <span className="font-semibold tabular-nums">
                        Đã nghe: {audioPlayCounts[activeBlock.group.id] ?? 0} /{" "}
                        {activeBlock.group.audioPlayLimit} lần
                      </span>
                    )}
                  </div>
                </div>
                <audio
                  id={`listening-audio-${activeBlock.group.id}`}
                  controls
                  onPlay={(e) => {
                    e.currentTarget.playbackRate = audioSpeed;
                    handleAudioPlay(activeBlock.group!.id, e);
                  }}
                  className="w-full"
                >
                  <source src={activeBlock.group.audioUrl} />
                </audio>
              </div>

              <div className="space-y-4">
                {activeBlock.items.map(({ q, idx }) => renderQuestionCard(q, idx))}
              </div>
            </div>
          ) : (
            /* READING: Resizable Split-Screen (Passage Left | Drag Handle | Questions Right) */
            <div
              ref={splitContainerRef}
              className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-0"
            >
              <div
                className={`w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-10rem)] lg:shrink-0 lg:overflow-y-auto lg:[width:var(--split-w)] ${
                  mobileTab === "passage" ? "block" : "hidden"
                }`}
                style={{ ["--split-w" as string]: `${passageWidthPct}%` } as React.CSSProperties}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                  <h2 className="text-base font-bold text-[var(--color-primary)]">
                    {activeBlock.group.title || "Bài đọc / Nghe"}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div
                      className="hidden items-center gap-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] p-0.5 lg:flex"
                      title="Tùy chỉnh độ rộng bài đọc / câu hỏi"
                    >
                      {[50, 65, 75].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => applySplitPreset(pct)}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums transition ${
                            Math.abs(passageWidthPct - pct) <= 2
                              ? "bg-[var(--color-primary)] text-white"
                              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {pct}/{100 - pct}
                        </button>
                      ))}
                    </div>
                    {activeBlock.group.passageText && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] px-2 py-1">
                        <Highlighter className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                        {HIGHLIGHT_COLOR_LIST.map((ck) => (
                          <button
                            key={ck}
                            type="button"
                            title={`Màu highlight: ${HIGHLIGHT_COLORS[ck].label}`}
                            onClick={() => {
                              setHighlightColor(ck);
                              try {
                                localStorage.setItem("beee_hl_color", ck);
                              } catch {
                                // ignore
                              }
                              const sel = window.getSelection()?.toString().trim();
                              if (sel && sel.length >= 2) {
                                createHighlight(activeBlock.group!.id, sel, ck);
                              }
                            }}
                            className={`h-4 w-4 rounded-full transition-transform hover:scale-125 ${HIGHLIGHT_COLORS[ck].dot} ${
                              highlightColor === ck
                                ? "ring-2 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--bg-page)]"
                                : "opacity-75 hover:opacity-100"
                            }`}
                          />
                        ))}
                        {highlights.some((h) => h.groupId === activeBlock.group!.id) && (
                          <button
                            type="button"
                            onClick={() => handleClearHighlights(activeBlock.group!.id)}
                            className="ml-1 inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--status-wrong-bg)] hover:text-[var(--status-wrong-text)]"
                            title="Xóa toàn bộ highlight của bài đọc này"
                          >
                            <Eraser className="h-3 w-3" />
                            <span className="tabular-nums">
                              {highlights.filter((h) => h.groupId === activeBlock.group!.id).length}
                            </span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {activeBlock.group.audioUrl && (
                  <div className="mb-4 rounded-xl bg-[var(--color-primary-soft)] p-3">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--color-primary)]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Volume2 className="h-4 w-4" /> Audio bài nghe
                      </span>
                      {mode === "EXAM" && activeBlock.group.audioPlayLimit && (
                        <span className="font-semibold tabular-nums">
                          Đã nghe: {audioPlayCounts[activeBlock.group.id] ?? 0} /{" "}
                          {activeBlock.group.audioPlayLimit} lần
                        </span>
                      )}
                    </div>
                    <audio
                      controls
                      onPlay={(e) => handleAudioPlay(activeBlock.group!.id, e)}
                      className="w-full"
                    >
                      <source src={activeBlock.group.audioUrl} />
                    </audio>
                  </div>
                )}

                {activeBlock.group.passageText && (
                  <div
                    onMouseUp={() => handlePassageSelection(activeBlock.group!.id)}
                    onTouchEnd={() => handlePassageSelection(activeBlock.group!.id)}
                    onClick={() => setActiveHighlightMenu(null)}
                    className="select-text"
                  >
                    {renderFormattedPassage(
                      activeBlock.group.passageText,
                      activeBlock.group.id
                    )}
                  </div>
                )}

                {highlights.filter((h) => {
                  if (h.groupId !== activeBlock.group!.id) return false;
                  return Boolean(parseHighlightMeta(h.note).textNote);
                }).length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-[var(--border-default)] pt-3">
                    <p className="text-xs font-bold text-[var(--text-secondary)]">
                      Ghi chú Highlight:
                    </p>
                    {highlights
                      .filter((h) => {
                        if (h.groupId !== activeBlock.group!.id) return false;
                        return Boolean(parseHighlightMeta(h.note).textNote);
                      })
                      .map((h) => {
                        const meta = parseHighlightMeta(h.note);
                        const style = HIGHLIGHT_COLORS[meta.color];
                        return (
                          <div
                            key={h.id}
                            className={`flex items-start justify-between gap-2 rounded-lg border-l-4 px-2.5 py-1.5 text-xs ${style.chip}`}
                          >
                            <p>
                              <strong className="font-semibold">{h.text}:</strong>{" "}
                              {meta.textNote}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleDeleteSingleHighlight(h.id)}
                              className="shrink-0 opacity-60 hover:opacity-100"
                              title="Xóa highlight này"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Draggable Divider Handle (Desktop only) */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Kéo để chỉnh độ rộng bài đọc và câu hỏi"
                onMouseDown={() => setIsResizing(true)}
                title="Kéo sang trái/phải để phóng to/thu nhỏ bài đọc"
                className="group hidden w-4 shrink-0 cursor-col-resize items-center justify-center self-stretch py-6 lg:sticky lg:top-20 lg:flex lg:h-[calc(100vh-10rem)]"
              >
                <div
                  className={`h-20 w-1.5 rounded-full transition ${
                    isResizing
                      ? "bg-[var(--color-primary)]"
                      : "bg-[var(--border-strong)] group-hover:bg-[var(--color-primary)]"
                  }`}
                />
              </div>

              <div
                className={`min-w-0 flex-1 space-y-5 lg:block ${
                  mobileTab === "questions" ? "block" : "hidden"
                }`}
              >
                {groupReadingQuestions(activeBlock.items).map((section) => (
                  <section key={section.key + "_" + section.startNum} className="space-y-3">
                    <IeltsSectionHeader section={section} answers={answers} />
                    <div className="space-y-3">
                      {section.items.map(({ q, idx }) => renderQuestionCard(q, idx))}
                    </div>
                  </section>
                ))}
                {blocks.length > 1 && (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={safeBlockIdx === 0}
                      onClick={() => {
                        setActiveBlockIdx((p) => Math.max(0, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                    >
                      ← {isAudioOnlyTest ? "Part trước" : "Passage trước"}
                    </button>
                    <button
                      type="button"
                      disabled={safeBlockIdx === blocks.length - 1}
                      onClick={() => {
                        setActiveBlockIdx((p) =>
                          Math.min(blocks.length - 1, p + 1)
                        );
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-40"
                    >
                      {isAudioOnlyTest ? "Part tiếp theo" : "Passage tiếp theo"} →
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        ) : activeBlock ? (
          <div className="mx-auto max-w-4xl space-y-4">
            {activeBlock.items.map(({ q, idx }) => renderQuestionCard(q, idx))}
          </div>
        ) : null}
      </main>

      {/* Bottom Question Navigator Palette (DOL.vn-style grouped by Passage/Part) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-default)] bg-[var(--bg-surface)] py-2.5 shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 overflow-x-auto px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {blocks.length > 1 ? (
              blocks.map((b, bIdx) => {
                const isActive = safeBlockIdx === bIdx;
                const grpLabel =
                  b.group?.title ||
                  (isAudioOnlyTest ? `Part ${bIdx + 1}` : `Passage ${bIdx + 1}`);
                const doneInBlock = b.items.filter(({ q }) =>
                  Boolean(answers[q.id]?.trim())
                ).length;
                return (
                  <div
                    key={`nav_blk_${bIdx}`}
                    className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 transition ${
                      isActive
                        ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                        : "border-[var(--border-default)] bg-[var(--bg-page)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBlockIdx(bIdx);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`whitespace-nowrap text-[11px] font-bold ${
                        isActive
                          ? "text-[var(--color-primary)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {grpLabel}{" "}
                      <span className="font-normal tabular-nums opacity-75">
                        ({doneInBlock}/{b.items.length})
                      </span>
                    </button>
                    <div className="flex items-center gap-1">
                      {b.items.map(({ q, idx }) => {
                        const answered = Boolean(answers[q.id]?.trim());
                        const flagged = Boolean(flaggedIds[q.id]);
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => {
                              setActiveBlockIdx(bIdx);
                              setMobileTab("questions");
                              setTimeout(() => {
                                document
                                  .getElementById(`question-card-${idx}`)
                                  ?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "start",
                                  });
                              }, 60);
                            }}
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums transition ${
                              flagged
                                ? "bg-[var(--status-flagged)] text-[var(--text-primary)] ring-2 ring-amber-200"
                                : answered
                                  ? "bg-[var(--color-primary)] text-white"
                                  : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]"
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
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
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                        }, 60);
                      }}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums transition ${
                        flagged
                          ? "bg-[var(--status-flagged)] text-[var(--text-primary)] ring-2 ring-amber-200"
                          : answered
                            ? "bg-[var(--color-primary)] text-white"
                            : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--color-primary)]"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="hidden shrink-0 items-center gap-3 text-[11px] font-medium text-[var(--text-secondary)] sm:flex">
            {blocks.length > 1 && (
              <span className="rounded-md border border-[var(--border-default)] bg-[var(--bg-page)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                Alt+←/→ đổi Passage
              </span>
            )}
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-[var(--color-primary)]" /> Đã làm
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-[var(--status-flagged)]" /> Đánh dấu
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)]" /> Chưa làm
            </span>
          </div>
        </div>
      </footer>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Xác nhận nộp bài?
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-[var(--color-primary-soft)] p-3">
                <p className="text-lg font-extrabold text-[var(--color-primary)]">{answeredCount}</p>
                <p className="text-[var(--text-secondary)]">Đã làm</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-lg font-extrabold text-[var(--text-primary)]">{unansweredCount}</p>
                <p className="text-[var(--text-secondary)]">Chưa làm</p>
              </div>
              <div className="rounded-xl bg-[var(--status-flagged)] p-3">
                <p className="text-lg font-extrabold text-amber-700">{flaggedCount}</p>
                <p className="text-[var(--text-secondary)]">Đánh dấu</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-xl border border-[var(--border-default)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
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

      {/* Floating Highlight Popover when selecting text inside passage */}
      {selPopover && (
        <div
          style={{
            left: selPopover.x,
            top: selPopover.y,
            transform: "translate(-50%, -100%)",
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed z-50 flex flex-col gap-1.5 rounded-xl border border-stone-700 bg-[#18181B]/95 px-2.5 py-2 text-white shadow-2xl backdrop-blur-sm"
        >
          <div className="flex items-center gap-1.5">
            <Highlighter className="h-3.5 w-3.5 text-[#FACC15]" />
            <span className="text-[11px] font-semibold text-stone-300">
              Highlight:
            </span>
            {HIGHLIGHT_COLOR_LIST.map((ck) => (
              <button
                key={ck}
                type="button"
                title={`Bôi màu ${HIGHLIGHT_COLORS[ck].label}`}
                onClick={() => {
                  setHighlightColor(ck);
                  try {
                    localStorage.setItem("beee_hl_color", ck);
                  } catch {
                    // ignore
                  }
                  createHighlight(
                    selPopover.groupId,
                    selPopover.text,
                    ck,
                    selPopover.noteDraft
                  );
                }}
                className={`h-5 w-5 rounded-full transition-transform hover:scale-125 ${HIGHLIGHT_COLORS[ck].dot} ${
                  highlightColor === ck ? "ring-2 ring-white" : ""
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() =>
                setSelPopover((prev) =>
                  prev ? { ...prev, noteOpen: !prev.noteOpen } : null
                )
              }
              className="ml-1 rounded-md border border-stone-600 px-1.5 py-0.5 text-[10px] font-semibold text-stone-200 hover:border-[#FACC15] hover:text-[#FACC15]"
            >
              + Ghi chú
            </button>
            <button
              type="button"
              onClick={() => setSelPopover(null)}
              className="rounded-md p-0.5 text-stone-400 hover:text-white"
              title="Bỏ qua"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {selPopover.noteOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createHighlight(
                  selPopover.groupId,
                  selPopover.text,
                  highlightColor,
                  selPopover.noteDraft
                );
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                autoFocus
                value={selPopover.noteDraft}
                onChange={(e) =>
                  setSelPopover((prev) =>
                    prev ? { ...prev, noteDraft: e.target.value } : null
                  )
                }
                placeholder="Nhập ghi chú ngắn..."
                className="w-48 rounded-md border border-stone-600 bg-stone-900 px-2 py-1 text-[11px] text-white outline-none focus:border-[#FACC15]"
              />
              <button
                type="submit"
                className="rounded-md bg-[#FACC15] px-2 py-1 text-[11px] font-bold text-[#18181B]"
              >
                Lưu
              </button>
            </form>
          )}
        </div>
      )}

      {/* Floating Edit / Delete Popover when clicking an existing highlight */}
      {activeHighlightMenu && (
        <div
          style={{
            left: activeHighlightMenu.x,
            top: activeHighlightMenu.y,
            transform: "translate(-50%, -100%)",
          }}
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed z-50 flex items-center gap-1.5 rounded-xl border border-stone-700 bg-[#18181B]/95 px-2.5 py-1.5 text-white shadow-2xl backdrop-blur-sm"
        >
          <span className="text-[10px] font-semibold text-stone-300">Đổi màu:</span>
          {HIGHLIGHT_COLOR_LIST.map((ck) => (
            <button
              key={ck}
              type="button"
              title={`Đổi sang màu ${HIGHLIGHT_COLORS[ck].label}`}
              onClick={() => handleRecolorHighlight(activeHighlightMenu, ck)}
              className={`h-4 w-4 rounded-full transition-transform hover:scale-125 ${HIGHLIGHT_COLORS[ck].dot} ${
                activeHighlightMenu.color === ck ? "ring-2 ring-white" : ""
              }`}
            />
          ))}
          <button
            type="button"
            onClick={() => handleDeleteSingleHighlight(activeHighlightMenu.id)}
            className="ml-1 inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-red-700"
          >
            <Eraser className="h-3 w-3" />
            Xóa
          </button>
          <button
            type="button"
            onClick={() => setActiveHighlightMenu(null)}
            className="rounded-md p-0.5 text-stone-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Blur shield when Chrome window loses focus (prevents side-by-side peeking) */}
      {mode === "EXAM" && !isWindowFocused && !warningModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-md">
          <div className="mx-4 max-w-sm rounded-2xl border border-[var(--status-wrong-border)] bg-[var(--bg-surface)] p-6 text-center shadow-2xl">
            <ShieldAlert className="mx-auto h-10 w-10 text-[var(--status-wrong-text)]" />
            <h3 className="mt-3 text-base font-bold text-[var(--text-primary)]">
              Cửa sổ làm bài đã mất tiêu điểm
            </h3>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Nội dung đề thi tạm ẩn để đảm bảo công bằng. Vui lòng quay lại cửa sổ này để tiếp tục làm bài.
            </p>
          </div>
        </div>
      )}

      {/* Anti-Tab / Anti-Window-Switch Warning Modal */}
      {warningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border-2 border-[var(--status-wrong-border)] bg-[var(--bg-surface)] p-6 text-center shadow-2xl">
            <ShieldAlert className="mx-auto h-12 w-12 text-[var(--status-wrong-text)]" />
            <h3 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
              {warningTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {warningModal}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              {!isFullscreen && (
                <button
                  type="button"
                  onClick={async () => {
                    await toggleFullscreen();
                    setWarningModal(null);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  <Maximize2 className="h-4 w-4" />
                  Bật toàn màn hình & quay lại làm bài
                </button>
              )}
              <button
                type="button"
                onClick={() => setWarningModal(null)}
                className="w-full rounded-xl bg-[var(--color-accent-danger)] py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Tôi đã hiểu, quay lại làm bài
              </button>
            </div>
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
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] text-sm text-[var(--text-secondary)]">
          Đang tải phòng thi...
        </div>
      }
    >
      <TakeTestInner />
    </Suspense>
  );
}
