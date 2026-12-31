import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ALWAYS_OPEN_DATE_ISO } from "@/lib/test-schedule";
import { getCurrentUser } from "@/lib/auth";
import { canAccessCourseContent } from "@/lib/permissions";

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

  const hasAccess = await canAccessCourseContent(user, test.courseId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào khóa học này." },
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

  if (body?.folderId !== undefined) {
    data.folderId = body.folderId ? String(body.folderId) : null;
  }

  if (body?.alwaysOpen === true) {
    data.openAt = new Date(ALWAYS_OPEN_DATE_ISO);
    data.closeAt = null;
  } else {
    if (body?.openAt) {
      const parsedOpen = new Date(body.openAt);
      if (Number.isNaN(parsedOpen.getTime())) {
        return NextResponse.json(
          { error: "Ngày giờ mở bài không hợp lệ" },
          { status: 400 }
        );
      }
      data.openAt = parsedOpen;
    }

    if (body?.closeAt !== undefined) {
      if (body.closeAt === null || body.closeAt === "") {
        data.closeAt = null;
      } else {
        const parsedClose = new Date(body.closeAt);
        if (Number.isNaN(parsedClose.getTime())) {
          return NextResponse.json(
            { error: "Ngày giờ đóng bài không hợp lệ" },
            { status: 400 }
          );
        }
        data.closeAt = parsedClose;
      }
    }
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
