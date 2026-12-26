import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isAnswerCorrect } from "@/lib/grading";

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

  if (attempt.mode !== "PRACTICE") {
    return NextResponse.json(
      { error: "Chỉ chế độ Luyện tập mới cho phép kiểm tra từng câu." },
      { status: 403 }
    );
  }

  // Never allow checking answers before closeAt for AFTER_CLOSE tests
  if (
    attempt.test.reviewPolicy === "AFTER_CLOSE" &&
    attempt.test.closeAt &&
    new Date() < attempt.test.closeAt
  ) {
    return NextResponse.json(
      { error: "Đề này chưa đóng nên chưa thể kiểm tra đáp án." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const questionId = body?.questionId as string | undefined;
  const answerValue =
    body?.answerValue !== undefined && body?.answerValue !== null
      ? String(body.answerValue)
      : null;

  if (!questionId) {
    return NextResponse.json({ error: "Thiếu questionId" }, { status: 400 });
  }

  const question = await prisma.question.findFirst({
    where: { id: questionId, testId: attempt.testId },
  });

  if (!question) {
    return NextResponse.json({ error: "Không tìm thấy câu hỏi" }, { status: 404 });
  }

  const correct = isAnswerCorrect(
    question.type,
    question.correctAnswer,
    answerValue
  );

  await prisma.attemptAnswer.upsert({
    where: {
      attemptId_questionId: {
        attemptId: attempt.id,
        questionId: question.id,
      },
    },
    update: { answerValue, isCorrect: correct },
    create: {
      attemptId: attempt.id,
      questionId: question.id,
      answerValue,
      isCorrect: correct,
    },
  });

  return NextResponse.json({
    questionId: question.id,
    isCorrect: correct,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    evidence: question.evidence,
  });
}
