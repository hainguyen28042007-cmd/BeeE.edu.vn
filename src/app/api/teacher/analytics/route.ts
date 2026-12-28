import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { estimateBandFromScore } from "@/lib/grading";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const studentId = searchParams.get("studentId")?.trim() || "";

  const [students, attempts] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
      },
    }),
    prisma.testAttempt.findMany({
      where: {
        status: { not: "IN_PROGRESS" },
        ...(studentId ? { studentId } : {}),
      },
      orderBy: { submittedAt: "desc" },
      take: 300,
      select: {
        id: true,
        studentId: true,
        score: true,
        maxScore: true,
        submittedAt: true,
        status: true,
        student: { select: { id: true, name: true, email: true } },
        test: {
          select: {
            id: true,
            title: true,
            bandConversionJson: true,
            course: { select: { subject: { select: { name: true } } } },
          },
        },
        answers: {
          select: {
            isCorrect: true,
            question: { select: { skillTag: true, type: true } },
          },
        },
      },
    }),
  ]);

  // Skill breakdown (filtered by studentId if provided)
  const skillMap = new Map<string, { total: number; correct: number }>();
  for (const a of attempts) {
    for (const ans of a.answers) {
      const tag = ans.question.skillTag?.trim() || ans.question.type || "Khác";
      const cur = skillMap.get(tag) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (ans.isCorrect) cur.correct += 1;
      skillMap.set(tag, cur);
    }
  }

  const skillBreakdown = Array.from(skillMap.entries())
    .map(([skillTag, stat]) => ({
      skillTag,
      total: stat.total,
      correct: stat.correct,
      wrong: stat.total - stat.correct,
      accuracyPct: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrong - a.wrong);

  // Per-student summary (always computed across all students when no filter, else only filtered)
  const studentStatsMap = new Map<
    string,
    {
      attemptsCount: number;
      pctSum: number;
      bandSum: number;
      bandCount: number;
      latestAt: Date | null;
      skills: Map<string, { total: number; correct: number }>;
    }
  >();

  for (const a of attempts) {
    const pct = a.maxScore > 0 ? (a.score / a.maxScore) * 100 : 0;
    const band = estimateBandFromScore(a.score, a.test.bandConversionJson);
    const cur = studentStatsMap.get(a.studentId) ?? {
      attemptsCount: 0,
      pctSum: 0,
      bandSum: 0,
      bandCount: 0,
      latestAt: null,
      skills: new Map(),
    };
    cur.attemptsCount += 1;
    cur.pctSum += pct;
    if (band !== null) {
      cur.bandSum += band;
      cur.bandCount += 1;
    }
    if (a.submittedAt && (!cur.latestAt || a.submittedAt > cur.latestAt)) {
      cur.latestAt = a.submittedAt;
    }
    for (const ans of a.answers) {
      const tag = ans.question.skillTag?.trim() || ans.question.type || "Khác";
      const sc = cur.skills.get(tag) ?? { total: 0, correct: 0 };
      sc.total += 1;
      if (ans.isCorrect) sc.correct += 1;
      cur.skills.set(tag, sc);
    }
    studentStatsMap.set(a.studentId, cur);
  }

  const studentSummaries = students.map((s) => {
    const stat = studentStatsMap.get(s.id);
    let weakestSkill: { skillTag: string; accuracyPct: number } | null = null;
    if (stat) {
      const sorted = Array.from(stat.skills.entries())
        .filter(([, v]) => v.total >= 2)
        .map(([tag, v]) => ({
          skillTag: tag,
          accuracyPct: Math.round((v.correct / v.total) * 100),
        }))
        .sort((a, b) => a.accuracyPct - b.accuracyPct);
      weakestSkill = sorted[0] ?? null;
    }
    return {
      ...s,
      attemptsCount: stat?.attemptsCount ?? 0,
      avgPct:
        stat && stat.attemptsCount > 0
          ? Math.round(stat.pctSum / stat.attemptsCount)
          : null,
      avgBand:
        stat && stat.bandCount > 0
          ? Math.round((stat.bandSum / stat.bandCount) * 2) / 2
          : null,
      latestAt: stat?.latestAt?.toISOString() ?? null,
      weakestSkill,
    };
  });

  const recentAttempts = attempts.slice(0, 12).map((a) => ({
    id: a.id,
    testTitle: a.test.title,
    subjectName: a.test.course.subject.name,
    studentName: a.student.name,
    score: a.score,
    maxScore: a.maxScore,
    pct: a.maxScore > 0 ? Math.round((a.score / a.maxScore) * 100) : 0,
    band: estimateBandFromScore(a.score, a.test.bandConversionJson),
    submittedAt: a.submittedAt?.toISOString() ?? null,
  }));

  const overallAttempts = attempts.length;
  const overallAvgPct =
    overallAttempts > 0
      ? Math.round(
          attempts.reduce(
            (sum, a) => sum + (a.maxScore > 0 ? (a.score / a.maxScore) * 100 : 0),
            0
          ) / overallAttempts
        )
      : null;
  const bands = attempts
    .map((a) => estimateBandFromScore(a.score, a.test.bandConversionJson))
    .filter((b): b is number => b !== null);
  const overallAvgBand =
    bands.length > 0
      ? Math.round((bands.reduce((s, b) => s + b, 0) / bands.length) * 2) / 2
      : null;

  return NextResponse.json({
    students,
    overall: {
      attemptsCount: overallAttempts,
      avgPct: overallAvgPct,
      avgBand: overallAvgBand,
      weakestSkill: skillBreakdown[0] ?? null,
    },
    skillBreakdown,
    studentSummaries: studentId
      ? studentSummaries.filter((s) => s.id === studentId)
      : studentSummaries,
    recentAttempts,
  });
}
