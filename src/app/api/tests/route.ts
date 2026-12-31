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
        shuffleQuestions: parsed.data.shuffleQuestions,
        shuffleOptions: parsed.data.shuffleOptions,
        reviewPolicy: parsed.data.reviewPolicy,
        createdById: user.id,
        ...(parsed.data.format === "FULL_LENGTH"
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

    return NextResponse.json({ test }, { status: 201 });
  } catch (err) {
    console.error("Create test error:", err);
    return NextResponse.json(
      { error: "Không thể tạo bài kiểm tra" },
      { status: 500 }
    );
  }
}
