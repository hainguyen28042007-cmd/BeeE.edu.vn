import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import crypto from "crypto";
import path from "path";

const ALLOWED_EXT_MIME: Record<string, Set<string>> = {
  ".pdf": new Set(["application/pdf"]),
  ".doc": new Set(["application/msword"]),
  ".docx": new Set([
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ]),
  ".txt": new Set(["text/plain"]),
  ".png": new Set(["image/png"]),
  ".jpg": new Set(["image/jpeg"]),
  ".jpeg": new Set(["image/jpeg"]),
  ".webp": new Set(["image/webp"]),
  ".mp3": new Set(["audio/mpeg", "audio/mp3"]),
  ".wav": new Set(["audio/wav", "audio/x-wav", "audio/wave"]),
  ".m4a": new Set(["audio/mp4", "audio/x-m4a", "audio/m4a"]),
};

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json(
      { error: "Không có quyền tải file lên" },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Không tìm thấy tệp tải lên" },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Dung lượng tệp phải từ 1 byte đến 20MB" },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    const allowedMimes = ALLOWED_EXT_MIME[ext];
    if (!allowedMimes) {
      return NextResponse.json(
        { error: "Định dạng tệp không được hỗ trợ" },
        { status: 400 }
      );
    }

    const mime = (file.type || "application/octet-stream").toLowerCase();
    if (file.type && !allowedMimes.has(mime)) {
      return NextResponse.json(
        { error: "Loại MIME của tệp không khớp với phần mở rộng" },
        { status: 400 }
      );
    }

    const uploadDir = path.join(process.cwd(), "storage", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const storageName = `${crypto.randomUUID()}${ext}`;
    const bytes = await file.arrayBuffer();
    await writeFile(path.join(uploadDir, storageName), Buffer.from(bytes));

    const stored = await prisma.storedFile.create({
      data: {
        storageName,
        originalName: file.name,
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
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Lỗi khi tải tệp lên" },
      { status: 500 }
    );
  }
}
