import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";
import { closeExpiredAttemptsForStudent } from "@/lib/grading";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  if (user.role === "STUDENT") {
    await closeExpiredAttemptsForStudent(user.id);
  }

  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      subject: true,
      materials: { orderBy: { createdAt: "desc" } },
      flashcards: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      tests: {
        where: user.role === "STUDENT" ? { isPublished: true } : undefined,
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { questions: true } },
          attempts:
            user.role === "STUDENT"
              ? {
                  where: { studentId: user.id },
                  orderBy: { createdAt: "desc" },
                }
              : {
                  orderBy: { createdAt: "desc" },
                  include: {
                    student: { select: { id: true, name: true, email: true } },
                  },
                },
        },
      },
    },
  });

  if (!course) {
    return NextResponse.json(
      { error: "Không tìm thấy khóa học" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, course.subjectId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào chuyên mục này để xem tài liệu và bài kiểm tra." },
      { status: 403 }
    );
  }

  return NextResponse.json({ course });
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
  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
