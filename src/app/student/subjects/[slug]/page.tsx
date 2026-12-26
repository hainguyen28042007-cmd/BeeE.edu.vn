import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canAccessSubjectContent } from "@/lib/permissions";
import Navbar from "@/components/Navbar";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Globe,
  Lock,
  ShieldAlert,
} from "lucide-react";

export default async function StudentSubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const { slug } = await params;
  const subject = await prisma.subject.findUnique({
    where: { slug },
    include: {
      courses: {
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
        include: {
          _count: {
            select: { materials: true, flashcards: true, tests: true },
          },
        },
      },
    },
  });

  if (!subject) notFound();

  const hasAccess = await canAccessSubjectContent(user, subject.id);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href="/student"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại 6 chuyên mục
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {subject.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {subject.description}
              </p>
            </div>
            {subject.isPublic ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                <Globe className="h-4 w-4" />
                Truy cập chung
              </span>
            ) : hasAccess ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                <BookOpen className="h-4 w-4" />
                Đã được phân công
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <Lock className="h-4 w-4" />
                Chưa được phân công
              </span>
            )}
          </div>

          {!hasAccess && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  Quyền xem tài liệu và làm bài kiểm tra đang bị khóa
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Tài khoản của bạn chưa được giáo viên phân công vào chuyên mục{" "}
                  <strong>{subject.name}</strong>. Bạn vẫn có thể xem danh sách khóa học bên dưới hoặc truy cập mục{" "}
                  <Link
                    href="/student/subjects/tu-vung-chung"
                    className="font-semibold underline"
                  >
                    Từ vựng chung
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}
        </div>

        <h2 className="mt-8 mb-4 text-lg font-bold text-slate-900">
          Danh sách khóa học ({subject.courses.length})
        </h2>

        {subject.courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Chưa có khóa học nào trong chuyên mục này.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {subject.courses.map((c) =>
              hasAccess ? (
                <Link
                  key={c.id}
                  href={`/student/courses/${c.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400 hover:shadow-md"
                >
                  <div>
                    <h3 className="font-bold text-slate-900 group-hover:text-indigo-700">
                      {c.title}
                    </h3>
                    {c.description && (
                      <p className="mt-1 text-sm text-slate-500">
                        {c.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <div className="flex gap-2 text-slate-600">
                      <span>{c._count.materials} tài liệu</span>
                      <span>•</span>
                      <span>{c._count.flashcards} flashcard</span>
                      <span>•</span>
                      <span className="font-semibold text-indigo-600">
                        {c._count.tests} bài kiểm tra
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-indigo-600 transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ) : (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-100/80 p-5 opacity-80"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-700">{c.title}</h3>
                      <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                    {c.description && (
                      <p className="mt-1 text-sm text-slate-500">
                        {c.description}
                      </p>
                    )}
                  </div>
                  <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-500">
                    Liên hệ giáo viên để mở khóa tài liệu và bài kiểm tra.
                  </p>
                </div>
              )
            )}
          </div>
        )}
      </main>
    </div>
  );
}
