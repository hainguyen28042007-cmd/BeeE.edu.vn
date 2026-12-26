import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getStudentAssignedSubjectIds } from "@/lib/permissions";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const subjects = await prisma.subject.findMany({
    orderBy: { order: "asc" },
    include: {
      _count: {
        select: { courses: true },
      },
    },
  });

  const assignedIds =
    user.role === "STUDENT"
      ? await getStudentAssignedSubjectIds(user.id)
      : new Set<string>();

  const result = subjects.map((s) => ({
    ...s,
    hasAccess: user.role === "TEACHER" || s.isPublic || assignedIds.has(s.id),
  }));

  return NextResponse.json({ subjects: result });
}
