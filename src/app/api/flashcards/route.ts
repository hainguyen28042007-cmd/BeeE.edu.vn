import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { flashcardSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();

    // Bulk import support: { courseId, items: [...] }
    if (Array.isArray(body?.items)) {
      const courseId = String(body.courseId || "");
      if (!courseId) {
        return NextResponse.json({ error: "Thiếu courseId" }, { status: 400 });
      }
      const existingCount = await prisma.flashcard.count({ where: { courseId } });
      const validItems = (body.items as Array<Record<string, unknown>>)
        .map((it, idx) => ({
          courseId,
          word: String(it?.word ?? "").trim(),
          phonetic: String(it?.phonetic ?? "").trim(),
          meaning: String(it?.meaning ?? "").trim(),
          example: String(it?.example ?? "").trim(),
          order: existingCount + idx + 1,
        }))
        .filter((it) => it.word && it.meaning);

      if (validItems.length === 0) {
        return NextResponse.json(
          { error: "Không có dòng flashcard hợp lệ" },
          { status: 400 }
        );
      }

      await prisma.flashcard.createMany({ data: validItems });
      return NextResponse.json({ count: validItems.length }, { status: 201 });
    }

    const parsed = flashcardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const flashcard = await prisma.flashcard.create({
      data: {
        courseId: parsed.data.courseId,
        word: parsed.data.word.trim(),
        phonetic: parsed.data.phonetic.trim(),
        meaning: parsed.data.meaning.trim(),
        example: parsed.data.example.trim(),
        order: parsed.data.order,
      },
    });

    return NextResponse.json({ flashcard }, { status: 201 });
  } catch (err) {
    console.error("Create flashcard error:", err);
    return NextResponse.json(
      { error: "Không thể tạo flashcard" },
      { status: 500 }
    );
  }
}
