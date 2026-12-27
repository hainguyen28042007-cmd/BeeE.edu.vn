import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const subjectSlug = searchParams.get("subjectSlug") || "";
  const skillTag = searchParams.get("skillTag") || "";
  const resolvedParam = searchParams.get("resolved") || "";

  const wrongAnswers = await prisma.attemptAnswer.findMany({
    where: {
      isCorrect: false,
      attempt: {
        studentId: user.id,
        status: { not: "IN_PROGRESS" },
      },
    },
    orderBy: { attempt: { submittedAt: "desc" } },
    include: {
      attempt: {
        select: {
          id: true,
          submittedAt: true,
          test: {
            select: {
              id: true,
              title: true,
              reviewPolicy: true,
              closeAt: true,
              course: {
                select: {
                  title: true,
                  subject: { select: { name: true, slug: true } },
                },
              },
            },
          },
        },
      },
      question: {
        select: {
          id: true,
          type: true,
          prompt: true,
          optionsJson: true,
          correctAnswer: true,
          explanation: true,
          evidence: true,
          skillTag: true,
        },
      },
    },
  });

  const notes = await prisma.mistakeNote.findMany({
    where: { studentId: user.id },
  });
  const noteMap = new Map(notes.map((n) => [n.questionId, n]));

  // Deduplicate by questionId (keep latest wrong attempt), respecting reviewPolicy
  const now = new Date();
  const seen = new Set<string>();
  const mistakes = [];

  for (const row of wrongAnswers) {
    const q = row.question;
    if (seen.has(q.id)) continue;

    const test = row.attempt.test;
    const canReveal =
      test.reviewPolicy === "IMMEDIATE" || !test.closeAt || now >= test.closeAt;
    if (!canReveal) continue;

    seen.add(q.id);

    const sub = test.course.subject;
    if (subjectSlug && sub.slug !== subjectSlug) continue;
    if (skillTag && (q.skillTag || "") !== skillTag) continue;

    const noteObj = noteMap.get(q.id);
    const resolved = noteObj?.resolved ?? false;
    if (resolvedParam === "true" && !resolved) continue;
    if (resolvedParam === "false" && resolved) continue;

    mistakes.push({
      questionId: q.id,
      type: q.type,
      prompt: q.prompt,
      options: q.optionsJson ? (JSON.parse(q.optionsJson) as string[]) : null,
      lastAnswer: row.answerValue,
      skillTag: q.skillTag,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      evidence: q.evidence,
      testTitle: test.title,
      courseTitle: test.course.title,
      subjectName: sub.name,
      subjectSlug: sub.slug,
      attemptId: row.attempt.id,
      submittedAt: row.attempt.submittedAt,
      note: noteObj?.note ?? "",
      resolved,
    });
  }

  return NextResponse.json({ mistakes });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await req.json();
  const questionId = String(body?.questionId ?? "");
  const note = body?.note !== undefined ? String(body.note) : undefined;
  const resolved =
    body?.resolved !== undefined ? Boolean(body.resolved) : undefined;

  if (!questionId) {
    return NextResponse.json({ error: "Thiếu questionId" }, { status: 400 });
  }

  const saved = await prisma.mistakeNote.upsert({
    where: {
      studentId_questionId: {
        studentId: user.id,
        questionId,
      },
    },
    update: {
      ...(note !== undefined ? { note } : {}),
      ...(resolved !== undefined ? { resolved } : {}),
    },
    create: {
      studentId: user.id,
      questionId,
      note: note ?? "",
      resolved: resolved ?? false,
    },
  });

  return NextResponse.json({ mistakeNote: saved });
}
