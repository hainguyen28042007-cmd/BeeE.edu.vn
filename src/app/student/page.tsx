import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentAssignedSubjectIds } from "@/lib/permissions";
import { closeExpiredAttemptsForStudent } from "@/lib/grading";
import {
  computeAssignmentStatus,
  computeStudyStreak,
} from "@/lib/progress";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Eye,
  Flame,
  Globe,
  Lock,
  TrendingUp,
} from "lucide-react";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  await closeExpiredAttemptsForStudent(user.id);

  const now = new Date();

  const [
    subjects,
    assignedIds,
    completedAttempts,
    inProgressAttempts,
    dueFlashcardsCount,
    flashcardDates,
    dictationDates,
    myMemberships,
  ] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { courses: true } } },
    }),
    getStudentAssignedSubjectIds(user.id),
    prisma.testAttempt.findMany({
      where: {
        studentId: user.id,
        status: { not: "IN_PROGRESS" },
      },
      orderBy: { submittedAt: "desc" },
      take: 10,
      include: {
        test: {
          select: {
            id: true,
            title: true,
            course: {
              select: {
                title: true,
                subject: { select: { name: true } },
              },
            },
          },
        },
      },
    }),
    prisma.testAttempt.findMany({
      where: { studentId: user.id, status: "IN_PROGRESS" },
      select: {
        id: true,
        mode: true,
        test: { select: { id: true, title: true } },
      },
    }),
    prisma.flashcardProgress.count({
      where: {
        studentId: user.id,
        nextReviewAt: { lte: now },
      },
    }),
    prisma.flashcardProgress.findMany({
      where: { studentId: user.id },
      select: { lastReviewedAt: true },
    }),
    prisma.dictationProgress.findMany({
      where: { studentId: user.id },
      select: { updatedAt: true },
    }),
    prisma.classMember.findMany({
      where: { studentId: user.id },
      select: { classId: true },
    }),
  ]);

  const classIds = myMemberships.map((m) => m.classId);
  const myAssignments = await prisma.assignment.findMany({
    where: {
      OR: [
        { studentId: user.id },
        ...(classIds.length > 0 ? [{ classId: { in: classIds } }] : []),
      ],
    },
    orderBy: { dueAt: "asc" },
    take: 8,
    include: {
      test: {
        select: {
          id: true,
          title: true,
          courseId: true,
          course: {
            select: {
              subject: { select: { name: true } },
            },
          },
          attempts: {
            where: { studentId: user.id, status: { not: "IN_PROGRESS" } },
            orderBy: { submittedAt: "asc" },
            take: 1,
            select: { submittedAt: true },
          },
        },
      },
    },
  });

  const activityDates = [
    ...completedAttempts
      .map((a) => a.submittedAt)
      .filter((d): d is Date => Boolean(d)),
    ...flashcardDates.map((f) => f.lastReviewedAt),
    ...dictationDates.map((d) => d.updatedAt),
  ];

  const streakDays = computeStudyStreak(activityDates, now);

  const unlockedCount = subjects.filter(
    (s) => s.isPublic || assignedIds.has(s.id)
  ).length;

  const avgPercent =
    completedAttempts.length > 0
      ? Math.round(
          (completedAttempts.reduce(
            (sum, a) => sum + (a.maxScore > 0 ? a.score / a.maxScore : 0),
            0
          ) /
            completedAttempts.length) *
            100
        )
      : 0;

  const chartAttempts = [...completedAttempts].slice(0, 6).reverse();

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* 6 Subjects — Placed right at the top */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-bold leading-[1.25] text-[var(--text-primary)]">
                Chuyên mục học tập
              </h1>
              <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
                Xin chào, {user.name}. Chọn chuyên mục được phân công hoặc Từ vựng chung.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/student/mistakes"
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                Sổ lỗi sai
              </Link>
              <Link
                href="/student/vocabulary"
                className={buttonVariants({ variant: "soft", size: "sm" })}
              >
                Sổ từ vựng đã lưu
              </Link>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((sub) => {
              const isAssigned = assignedIds.has(sub.id);
              const hasAccess = sub.isPublic || isAssigned;

              return (
                <Link
                  key={sub.id}
                  href={`/student/subjects/${sub.slug}`}
                  className={`flex flex-col justify-between rounded-xl border p-6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    hasAccess
                      ? "academic-card hover:border-[var(--color-primary)]"
                      : "border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
                        {sub.name}
                      </span>
                      {sub.isPublic ? (
                        <Badge variant="success">
                          <Globe className="h-3 w-3" />
                          Mở chung
                        </Badge>
                      ) : isAssigned ? (
                        <Badge variant="default">
                          <CheckCircle2 className="h-3 w-3" />
                          Đã phân công
                        </Badge>
                      ) : (
                        <Badge variant="neutral">
                          <Lock className="h-3 w-3" />
                          Chưa phân công
                        </Badge>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                      {sub.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border-default)] pt-4 text-[13px] font-semibold tabular-nums">
                    <span className="text-[var(--text-secondary)]">
                      {sub._count.courses} khóa học
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        hasAccess
                          ? "text-[var(--color-primary)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {hasAccess ? "Vào học" : "Xem tổng quan"}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Progress Stats + Streak */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="academic-card flex items-center gap-3.5 p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                Chuyên mục mở khóa
              </p>
              <p className="font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {unlockedCount} / {subjects.length}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3.5 p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <BookOpenCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                Bài đã nộp
              </p>
              <p className="font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {completedAttempts.length}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3.5 p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--status-correct-bg)] text-[var(--status-correct-text)]">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                Tỉ lệ chính xác TB
              </p>
              <p className="font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {completedAttempts.length > 0 ? `${avgPercent}%` : "—"}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3.5 p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--status-flagged)] text-[var(--color-accent)]">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                Chuỗi ngày học
              </p>
              <p className="font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                {streakDays} ngày
              </p>
            </div>
          </div>
        </section>

        {/* Today's Tasks & Progress Chart */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Today's Tasks / Assignments */}
          <div className="academic-card p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[var(--text-primary)]">
                <CalendarClock className="h-5 w-5 text-[var(--color-primary)]" />
                Việc cần làm hôm nay
              </h2>
              <div className="flex gap-2">
                {dueFlashcardsCount > 0 && (
                  <Badge variant="warning">
                    {dueFlashcardsCount} từ cần ôn
                  </Badge>
                )}
                {inProgressAttempts.length > 0 && (
                  <Badge variant="default">
                    {inProgressAttempts.length} bài đang làm
                  </Badge>
                )}
              </div>
            </div>

            {myAssignments.length === 0 && inProgressAttempts.length === 0 ? (
              <p className="py-6 text-center text-[14px] text-[var(--text-secondary)]">
                Chưa có bài được giao nào sắp đến hạn.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-default)]">
                {inProgressAttempts.map((ip) => (
                  <div
                    key={ip.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">Đang làm dở</Badge>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {ip.test.title}
                      </span>
                    </div>
                    <Link
                      href={`/student/tests/${ip.test.id}/take?mode=${ip.mode}`}
                      className={buttonVariants({ variant: "default", size: "sm" })}
                    >
                      Làm tiếp
                    </Link>
                  </div>
                ))}

                {myAssignments.map((asg) => {
                  const submittedAt = asg.test.attempts[0]?.submittedAt ?? null;
                  const status = computeAssignmentStatus(
                    asg.dueAt,
                    submittedAt,
                    now
                  );
                  return (
                    <div
                      key={asg.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-[14px]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              status === "SUBMITTED"
                                ? "success"
                                : status === "LATE" || status === "OVERDUE"
                                  ? "wrong"
                                  : "default"
                            }
                          >
                            {status === "SUBMITTED"
                              ? "Đã nộp"
                              : status === "LATE"
                                ? "Nộp trễ"
                                : status === "OVERDUE"
                                  ? "Quá hạn"
                                  : "Chưa làm"}
                          </Badge>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {asg.test.title}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] tabular-nums">
                          {asg.test.course.subject.name} — Hạn nộp:{" "}
                          {new Date(asg.dueAt).toLocaleString("vi-VN")}
                        </p>
                      </div>
                      <Link
                        href={`/student/courses/${asg.test.courseId}`}
                        className={buttonVariants({
                          variant: "secondary",
                          size: "sm",
                        })}
                      >
                        Mở đề
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pure CSS Progress Bar Chart */}
          <div className="academic-card p-6 lg:col-span-5">
            <h2 className="mb-4 text-[18px] font-semibold text-[var(--text-primary)]">
              Biểu đồ tiến bộ (% đúng)
            </h2>
            {chartAttempts.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-[var(--text-secondary)]">
                Hãy hoàn thành bài kiểm tra đầu tiên để xem biểu đồ.
              </p>
            ) : (
              <div className="flex h-48 items-end justify-between gap-3 border-b border-[var(--border-default)] pb-2 pt-4">
                {chartAttempts.map((a, idx) => {
                  const pct =
                    a.maxScore > 0
                      ? Math.round((a.score / a.maxScore) * 100)
                      : 0;
                  return (
                    <div
                      key={a.id}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {pct}%
                      </span>
                      <div
                        className="w-full max-w-[40px] rounded-t-md bg-[var(--color-primary)]"
                        style={{ height: `${Math.max(8, pct)}%` }}
                        title={`${a.test.title}: ${a.score}/${a.maxScore}`}
                      />
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        #{idx + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Recent Attempts */}
        {completedAttempts.length > 0 && (
          <section className="academic-card p-6">
            <h2 className="mb-4 text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
              Lịch sử làm bài gần đây
            </h2>
            <div className="divide-y divide-[var(--border-default)]">
              {completedAttempts.slice(0, 5).map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-[14px]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">
                        {a.test.course.subject.name}
                      </Badge>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {a.test.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)] tabular-nums">
                      {a.test.course.title}
                      {a.submittedAt
                        ? ` — ${new Date(a.submittedAt).toLocaleString("vi-VN")}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-[var(--color-primary)] tabular-nums">
                      {a.score} / {a.maxScore}
                    </span>
                    <Link
                      href={`/student/attempts/${a.id}`}
                      className={buttonVariants({ variant: "soft", size: "sm" })}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Xem lỗi sai
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
