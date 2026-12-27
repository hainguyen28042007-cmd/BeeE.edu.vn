import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { putStoredObject } from "@/lib/storage";
import crypto from "crypto";
import path from "path";

const ALLOWED_AUDIO_EXT_MIME: Record<string, Set<string>> = {
  ".webm": new Set(["audio/webm", "video/webm", "application/octet-stream"]),
  ".ogg": new Set(["audio/ogg", "application/ogg"]),
  ".mp3": new Set(["audio/mpeg", "audio/mp3"]),
  ".wav": new Set(["audio/wav", "audio/x-wav", "audio/wave"]),
  ".m4a": new Set(["audio/mp4", "audio/x-m4a", "audio/m4a"]),
};

const MAX_AUDIO_SIZE = 15 * 1024 * 1024; // 15MB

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
    select: { id: true, studentId: true, status: true },
  });

  if (!attempt || attempt.studentId !== user.id) {
    return NextResponse.json(
      { error: "Không tìm thấy lượt làm bài" },
      { status: 404 }
    );
  }

  if (attempt.status !== "IN_PROGRESS") {
    return NextResponse.json(
      { error: "Bài làm đã nộp, không thể tải thêm ghi âm" },
      { status: 400 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Không tìm thấy file ghi âm" },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_AUDIO_SIZE) {
      return NextResponse.json(
        { error: "Dung lượng ghi âm tối đa 15MB" },
        { status: 400 }
      );
    }

    const rawExt = path.extname(file.name).toLowerCase() || ".webm";
    const ext = ALLOWED_AUDIO_EXT_MIME[rawExt] ? rawExt : ".webm";
    const mime = (file.type || "audio/webm").split(";")[0].toLowerCase();

    const storageName = `speaking-${crypto.randomUUID()}${ext}`;
    const bytes = await file.arrayBuffer();
    await putStoredObject({
      storageName,
      body: Buffer.from(bytes),
      contentType: mime,
    });

    const stored = await prisma.storedFile.create({
      data: {
        storageName,
        originalName: file.name || `speaking${ext}`,
        mimeType: mime,
        size: file.size,
        uploadedById: user.id,
      },
    });

    return NextResponse.json({
      fileId: stored.id,
      fileUrl: `/api/files/${stored.id}`,
      fileName: stored.originalName,
    });
  } catch (err) {
    console.error("Speaking upload error:", err);
    return NextResponse.json(
      { error: "Không thể lưu bản ghi âm" },
      { status: 500 }
    );
  }
}
