import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isManualGradedType } from "@/lib/grading";

interface GradeInput {
  questionId: string;
  score: number;
  feedback?: string;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền chấm bài" }, { status: 403 });
  }

  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: {
      test: { include: { questions: true } },
      answers: true,
    },
  });

  if (!attempt) {
    return NextResponse.json(
      { error: "Không tìm thấy bài làm" },
      { status: 404 }
    );
  }

  const body = await req.json();
  const grades: GradeInput[] = Array.isArray(body?.grades) ? body.grades : [];
  const gradeMap = new Map<string, GradeInput>();
  for (const g of grades) {
    if (g && typeof g.questionId === "string") {
      gradeMap.set(g.questionId, g);
    }
  }

  const existingAnswerMap = new Map(
    attempt.answers.map((a) => [a.questionId, a])
  );

  let totalScore = 0;
  let maxScore = 0;
  const ops = [];

  for (const q of attempt.test.questions) {
    maxScore += q.points;
    const existing = existingAnswerMap.get(q.id);
    const manualInput = gradeMap.get(q.id);

    if (isManualGradedType(q.type) && manualInput) {
      const clampedScore = Math.max(
        0,
        Math.min(q.points, Number(manualInput.score) || 0)
      );
      const feedback =
        typeof manualInput.feedback === "string"
          ? manualInput.feedback.trim()
          : "";
      totalScore += clampedScore;
      ops.push(
        prisma.attemptAnswer.upsert({
          where: {
            attemptId_questionId: { attemptId: attempt.id, questionId: q.id },
          },
          update: {
            score: clampedScore,
            teacherFeedback: feedback || null,
            isCorrect: clampedScore > 0,
          },
          create: {
            attemptId: attempt.id,
            questionId: q.id,
            answerValue: existing?.answerValue ?? null,
            score: clampedScore,
            teacherFeedback: feedback || null,
            isCorrect: clampedScore > 0,
          },
        })
      );
    } else if (existing) {
      const qScore =
        existing.score !== null && existing.score !== undefined
          ? existing.score
          : existing.isCorrect
            ? q.points
            : 0;
      totalScore += qScore;
    }
  }

  const nextStatus =
    attempt.status === "PENDING_REVIEW" ? "SUBMITTED" : attempt.status;

  await prisma.$transaction([
    ...ops,
    prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        score: totalScore,
        maxScore,
        status: nextStatus,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, score: totalScore, maxScore, status: nextStatus });
}
