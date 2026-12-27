import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SettingsClient from "@/components/SettingsClient";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  let assignedSubjects: { id: string; name: string }[] = [];
  let assignedCourses: { id: string; title: string; subjectName: string }[] = [];

  if (user.role === "STUDENT") {
    const [subs, courses] = await Promise.all([
      prisma.studentSubject.findMany({
        where: { studentId: user.id },
        select: { subject: { select: { id: true, name: true } } },
        orderBy: { subject: { order: "asc" } },
      }),
      prisma.studentCourse.findMany({
        where: { studentId: user.id },
        select: {
          course: {
            select: {
              id: true,
              title: true,
              subject: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    assignedSubjects = subs.map((s) => s.subject);
    assignedCourses = courses.map((c) => ({
      id: c.course.id,
      title: c.course.title,
      subjectName: c.course.subject.name,
    }));
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <SettingsClient
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl ?? null,
            role: user.role,
          }}
          assignedSubjects={assignedSubjects}
          assignedCourses={assignedCourses}
        />
      </main>
      <Footer />
    </div>
  );
}
