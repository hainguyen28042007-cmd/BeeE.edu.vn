import { prisma } from "./prisma";

export type AttemptSubmitStatus =
  | "SUBMITTED"
  | "AUTO_SUBMITTED_TIME"
  | "AUTO_SUBMITTED_TAB"
  | "PENDING_REVIEW";

export function isManualGradedType(type: string): boolean {
  return type === "WRITING" || type === "SPEAKING";
}

export interface BandConversionRow {
  minScore: number;
  band: number;
}

/**
 * Estimates a band score (e.g. IELTS) from a raw score using a teacher-configured table.
 * Returns null if no table is configured or score is below all thresholds.
 */
export function estimateBandFromScore(
  score: number,
  bandConversionJson: string | null | undefined
): number | null {
  if (!bandConversionJson) return null;
  try {
    const parsed = JSON.parse(bandConversionJson) as BandConversionRow[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const sorted = [...parsed]
      .filter(
        (r) =>
          typeof r?.minScore === "number" &&
          typeof r?.band === "number" &&
          !Number.isNaN(r.minScore) &&
          !Number.isNaN(r.band)
      )
      .sort((a, b) => b.minScore - a.minScore);
    for (const row of sorted) {
      if (score >= row.minScore) return row.band;
    }
    return null;
  } catch {
    return null;
  }
}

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

  if (isManualGradedType(type)) return false;

  if (type === "MULTIPLE_CHOICE") {
    return trimmed === correctAnswer.trim();
  }

  if (type === "MULTI_SELECT") {
    const expected = Array.from(
      new Set(
        correctAnswer
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).sort();
    const actual = Array.from(
      new Set(
        trimmed
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).sort();
    if (expected.length === 0 || expected.length !== actual.length) return false;
    return expected.every((val, i) => val === actual[i]);
  }

  if (type === "TRUE_FALSE_NOT_GIVEN" || type === "YES_NO_NOT_GIVEN") {
    return trimmed.toLowerCase() === correctAnswer.trim().toLowerCase();
  }

  // FILL_BLANK / MATCHING: accept any variant separated by "|", case-insensitive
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
  submittedAnswers?: Record<string, string | null>,
  flaggedIds?: Record<string, boolean>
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

  const existingMap = new Map<string, { answerValue: string | null; isFlagged: boolean }>();
  for (const a of attempt.answers) {
    existingMap.set(a.questionId, {
      answerValue: a.answerValue,
      isFlagged: a.isFlagged,
    });
  }

  let totalScore = 0;
  let maxScore = 0;
  const hasManualQuestions = attempt.test.questions.some((q) =>
    isManualGradedType(q.type)
  );

  const upsertOps = attempt.test.questions.map((q) => {
    maxScore += q.points;
    const prev = existingMap.get(q.id);
    const rawVal =
      submittedAnswers && q.id in submittedAnswers
        ? submittedAnswers[q.id]
        : prev?.answerValue ?? null;

    const isFlagged =
      flaggedIds && q.id in flaggedIds
        ? Boolean(flaggedIds[q.id])
        : prev?.isFlagged ?? false;

    const answerValue =
      rawVal !== null && rawVal !== undefined ? String(rawVal) : null;
    const manual = isManualGradedType(q.type);
    const correct = manual ? false : isAnswerCorrect(q.type, q.correctAnswer, answerValue);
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
        isFlagged,
        ...(manual ? { score: null } : { score: correct ? q.points : 0 }),
      },
      create: {
        attemptId: attempt.id,
        questionId: q.id,
        answerValue,
        isCorrect: correct,
        isFlagged,
        score: manual ? null : correct ? q.points : 0,
      },
    });
  });

  const finalStatus: AttemptSubmitStatus = hasManualQuestions
    ? "PENDING_REVIEW"
    : status;

  await prisma.$transaction([
    ...upsertOps,
    prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        status: finalStatus,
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
 * Closes any abandoned EXAM IN_PROGRESS attempts for a student whose effective deadline has passed.
 * PRACTICE mode attempts are never auto-expired.
 */
export async function closeExpiredAttemptsForStudent(studentId: string) {
  const inProgress = await prisma.testAttempt.findMany({
    where: { studentId, status: "IN_PROGRESS", mode: "EXAM" },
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
