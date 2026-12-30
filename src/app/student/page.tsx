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
import Footer from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getSubjectTheme } from "@/lib/subject-theme";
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
    take: 6,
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
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)]">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Compact Header + Action Links */}
        <section className="flex flex-col justify-between gap-4 border-b border-[var(--border-default)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[28px] font-bold leading-[1.25] tracking-tight text-[var(--text-primary)]">
              Xin chào, {user.name}
            </h1>
            <p className="mt-1 text-[15px] text-[var(--text-secondary)]">
              Chọn chuyên mục học tập hoặc tiếp tục bài đang làm dở.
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
        </section>

        {/* Compact 4-Stat Strip */}
        <section className="animate-fade-up grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="academic-card flex items-center gap-3 border-l-4 border-l-amber-400 p-4 hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-[#18181B] shadow-xs">
              <Award className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-[var(--text-secondary)]">
                Chuyên mục mở
              </p>
              <p className="font-mono text-[20px] font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                {unlockedCount}/{subjects.length}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3 border-l-4 border-l-indigo-500 p-4 hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-xs">
              <BookOpenCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-[var(--text-secondary)]">
                Bài đã nộp
              </p>
              <p className="font-mono text-[20px] font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                {completedAttempts.length}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3 border-l-4 border-l-emerald-500 p-4 hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-xs">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-[var(--text-secondary)]">
                Độ chính xác TB
              </p>
              <p className="font-mono text-[20px] font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                {completedAttempts.length > 0 ? `${avgPercent}%` : "—"}
              </p>
            </div>
          </div>

          <div className="academic-card flex items-center gap-3 border-l-4 border-l-orange-500 p-4 hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-xs">
              <Flame className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12px] text-[var(--text-secondary)]">
                Chuỗi ngày học
              </p>
              <p className="font-mono text-[20px] font-bold leading-tight text-[var(--text-primary)] tabular-nums">
                {streakDays} ngày
              </p>
            </div>
          </div>
        </section>

        {/* Main 8/4 Above-the-fold Split Layout */}
        <section className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: 6 Subjects Grid */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[var(--text-primary)]">
                Chuyên mục học tập
              </h2>
              <span className="text-[12px] font-medium text-[var(--text-muted)] tabular-nums">
                {subjects.length} chuyên mục
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {subjects.map((sub) => {
                const isAssigned = assignedIds.has(sub.id);
                const hasAccess = sub.isPublic || isAssigned;
                const theme = getSubjectTheme(sub.slug);

                return (
                  <Link
                    key={sub.id}
                    href={`/student/subjects/${sub.slug}`}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      hasAccess
                        ? `academic-card ${theme.hoverBorder} ${theme.glow}`
                        : "border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${
                        hasAccess ? theme.accentBar : "from-stone-300 to-stone-400"
                      }`}
                    />
                    <div className="pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[17px] font-bold leading-[1.35] text-[var(--text-primary)]">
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
                            Đã gán
                          </Badge>
                        ) : (
                          <Badge variant="neutral">
                            <Lock className="h-3 w-3" />
                            Khóa
                          </Badge>
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 text-[14px] leading-[1.55] text-[var(--text-secondary)]">
                        {sub.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-[13px] font-semibold tabular-nums">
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
                        {hasAccess ? "Vào học" : "Giới thiệu"}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Sidebar: Today's Tasks + Mini Progress Chart */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="academic-card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[var(--text-primary)]">
                  <CalendarClock className="h-4 w-4 text-[var(--color-primary)]" />
                  Việc cần làm
                </h2>
                {dueFlashcardsCount > 0 && (
                  <Badge variant="warning">{dueFlashcardsCount} từ ôn</Badge>
                )}
              </div>

              {myAssignments.length === 0 && inProgressAttempts.length === 0 ? (
                <p className="py-4 text-[13px] text-[var(--text-secondary)]">
                  Hiện chưa có bài được giao nào sắp đến hạn.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-default)]">
                  {inProgressAttempts.map((ip) => (
                    <div key={ip.id} className="space-y-2 py-3 text-[13px]">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="warning">Đang làm dở</Badge>
                        <Link
                          href={`/student/tests/${ip.test.id}/take?mode=${ip.mode}`}
                          className="font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          Làm tiếp
                        </Link>
                      </div>
                      <p className="font-medium text-[var(--text-primary)]">
                        {ip.test.title}
                      </p>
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
                      <div key={asg.id} className="space-y-1.5 py-3 text-[13px]">
                        <div className="flex items-center justify-between gap-2">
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
                          <Link
                            href={`/student/courses/${asg.test.courseId}`}
                            className="font-semibold text-[var(--color-primary)] hover:underline"
                          >
                            Mở đề
                          </Link>
                        </div>
                        <p className="font-medium text-[var(--text-primary)]">
                          {asg.test.title}
                        </p>
                        <p className="text-[12px] text-[var(--text-muted)] tabular-nums">
                          Hạn: {new Date(asg.dueAt).toLocaleString("vi-VN")}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="academic-card p-5">
              <h2 className="mb-3 text-[16px] font-semibold text-[var(--text-primary)]">
                Biểu đồ tiến bộ
              </h2>
              {chartAttempts.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-[var(--text-secondary)]">
                  Hoàn thành bài kiểm tra để xem biểu đồ.
                </p>
              ) : (
                <div className="flex h-36 items-end justify-between gap-2 border-b border-[var(--border-default)] pb-2 pt-3">
                  {chartAttempts.map((a, idx) => {
                    const pct =
                      a.maxScore > 0
                        ? Math.round((a.score / a.maxScore) * 100)
                        : 0;
                    return (
                      <div
                        key={a.id}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                      >
                        <span className="font-mono text-[10px] font-semibold text-[var(--text-primary)] tabular-nums">
                          {pct}%
                        </span>
                        <div
                          className="w-full max-w-[32px] rounded-t-md bg-gradient-to-t from-[#D97706] to-[#FACC15] transition-all duration-300 hover:brightness-110"
                          style={{ height: `${Math.max(8, pct)}%` }}
                          title={`${a.test.title}: ${a.score}/${a.maxScore}`}
                        />
                        <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                          #{idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* Recent Attempts Table */}
        {completedAttempts.length > 0 && (
          <section className="academic-card overflow-hidden">
            <div className="border-b border-[var(--border-default)] px-6 py-4">
              <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
                Lịch sử làm bài gần đây
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-6 py-3">Chuyên mục & Đề thi</th>
                    <th className="px-4 py-3">Thời gian nộp</th>
                    <th className="px-4 py-3 text-center">Điểm</th>
                    <th className="px-6 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {completedAttempts.slice(0, 6).map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="default">
                            {a.test.course.subject.name}
                          </Badge>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {a.test.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] text-[var(--text-secondary)] tabular-nums">
                        {a.submittedAt
                          ? new Date(a.submittedAt).toLocaleString("vi-VN")
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono font-semibold text-[var(--color-primary)] tabular-nums">
                        {a.score} / {a.maxScore}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          href={`/student/attempts/${a.id}`}
                          className={buttonVariants({
                            variant: "soft",
                            size: "sm",
                          })}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem lỗi sai
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
