import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const courseId = String(body?.courseId ?? "");
    if (!courseId) {
      return NextResponse.json({ error: "Thiếu courseId" }, { status: 400 });
    }

    // Bulk CSV import support: { courseId, items: [...] }
    if (Array.isArray(body?.items)) {
      const existingCount = await prisma.dictationItem.count({
        where: { courseId },
      });
      const valid = (body.items as Array<Record<string, unknown>>)
        .map((it, idx) => ({
          courseId,
          sentence: String(it?.sentence ?? "").trim(),
          audioUrl: it?.audioUrl ? String(it.audioUrl).trim() : null,
          order: existingCount + idx + 1,
        }))
        .filter((it) => it.sentence.length > 0);

      if (valid.length === 0) {
        return NextResponse.json(
          { error: "Không có câu chính tả hợp lệ" },
          { status: 400 }
        );
      }

      await prisma.dictationItem.createMany({ data: valid });
      return NextResponse.json({ count: valid.length }, { status: 201 });
    }

    const sentence = String(body?.sentence ?? "").trim();
    const audioUrl = body?.audioUrl ? String(body.audioUrl).trim() : null;
    if (!sentence) {
      return NextResponse.json(
        { error: "Vui lòng nhập nội dung câu chính tả" },
        { status: 400 }
      );
    }

    const count = await prisma.dictationItem.count({ where: { courseId } });
    const item = await prisma.dictationItem.create({
      data: {
        courseId,
        sentence,
        audioUrl,
        order: count + 1,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("Create dictation error:", err);
    return NextResponse.json(
      { error: "Không thể thêm câu chính tả" },
      { status: 500 }
    );
  }
}
