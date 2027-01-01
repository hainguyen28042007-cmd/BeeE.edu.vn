"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileEdit,
  PenTool,
} from "lucide-react";

interface WritingQuestion {
  id: string;
  groupId: string | null;
  prompt: string;
  skillTag?: string | null;
}

interface WritingGroup {
  id: string;
  title: string;
  passageText: string;
}

interface Props {
  attemptId: string | null;
  group: WritingGroup | null;
  question: WritingQuestion;
  taskIndex: number;
  totalTasks: number;
  value: string;
  onChange: (value: string) => void;
  leftWidthPct: number;
  onSetWidth: (pct: number) => void;
  isResizing: boolean;
  onStartResize: () => void;
  fontSizeClass: string;
  isExamMode: boolean;
  onPrevTask?: () => void;
  onNextTask?: () => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function detectTaskMeta(
  title: string,
  skillTag: string | null | undefined,
  taskIndex: number,
  totalTasks: number
): { label: string; minWords: number; suggestedMinutes: number } {
  const combined = `${title} ${skillTag ?? ""}`.toLowerCase();
  if (combined.includes("task 2")) {
    return { label: "TASK 2", minWords: 250, suggestedMinutes: 40 };
  }
  if (combined.includes("task 1")) {
    return { label: "TASK 1", minWords: 150, suggestedMinutes: 20 };
  }
  if (totalTasks === 2) {
    return taskIndex === 0
      ? { label: "TASK 1", minWords: 150, suggestedMinutes: 20 }
      : { label: "TASK 2", minWords: 250, suggestedMinutes: 40 };
  }
  return { label: "WRITING", minWords: 250, suggestedMinutes: 40 };
}

function renderPromptContent(text: string) {
  const lines = text.split(/\r?\n/);
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={i} className="h-3" />;
    }
    // Markdown image: ![alt](url)
    const mdImg = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)$/);
    if (mdImg) {
      return (
        <figure key={i} className="my-3">
          <img
            src={mdImg[2]}
            alt={mdImg[1] || "Task visual"}
            className="max-h-[420px] w-full rounded-lg border-2 border-[var(--border-default)] bg-white object-contain p-2"
          />
          {mdImg[1] && (
            <figcaption className="mt-1 text-center text-xs text-[var(--text-muted)]">
              {mdImg[1]}
            </figcaption>
          )}
        </figure>
      );
    }
    // Standalone image URL
    if (/^https?:\/\/\S+\.(png|jpe?g|webp|gif)(\?\S*)?$/i.test(trimmed)) {
      return (
        <figure key={i} className="my-3">
          <img
            src={trimmed}
            alt="Biểu đồ / Hình minh họa đề bài"
            className="max-h-[420px] w-full rounded-lg border-2 border-[var(--border-default)] bg-white object-contain p-2"
          />
        </figure>
      );
    }
    return (
      <p key={i} className="text-[15px] leading-[1.7] text-[var(--text-primary)]">
        {line}
      </p>
    );
  });
}

export default function IeltsWritingPane({
  attemptId,
  group,
  question,
  taskIndex,
  totalTasks,
  value,
  onChange,
  leftWidthPct,
  onSetWidth,
  isResizing,
  onStartResize,
  fontSizeClass,
  isExamMode,
  onPrevTask,
  onNextTask,
}: Props) {
  const meta = useMemo(
    () => detectTaskMeta(group?.title ?? question.prompt, question.skillTag, taskIndex, totalTasks),
    [group?.title, question.prompt, question.skillTag, taskIndex, totalTasks]
  );

  const words = useMemo(() => countWords(value), [value]);
  const chars = value.length;
  const remaining = Math.max(0, meta.minWords - words);
  const progressPct = Math.min(100, Math.round((words / meta.minWords) * 100));
  const metTarget = words >= meta.minWords;

  const outlineKey = attemptId ? `beee_outline_${attemptId}_${question.id}` : null;
  const [showOutline, setShowOutline] = useState(false);
  const [outline, setOutline] = useState("");

  useEffect(() => {
    if (!outlineKey) return;
    try {
      setOutline(localStorage.getItem(outlineKey) ?? "");
    } catch {
      setOutline("");
    }
  }, [outlineKey]);

  function handleOutlineChange(next: string) {
    setOutline(next);
    if (!outlineKey) return;
    try {
      localStorage.setItem(outlineKey, next);
    } catch {
      // ignore storage quota errors
    }
  }

  const rawPrompt = group?.passageText?.trim()
    ? group.passageText
    : question.prompt;

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-0">
      {/* LEFT PANE: Fixed/Sticky Task Prompt so students never scroll back up */}
      <aside
        style={{ width: undefined }}
        className="academic-card w-full shrink-0 p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-7.5rem)] lg:w-[var(--left-w)] lg:overflow-y-auto"
        data-left-pane
      >
        <style>{`
          @media (min-width: 1024px) {
            [data-left-pane] { width: ${leftWidthPct}%; }
          }
        `}</style>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-default)] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-pixel rounded-[4px] border-2 border-[var(--border-default)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--color-primary)]">
              {meta.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--bg-subtle)] px-2 py-1 text-[12px] font-semibold text-[var(--text-secondary)] tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              Gợi ý: {meta.suggestedMinutes} phút
            </span>
          </div>

          {/* Preset split ratio buttons (desktop) */}
          <div className="hidden items-center gap-1 lg:flex">
            {[
              { label: "40/60", val: 40 },
              { label: "45/55", val: 45 },
              { label: "50/50", val: 50 },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                onClick={() => onSetWidth(p.val)}
                className={`rounded-[4px] px-2 py-0.5 font-mono text-[11px] font-semibold transition ${
                  Math.round(leftWidthPct) === p.val
                    ? "border border-[var(--border-default)] bg-[var(--color-primary)] text-white"
                    : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <BookOpen className="h-4 w-4 shrink-0 text-[var(--color-accent)]" />
          <span>
            Đề bài được <strong>cố định</strong> bên trái để bạn dễ phân tích khi viết.
          </span>
        </div>

        {group?.title && (
          <h2 className="mb-2 text-[17px] font-bold text-[var(--text-primary)]">
            {group.title}
          </h2>
        )}

        <div className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/55 p-4">
          {renderPromptContent(rawPrompt)}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-[12px] text-[var(--text-secondary)]">
          <span>
            Yêu cầu độ dài: <strong className="text-[var(--text-primary)]">≥ {meta.minWords} từ</strong>
          </span>
          {isExamMode && (
            <span className="font-semibold text-[var(--status-wrong-text)]">
              Đã tắt kiểm tra chính tả
            </span>
          )}
        </div>

        {/* Collapsible Outline Scratchpad (never hides the prompt) */}
        <div className="mt-4 border-t border-[var(--border-default)] pt-3">
          <button
            type="button"
            onClick={() => setShowOutline((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:opacity-90"
          >
            <span className="inline-flex items-center gap-1.5">
              <FileEdit className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              Dàn ý nháp (không nộp cùng bài)
            </span>
            {showOutline ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {showOutline && (
            <textarea
              rows={5}
              value={outline}
              onChange={(e) => handleOutlineChange(e.target.value)}
              spellCheck={false}
              placeholder="- Intro (Paraphrase)...&#10;- Overview / Thesis...&#10;- Body 1...&#10;- Body 2..."
              className="mt-2 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-[13px] leading-[1.6] text-[var(--text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
          )}
        </div>
      </aside>

      {/* Draggable Divider Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Kéo để chỉnh độ rộng đề bài và khung viết"
        onMouseDown={onStartResize}
        title="Kéo sang trái/phải để phóng to/thu nhỏ khung viết"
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

      {/* RIGHT PANE: Spacious, distraction-free Essay Editor */}
      <section className="academic-card flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-default)] bg-[var(--bg-subtle)]/60 px-5 py-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <PenTool className="h-4 w-4 text-[var(--color-primary)]" />
            Bài làm — {group?.title || meta.label}
          </span>
          <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            {chars} ký tự
          </span>
        </div>

        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={!isExamMode}
          autoCorrect={isExamMode ? "off" : "on"}
          autoCapitalize={isExamMode ? "off" : "sentences"}
          autoComplete="off"
          placeholder={`Bắt đầu viết bài ${meta.label} của bạn tại đây...\n\n(Gợi ý: tối thiểu ${meta.minWords} từ, trình bày rõ mở bài, thân bài và kết luận)`}
          className={`min-h-[420px] w-full flex-1 resize-y bg-[var(--bg-surface)] p-5 leading-[1.85] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] lg:min-h-[calc(100vh-18.5rem)] ${fontSizeClass}`}
        />

        {/* Pinned Word Counter & Progress Bar */}
        <div className="border-t-2 border-[var(--border-default)] bg-[var(--bg-page)] px-5 py-3">
          <div className="mb-2 h-2 w-full overflow-hidden rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <div
              className={`h-full transition-all duration-200 ${
                metTarget ? "bg-[#27AE60]" : "bg-[#FFD23F]"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                Số từ: {words} / {meta.minWords}
              </span>
              {metTarget ? (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-2 py-0.5 font-semibold text-[var(--status-correct-text)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đạt chuẩn IELTS
                </span>
              ) : (
                <span className="rounded-[4px] border border-[var(--border-default)] bg-[var(--status-flagged)] px-2 py-0.5 font-semibold text-[var(--color-primary)]">
                  Cần thêm {remaining} từ
                </span>
              )}
            </div>

            {totalTasks > 1 && (
              <div className="flex items-center gap-2">
                {taskIndex > 0 && onPrevTask && (
                  <button
                    type="button"
                    onClick={onPrevTask}
                    className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    ← Task trước
                  </button>
                )}
                {taskIndex < totalTasks - 1 && onNextTask && (
                  <button
                    type="button"
                    onClick={onNextTask}
                    className="rounded-lg bg-[var(--color-primary)] px-3 py-1 font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                  >
                    Task tiếp theo →
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
