import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canAccessSubjectContent } from "@/lib/permissions";
import Navbar from "@/components/Navbar";
import StudentCourseClient from "@/components/StudentCourseClient";
import { Lock } from "lucide-react";

export default async function StudentCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    redirect("/login");
  }

  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      subject: true,
      materials: { orderBy: { createdAt: "desc" } },
      flashcards: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        include: {
          progress: {
            where: { studentId: user.id },
            take: 1,
          },
        },
      },
      dictationItems: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        include: {
          progress: {
            where: { studentId: user.id },
            take: 1,
          },
        },
      },
      tests: {
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { questions: true } },
          attempts: {
            where: { studentId: user.id },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!course) notFound();

  const hasAccess = await canAccessSubjectContent(user, course.subjectId);
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} />
        <main className="mx-auto max-w-xl px-4 py-16 text-center">
          <div className="rounded-3xl border border-amber-200 bg-white p-8 shadow-sm">
            <Lock className="mx-auto h-10 w-10 text-amber-500" />
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              Chưa được phân công vào chuyên mục {course.subject.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Bạn không thể xem tài liệu hoặc làm bài kiểm tra của khóa học này. Vui lòng liên hệ giáo viên để được cấp quyền.
            </p>
            <Link
              href={`/student/subjects/${course.subject.slug}`}
              className="mt-6 inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Quay lại
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const serializedCourse = {
    ...course,
    flashcards: course.flashcards.map((fc) => ({
      id: fc.id,
      word: fc.word,
      phonetic: fc.phonetic,
      meaning: fc.meaning,
      example: fc.example,
      box: fc.progress[0]?.box ?? 1,
      nextReviewAt: fc.progress[0]?.nextReviewAt
        ? fc.progress[0].nextReviewAt.toISOString()
        : null,
    })),
    dictationItems: course.dictationItems.map((d) => ({
      id: d.id,
      audioUrl: d.audioUrl,
      sentence: d.sentence,
      bestAccuracy: d.progress[0]?.accuracy,
    })),
    tests: course.tests.map((t) => ({
      ...t,
      openAt: t.openAt.toISOString(),
      closeAt: t.closeAt ? t.closeAt.toISOString() : null,
      attempts: t.attempts.map((a) => ({
        ...a,
        startedAt: a.startedAt.toISOString(),
        submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
      })),
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
        <StudentCourseClient course={serializedCourse} />
      </main>
    </div>
  );
}
