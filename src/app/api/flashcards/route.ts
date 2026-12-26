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
