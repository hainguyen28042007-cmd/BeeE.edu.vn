import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; folderId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id, folderId } = await params;
  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};

  if (typeof body?.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }
  if (typeof body?.order === "number" && Number.isInteger(body.order)) {
    data.order = body.order;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Không có dữ liệu cần cập nhật" }, { status: 400 });
  }

  const folder = await prisma.courseFolder.update({
    where: { id: folderId, courseId: id },
    data,
  });

  return NextResponse.json({ folder });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; folderId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id, folderId } = await params;
  await prisma.courseFolder.delete({
    where: { id: folderId, courseId: id },
  });

  return NextResponse.json({ ok: true });
}
