import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import TeacherGradeClient from "@/components/TeacherGradeClient";

export default async function TeacherAttemptGradePage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    redirect("/login");
  }

  const { attemptId } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      student: { select: { name: true, email: true } },
      test: {
        select: {
          id: true,
          title: true,
          questions: { orderBy: { order: "asc" } },
        },
      },
      answers: true,
    },
  });

  if (!attempt) notFound();

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const rows = attempt.test.questions.map((q) => {
    const ans = answerMap.get(q.id);
    return {
      questionId: q.id,
      order: q.order,
      type: q.type,
      prompt: q.prompt,
      points: q.points,
      answerValue: ans?.answerValue ?? null,
      isCorrect: ans?.isCorrect ?? false,
      score: ans?.score ?? null,
      teacherFeedback: ans?.teacherFeedback ?? null,
    };
  });

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar user={user} />
      <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
        <TeacherGradeClient
          attempt={{
            id: attempt.id,
            status: attempt.status,
            score: attempt.score,
            maxScore: attempt.maxScore,
            submittedAt: attempt.submittedAt
              ? attempt.submittedAt.toISOString()
              : null,
            student: attempt.student,
            test: { id: attempt.test.id, title: attempt.test.title },
          }}
          rows={rows}
        />
      </main>
    </div>
  );
}
