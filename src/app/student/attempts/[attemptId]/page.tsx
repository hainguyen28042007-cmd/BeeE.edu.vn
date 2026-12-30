"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  Lock,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";

interface QuestionGroup {
  id: string;
  title: string;
  passageText: string;
  audioUrl: string | null;
  transcript: string;
}

interface TestVocab {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  example: string;
}

interface ReviewQuestion {
  id: string;
  groupId: string | null;
  type: string;
  prompt: string;
  points: number;
  options: string[] | null;
  studentAnswer: string | null;
  isCorrect: boolean;
  correctAnswer: string | null;
  explanation: string | null;
  evidence: string | null;
  skillTag: string | null;
}

interface AttemptDetail {
  id: string;
  mode: string;
  status: string;
  score: number;
  maxScore: number;
  estimatedBand: number | null;
  tabSwitchCount: number;
  startedAt: string;
  submittedAt: string | null;
  canReviewDetails: boolean;
  student: { name: string; email: string };
  test: {
    id: string;
    title: string;
    courseId: string;
    courseTitle: string;
    subjectName: string;
    closeAt: string | null;
    vocabList: TestVocab[];
    questionGroups: QuestionGroup[];
  };
  questions: ReviewQuestion[];
}

export default function AttemptReviewPage() {
  const params = useParams<{ attemptId: string }>();
  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [error, setError] = useState("");
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [activeEvidence, setActiveEvidence] = useState<{
    groupId: string;
    text: string;
  } | null>(null);
  const [savedToast, setSavedToast] = useState("");
  const [openTranscripts, setOpenTranscripts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/attempts/${params.attemptId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không thể tải kết quả");
        setAttempt(data.attempt);
      })
      .catch((err) => setError(err.message));
  }, [params.attemptId]);

  function showToast(msg: string) {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(""), 2500);
  }

  async function saveWord(word: string, meaning: string, sourceQuestionId?: string) {
    const res = await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word, meaning, sourceQuestionId }),
    });
    if (res.ok) {
      showToast(`Đã lưu từ "${word}" vào sổ từ!`);
    } else {
      const d = await res.json();
      alert(d.error || "Không thể lưu từ");
    }
  }

  async function handleSaveSelectedWord(sourceQuestionId?: string) {
    const selected = window.getSelection()?.toString().trim();
    if (!selected) {
      alert("Hãy bôi đen một từ hoặc cụm từ trước khi bấm 'Lưu từ mới'.");
      return;
    }
    const meaning = window.prompt(`Nhập nghĩa tiếng Việt cho "${selected}":`);
    if (!meaning || !meaning.trim()) return;
    await saveWord(selected, meaning.trim(), sourceQuestionId);
    window.getSelection()?.removeAllRanges();
  }

  function renderTextWithEvidence(text: string, groupId: string) {
    if (!activeEvidence || activeEvidence.groupId !== groupId || !activeEvidence.text) {
      return text;
    }
    const term = activeEvidence.text.trim();
    const idx = text.toLowerCase().indexOf(term.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="rounded bg-[var(--status-flagged)] px-1 font-medium text-[var(--text-primary)] ring-2 ring-amber-400">
          {text.slice(idx, idx + term.length)}
        </mark>
        {text.slice(idx + term.length)}
      </>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] p-4">
        <div className="rounded-xl border border-[var(--status-wrong-border)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-semibold text-[var(--status-wrong-text)]">{error}</p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm font-semibold text-[var(--color-primary)] underline"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] text-sm text-[var(--text-secondary)]">
        Đang tải kết quả bài làm...
      </div>
    );
  }

  const correctCount = attempt.questions.filter((q) => q.isCorrect).length;
  const wrongCount = attempt.questions.length - correctCount;
  const displayedQuestions = onlyWrong
    ? attempt.questions.filter((q) => !q.isCorrect)
    : attempt.questions;

  const groupMap = new Map(attempt.test.questionGroups.map((g) => [g.id, g]));

  function statusText(s: string) {
    if (s === "AUTO_SUBMITTED_TIME") return "Tự động nộp do hết giờ";
    if (s === "AUTO_SUBMITTED_TAB") return "Tự động nộp do vượt giới hạn chuyển tab";
    return "Hoàn thành";
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] py-8">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/student/courses/${attempt.test.courseId}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại {attempt.test.courseTitle}
          </Link>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleSaveSelectedWord()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--status-correct-text)] hover:bg-[var(--status-correct-bg)]"
            >
              <BookmarkPlus className="h-4 w-4" />
              Lưu từ đang bôi đen
            </button>
            <Link
              href="/student/mistakes"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
            >
              <BookOpen className="h-4 w-4" />
              Sổ lỗi sai
            </Link>
            <Link
              href="/student/vocabulary"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
            >
              <Sparkles className="h-4 w-4" />
              Sổ từ vựng
            </Link>
          </div>
        </div>

        {savedToast && (
          <div className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--status-correct-text)]">
            {savedToast}
          </div>
        )}

        {/* Summary Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-primary)]">
                  {attempt.test.subjectName}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    attempt.mode === "PRACTICE"
                      ? "bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]"
                      : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {attempt.mode === "PRACTICE" ? "Luyện tập" : "Thi thử"}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
                {attempt.test.title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Học sinh: <strong>{attempt.student.name}</strong> • Nộp lúc:{" "}
                {attempt.submittedAt
                  ? new Date(attempt.submittedAt).toLocaleString("vi-VN")
                  : "—"}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-xl bg-[var(--color-primary-soft)] px-6 py-4 text-center">
                <p className="text-xs font-semibold uppercase text-[var(--color-primary)]">
                  Tổng điểm
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[var(--color-primary)]">
                  {attempt.score} / {attempt.maxScore}
                </p>
              </div>
              {attempt.estimatedBand !== null && (
                <div className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-5 py-4 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[var(--status-correct-text)]">
                    Band ước tính
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-[var(--status-correct-text)]">
                    {attempt.estimatedBand.toFixed(1)}
                  </p>
                  <p className="text-[10px] text-[var(--status-correct-text)]">
                    (Chỉ mang tính tham khảo)
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--status-correct-bg)] p-3.5 text-sm text-[var(--status-correct-text)]">
              <CheckCircle2 className="h-5 w-5 text-[var(--status-correct-text)]" />
              <span>
                Đúng: <strong>{correctCount}</strong> / Sai:{" "}
                <strong>{wrongCount}</strong>
              </span>
            </div>
            <div
              className={`flex items-center gap-2.5 rounded-xl p-3.5 text-sm ${
                attempt.tabSwitchCount > 0
                  ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <ShieldAlert className="h-5 w-5" />
              <span>
                Chuyển tab: <strong>{attempt.tabSwitchCount} lần</strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3.5 text-sm text-[var(--text-secondary)]">
              {attempt.status === "SUBMITTED" ? (
                <Clock className="h-5 w-5 text-[var(--text-secondary)]" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              )}
              <span className="text-xs font-semibold">
                {statusText(attempt.status)}
              </span>
            </div>
          </div>
        </div>

        {/* Teacher-provided vocab list for this test */}
        {attempt.canReviewDetails && attempt.test.vocabList.length > 0 && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-xs">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Sparkles className="h-5 w-5 text-[var(--color-primary)]" />
              Từ vựng trọng tâm của đề ({attempt.test.vocabList.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {attempt.test.vocabList.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{v.word}</span>
                      {v.phonetic && (
                        <span className="text-xs text-[var(--text-secondary)]">{v.phonetic}</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-[var(--color-primary)]">
                      {v.meaning}
                    </p>
                    {v.example && (
                      <p className="mt-1 text-[11px] italic text-[var(--text-secondary)]">
                        &ldquo;{v.example}&rdquo;
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => saveWord(v.word, v.meaning)}
                    className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                  >
                    <BookmarkPlus className="h-3 w-3" />
                    Lưu vào sổ từ
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Review Policy Notice or Details */}
        {!attempt.canReviewDetails ? (
          <div className="flex items-start gap-3 rounded-xl border border-[var(--color-accent)] bg-[var(--status-flagged)] p-5 text-sm text-[var(--text-primary)]">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Đáp án chi tiết và giải thích lỗi sai sẽ mở sau khi đóng bài kiểm tra
              </p>
              {attempt.test.closeAt && (
                <p className="mt-1 text-xs">
                  Thời gian mở xem đáp án:{" "}
                  {new Date(attempt.test.closeAt).toLocaleString("vi-VN")}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Passages / Transcripts Panel */}
            {attempt.test.questionGroups.length > 0 && (
              <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-5 lg:max-h-[85vh] lg:overflow-y-auto">
                {attempt.test.questionGroups.map((grp) => (
                  <div
                    key={grp.id}
                    id={`review-group-${grp.id}`}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 shadow-xs"
                  >
                    <h3 className="text-sm font-bold text-[var(--color-primary)]">
                      {grp.title || "Bài đọc / Nghe"}
                    </h3>
                    {grp.audioUrl && (
                      <audio controls className="mt-2.5 w-full">
                        <source src={grp.audioUrl} />
                      </audio>
                    )}
                    {grp.passageText && (
                      <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)]">
                        {renderTextWithEvidence(grp.passageText, grp.id)}
                      </p>
                    )}
                    {grp.transcript && (
                      <div className="mt-3 border-t border-[var(--border-default)] pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTranscripts((prev) => ({
                              ...prev,
                              [grp.id]: !prev[grp.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {openTranscripts[grp.id]
                            ? "Ẩn Transcript bài nghe"
                            : "Xem Transcript bài nghe"}
                        </button>
                        {openTranscripts[grp.id] && (
                          <p className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {renderTextWithEvidence(grp.transcript, grp.id)}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Questions List */}
            <div
              className={`space-y-4 ${
                attempt.test.questionGroups.length > 0
                  ? "lg:col-span-7"
                  : "lg:col-span-12"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Xem lại bài làm & Lỗi sai
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {wrongCount > 0 && (
                    <Link
                      href="/student/mistakes"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--color-primary-hover)]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Làm lại câu sai ({wrongCount})
                    </Link>
                  )}
                  <button
                    onClick={() => setOnlyWrong((v) => !v)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      onlyWrong
                        ? "border-red-600 bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                        : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {onlyWrong
                      ? `Đang lọc câu sai (${wrongCount})`
                      : `Chỉ xem câu sai (${wrongCount})`}
                  </button>
                </div>
              </div>

              {displayedQuestions.length === 0 ? (
                <div className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] p-6 text-center text-sm font-medium text-[var(--status-correct-text)]">
                  Tuyệt vời! Bạn không có câu nào làm sai.
                </div>
              ) : (
                displayedQuestions.map((q, idx) => {
                  const grp = q.groupId ? groupMap.get(q.groupId) : null;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border bg-[var(--bg-surface)] p-6 shadow-xs ${
                        q.isCorrect ? "border-[var(--status-correct-border)]" : "border-[var(--status-wrong-border)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                            Câu {idx + 1} ({q.points} điểm)
                          </span>
                          {q.skillTag && (
                            <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                              {q.skillTag}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {q.evidence && grp && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveEvidence({
                                  groupId: grp.id,
                                  text: q.evidence!,
                                });
                                if (grp.transcript && !grp.passageText) {
                                  setOpenTranscripts((p) => ({
                                    ...p,
                                    [grp.id]: true,
                                  }));
                                }
                                document
                                  .getElementById(`review-group-${grp.id}`)
                                  ?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "center",
                                  });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--status-flagged)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--status-flagged)]"
                            >
                              <Crosshair className="h-3.5 w-3.5" />
                              Định vị
                            </button>
                          )}
                          {q.isCorrect ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-correct-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-correct-text)]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Đúng
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-wrong-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--status-wrong-text)]">
                              <XCircle className="h-3.5 w-3.5" />
                              Sai
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-2 font-medium text-[var(--text-primary)]">
                        {q.prompt}
                      </p>

                      {q.type === "MULTIPLE_CHOICE" && q.options ? (
                        <div className="mt-3 space-y-1.5 text-sm">
                          {q.options.map((opt, oIdx) => {
                            const isStudentChoice =
                              q.studentAnswer === String(oIdx);
                            const isRightAns = q.correctAnswer === String(oIdx);
                            return (
                              <div
                                key={oIdx}
                                className={`rounded-xl border px-3.5 py-2 ${
                                  isRightAns
                                    ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] font-semibold text-[var(--status-correct-text)]"
                                    : isStudentChoice
                                      ? "border-[var(--status-wrong-border)] bg-[var(--status-wrong-bg)] text-[var(--status-wrong-text)]"
                                      : "border-[var(--border-default)] text-[var(--text-secondary)]"
                                }`}
                              >
                                {String.fromCharCode(65 + oIdx)}. {opt}
                                {isRightAns && " (Đáp án đúng)"}
                                {isStudentChoice && !isRightAns && " (Bạn chọn)"}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mt-3 space-y-1 text-sm">
                          <p>
                            Bạn trả lời:{" "}
                            <strong
                              className={
                                q.isCorrect ? "text-[var(--status-correct-text)]" : "text-[var(--status-wrong-text)]"
                              }
                            >
                              {q.studentAnswer || "(Bỏ trống)"}
                            </strong>
                          </p>
                          {!q.isCorrect && q.correctAnswer && (
                            <p className="text-[var(--status-correct-text)]">
                              Đáp án đúng: <strong>{q.correctAnswer}</strong>
                            </p>
                          )}
                        </div>
                      )}

                      {q.evidence && (
                        <div className="mt-3 rounded-xl border border-[var(--color-accent)] bg-[var(--status-flagged)]/70 p-2.5 text-xs italic text-[var(--text-primary)]">
                          <strong>Bằng chứng:</strong> &ldquo;{q.evidence}&rdquo;
                        </div>
                      )}

                      {q.explanation && (
                        <div className="mt-2 rounded-r-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4 text-[14px] leading-[1.6] text-[var(--text-primary)]">
                          <strong className="text-[var(--color-primary)]">Giải thích:</strong> {q.explanation}
                        </div>
                      )}

                      <div className="mt-3 flex justify-end border-t border-[var(--border-default)] pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleSaveSelectedWord(q.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                        >
                          <BookmarkPlus className="h-3 w-3" />
                          Lưu từ bôi đen từ câu này
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
