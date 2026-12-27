import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const words = await prisma.savedWord.findMany({
    where: { studentId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      sourceQuestion: {
        select: {
          id: true,
          test: {
            select: {
              title: true,
              course: { select: { subject: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ words });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await req.json();
  const word = String(body?.word ?? "").trim();
  const meaning = String(body?.meaning ?? "").trim();
  const sourceQuestionId = body?.sourceQuestionId
    ? String(body.sourceQuestionId)
    : null;

  if (!word || !meaning) {
    return NextResponse.json(
      { error: "Vui lòng nhập từ vựng và nghĩa" },
      { status: 400 }
    );
  }

  const saved = await prisma.savedWord.create({
    data: {
      studentId: user.id,
      word,
      meaning,
      sourceQuestionId,
    },
  });

  return NextResponse.json({ word: saved }, { status: 201 });
}
