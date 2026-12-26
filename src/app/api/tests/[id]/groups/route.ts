import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { questionGroupSchema } from "@/lib/validators";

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
    const parsed = questionGroupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const group = await prisma.questionGroup.create({
      data: {
        testId: id,
        title: parsed.data.title.trim(),
        passageText: parsed.data.passageText,
        audioUrl: parsed.data.audioUrl ?? null,
        transcript: parsed.data.transcript ?? "",
        audioPlayLimit: parsed.data.audioPlayLimit ?? null,
        order: parsed.data.order,
      },
    });

    return NextResponse.json({ group }, { status: 201 });
  } catch (err) {
    console.error("Create group error:", err);
    return NextResponse.json(
      { error: "Không thể tạo nhóm câu hỏi" },
      { status: 500 }
    );
  }
}
