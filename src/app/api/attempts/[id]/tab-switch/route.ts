import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { finalizeAndGradeAttempt } from "@/lib/grading";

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
    include: { test: true },
  });

  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json({ error: "Không tìm thấy bài làm" }, { status: 404 });
  }

  if (attempt.status !== "IN_PROGRESS" || attempt.mode === "PRACTICE") {
    return NextResponse.json({
      tabSwitchCount: attempt.tabSwitchCount,
      autoSubmitted: attempt.status !== "IN_PROGRESS",
      status: attempt.status,
    });
  }

  let answers: Record<string, string | null> | undefined;
  try {
    const body = await req.json();
    if (body?.answers) answers = body.answers;
  } catch {
    // optional body
  }

  const updated = await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: { tabSwitchCount: { increment: 1 } },
  });

  if (updated.tabSwitchCount >= attempt.test.maxTabSwitches) {
    await finalizeAndGradeAttempt(attempt.id, "AUTO_SUBMITTED_TAB", answers);
    return NextResponse.json({
      tabSwitchCount: updated.tabSwitchCount,
      autoSubmitted: true,
      status: "AUTO_SUBMITTED_TAB",
    });
  }

  return NextResponse.json({
    tabSwitchCount: updated.tabSwitchCount,
    maxTabSwitches: attempt.test.maxTabSwitches,
    autoSubmitted: false,
  });
}
