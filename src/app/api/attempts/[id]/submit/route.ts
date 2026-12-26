import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  AttemptSubmitStatus,
  finalizeAndGradeAttempt,
  getEffectiveDeadlineMs,
} from "@/lib/grading";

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

  const body = await req.json().catch(() => ({}));
  const answers = (body?.answers ?? {}) as Record<string, string | null>;
  const flaggedIds = (body?.flaggedIds ?? {}) as Record<string, boolean>;
  const requestedReason = body?.reason as string | undefined;

  let status: AttemptSubmitStatus = "SUBMITTED";
  let isPastDeadline = false;

  if (attempt.mode === "EXAM") {
    const deadlineMs = getEffectiveDeadlineMs(
      attempt.startedAt,
      attempt.test.durationMinutes,
      attempt.test.closeAt
    );
    isPastDeadline = Date.now() > deadlineMs + 5000;
    if (requestedReason === "TIME" || isPastDeadline) {
      status = "AUTO_SUBMITTED_TIME";
    } else if (requestedReason === "TAB") {
      status = "AUTO_SUBMITTED_TAB";
    }
  }

  const finalized = await finalizeAndGradeAttempt(
    attempt.id,
    status,
    isPastDeadline ? undefined : answers,
    flaggedIds
  );
  return NextResponse.json({ attempt: finalized });
}
