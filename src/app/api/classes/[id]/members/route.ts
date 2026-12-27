import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id: classId } = await params;
  const body = await req.json();
  const studentId = String(body?.studentId ?? "");

  if (!studentId) {
    return NextResponse.json({ error: "Thiếu studentId" }, { status: 400 });
  }

  const member = await prisma.classMember.upsert({
    where: {
      classId_studentId: { classId, studentId },
    },
    update: {},
    create: { classId, studentId },
    include: {
      student: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ member }, { status: 201 });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id: classId } = await params;
  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId") || "";

  await prisma.classMember.deleteMany({
    where: { classId, studentId },
  });

  return NextResponse.json({ ok: true });
}
