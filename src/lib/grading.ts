import { prisma } from "./prisma";

export type AttemptSubmitStatus =
  | "SUBMITTED"
  | "AUTO_SUBMITTED_TIME"
  | "AUTO_SUBMITTED_TAB";

export function getEffectiveDeadlineMs(
  startedAt: Date,
  durationMinutes: number,
  closeAt: Date | null
): number {
  const durationDeadline = startedAt.getTime() + durationMinutes * 60 * 1000;
  if (closeAt) {
    return Math.min(durationDeadline, closeAt.getTime());
  }
  return durationDeadline;
}

export function isAnswerCorrect(
  type: string,
  correctAnswer: string,
  studentAnswer: string | null | undefined
): boolean {
  if (studentAnswer === null || studentAnswer === undefined) return false;
  const trimmed = studentAnswer.trim();
  if (!trimmed) return false;

  if (type === "MULTIPLE_CHOICE") {
    return trimmed === correctAnswer.trim();
  }

  // FILL_BLANK: accept any variant separated by "|", case-insensitive
  const accepted = correctAnswer
    .split("|")
    .map((ans) => ans.trim().toLowerCase())
    .filter(Boolean);

  return accepted.includes(trimmed.toLowerCase());
}

/**
 * Finalizes and grades a TestAttempt, saving all AttemptAnswers and updating score/status.
 */
export async function finalizeAndGradeAttempt(
  attemptId: string,
  status: AttemptSubmitStatus,
  submittedAnswers?: Record<string, string | null>
) {
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
        include: {
          questions: true,
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    throw new Error("Attempt not found");
  }

  if (attempt.status !== "IN_PROGRESS") {
    return attempt;
  }

  const existingMap = new Map<string, string | null>();
  for (const a of attempt.answers) {
    existingMap.set(a.questionId, a.answerValue);
  }

  let totalScore = 0;
  let maxScore = 0;

  const upsertOps = attempt.test.questions.map((q) => {
    maxScore += q.points;
    const rawVal =
      submittedAnswers && q.id in submittedAnswers
        ? submittedAnswers[q.id]
        : existingMap.get(q.id) ?? null;

    const answerValue =
      rawVal !== null && rawVal !== undefined ? String(rawVal) : null;
    const correct = isAnswerCorrect(q.type, q.correctAnswer, answerValue);
    if (correct) {
      totalScore += q.points;
    }

    return prisma.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: q.id,
        },
      },
      update: {
        answerValue,
        isCorrect: correct,
      },
      create: {
        attemptId: attempt.id,
        questionId: q.id,
        answerValue,
        isCorrect: correct,
      },
    });
  });

  await prisma.$transaction([
    ...upsertOps,
    prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        status,
        submittedAt: new Date(),
        score: totalScore,
        maxScore,
      },
    }),
  ]);

  return prisma.testAttempt.findUnique({
    where: { id: attempt.id },
    include: {
      answers: true,
    },
  });
}

/**
 * Closes any abandoned IN_PROGRESS attempts for a student whose effective deadline has passed.
 */
export async function closeExpiredAttemptsForStudent(studentId: string) {
  const inProgress = await prisma.testAttempt.findMany({
    where: { studentId, status: "IN_PROGRESS" },
    include: {
      test: {
        select: { durationMinutes: true, closeAt: true },
      },
    },
  });

  const nowMs = Date.now();
  for (const attempt of inProgress) {
    const deadlineMs = getEffectiveDeadlineMs(
      attempt.startedAt,
      attempt.test.durationMinutes,
      attempt.test.closeAt
    );
    if (nowMs >= deadlineMs) {
      await finalizeAndGradeAttempt(attempt.id, "AUTO_SUBMITTED_TIME");
    }
  }
}
