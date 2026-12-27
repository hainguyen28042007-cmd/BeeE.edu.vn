import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentAssignedSubjectIds } from "@/lib/permissions";
import { closeExpiredAttemptsForStudent } from "@/lib/grading";
import Navbar from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Eye,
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

  const [subjects, assignedIds, completedAttempts] = await Promise.all([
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
      take: 5,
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
  ]);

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

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Summary Card */}
        <section className="academic-card p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[32px] font-bold leading-[1.25] text-[var(--text-primary)]">
                Xin chào, {user.name}
              </h1>
              <p className="mt-1 max-w-[68ch] text-[15px] text-[var(--text-secondary)]">
                Truy cập các chuyên mục được phân công và kho Từ vựng chung.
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

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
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

            <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <BookOpenCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[12px] font-medium text-[var(--text-secondary)]">
                  Bài kiểm tra đã nộp
                </p>
                <p className="font-mono text-[20px] font-bold text-[var(--text-primary)] tabular-nums">
                  {completedAttempts.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4">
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
          </div>
        </section>

        {/* 6 Subjects Grid */}
        <section>
          <h2 className="mb-6 text-[24px] font-bold leading-[1.3] text-[var(--text-primary)]">
            6 Chuyên mục học tập
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

        {/* Recent Attempts */}
        {completedAttempts.length > 0 && (
          <section className="academic-card p-6">
            <h2 className="mb-4 text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
              Lịch sử làm bài gần đây
            </h2>
            <div className="divide-y divide-[var(--border-default)]">
              {completedAttempts.map((a) => (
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
