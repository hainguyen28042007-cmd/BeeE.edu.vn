import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      course: {
        include: { subject: true },
      },
      questionGroups: { orderBy: { order: "asc" } },
      questions: {
        orderBy: { order: "asc" },
        select:
          user.role === "TEACHER"
            ? {
                id: true,
                groupId: true,
                order: true,
                type: true,
                prompt: true,
                optionsJson: true,
                correctAnswer: true,
                points: true,
                explanation: true,
              }
            : {
                id: true,
                groupId: true,
                order: true,
                type: true,
                prompt: true,
                points: true,
              },
      },
      attempts:
        user.role === "TEACHER"
          ? {
              orderBy: { createdAt: "desc" },
              include: {
                student: { select: { id: true, name: true, email: true } },
              },
            }
          : {
              where: { studentId: user.id },
              orderBy: { createdAt: "desc" },
            },
    },
  });

  if (!test) {
    return NextResponse.json(
      { error: "Không tìm thấy bài kiểm tra" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, test.course.subjectId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào chuyên mục này." },
      { status: 403 }
    );
  }

  return NextResponse.json({ test });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};

  if (body?.bandConversionJson !== undefined) {
    data.bandConversionJson = body.bandConversionJson
      ? String(body.bandConversionJson)
      : null;
  }

  if (typeof body?.isPublished === "boolean") {
    data.isPublished = body.isPublished;
  }

  const test = await prisma.test.update({
    where: { id },
    data,
  });

  return NextResponse.json({ test });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;
  await prisma.test.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
