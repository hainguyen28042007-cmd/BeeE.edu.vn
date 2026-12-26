import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  finalizeAndGradeAttempt,
  getEffectiveDeadlineMs,
} from "@/lib/grading";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: { test: true },
  });

  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không tìm thấy bài làm" }, { status: 404 });
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json({
      autoSubmitted: true,
      status: attempt.status,
    });
  }

  if (attempt.mode === "EXAM") {
    const deadlineMs = getEffectiveDeadlineMs(
      attempt.startedAt,
      attempt.test.durationMinutes,
      attempt.test.closeAt
    );
    if (Date.now() > deadlineMs + 5000) {
      await finalizeAndGradeAttempt(attempt.id, "AUTO_SUBMITTED_TIME");
      return NextResponse.json(
        {
          error: "Đã hết thời gian làm bài. Hệ thống đã tự động chốt bài.",
          autoSubmitted: true,
          status: "AUTO_SUBMITTED_TIME",
        },
        { status: 403 }
      );
    }
  }

  const body = await req.json();
  const answers = (body?.answers ?? {}) as Record<string, string | null>;
  const flaggedIds = (body?.flaggedIds ?? {}) as Record<string, boolean>;

  const allQIds = Array.from(
    new Set([...Object.keys(answers), ...Object.keys(flaggedIds)])
  );

  const ops = allQIds.map((questionId) =>
    prisma.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId,
        },
      },
      update: {
        ...(questionId in answers ? { answerValue: answers[questionId] ?? null } : {}),
        ...(questionId in flaggedIds ? { isFlagged: Boolean(flaggedIds[questionId]) } : {}),
      },
      create: {
        attemptId: attempt.id,
        questionId,
        answerValue: answers[questionId] ?? null,
        isFlagged: Boolean(flaggedIds[questionId]),
        isCorrect: false,
      },
    })
  );

  if (ops.length > 0) {
    await prisma.$transaction(ops);
  }

  return NextResponse.json({ ok: true });
}
