import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { estimateBandFromScore } from "@/lib/grading";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: {
      student: { select: { id: true, name: true, email: true } },
      test: {
        include: {
          course: {
            include: { subject: true },
          },
          questionGroups: { orderBy: { order: "asc" } },
          questions: { orderBy: { order: "asc" } },
          vocabList: { orderBy: { order: "asc" } },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    return NextResponse.json(
      { error: "Không tìm thấy kết quả bài làm" },
      { status: 404 }
    );
  }

  if (user.role !== "TEACHER" && attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không có quyền xem" }, { status: 403 });
  }

  if (attempt.status === "IN_PROGRESS") {
    return NextResponse.json(
      { error: "Bài kiểm tra chưa được nộp" },
      { status: 400 }
    );
  }

  const now = new Date();
  const canReviewDetails =
    user.role === "TEACHER" ||
    attempt.test.reviewPolicy === "IMMEDIATE" ||
    !attempt.test.closeAt ||
    now >= attempt.test.closeAt;

  const answerMap = new Map(
    attempt.answers.map((a) => [a.questionId, a])
  );

  const reviewQuestions = attempt.test.questions.map((q) => {
    const ans = answerMap.get(q.id);
    const options = q.optionsJson
      ? (JSON.parse(q.optionsJson) as string[])
      : null;

    return {
      id: q.id,
      groupId: q.groupId,
      order: q.order,
      type: q.type,
      prompt: q.prompt,
      points: q.points,
      options,
      studentAnswer: ans?.answerValue ?? null,
      isCorrect: ans?.isCorrect ?? false,
      correctAnswer: canReviewDetails ? q.correctAnswer : null,
      explanation: canReviewDetails ? q.explanation : null,
      evidence: canReviewDetails ? q.evidence : null,
      skillTag: q.skillTag,
    };
  });

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      mode: attempt.mode,
      status: attempt.status,
      score: attempt.score,
      maxScore: attempt.maxScore,
      estimatedBand: estimateBandFromScore(
        attempt.score,
        attempt.test.bandConversionJson
      ),
      tabSwitchCount: attempt.tabSwitchCount,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      student: attempt.student,
      canReviewDetails,
      test: {
        id: attempt.test.id,
        title: attempt.test.title,
        durationMinutes: attempt.test.durationMinutes,
        maxTabSwitches: attempt.test.maxTabSwitches,
        reviewPolicy: attempt.test.reviewPolicy,
        closeAt: attempt.test.closeAt,
        courseId: attempt.test.courseId,
        courseTitle: attempt.test.course.title,
        subjectName: attempt.test.course.subject.name,
        subjectSlug: attempt.test.course.subject.slug,
        vocabList: canReviewDetails ? attempt.test.vocabList : [],
        questionGroups: attempt.test.questionGroups.map((g) => ({
          id: g.id,
          order: g.order,
          title: g.title,
          passageText: g.passageText,
          audioUrl: g.audioUrl,
          transcript: canReviewDetails ? g.transcript : "",
        })),
      },
      questions: reviewQuestions,
    },
  });
}
