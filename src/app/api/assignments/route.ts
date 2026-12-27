import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const assignments = await prisma.assignment.findMany({
    orderBy: { dueAt: "asc" },
    include: {
      test: {
        select: {
          id: true,
          title: true,
          course: {
            select: {
              title: true,
              subject: { select: { name: true, slug: true } },
            },
          },
          attempts: {
            where: { status: { not: "IN_PROGRESS" } },
            select: { studentId: true, submittedAt: true, score: true, maxScore: true },
          },
        },
      },
      class: {
        include: {
          members: {
            include: {
              student: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
      student: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ assignments });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const body = await req.json();
  const testId = String(body?.testId ?? "");
  const classId = body?.classId ? String(body.classId) : null;
  const studentId = body?.studentId ? String(body.studentId) : null;
  const dueAtRaw = body?.dueAt ? String(body.dueAt) : "";
  const note = String(body?.note ?? "").trim();

  if (!testId || !dueAtRaw || (!classId && !studentId)) {
    return NextResponse.json(
      { error: "Vui lòng chọn đề thi, hạn nộp và lớp/học sinh" },
      { status: 400 }
    );
  }

  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: { course: { include: { subject: true } } },
  });
  if (!test) {
    return NextResponse.json(
      { error: "Không tìm thấy bài kiểm tra" },
      { status: 404 }
    );
  }

  // Enforce subject access rule: NEVER assign a test bypassing subject permissions
  if (!test.course.subject.isPublic) {
    if (studentId) {
      const ok = await canAccessSubjectContent(
        { id: studentId, role: "STUDENT" },
        test.course.subjectId
      );
      if (!ok) {
        return NextResponse.json(
          {
            error: `Học sinh này chưa được phân công vào chuyên mục ${test.course.subject.name}. Hãy phân công chuyên mục trước khi giao bài.`,
          },
          { status: 400 }
        );
      }
    }

    if (classId) {
      const members = await prisma.classMember.findMany({
        where: { classId },
        include: { student: { select: { id: true, name: true } } },
      });
      const denied: string[] = [];
      for (const m of members) {
        const ok = await canAccessSubjectContent(
          { id: m.student.id, role: "STUDENT" },
          test.course.subjectId
        );
        if (!ok) denied.push(m.student.name);
      }
      if (denied.length > 0) {
        return NextResponse.json(
          {
            error: `Không thể giao bài vì các học sinh sau chưa được phân công chuyên mục ${test.course.subject.name}: ${denied.join(", ")}`,
          },
          { status: 400 }
        );
      }
    }
  }

  const assignment = await prisma.assignment.create({
    data: {
      testId,
      classId,
      studentId,
      dueAt: new Date(dueAtRaw),
      note,
      createdById: user.id,
    },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}
