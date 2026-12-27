import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import TeacherDashboardClient from "@/components/TeacherDashboardClient";

export default async function TeacherPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    redirect("/login");
  }

  const [subjects, students, courses, allTests] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { order: "asc" },
      include: { _count: { select: { courses: true } } },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        isActive: true,
        assignedSubjects: {
          select: {
            subjectId: true,
            subject: { select: { id: true, name: true, slug: true } },
          },
        },
        assignedCourses: {
          select: {
            courseId: true,
            course: { select: { id: true, title: true, subjectId: true } },
          },
        },
        _count: { select: { testAttempts: true } },
      },
    }),
    prisma.course.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      include: {
        _count: { select: { materials: true, flashcards: true, tests: true } },
      },
    }),
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        course: { select: { subject: { select: { name: true } } } },
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <TeacherDashboardClient
          initialSubjects={subjects}
          initialStudents={students}
          initialCourses={courses}
          allTests={allTests.map((t) => ({
            id: t.id,
            title: t.title,
            subjectName: t.course.subject.name,
          }))}
        />
      </main>
    </div>
  );
}
