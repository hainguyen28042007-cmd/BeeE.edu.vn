import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({ where: { id } });
  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không tìm thấy bài làm" }, { status: 404 });
  }

  const body = await req.json();
  const groupId = String(body?.groupId || "");
  const text = String(body?.text || "").trim();
  const note = String(body?.note || "").trim();

  if (!groupId || text.length < 2) {
    return NextResponse.json(
      { error: "Dữ liệu highlight không hợp lệ" },
      { status: 400 }
    );
  }

  const highlight = await prisma.highlight.create({
    data: {
      attemptId: attempt.id,
      groupId,
      text,
      note,
    },
  });

  return NextResponse.json({ highlight }, { status: 201 });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({ where: { id } });
  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không tìm thấy bài làm" }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const highlightId = searchParams.get("highlightId");
  const groupId = searchParams.get("groupId");

  if (highlightId) {
    await prisma.highlight.deleteMany({
      where: { id: highlightId, attemptId: attempt.id },
    });
  } else if (groupId) {
    await prisma.highlight.deleteMany({
      where: { groupId, attemptId: attempt.id },
    });
  }

  return NextResponse.json({ ok: true });
}
