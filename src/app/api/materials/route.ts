import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { materialSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = materialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const material = await prisma.material.create({
      data: {
        courseId: parsed.data.courseId,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        content: parsed.data.content,
        fileUrl: parsed.data.fileUrl ?? null,
        fileName: parsed.data.fileName ?? null,
        createdById: user.id,
      },
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch (err) {
    console.error("Create material error:", err);
    return NextResponse.json(
      { error: "Không thể tạo tài liệu" },
      { status: 500 }
    );
  }
}
