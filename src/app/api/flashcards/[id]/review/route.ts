import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";
import { computeNextLeitnerState } from "@/lib/srs";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const card = await prisma.flashcard.findUnique({
    where: { id },
    include: { course: { select: { subjectId: true } } },
  });

  if (!card) {
    return NextResponse.json(
      { error: "Không tìm thấy flashcard" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, card.course.subjectId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào chuyên mục này." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const isCorrect = Boolean(body?.isCorrect);

  const existing = await prisma.flashcardProgress.findUnique({
    where: {
      studentId_flashcardId: {
        studentId: user.id,
        flashcardId: card.id,
      },
    },
  });

  const now = new Date();
  const next = computeNextLeitnerState(existing?.box ?? 1, isCorrect, now);

  const progress = await prisma.flashcardProgress.upsert({
    where: {
      studentId_flashcardId: {
        studentId: user.id,
        flashcardId: card.id,
      },
    },
    update: {
      box: next.box,
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: now,
    },
    create: {
      studentId: user.id,
      flashcardId: card.id,
      box: next.box,
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: now,
    },
  });

  return NextResponse.json({ progress });
}
