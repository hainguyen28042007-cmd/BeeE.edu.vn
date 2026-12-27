import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const classes = await prisma.class.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      members: {
        include: {
          student: { select: { id: true, name: true, email: true } },
        },
      },
      _count: { select: { assignments: true } },
    },
  });

  return NextResponse.json({ classes });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const body = await req.json();
  const name = String(body?.name ?? "").trim();
  const description = String(body?.description ?? "").trim();
  if (name.length < 2) {
    return NextResponse.json(
      { error: "Tên lớp học tối thiểu 2 ký tự" },
      { status: 400 }
    );
  }

  const cls = await prisma.class.create({
    data: {
      name,
      description,
      teacherId: user.id,
    },
    include: {
      members: {
        include: {
          student: { select: { id: true, name: true, email: true } },
        },
      },
      _count: { select: { assignments: true } },
    },
  });

  return NextResponse.json({ class: cls }, { status: 201 });
}
