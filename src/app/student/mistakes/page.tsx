"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Save,
  XCircle,
} from "lucide-react";

interface MistakeItem {
  questionId: string;
  type: string;
  prompt: string;
  options: string[] | null;
  lastAnswer: string | null;
  skillTag: string | null;
  correctAnswer: string;
  explanation: string;
  evidence: string | null;
  testTitle: string;
  subjectName: string;
  subjectSlug: string;
  attemptId: string;
  note: string;
  resolved: boolean;
}

export default function MistakesPage() {
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjectSlug, setSubjectSlug] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [resolvedFilter, setResolvedFilter] = useState("false");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [retryInputs, setRetryInputs] = useState<Record<string, string>>({});
  const [retryResults, setRetryResults] = useState<
    Record<string, { isCorrect: boolean; correctAnswer: string; explanation: string }>
  >({});

  const loadMistakes = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (subjectSlug) qs.set("subjectSlug", subjectSlug);
    if (skillFilter) qs.set("skillTag", skillFilter);
    if (resolvedFilter) qs.set("resolved", resolvedFilter);

    const res = await fetch(`/api/mistakes?${qs.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setMistakes(data.mistakes);
      const drafts: Record<string, string> = {};
      for (const m of data.mistakes as MistakeItem[]) {
        drafts[m.questionId] = m.note;
      }
      setNoteDrafts(drafts);
    }
    setLoading(false);
  }, [subjectSlug, skillFilter, resolvedFilter]);

  useEffect(() => {
    loadMistakes();
  }, [loadMistakes]);

  async function saveNote(qId: string, resolved?: boolean) {
    await fetch("/api/mistakes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: qId,
        note: noteDrafts[qId] ?? "",
        ...(resolved !== undefined ? { resolved } : {}),
      }),
    });
    loadMistakes();
  }

  async function handleRetry(qId: string) {
    const res = await fetch("/api/mistakes/retry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: qId,
        answerValue: retryInputs[qId] ?? "",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRetryResults((prev) => ({ ...prev, [qId]: data }));
      if (data.isCorrect) {
        setMistakes((prev) =>
          prev.map((m) => (m.questionId === qId ? { ...m, resolved: true } : m))
        );
      }
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] py-8">
      <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/student"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại Dashboard
            </Link>
            <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-[var(--text-primary)]">
              <BookOpen className="h-6 w-6 text-[var(--color-primary)]" />
              Sổ lỗi sai
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Tổng hợp các câu làm sai, ghi chú rút kinh nghiệm và làm lại để nắm chắc kiến thức.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 text-sm shadow-xs">
          <select
            value={subjectSlug}
            onChange={(e) => setSubjectSlug(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="">Tất cả chuyên mục</option>
            <option value="sat">SAT</option>
            <option value="ielts">IELTS</option>
            <option value="tieng-anh-co-ban">Tiếng Anh cơ bản</option>
            <option value="tieng-anh-cambridge">Tiếng Anh Cambridge</option>
            <option value="tieng-anh-hsg">Tiếng Anh HSG</option>
            <option value="tu-vung-chung">Từ vựng chung</option>
          </select>

          <input
            type="text"
            value={skillFilter}
            onChange={(e) => setSkillFilter(e.target.value)}
            placeholder="Lọc dạng câu (VD: TFNG)..."
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
          />

          <select
            value={resolvedFilter}
            onChange={(e) => setResolvedFilter(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="false">Chưa khắc phục</option>
            <option value="true">Đã khắc phục</option>
            <option value="">Tất cả</option>
          </select>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--text-secondary)]">Đang tải...</p>
        ) : mistakes.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
            Không có lỗi sai nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="space-y-4">
            {mistakes.map((m) => {
              const rr = retryResults[m.questionId];
              return (
                <div
                  key={m.questionId}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 font-semibold text-[var(--color-primary)]">
                        {m.subjectName}
                      </span>
                      <span className="text-[var(--text-secondary)]">{m.testTitle}</span>
                      {m.skillTag && (
                        <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[var(--text-secondary)]">
                          {m.skillTag}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => saveNote(m.questionId, !m.resolved)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        m.resolved
                          ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                          : "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {m.resolved ? "Đã khắc phục" : "Đánh dấu đã hiểu"}
                    </button>
                  </div>

                  <p className="mt-3 font-medium text-[var(--text-primary)]">{m.prompt}</p>

                  {/* Retry section */}
                  <div className="mt-4 rounded-xl bg-[var(--color-primary-soft)] p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)]">
                      <RotateCcw className="h-3.5 w-3.5" />
                      Làm lại câu này:
                    </p>
                    {m.type === "MULTIPLE_CHOICE" && m.options ? (
                      <div className="space-y-1.5 text-xs">
                        {m.options.map((opt, idx) => (
                          <label key={idx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`retry_${m.questionId}`}
                              checked={retryInputs[m.questionId] === String(idx)}
                              onChange={() =>
                                setRetryInputs((p) => ({
                                  ...p,
                                  [m.questionId]: String(idx),
                                }))
                              }
                            />
                            <span>
                              {String.fromCharCode(65 + idx)}. {opt}
                            </span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={retryInputs[m.questionId] ?? ""}
                        onChange={(e) =>
                          setRetryInputs((p) => ({
                            ...p,
                            [m.questionId]: e.target.value,
                          }))
                        }
                        placeholder="Nhập đáp án thử lại..."
                        className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRetry(m.questionId)}
                      className="mt-2.5 rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)]"
                    >
                      Kiểm tra lại
                    </button>

                    {rr && (
                      <div
                        className={`mt-2.5 rounded-lg p-2.5 text-xs ${
                          rr.isCorrect
                            ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                            : "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                        }`}
                      >
                        <p className="flex items-center gap-1 font-bold">
                          {rr.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Đúng rồi! Đã đánh dấu khắc phục.
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" /> Vẫn chưa đúng. Đáp án: {rr.correctAnswer}
                            </>
                          )}
                        </p>
                        {rr.explanation && (
                          <p className="mt-1">{rr.explanation}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Personal Note */}
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={noteDrafts[m.questionId] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((p) => ({
                          ...p,
                          [m.questionId]: e.target.value,
                        }))
                      }
                      placeholder="Ghi chú lý do sai / mẹo ghi nhớ..."
                      className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => saveNote(m.questionId)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Lưu ghi chú
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
