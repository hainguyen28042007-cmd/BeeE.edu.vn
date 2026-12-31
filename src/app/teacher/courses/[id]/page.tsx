import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import TeacherCourseClient from "@/components/TeacherCourseClient";

export default async function TeacherCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    redirect("/login");
  }

  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      subject: true,
      folders: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      materials: { orderBy: { createdAt: "desc" } },
      flashcards: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      dictationItems: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      tests: {
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { questions: true, attempts: true, questionGroups: true } },
        },
      },
    },
  });

  if (!course) notFound();

  const serializedCourse = {
    ...course,
    folders: course.folders.map((f) => ({
      id: f.id,
      name: f.name,
      order: f.order,
    })),
    tests: course.tests.map((t) => ({
      ...t,
      openAt: t.openAt.toISOString(),
      closeAt: t.closeAt ? t.closeAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <TeacherCourseClient course={serializedCourse} />
      </main>
    </div>
  );
}
