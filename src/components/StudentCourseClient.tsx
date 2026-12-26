"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Play,
  RotateCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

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

interface Attempt {
  id: string;
  mode?: string;
  status: string;
  score: number;
  maxScore: number;
  tabSwitchCount: number;
  submittedAt: string | null;
}

interface Test {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  openAt: string;
  closeAt: string | null;
  maxTabSwitches: number;
  allowRetake: boolean;
  reviewPolicy?: string;
  _count: { questions: number };
  attempts: Attempt[];
}

interface Props {
  course: {
    id: string;
    title: string;
    description: string;
    subject: { name: string; slug: string };
    materials: Material[];
    flashcards: Flashcard[];
    tests: Test[];
  };
}

export default function StudentCourseClient({ course }: Props) {
  const [tab, setTab] = useState<"tests" | "materials" | "flashcards">("tests");
  const [fcIndex, setFcIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const now = new Date();
  const currentCard = course.flashcards[fcIndex];

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/student/subjects/${course.subject.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-sky-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại {course.subject.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {course.title}
        </h1>
        {course.description && (
          <p className="mt-1 text-sm text-slate-500">{course.description}</p>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab("tests")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "tests"
              ? "bg-sky-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Clock className="h-4 w-4" />
          Bài kiểm tra ({course.tests.length})
        </button>
        <button
          onClick={() => setTab("materials")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "materials"
              ? "bg-sky-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FileText className="h-4 w-4" />
          Tài liệu học tập ({course.materials.length})
        </button>
        {course.flashcards.length > 0 && (
          <button
            onClick={() => setTab("flashcards")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "flashcards"
                ? "bg-sky-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Flashcard ({course.flashcards.length})
          </button>
        )}
      </div>

      {tab === "tests" && (
        <div className="space-y-4">
          {course.tests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Chưa có bài kiểm tra nào trong khóa học này.
            </div>
          ) : (
            course.tests.map((t) => {
              const openAt = new Date(t.openAt);
              const closeAt = t.closeAt ? new Date(t.closeAt) : null;
              const notOpenYet = now < openAt;
              const closed = closeAt ? now > closeAt : false;
              const inProgress = t.attempts.find(
                (a) => a.status === "IN_PROGRESS"
              );
              const completedAttempts = t.attempts.filter(
                (a) => a.status !== "IN_PROGRESS"
              );
              const canStart =
                !notOpenYet &&
                !closed &&
                t._count.questions > 0 &&
                (inProgress || t.allowRetake || completedAttempts.length === 0);

              return (
                <div
                  key={t.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">
                          {t.title}
                        </h3>
                        {notOpenYet ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            Sắp mở
                          </span>
                        ) : closed ? (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            Đã đóng
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Đang mở
                          </span>
                        )}
                      </div>
                      {t.description && (
                        <p className="text-sm text-slate-600">{t.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1">
                          Thời gian: <strong>{t.durationMinutes} phút</strong>
                        </span>
                        <span className="rounded-md bg-slate-100 px-2.5 py-1">
                          Số câu: <strong>{t._count.questions}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-amber-800">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Không chuyển tab (tối đa {t.maxTabSwitches} lần)
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Mở lúc: {openAt.toLocaleString("vi-VN")}
                        {closeAt
                          ? ` • Đóng lúc: ${closeAt.toLocaleString("vi-VN")}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                      {canStart ? (
                        <Link
                          href={`/student/tests/${t.id}/take?mode=EXAM`}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
                        >
                          <Play className="h-4 w-4" />
                          {inProgress && inProgress.mode !== "PRACTICE"
                            ? "Tiếp tục thi thử"
                            : "Thi thử (Tính giờ)"}
                        </Link>
                      ) : (
                        <span className="inline-block rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-500">
                          {notOpenYet
                            ? "Chưa đến giờ mở"
                            : closed
                              ? "Đã hết hạn thi thử"
                              : "Đã hoàn thành thi"}
                        </span>
                      )}

                      {t._count.questions > 0 &&
                        (t.reviewPolicy !== "AFTER_CLOSE" || closed) && (
                          <Link
                            href={`/student/tests/${t.id}/take?mode=PRACTICE`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                          >
                            Luyện tập (Không giới hạn giờ)
                          </Link>
                        )}
                    </div>
                  </div>

                  {/* Saved Attempt History */}
                  {completedAttempts.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Lịch sử kết quả đã lưu
                      </p>
                      <div className="space-y-2">
                        {completedAttempts.map((a, idx) => (
                          <div
                            key={a.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="font-semibold text-slate-700">
                                Lần #{completedAttempts.length - idx}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  a.mode === "PRACTICE"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-sky-100 text-sky-700"
                                }`}
                              >
                                {a.mode === "PRACTICE" ? "Luyện tập" : "Thi thử"}
                              </span>
                              <span className="font-bold text-sky-700">
                                Điểm: {a.score} / {a.maxScore}
                              </span>
                              <span className="text-slate-500">
                                Chuyển tab: {a.tabSwitchCount} lần
                              </span>
                              <span className="text-slate-400">
                                {a.submittedAt
                                  ? new Date(a.submittedAt).toLocaleString(
                                      "vi-VN"
                                    )
                                  : ""}
                              </span>
                            </div>
                            <Link
                              href={`/student/attempts/${a.id}`}
                              className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Xem kết quả & lỗi sai
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "materials" && (
        <div className="space-y-4">
          {course.materials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              Chưa có tài liệu nào trong khóa học này.
            </div>
          ) : (
            course.materials.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-base font-bold text-slate-900">{m.title}</h3>
                {m.description && (
                  <p className="mt-1 text-sm text-slate-500">{m.description}</p>
                )}
                {m.content && (
                  <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm text-slate-700">
                    {m.content}
                  </pre>
                )}
                {m.fileUrl && (
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                  >
                    <BookOpen className="h-4 w-4" />
                    Mở / Tải tài liệu: {m.fileName || "Tệp đính kèm"}
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "flashcards" && currentCard && (
        <div className="mx-auto max-w-xl space-y-5">
          <div
            onClick={() => setFlipped((f) => !f)}
            className="flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-3xl border border-sky-200 bg-white p-8 text-center shadow-md transition hover:border-sky-400"
          >
            {!flipped ? (
              <>
                <span className="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-500">
                  Mặt trước • Bấm để lật
                </span>
                <h3 className="text-3xl font-bold text-slate-900">
                  {currentCard.word}
                </h3>
                {currentCard.phonetic && (
                  <p className="mt-2 text-sm text-slate-500">
                    {currentCard.phonetic}
                  </p>
                )}
              </>
            ) : (
              <>
                <span className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Nghĩa & Ví dụ
                </span>
                <h3 className="text-2xl font-bold text-emerald-700">
                  {currentCard.meaning}
                </h3>
                {currentCard.example && (
                  <p className="mt-3 text-sm italic text-slate-600">
                    &ldquo;{currentCard.example}&rdquo;
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setFlipped(false);
                setFcIndex((i) =>
                  i === 0 ? course.flashcards.length - 1 : i - 1
                );
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Thẻ trước
            </button>

            <button
              onClick={() => setFlipped((f) => !f)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600"
            >
              <RotateCw className="h-3.5 w-3.5" />
              {fcIndex + 1} / {course.flashcards.length}
            </button>

            <button
              onClick={() => {
                setFlipped(false);
                setFcIndex((i) => (i + 1) % course.flashcards.length);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Thẻ tiếp
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
