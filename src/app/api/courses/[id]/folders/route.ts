import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { courseFolderSchema } from "@/lib/validators";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const folders = await prisma.courseFolder.findMany({
    where: { courseId: id },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { tests: true } },
    },
  });

  return NextResponse.json({ folders });
}

export async function POST(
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
    const parsed = courseFolderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const folder = await prisma.courseFolder.create({
      data: {
        courseId: id,
        name: parsed.data.name.trim(),
        order: parsed.data.order,
      },
      include: {
        _count: { select: { tests: true } },
      },
    });

    return NextResponse.json({ folder }, { status: 201 });
  } catch (err) {
    console.error("Create course folder error:", err);
    return NextResponse.json(
      { error: "Không thể tạo thư mục" },
      { status: 500 }
    );
  }
}
