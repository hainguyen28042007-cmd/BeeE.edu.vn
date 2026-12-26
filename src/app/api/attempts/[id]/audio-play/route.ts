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
  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: {
      test: {
        include: { questionGroups: true },
      },
    },
  });

  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không tìm thấy bài làm" }, { status: 404 });
  }

  const body = await req.json();
  const groupId = String(body?.groupId || "");
  const group = attempt.test.questionGroups.find((g) => g.id === groupId);
  if (!group) {
    return NextResponse.json(
      { error: "Không tìm thấy nhóm câu hỏi" },
      { status: 404 }
    );
  }

  const counts: Record<string, number> = attempt.audioPlayCountsJson
    ? (JSON.parse(attempt.audioPlayCountsJson) as Record<string, number>)
    : {};

  const current = counts[groupId] ?? 0;

  // Enforce limit strictly in EXAM mode
  if (
    attempt.mode === "EXAM" &&
    group.audioPlayLimit !== null &&
    current >= group.audioPlayLimit
  ) {
    return NextResponse.json(
      {
        error: `Đã hết số lần nghe cho phép (${group.audioPlayLimit} lần).`,
        playCount: current,
        limit: group.audioPlayLimit,
        allowed: false,
      },
      { status: 403 }
    );
  }

  const nextCount = current + 1;
  counts[groupId] = nextCount;

  await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: { audioPlayCountsJson: JSON.stringify(counts) },
  });

  return NextResponse.json({
    playCount: nextCount,
    limit: attempt.mode === "EXAM" ? group.audioPlayLimit : null,
    allowed: true,
  });
}
