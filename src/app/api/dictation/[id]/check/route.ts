import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";
import { diffDictationWords } from "@/lib/srs";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const item = await prisma.dictationItem.findUnique({
    where: { id },
    include: { course: { select: { subjectId: true } } },
  });

  if (!item) {
    return NextResponse.json(
      { error: "Không tìm thấy câu chính tả" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, item.course.subjectId);
  if (!hasAccess) {
    return NextResponse.json(
      { error: "Bạn chưa được phân công vào chuyên mục này." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const input = String(body?.input ?? "");
  const result = diffDictationWords(item.sentence, input);

  await prisma.dictationProgress.upsert({
    where: {
      studentId_itemId: {
        studentId: user.id,
        itemId: item.id,
      },
    },
    update: {
      lastInput: input,
      accuracy: result.accuracy,
      attempts: { increment: 1 },
    },
    create: {
      studentId: user.id,
      itemId: item.id,
      lastInput: input,
      accuracy: result.accuracy,
      attempts: 1,
    },
  });

  return NextResponse.json({
    ...result,
    expectedSentence: item.sentence,
  });
}
