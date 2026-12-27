import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const word = String(body?.word ?? "").trim();
  const phonetic = String(body?.phonetic ?? "").trim();
  const meaning = String(body?.meaning ?? "").trim();
  const example = String(body?.example ?? "").trim();

  if (!word || !meaning) {
    return NextResponse.json(
      { error: "Vui lòng nhập từ vựng và nghĩa" },
      { status: 400 }
    );
  }

  const count = await prisma.testVocabulary.count({ where: { testId: id } });
  const item = await prisma.testVocabulary.create({
    data: {
      testId: id,
      word,
      phonetic,
      meaning,
      example,
      order: count + 1,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
