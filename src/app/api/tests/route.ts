import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { testSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = testSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const openAt = new Date(parsed.data.openAt);
    const closeAt = parsed.data.closeAt ? new Date(parsed.data.closeAt) : null;
    if (closeAt && closeAt <= openAt) {
      return NextResponse.json(
        { error: "Thời gian đóng bài phải sau thời gian mở bài" },
        { status: 400 }
      );
    }

    const isFullReading = parsed.data.format === "FULL_LENGTH";
    const isWritingSingle = parsed.data.format === "WRITING_SINGLE";
    const isWritingFull = parsed.data.format === "WRITING_FULL";

    const test = await prisma.test.create({
      data: {
        courseId: parsed.data.courseId,
        folderId: parsed.data.folderId || null,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        mode: parsed.data.mode,
        isPublished: parsed.data.isPublished,
        durationMinutes: parsed.data.durationMinutes,
        openAt,
        closeAt,
        maxTabSwitches: parsed.data.maxTabSwitches,
        allowRetake: parsed.data.allowRetake,
        shuffleQuestions: isWritingSingle || isWritingFull ? false : parsed.data.shuffleQuestions,
        shuffleOptions: isWritingSingle || isWritingFull ? false : parsed.data.shuffleOptions,
        reviewPolicy: parsed.data.reviewPolicy,
        createdById: user.id,
        ...(isFullReading
          ? {
              questionGroups: {
                create: [
                  { order: 1, title: "Passage 1", passageText: "" },
                  { order: 2, title: "Passage 2", passageText: "" },
                  { order: 3, title: "Passage 3", passageText: "" },
                ],
              },
            }
          : {}),
      },
      include: {
        _count: { select: { questions: true, attempts: true, questionGroups: true } },
      },
    });

    if (isWritingSingle || isWritingFull) {
      const taskSpecs = isWritingFull
        ? [
            {
              order: 1,
              title: "Writing Task 1",
              prompt:
                "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.\n\nWrite at least 150 words.",
              points: 1,
              skillTag: "Task 1",
            },
            {
              order: 2,
              title: "Writing Task 2",
              prompt:
                "Write about the following topic. Give reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.",
              points: 2,
              skillTag: "Task 2",
            },
          ]
        : [
            {
              order: 1,
              title: "Writing Task 1",
              prompt:
                "Write your response to the task prompt below. Give clear structure, relevant details, and accurate language.",
              points: 1,
              skillTag: "Task 1",
            },
          ];

      for (const spec of taskSpecs) {
        const grp = await prisma.questionGroup.create({
          data: {
            testId: test.id,
            order: spec.order,
            title: spec.title,
            passageText: spec.prompt,
          },
        });
        await prisma.question.create({
          data: {
            testId: test.id,
            groupId: grp.id,
            order: spec.order,
            type: "WRITING",
            prompt: spec.title,
            correctAnswer: "",
            points: spec.points,
            skillTag: spec.skillTag,
          },
        });
      }

      const refreshed = await prisma.test.findUnique({
        where: { id: test.id },
        include: {
          _count: { select: { questions: true, attempts: true, questionGroups: true } },
        },
      });
      return NextResponse.json({ test: refreshed ?? test }, { status: 201 });
    }

    return NextResponse.json({ test }, { status: 201 });
  } catch (err) {
    console.error("Create test error:", err);
    return NextResponse.json(
      { error: "Không thể tạo bài kiểm tra" },
      { status: 500 }
    );
  }
}
