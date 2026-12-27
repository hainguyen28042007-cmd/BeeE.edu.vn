import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import TeacherTestClient from "@/components/TeacherTestClient";

export default async function TeacherTestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    redirect("/login");
  }

  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      course: { include: { subject: true } },
      questionGroups: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" } },
      vocabList: { orderBy: { order: "asc" } },
      attempts: {
        orderBy: { createdAt: "desc" },
        include: {
          student: { select: { id: true, name: true, email: true } },
          answers: { select: { questionId: true, isCorrect: true } },
        },
      },
    },
  });

  if (!test) notFound();

  const serializedTest = {
    ...test,
    openAt: test.openAt.toISOString(),
    closeAt: test.closeAt ? test.closeAt.toISOString() : null,
    attempts: test.attempts.map((a) => ({
      ...a,
      startedAt: a.startedAt.toISOString(),
      submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <TeacherTestClient test={serializedTest} />
      </main>
    </div>
  );
}
