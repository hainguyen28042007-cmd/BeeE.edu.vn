import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const statusSchema = z.object({
  isActive: z.boolean(),
});

export async function PATCH(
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
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Trạng thái không hợp lệ" },
        { status: 400 }
      );
    }

    const student = await prisma.user.findUnique({
      where: { id, role: "STUDENT" },
    });
    if (!student) {
      return NextResponse.json(
        { error: "Không tìm thấy học sinh" },
        { status: 404 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        isActive: parsed.data.isActive,
        sessionVersion: { increment: 1 },
      },
      select: { id: true, isActive: true },
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    console.error("Update student status error:", err);
    return NextResponse.json(
      { error: "Lỗi cập nhật trạng thái tài khoản" },
      { status: 500 }
    );
  }
}
