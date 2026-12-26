import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { courseSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = courseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        subjectId: parsed.data.subjectId,
        title: parsed.data.title.trim(),
        description: parsed.data.description.trim(),
        order: parsed.data.order,
        createdById: user.id,
      },
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch (err) {
    console.error("Create course error:", err);
    return NextResponse.json(
      { error: "Không thể tạo khóa học" },
      { status: 500 }
    );
  }
}
