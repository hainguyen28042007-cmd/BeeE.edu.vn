import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  canAccessSubjectContent,
  getAccessibleCourseIdsInSubject,
} from "@/lib/permissions";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CourseCard from "@/components/CourseCard";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ArrowLeft, BookOpen, Globe, Lock, ShieldAlert } from "lucide-react";

export default async function PublicSubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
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
          tests: user
            ? {
                select: {
                  id: true,
                  attempts: {
                    where: {
                      studentId: user.id,
                      status: { not: "IN_PROGRESS" },
                    },
                    select: { id: true },
                    take: 1,
                  },
                },
              }
            : { select: { id: true } },
        },
      },
    },
  });

  if (!subject) notFound();

  const hasSubjectAccess = user
    ? await canAccessSubjectContent(user, subject.id)
    : false;
  const accessibleCourseIds = user
    ? await getAccessibleCourseIdsInSubject(
        user,
        subject.id,
        subject.isPublic,
        subject.courses.map((c) => c.id)
      )
    : new Set<string>();
  const hasAccess = hasSubjectAccess || accessibleCourseIds.size > 0;

  const backHref = user
    ? user.role === "TEACHER"
      ? "/teacher"
      : "/student"
    : "/";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)]">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-lg text-[14px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại
        </Link>

        <section className="academic-card mt-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-[32px] font-bold leading-[1.25] text-[var(--text-primary)]">
                {subject.name}
              </h1>
              <p className="max-w-[68ch] text-[15px] leading-[1.6] text-[var(--text-secondary)]">
                {subject.description}
              </p>
            </div>

            {subject.isPublic ? (
              <Badge variant="success">
                <Globe className="h-3.5 w-3.5" />
                Mở chung (cần đăng nhập)
              </Badge>
            ) : hasAccess ? (
              <Badge variant="default">
                <BookOpen className="h-3.5 w-3.5" />
                {user?.role === "TEACHER" ? "Quyền Giáo viên" : "Đã phân công"}
              </Badge>
            ) : (
              <Badge variant="warning">
                <Lock className="h-3.5 w-3.5" />
                {user ? "Chưa phân công" : "Cần đăng nhập"}
              </Badge>
            )}
          </div>

          {!user ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-primary-soft)] p-4 text-[14px] text-[var(--text-primary)]">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
                <div>
                  <p className="font-semibold">
                    Đăng nhập để truy cập tài liệu và làm bài kiểm tra
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    Bạn đang xem trước danh sách khóa học thuộc chuyên mục{" "}
                    <strong>{subject.name}</strong>.
                  </p>
                </div>
              </div>
              <Link href="/login" className={buttonVariants({ size: "sm" })}>
                Đăng nhập
              </Link>
            </div>
          ) : (
            !hasAccess && (
              <div className="mt-6 flex items-start gap-3 rounded-lg border-l-4 border-[var(--color-accent)] bg-[var(--status-flagged)] p-4 text-[14px] text-[var(--text-primary)]">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <p className="font-semibold">
                    Quyền xem tài liệu và làm bài kiểm tra đang bị khóa
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    Tài khoản của bạn chưa được phân công vào chuyên mục{" "}
                    <strong>{subject.name}</strong>. Liên hệ giáo viên để được cấp quyền, hoặc vào{" "}
                    <Link
                      href="/subjects/tu-vung-chung"
                      className="font-semibold text-[var(--color-primary)] underline"
                    >
                      Từ vựng chung
                    </Link>
                    .
                  </p>
                </div>
              </div>
            )
          )}
        </section>

        <section className="mt-8">
          <h2 className="mb-6 text-[24px] font-bold leading-[1.3] text-[var(--text-primary)] tabular-nums">
            Danh sách khóa học ({subject.courses.length})
          </h2>

          {subject.courses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center text-[15px] text-[var(--text-secondary)]">
              Chưa có khóa học nào trong chuyên mục này.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {subject.courses.map((c) => {
                const totalTests = c.tests.length;
                const doneTests =
                  user && "attempts" in (c.tests[0] ?? {})
                    ? c.tests.filter(
                        (t) =>
                          "attempts" in t &&
                          Array.isArray(t.attempts) &&
                          t.attempts.length > 0
                      ).length
                    : 0;
                const progressPercent =
                  hasAccess && user?.role === "STUDENT" && totalTests > 0
                    ? (doneTests / totalTests) * 100
                    : undefined;

                return (
                  <CourseCard
                    key={c.id}
                    id={c.id}
                    href={
                      user?.role === "TEACHER"
                        ? `/teacher/courses/${c.id}`
                        : `/student/courses/${c.id}`
                    }
                    skillLabel={subject.name}
                    title={c.title}
                    materialsCount={c._count.materials}
                    flashcardsCount={c._count.flashcards}
                    testsCount={c._count.tests}
                    hasAccess={accessibleCourseIds.has(c.id)}
                    progressPercent={
                      accessibleCourseIds.has(c.id) ? progressPercent : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
