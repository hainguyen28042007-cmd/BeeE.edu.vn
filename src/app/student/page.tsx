import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStudentAssignedSubjectIds } from "@/lib/permissions";
import Navbar from "@/components/Navbar";
import { ArrowRight, CheckCircle2, Globe, Lock } from "lucide-react";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const [subjects, assignedIds] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { courses: true } } },
    }),
    getStudentAssignedSubjectIds(user.id),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            Xin chào, {user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Bạn có thể truy cập các chuyên mục được phân công và mục Từ vựng chung. Các chuyên mục chưa phân công chỉ xem được giới thiệu.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((sub) => {
            const isAssigned = assignedIds.has(sub.id);
            const hasAccess = sub.isPublic || isAssigned;

            return (
              <Link
                key={sub.id}
                href={`/student/subjects/${sub.slug}`}
                className={`group flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition ${
                  hasAccess
                    ? "border-slate-200 bg-white hover:border-indigo-400 hover:shadow-md"
                    : "border-slate-200 bg-slate-100/70 hover:border-slate-300"
                }`}
              >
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
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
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
                      hasAccess ? "text-indigo-600" : "text-slate-500"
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
      </main>
    </div>
  );
}
