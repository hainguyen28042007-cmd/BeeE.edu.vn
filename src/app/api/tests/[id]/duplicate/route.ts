import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;
  const original = await prisma.test.findUnique({
    where: { id },
    include: {
      questionGroups: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" } },
      vocabList: { orderBy: { order: "asc" } },
    },
  });

  if (!original) {
    return NextResponse.json(
      { error: "Không tìm thấy bài kiểm tra" },
      { status: 404 }
    );
  }

  try {
    const newTest = await prisma.$transaction(async (tx) => {
      const created = await tx.test.create({
        data: {
          courseId: original.courseId,
          title: `${original.title} (Bản sao)`,
          description: original.description,
          mode: original.mode,
          isPublished: false, // Draft so teacher can review before publishing
          durationMinutes: original.durationMinutes,
          openAt: original.openAt,
          closeAt: original.closeAt,
          maxTabSwitches: original.maxTabSwitches,
          allowRetake: original.allowRetake,
          shuffleQuestions: original.shuffleQuestions,
          shuffleOptions: original.shuffleOptions,
          reviewPolicy: original.reviewPolicy,
          bandConversionJson: original.bandConversionJson,
          createdById: user.id,
        },
      });

      const groupIdMap = new Map<string, string>();
      for (const g of original.questionGroups) {
        const ng = await tx.questionGroup.create({
          data: {
            testId: created.id,
            order: g.order,
            title: g.title,
            passageText: g.passageText,
            audioUrl: g.audioUrl,
            transcript: g.transcript,
            audioPlayLimit: g.audioPlayLimit,
          },
        });
        groupIdMap.set(g.id, ng.id);
      }

      if (original.questions.length > 0) {
        await tx.question.createMany({
          data: original.questions.map((q) => ({
            testId: created.id,
            groupId: q.groupId ? groupIdMap.get(q.groupId) ?? null : null,
            order: q.order,
            type: q.type,
            prompt: q.prompt,
            optionsJson: q.optionsJson,
            correctAnswer: q.correctAnswer,
            points: q.points,
            explanation: q.explanation,
            evidence: q.evidence,
            skillTag: q.skillTag,
          })),
        });
      }

      if (original.vocabList.length > 0) {
        await tx.testVocabulary.createMany({
          data: original.vocabList.map((v) => ({
            testId: created.id,
            word: v.word,
            phonetic: v.phonetic,
            meaning: v.meaning,
            example: v.example,
            order: v.order,
          })),
        });
      }

      return tx.test.findUnique({
        where: { id: created.id },
        include: {
          _count: { select: { questions: true, attempts: true } },
        },
      });
    });

    return NextResponse.json({ test: newTest }, { status: 201 });
  } catch (err) {
    console.error("Duplicate test error:", err);
    return NextResponse.json(
      { error: "Không thể nhân bản bài kiểm tra" },
      { status: 500 }
    );
  }
}
