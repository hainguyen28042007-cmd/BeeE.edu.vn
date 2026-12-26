"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  XCircle,
} from "lucide-react";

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
}

interface AttemptDetail {
  id: string;
  status: string;
  score: number;
  maxScore: number;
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
  };
  questions: ReviewQuestion[];
}

export default function AttemptReviewPage() {
  const params = useParams<{ attemptId: string }>();
  const [attempt, setAttempt] = useState<AttemptDetail | null>(null);
  const [error, setError] = useState("");
  const [onlyWrong, setOnlyWrong] = useState(false);

  useEffect(() => {
    fetch(`/api/attempts/${params.attemptId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không thể tải kết quả");
        setAttempt(data.attempt);
      })
      .catch((err) => setError(err.message));
  }, [params.attemptId]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <p className="font-semibold text-red-600">{error}</p>
          <Link
            href="/"
            className="mt-4 inline-block text-sm font-semibold text-indigo-600 underline"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Đang tải kết quả bài làm...
      </div>
    );
  }

  const correctCount = attempt.questions.filter((q) => q.isCorrect).length;
  const wrongCount = attempt.questions.length - correctCount;
  const displayedQuestions = onlyWrong
    ? attempt.questions.filter((q) => !q.isCorrect)
    : attempt.questions;

  function statusText(s: string) {
    if (s === "AUTO_SUBMITTED_TIME") return "Tự động nộp do hết giờ";
    if (s === "AUTO_SUBMITTED_TAB") return "Tự động nộp do vượt giới hạn chuyển tab";
    return "Hoàn thành";
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
        <Link
          href={`/student/courses/${attempt.test.courseId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại {attempt.test.courseTitle}
        </Link>

        {/* Summary Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {attempt.test.subjectName}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {attempt.test.title}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Học sinh: <strong>{attempt.student.name}</strong> • Nộp lúc:{" "}
                {attempt.submittedAt
                  ? new Date(attempt.submittedAt).toLocaleString("vi-VN")
                  : "—"}
              </p>
            </div>

            <div className="rounded-2xl bg-indigo-50 px-6 py-4 text-center">
              <p className="text-xs font-semibold uppercase text-indigo-600">
                Tổng điểm
              </p>
              <p className="mt-1 text-3xl font-extrabold text-indigo-700">
                {attempt.score} / {attempt.maxScore}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>
                Đúng: <strong>{correctCount}</strong> / Sai:{" "}
                <strong>{wrongCount}</strong>
              </span>
            </div>
            <div
              className={`flex items-center gap-2.5 rounded-xl p-3.5 text-sm ${
                attempt.tabSwitchCount > 0
                  ? "bg-red-50 text-red-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <ShieldAlert className="h-5 w-5" />
              <span>
                Chuyển tab: <strong>{attempt.tabSwitchCount} lần</strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-100 p-3.5 text-sm text-slate-700">
              {attempt.status === "SUBMITTED" ? (
                <Clock className="h-5 w-5 text-slate-500" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              )}
              <span className="text-xs font-semibold">
                {statusText(attempt.status)}
              </span>
            </div>
          </div>
        </div>

        {/* Review Policy Notice or Filter */}
        {!attempt.canReviewDetails ? (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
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
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Xem lại bài làm & Lỗi sai
              </h2>
              <button
                onClick={() => setOnlyWrong((v) => !v)}
                className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                  onlyWrong
                    ? "border-red-600 bg-red-50 text-red-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {onlyWrong
                  ? `Đang lọc câu sai (${wrongCount})`
                  : `Chỉ xem câu sai (${wrongCount})`}
              </button>
            </div>

            {displayedQuestions.length === 0 ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm font-medium text-emerald-800">
                Tuyệt vời! Bạn không có câu nào làm sai.
              </div>
            ) : (
              displayedQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className={`rounded-2xl border bg-white p-6 shadow-sm ${
                    q.isCorrect ? "border-emerald-200" : "border-red-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      Câu {idx + 1} ({q.points} điểm)
                    </span>
                    {q.isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đúng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                        <XCircle className="h-3.5 w-3.5" />
                        Sai
                      </span>
                    )}
                  </div>

                  <p className="mt-2 font-medium text-slate-900">{q.prompt}</p>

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
                                ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800"
                                : isStudentChoice
                                  ? "border-red-400 bg-red-50 text-red-800"
                                  : "border-slate-100 text-slate-600"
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
                            q.isCorrect ? "text-emerald-700" : "text-red-600"
                          }
                        >
                          {q.studentAnswer || "(Bỏ trống)"}
                        </strong>
                      </p>
                      {!q.isCorrect && q.correctAnswer && (
                        <p className="text-emerald-700">
                          Đáp án đúng: <strong>{q.correctAnswer}</strong>
                        </p>
                      )}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <strong>Giải thích:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
