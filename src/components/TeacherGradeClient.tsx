"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Save, Volume2 } from "lucide-react";

interface AnswerRow {
  questionId: string;
  order: number;
  type: string;
  prompt: string;
  points: number;
  answerValue: string | null;
  isCorrect: boolean;
  score: number | null;
  teacherFeedback: string | null;
}

interface Props {
  attempt: {
    id: string;
    status: string;
    score: number;
    maxScore: number;
    submittedAt: string | null;
    student: { name: string; email: string };
    test: { id: string; title: string };
  };
  rows: AnswerRow[];
}

function countWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export default function TeacherGradeClient({ attempt, rows }: Props) {
  const [status, setStatus] = useState(attempt.status);
  const [totalScore, setTotalScore] = useState(attempt.score);
  const [grades, setGrades] = useState<
    Record<string, { score: string; feedback: string }>
  >(() => {
    const init: Record<string, { score: string; feedback: string }> = {};
    for (const r of rows) {
      if (r.type === "WRITING" || r.type === "SPEAKING") {
        init[r.questionId] = {
          score: r.score !== null ? String(r.score) : "",
          feedback: r.teacherFeedback ?? "",
        };
      }
    }
    return init;
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  async function handleSave() {
    setSaving(true);
    setSavedMsg("");
    try {
      const payload = Object.entries(grades).map(([questionId, val]) => ({
        questionId,
        score: Number(val.score) || 0,
        feedback: val.feedback,
      }));
      const res = await fetch(`/api/attempts/${attempt.id}/grade`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grades: payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setTotalScore(data.score);
        setStatus(data.status);
        setSavedMsg("Đã lưu điểm và nhận xét thành công!");
      } else {
        alert(data.error || "Không thể lưu điểm");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`/teacher/tests/${attempt.test.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại {attempt.test.title}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            Chấm bài: {attempt.student.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {attempt.student.email} • Tổng điểm:{" "}
            <strong className="text-[var(--color-primary)] tabular-nums">
              {totalScore} / {attempt.maxScore}
            </strong>{" "}
            • Trạng thái:{" "}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                status === "PENDING_REVIEW"
                  ? "bg-[var(--status-flagged)] text-[var(--color-accent)]"
                  : "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
              }`}
            >
              {status === "PENDING_REVIEW" ? "Chờ chấm" : "Đã chấm / Đã nộp"}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Đang lưu..." : "Lưu điểm & Nhận xét"}
        </button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-4 py-3 text-sm font-medium text-[var(--status-correct-text)]">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <div className="space-y-4">
        {rows.map((r, idx) => {
          const isManual = r.type === "WRITING" || r.type === "SPEAKING";
          return (
            <div
              key={r.questionId}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[var(--color-primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-primary)]">
                  Câu {idx + 1} ({r.points} điểm)
                </span>
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
                  {r.type}
                </span>
                {r.type === "WRITING" && (
                  <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
                    {countWords(r.answerValue ?? "")} từ
                  </span>
                )}
              </div>

              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {r.prompt}
              </p>

              {r.type === "WRITING" ? (
                <div className="mt-3 whitespace-pre-wrap rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)] p-4 text-[15px] leading-[1.7] text-[var(--text-primary)]">
                  {r.answerValue?.trim() || "(Học sinh chưa viết bài)"}
                </div>
              ) : r.type === "SPEAKING" ? (
                <div className="mt-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)] p-4">
                  {r.answerValue ? (
                    <>
                      <p className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)]">
                        <Volume2 className="h-4 w-4" /> Bản ghi âm của học sinh
                      </p>
                      <audio controls className="w-full" src={r.answerValue} />
                    </>
                  ) : (
                    <p className="text-sm text-[var(--text-muted)]">
                      (Học sinh chưa nộp ghi âm)
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-[var(--text-secondary)]">
                  Trả lời: <strong>{r.answerValue || "(Bỏ trống)"}</strong> •{" "}
                  <span
                    className={
                      r.isCorrect
                        ? "font-semibold text-[var(--status-correct-text)]"
                        : "font-semibold text-[var(--status-wrong-text)]"
                    }
                  >
                    {r.isCorrect ? "Đúng" : "Sai"}
                  </span>
                </p>
              )}

              {isManual && (
                <div className="mt-4 grid gap-3 border-t border-[var(--border-default)] pt-4 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                      Điểm (tối đa {r.points})
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={r.points}
                      value={grades[r.questionId]?.score ?? ""}
                      onChange={(e) =>
                        setGrades((prev) => ({
                          ...prev,
                          [r.questionId]: {
                            score: e.target.value,
                            feedback: prev[r.questionId]?.feedback ?? "",
                          },
                        }))
                      }
                      placeholder={`0 - ${r.points}`}
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm tabular-nums outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                      Nhận xét theo rubric (Task / Coherence / Lexical / Grammar...)
                    </label>
                    <textarea
                      rows={2}
                      value={grades[r.questionId]?.feedback ?? ""}
                      onChange={(e) =>
                        setGrades((prev) => ({
                          ...prev,
                          [r.questionId]: {
                            score: prev[r.questionId]?.score ?? "",
                            feedback: e.target.value,
                          },
                        }))
                      }
                      placeholder="Nhập nhận xét chi tiết cho học sinh..."
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
