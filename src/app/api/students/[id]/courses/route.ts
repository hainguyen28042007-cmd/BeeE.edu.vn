import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { assignCoursesSchema } from "@/lib/validators";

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
    const parsed = assignCoursesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Danh sách khóa học không hợp lệ" },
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

    const uniqueCourseIds = Array.from(new Set(parsed.data.courseIds));

    await prisma.$transaction([
      prisma.studentCourse.deleteMany({ where: { studentId: id } }),
      ...uniqueCourseIds.map((courseId) =>
        prisma.studentCourse.create({
          data: { studentId: id, courseId },
        })
      ),
    ]);

    const updated = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        assignedCourses: {
          select: {
            courseId: true,
            course: { select: { id: true, title: true, subjectId: true } },
          },
        },
      },
    });

    return NextResponse.json({ student: updated });
  } catch (err) {
    console.error("Assign courses error:", err);
    return NextResponse.json(
      { error: "Lỗi cập nhật phân công khóa học" },
      { status: 500 }
    );
  }
}
