import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { createStudentSchema } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
      assignedSubjects: {
        select: {
          subjectId: true,
          subject: {
            select: { id: true, name: true, slug: true },
          },
        },
      },
      assignedCourses: {
        select: {
          courseId: true,
          course: {
            select: { id: true, title: true, subjectId: true },
          },
        },
      },
      _count: {
        select: { testAttempts: true },
      },
    },
  });

  return NextResponse.json({ students });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email này đã tồn tại trong hệ thống" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const student = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role: "STUDENT",
        assignedSubjects: {
          create: parsed.data.subjectIds.map((subjectId) => ({
            subjectId,
          })),
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        assignedSubjects: {
          select: {
            subjectId: true,
            subject: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    return NextResponse.json({ student }, { status: 201 });
  } catch (err) {
    console.error("Create student error:", err);
    return NextResponse.json(
      { error: "Không thể tạo tài khoản học sinh" },
      { status: 500 }
    );
  }
}
