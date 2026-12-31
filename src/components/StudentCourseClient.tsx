"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  Headphones,
  Mic,
  PenTool,
  Play,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import FlashcardPractice, {
  type FlashcardWithProgress,
} from "@/components/FlashcardPractice";
import DictationPractice, {
  type DictationItemClient,
} from "@/components/DictationPractice";
import { cn } from "@/lib/utils";
import { isTestAlwaysOpen } from "@/lib/test-schedule";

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

interface CourseFolder {
  id: string;
  name: string;
  order: number;
}

interface Test {
  id: string;
  folderId?: string | null;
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
    folders?: CourseFolder[];
    materials: Material[];
    flashcards: FlashcardWithProgress[];
    dictationItems: DictationItemClient[];
    tests: Test[];
  };
}

function getFolderIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("reading")) return BookOpen;
  if (lower.includes("listening")) return Headphones;
  if (lower.includes("writing")) return PenTool;
  if (lower.includes("speaking")) return Mic;
  return Folder;
}

export default function StudentCourseClient({ course }: Props) {
  const [tab, setTab] = useState<"tests" | "materials" | "flashcards" | "dictation">("tests");
  const folders = course.folders ?? [];
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  const now = new Date();
  const hasFolders = folders.length > 0;
  const activeFolder = hasFolders
    ? folders.find((f) => f.id === activeFolderId) ?? null
    : null;
  const uncategorizedTests = hasFolders
    ? course.tests.filter((t) => !t.folderId || !folders.some((f) => f.id === t.folderId))
    : [];
  const visibleTests = hasFolders
    ? activeFolderId === "__other__"
      ? uncategorizedTests
      : activeFolderId
        ? course.tests.filter((t) => t.folderId === activeFolderId)
        : []
    : course.tests;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6">
      {/* Page Header */}
      <div className="space-y-2">
        <Link
          href={`/student/subjects/${course.subject.slug}`}
          className="inline-flex items-center gap-1.5 rounded-lg text-[14px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại {course.subject.name}
        </Link>
        <h1 className="text-[32px] font-bold leading-[1.25] text-[var(--text-primary)]">
          {course.title}
        </h1>
        {course.description && (
          <p className="max-w-[68ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
            {course.description}
          </p>
        )}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Nội dung khóa học"
        className="flex flex-wrap gap-2 border-b border-[var(--border-default)] pb-3"
      >
        <button
          role="tab"
          aria-selected={tab === "tests"}
          onClick={() => setTab("tests")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] tabular-nums",
            tab === "tests"
              ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
          )}
        >
          <Clock className="h-4 w-4" />
          Bài kiểm tra ({course.tests.length})
        </button>

        <button
          role="tab"
          aria-selected={tab === "materials"}
          onClick={() => setTab("materials")}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] tabular-nums",
            tab === "materials"
              ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]"
              : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
          )}
        >
          <FileText className="h-4 w-4" />
          Tài liệu ({course.materials.length})
        </button>

        {course.flashcards.length > 0 && (
          <button
            role="tab"
            aria-selected={tab === "flashcards"}
            onClick={() => setTab("flashcards")}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] tabular-nums",
              tab === "flashcards"
                ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-[var(--color-primary)]"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:bg-[var(--bg-subtle)]"
            )}
          >
            <Sparkles className="h-4 w-4" />
            Ôn Flashcard ({course.flashcards.length})
          </button>
        )}
      </div>

      {/* Test List Area — Strictly follows STYLE.md */}
      {tab === "tests" && (
        <section className="space-y-4">
          {hasFolders && !activeFolderId ? (
            <>
              <h2 className="text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
                Chọn thư mục luyện tập
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {folders.map((folder) => {
                  const Icon = getFolderIcon(folder.name);
                  const count = course.tests.filter((t) => t.folderId === folder.id).length;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => setActiveFolderId(folder.id)}
                      className="academic-card flex flex-col items-start gap-3 p-6 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
                          {folder.name}
                        </h3>
                        <p className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
                          {count} bài kiểm tra
                        </p>
                      </div>
                    </button>
                  );
                })}
                {uncategorizedTests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveFolderId("__other__")}
                    className="academic-card flex flex-col items-start gap-3 p-6 text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                      <FolderOpen className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-[18px] font-bold text-[var(--text-primary)]">
                        Khác
                      </h3>
                      <p className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
                        {uncategorizedTests.length} bài kiểm tra
                      </p>
                    </div>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {hasFolders && (
                    <button
                      type="button"
                      onClick={() => setActiveFolderId(null)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 text-[13px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Tất cả thư mục
                    </button>
                  )}
                  <h2 className="text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
                    {activeFolder
                      ? activeFolder.name
                      : activeFolderId === "__other__"
                        ? "Bài kiểm tra khác"
                        : "Danh sách bài kiểm tra"}
                  </h2>
                </div>
                {hasFolders && (
                  <div className="flex flex-wrap gap-1.5">
                    {folders.map((folder) => {
                      const isActive = activeFolderId === folder.id;
                      const count = course.tests.filter((t) => t.folderId === folder.id).length;
                      return (
                        <button
                          key={folder.id}
                          type="button"
                          onClick={() => setActiveFolderId(folder.id)}
                          className={cn(
                            "rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer tabular-nums",
                            isActive
                              ? "border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]"
                              : "border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                          )}
                        >
                          {folder.name} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {visibleTests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-[15px] text-[var(--text-secondary)]">
                  {activeFolder
                    ? `Chưa có bài kiểm tra nào trong thư mục ${activeFolder.name}.`
                    : "Chưa có bài kiểm tra nào trong khóa học này."}
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleTests.map((t) => {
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
                  <article key={t.id} className="academic-card p-6">
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
                      <div className="min-w-0 flex-1 space-y-3">
                        {/* Status Badge + Title */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          {notOpenYet ? (
                            <Badge variant="warning">Sắp mở</Badge>
                          ) : closed ? (
                            <Badge variant="neutral">Đã đóng</Badge>
                          ) : (
                            <Badge variant="success">Đang mở</Badge>
                          )}
                          <h3 className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
                            {t.title}
                          </h3>
                        </div>

                        {t.description && (
                          <p className="max-w-[68ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                            {t.description}
                          </p>
                        )}

                        {/* Max 3 primary metadata items, tabular-nums */}
                        <div className="flex flex-wrap items-center gap-4 text-[14px] text-[var(--text-secondary)] tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-[var(--text-muted)]" />
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {t.durationMinutes} phút
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-[var(--text-muted)]" />
                            <strong className="font-semibold text-[var(--text-primary)]">
                              {t._count.questions} câu hỏi
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--status-flagged)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--color-accent)]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Tối đa {t.maxTabSwitches} lần chuyển tab
                          </span>
                        </div>

                        <p className="text-[13px] text-[var(--text-muted)] tabular-nums">
                          {isTestAlwaysOpen(t.openAt, t.closeAt) ? (
                            <span className="font-semibold text-[var(--status-correct-text)]">
                              Mở thoải mái (không giới hạn ngày giờ)
                            </span>
                          ) : (
                            <>
                              Mở: {openAt.toLocaleString("vi-VN")}
                              {closeAt
                                ? ` — Đóng: ${closeAt.toLocaleString("vi-VN")}`
                                : ""}
                            </>
                          )}
                        </p>
                      </div>

                      {/* Primary / Secondary CTAs */}
                      <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col lg:items-end">
                        {canStart ? (
                          <Link
                            href={`/student/tests/${t.id}/take?mode=EXAM`}
                            className={buttonVariants({
                              variant: "default",
                              size: "lg",
                            })}
                          >
                            <Play className="h-4 w-4" />
                            {inProgress && inProgress.mode !== "PRACTICE"
                              ? "Tiếp tục thi thử"
                              : "Thi thử (Tính giờ)"}
                          </Link>
                        ) : (
                          <span className="inline-flex h-11 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-5 text-[14px] font-semibold text-[var(--text-secondary)]">
                            {notOpenYet
                              ? "Chưa đến giờ mở"
                              : closed
                                ? "Đã hết hạn thi thử"
                                : "Đã hoàn thành thi"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Saved Attempt History */}
                    {completedAttempts.length > 0 && (
                      <div className="mt-5 border-t border-[var(--border-default)] pt-4">
                        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Lịch sử kết quả đã lưu
                        </p>
                        <div className="space-y-2">
                          {completedAttempts.map((a, idx) => (
                            <div
                              key={a.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-2.5 text-[13px] tabular-nums"
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  Lần #{completedAttempts.length - idx}
                                </span>
                                <Badge
                                  variant={
                                    a.mode === "PRACTICE" ? "success" : "default"
                                  }
                                >
                                  {a.mode === "PRACTICE" ? "Luyện tập" : "Thi thử"}
                                </Badge>
                                <span className="font-mono font-semibold text-[var(--color-primary)]">
                                  {a.score} / {a.maxScore}
                                </span>
                                <span className="text-[var(--text-secondary)]">
                                  Chuyển tab: {a.tabSwitchCount}
                                </span>
                                {a.submittedAt && (
                                  <span className="text-[var(--text-muted)]">
                                    {new Date(a.submittedAt).toLocaleString(
                                      "vi-VN"
                                    )}
                                  </span>
                                )}
                              </div>
                              <Link
                                href={`/student/attempts/${a.id}`}
                                className="inline-flex items-center gap-1 rounded-lg font-semibold text-[var(--color-primary)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Xem kết quả
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Study Materials Tab */}
      {tab === "materials" && (
        <section className="space-y-4">
          <h2 className="text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
            Tài liệu học tập
          </h2>
          {course.materials.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-[15px] text-[var(--text-secondary)]">
              Chưa có tài liệu nào trong khóa học này.
            </div>
          ) : (
            course.materials.map((m) => (
              <article key={m.id} className="academic-card p-6">
                <h3 className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
                  {m.title}
                </h3>
                {m.description && (
                  <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
                    {m.description}
                  </p>
                )}
                {m.content && (
                  <div className="mt-4 rounded-r-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4">
                    <pre className="max-w-[68ch] whitespace-pre-wrap font-sans text-[15px] leading-[1.6] text-[var(--text-primary)]">
                      {m.content}
                    </pre>
                  </div>
                )}
                {m.fileUrl && (
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "secondary", size: "sm" }),
                      "mt-4"
                    )}
                  >
                    <BookOpen className="h-4 w-4" />
                    Mở tài liệu: {m.fileName || "Tệp đính kèm"}
                  </a>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {/* Flashcards Tab (Leitner 5-box SRS + 3 modes) */}
      {tab === "flashcards" && <FlashcardPractice cards={course.flashcards} />}

    </div>
  );
}
