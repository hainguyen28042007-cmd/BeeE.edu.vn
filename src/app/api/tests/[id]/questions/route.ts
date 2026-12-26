import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { bulkImportQuestionsSchema, questionSchema } from "@/lib/validators";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();

    // Support both single question and { questions: [...] } bulk import
    if (Array.isArray(body?.questions)) {
      const parsed = bulkImportQuestionsSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu import không hợp lệ" },
          { status: 400 }
        );
      }

      const existingCount = await prisma.question.count({ where: { testId: id } });
      await prisma.question.createMany({
        data: parsed.data.questions.map((q, idx) => ({
          testId: id,
          groupId: q.groupId ?? null,
          order: q.order || existingCount + idx + 1,
          type: q.type,
          prompt: q.prompt.trim(),
          optionsJson: q.options ? JSON.stringify(q.options) : null,
          correctAnswer: q.correctAnswer.trim(),
          points: q.points,
          explanation: q.explanation.trim(),
          evidence: q.evidence?.trim() || null,
          skillTag: q.skillTag?.trim() || null,
        })),
      });

      return NextResponse.json(
        { count: parsed.data.questions.length },
        { status: 201 }
      );
    }

    const parsed = questionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const existingCount = await prisma.question.count({ where: { testId: id } });
    const question = await prisma.question.create({
      data: {
        testId: id,
        groupId: parsed.data.groupId ?? null,
        order: parsed.data.order || existingCount + 1,
        type: parsed.data.type,
        prompt: parsed.data.prompt.trim(),
        optionsJson: parsed.data.options
          ? JSON.stringify(parsed.data.options)
          : null,
        correctAnswer: parsed.data.correctAnswer.trim(),
        points: parsed.data.points,
        explanation: parsed.data.explanation.trim(),
        evidence: parsed.data.evidence?.trim() || null,
        skillTag: parsed.data.skillTag?.trim() || null,
      },
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch (err) {
    console.error("Create question error:", err);
    return NextResponse.json(
      { error: "Không thể thêm câu hỏi" },
      { status: 500 }
    );
  }
}
