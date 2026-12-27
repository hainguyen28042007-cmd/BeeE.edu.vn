import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentAssignedSubjectIds } from "@/lib/permissions";
import { closeExpiredAttemptsForStudent } from "@/lib/grading";
import Navbar from "@/components/Navbar";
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
    <div className="min-h-screen bg-gradient-to-b from-sky-50/60 to-white">
      <Navbar user={user} />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {/* Welcome Banner */}
        <div className="rounded-3xl border border-sky-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Xin chào, <span className="text-sky-600">{user.name}</span>
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Truy cập các chuyên mục được phân công và mục Từ vựng chung. Các chuyên mục chưa phân công chỉ xem được giới thiệu tổng quan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/student/mistakes"
                className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                Sổ lỗi sai
              </Link>
              <Link
                href="/student/vocabulary"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                Sổ từ vựng đã lưu
              </Link>
            </div>
          </div>

          {/* Progress Summary Cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs">
                <Award className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Chuyên mục mở khóa
                </p>
                <p className="text-xl font-extrabold text-slate-900">
                  {unlockedCount} / {subjects.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500 text-white shadow-xs">
                <BookOpenCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Bài kiểm tra đã nộp
                </p>
                <p className="text-xl font-extrabold text-slate-900">
                  {completedAttempts.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Tỉ lệ chính xác TB
                </p>
                <p className="text-xl font-extrabold text-slate-900">
                  {completedAttempts.length > 0 ? `${avgPercent}%` : "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 6 Subjects Grid */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            6 Chuyên mục học tập
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((sub) => {
              const isAssigned = assignedIds.has(sub.id);
              const hasAccess = sub.isPublic || isAssigned;

              return (
                <Link
                  key={sub.id}
                  href={`/student/subjects/${sub.slug}`}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-6 shadow-xs transition ${
                    hasAccess
                      ? "border-sky-200 bg-white hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md"
                      : "border-slate-200 bg-slate-50/90 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`absolute inset-x-0 top-0 h-1 ${
                      sub.isPublic
                        ? "bg-emerald-500"
                        : isAssigned
                          ? "bg-sky-500"
                          : "bg-slate-300"
                    }`}
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg font-bold text-slate-900">
                        {sub.name}
                      </span>
                      {sub.isPublic ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <Globe className="h-3.5 w-3.5" />
                          Mở chung
                        </span>
                      ) : isAssigned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đã phân công
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          <Lock className="h-3.5 w-3.5" />
                          Chưa phân công
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm text-slate-600">
                      {sub.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold">
                    <span className="text-slate-500">
                      {sub._count.courses} khóa học
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 transition group-hover:translate-x-0.5 ${
                        hasAccess ? "text-sky-600" : "text-slate-500"
                      }`}
                    >
                      {hasAccess ? "Vào học" : "Xem tổng quan"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recent Attempts */}
        {completedAttempts.length > 0 && (
          <section className="rounded-2xl border border-sky-100 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Lịch sử làm bài gần đây
            </h2>
            <div className="divide-y divide-slate-100">
              {completedAttempts.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">
                        {a.test.course.subject.name}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {a.test.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {a.test.course.title} •{" "}
                      {a.submittedAt
                        ? new Date(a.submittedAt).toLocaleString("vi-VN")
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sky-700">
                      {a.score} / {a.maxScore}
                    </span>
                    <Link
                      href={`/student/attempts/${a.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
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
