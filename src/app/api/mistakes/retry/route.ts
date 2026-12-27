import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isAnswerCorrect } from "@/lib/grading";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await req.json();
  const questionId = String(body?.questionId ?? "");
  const answerValue =
    body?.answerValue !== undefined && body?.answerValue !== null
      ? String(body.answerValue)
      : null;

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      test: { select: { reviewPolicy: true, closeAt: true } },
    },
  });

  if (!question) {
    return NextResponse.json({ error: "Không tìm thấy câu hỏi" }, { status: 404 });
  }

  const now = new Date();
  const canReveal =
    user.role === "TEACHER" ||
    question.test.reviewPolicy === "IMMEDIATE" ||
    !question.test.closeAt ||
    now >= question.test.closeAt;

  if (!canReveal) {
    return NextResponse.json(
      { error: "Chưa đến giờ mở đáp án cho câu hỏi này" },
      { status: 403 }
    );
  }

  const correct = isAnswerCorrect(
    question.type,
    question.correctAnswer,
    answerValue
  );

  if (correct && user.role === "STUDENT") {
    await prisma.mistakeNote.upsert({
      where: {
        studentId_questionId: {
          studentId: user.id,
          questionId: question.id,
        },
      },
      update: { resolved: true },
      create: {
        studentId: user.id,
        questionId: question.id,
        note: "",
        resolved: true,
      },
    });
  }

  return NextResponse.json({
    isCorrect: correct,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    evidence: question.evidence,
  });
}
