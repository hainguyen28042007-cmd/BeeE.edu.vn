import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";
import {
  closeExpiredAttemptsForStudent,
  finalizeAndGradeAttempt,
  getEffectiveDeadlineMs,
} from "@/lib/grading";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      course: { include: { subject: true } },
      questionGroups: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" } },
    },
  });

  if (!test) {
    return NextResponse.json(
      { error: "Không tìm thấy bài kiểm tra" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, test.course.subjectId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào chuyên mục này." },
      { status: 403 }
    );
  }

  if (test.questions.length === 0) {
    return NextResponse.json(
      { error: "Bài kiểm tra chưa có câu hỏi nào." },
      { status: 400 }
    );
  }

  const now = new Date();
  await closeExpiredAttemptsForStudent(user.id);

  // Check if there is an existing IN_PROGRESS attempt
  let attempt = await prisma.testAttempt.findFirst({
    where: {
      testId: test.id,
      studentId: user.id,
      status: "IN_PROGRESS",
    },
    include: { answers: true },
  });

  if (attempt) {
    const deadlineMs = getEffectiveDeadlineMs(
      attempt.startedAt,
      test.durationMinutes,
      test.closeAt
    );
    if (now.getTime() >= deadlineMs) {
      await finalizeAndGradeAttempt(attempt.id, "AUTO_SUBMITTED_TIME");
      return NextResponse.json({
        expiredAttemptId: attempt.id,
        message: "Bài làm trước đó đã hết giờ và được tự động nộp.",
      });
    }
  } else {
    // Check open/close schedule before starting a new attempt
    if (now < test.openAt) {
      return NextResponse.json(
        { error: "Chưa đến thời gian mở bài kiểm tra." },
        { status: 403 }
      );
    }
    if (test.closeAt && now > test.closeAt) {
      return NextResponse.json(
        { error: "Bài kiểm tra đã hết hạn mở." },
        { status: 403 }
      );
    }

    if (!test.allowRetake) {
      const previousCount = await prisma.testAttempt.count({
        where: { testId: test.id, studentId: user.id },
      });
      if (previousCount > 0) {
        return NextResponse.json(
          { error: "Bài kiểm tra này chỉ cho phép làm 1 lần." },
          { status: 403 }
        );
      }
    }

    const questionIds = test.shuffleQuestions
      ? shuffleArray(test.questions.map((q) => q.id))
      : test.questions.map((q) => q.id);

    const optionOrders: Record<string, number[]> = {};
    for (const q of test.questions) {
      if (q.type === "MULTIPLE_CHOICE" && q.optionsJson) {
        const opts = JSON.parse(q.optionsJson) as string[];
        const indices = opts.map((_, idx) => idx);
        optionOrders[q.id] = test.shuffleOptions
          ? shuffleArray(indices)
          : indices;
      }
    }

    attempt = await prisma.testAttempt.create({
      data: {
        testId: test.id,
        studentId: user.id,
        status: "IN_PROGRESS",
        maxScore: test.questions.reduce((acc, q) => acc + q.points, 0),
        questionOrderJson: JSON.stringify({ questionIds, optionOrders }),
      },
      include: { answers: true },
    });
  }

  const orderData = attempt.questionOrderJson
    ? (JSON.parse(attempt.questionOrderJson) as {
        questionIds: string[];
        optionOrders: Record<string, number[]>;
      })
    : {
        questionIds: test.questions.map((q) => q.id),
        optionOrders: {},
      };

  const questionMap = new Map(test.questions.map((q) => [q.id, q]));
  const orderedQuestions = orderData.questionIds
    .map((qId) => questionMap.get(qId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => {
      let options: { value: string; label: string }[] | null = null;
      if (q.type === "MULTIPLE_CHOICE" && q.optionsJson) {
        const rawOpts = JSON.parse(q.optionsJson) as string[];
        const order =
          orderData.optionOrders[q.id] ?? rawOpts.map((_, idx) => idx);
        options = order.map((origIdx) => ({
          value: String(origIdx),
          label: rawOpts[origIdx] ?? "",
        }));
      }
      return {
        id: q.id,
        groupId: q.groupId,
        type: q.type,
        prompt: q.prompt,
        points: q.points,
        options,
      };
    });

  const savedAnswers: Record<string, string> = {};
  for (const ans of attempt.answers) {
    if (ans.answerValue !== null) {
      savedAnswers[ans.questionId] = ans.answerValue;
    }
  }

  const deadlineMs = getEffectiveDeadlineMs(
    attempt.startedAt,
    test.durationMinutes,
    test.closeAt
  );
  const remainingSeconds = Math.max(
    0,
    Math.floor((deadlineMs - now.getTime()) / 1000)
  );

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      startedAt: attempt.startedAt,
      remainingSeconds,
      tabSwitchCount: attempt.tabSwitchCount,
      savedAnswers,
    },
    test: {
      id: test.id,
      title: test.title,
      description: test.description,
      durationMinutes: test.durationMinutes,
      maxTabSwitches: test.maxTabSwitches,
      courseId: test.courseId,
      subjectSlug: test.course.subject.slug,
      questionGroups: test.questionGroups,
      questions: orderedQuestions,
    },
  });
}
