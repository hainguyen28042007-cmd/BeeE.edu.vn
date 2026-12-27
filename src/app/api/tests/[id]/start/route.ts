import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessCourseContent } from "@/lib/permissions";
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
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const requestedMode: "EXAM" | "PRACTICE" =
    body?.mode === "PRACTICE" ? "PRACTICE" : "EXAM";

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

  const hasAccess = await canAccessCourseContent(user, test.courseId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào khóa học này." },
      { status: 403 }
    );
  }

  if (user.role === "STUDENT" && !test.isPublished) {
    return NextResponse.json(
      { error: "Bài kiểm tra đang ở chế độ nháp, chưa được xuất bản." },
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

  // Never allow students into PRACTICE mode before closeAt on AFTER_CLOSE tests
  if (
    user.role === "STUDENT" &&
    requestedMode === "PRACTICE" &&
    test.reviewPolicy === "AFTER_CLOSE" &&
    test.closeAt &&
    now < test.closeAt
  ) {
    return NextResponse.json(
      {
        error:
          "Đề kiểm tra này chỉ mở chế độ Luyện tập sau khi hết giờ đóng bài.",
      },
      { status: 403 }
    );
  }

  // Check if there is an existing IN_PROGRESS attempt in the same mode
  let attempt = await prisma.testAttempt.findFirst({
    where: {
      testId: test.id,
      studentId: user.id,
      mode: requestedMode,
      status: "IN_PROGRESS",
    },
    include: { answers: true, highlights: true },
  });

  if (attempt && attempt.mode === "EXAM") {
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
  } else if (!attempt) {
    if (requestedMode === "EXAM" && user.role === "STUDENT") {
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
          where: { testId: test.id, studentId: user.id, mode: "EXAM" },
        });
        if (previousCount > 0) {
          return NextResponse.json(
            { error: "Bài kiểm tra này chỉ cho phép thi 1 lần." },
            { status: 403 }
          );
        }
      }
    }

    const questionIds =
      requestedMode === "EXAM" && test.shuffleQuestions
        ? shuffleArray(test.questions.map((q) => q.id))
        : test.questions.map((q) => q.id);

    const optionOrders: Record<string, number[]> = {};
    for (const q of test.questions) {
      if (
        (q.type === "MULTIPLE_CHOICE" || q.type === "MULTI_SELECT") &&
        q.optionsJson
      ) {
        const opts = JSON.parse(q.optionsJson) as string[];
        const indices = opts.map((_, idx) => idx);
        optionOrders[q.id] =
          requestedMode === "EXAM" && test.shuffleOptions
            ? shuffleArray(indices)
            : indices;
      }
    }

    attempt = await prisma.testAttempt.create({
      data: {
        testId: test.id,
        studentId: user.id,
        mode: requestedMode,
        status: "IN_PROGRESS",
        maxScore: test.questions.reduce((acc, q) => acc + q.points, 0),
        questionOrderJson: JSON.stringify({ questionIds, optionOrders }),
      },
      include: { answers: true, highlights: true },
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
      if (q.type === "TRUE_FALSE_NOT_GIVEN") {
        options = [
          { value: "TRUE", label: "TRUE" },
          { value: "FALSE", label: "FALSE" },
          { value: "NOT GIVEN", label: "NOT GIVEN" },
        ];
      } else if (q.type === "YES_NO_NOT_GIVEN") {
        options = [
          { value: "YES", label: "YES" },
          { value: "NO", label: "NO" },
          { value: "NOT GIVEN", label: "NOT GIVEN" },
        ];
      } else if (q.optionsJson) {
        const rawOpts = JSON.parse(q.optionsJson) as string[];
        const order =
          orderData.optionOrders[q.id] ?? rawOpts.map((_, idx) => idx);
        options = order.map((origIdx) => ({
          value: String(origIdx),
          label: rawOpts[origIdx] ?? "",
        }));
      }

      // NEVER return correctAnswer, explanation, or evidence here
      return {
        id: q.id,
        groupId: q.groupId,
        type: q.type,
        prompt: q.prompt,
        points: q.points,
        skillTag: q.skillTag,
        options,
      };
    });

  const savedAnswers: Record<string, string> = {};
  const flaggedIds: Record<string, boolean> = {};
  for (const ans of attempt.answers) {
    if (ans.answerValue !== null) {
      savedAnswers[ans.questionId] = ans.answerValue;
    }
    if (ans.isFlagged) {
      flaggedIds[ans.questionId] = true;
    }
  }

  const audioPlayCounts: Record<string, number> = attempt.audioPlayCountsJson
    ? (JSON.parse(attempt.audioPlayCountsJson) as Record<string, number>)
    : {};

  const deadlineMs = getEffectiveDeadlineMs(
    attempt.startedAt,
    test.durationMinutes,
    test.closeAt
  );
  const remainingSeconds =
    attempt.mode === "PRACTICE"
      ? null
      : Math.max(0, Math.floor((deadlineMs - now.getTime()) / 1000));

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      mode: attempt.mode,
      startedAt: attempt.startedAt,
      remainingSeconds,
      tabSwitchCount: attempt.tabSwitchCount,
      savedAnswers,
      flaggedIds,
      highlights: attempt.highlights.map((h) => ({
        id: h.id,
        groupId: h.groupId,
        text: h.text,
        note: h.note,
      })),
      audioPlayCounts,
    },
    test: {
      id: test.id,
      title: test.title,
      description: test.description,
      durationMinutes: test.durationMinutes,
      maxTabSwitches: test.maxTabSwitches,
      courseId: test.courseId,
      subjectSlug: test.course.subject.slug,
      // NEVER return transcript during attempt
      questionGroups: test.questionGroups.map((g) => ({
        id: g.id,
        title: g.title,
        passageText: g.passageText,
        audioUrl: g.audioUrl,
        audioPlayLimit: attempt!.mode === "EXAM" ? g.audioPlayLimit : null,
      })),
      questions: orderedQuestions,
    },
  });
}
