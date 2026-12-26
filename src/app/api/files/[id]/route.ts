import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createReadStream } from "fs";
import { stat } from "fs/promises";
import path from "path";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { id } = await params;
  const stored = await prisma.storedFile.findUnique({ where: { id } });
  if (!stored) {
    return NextResponse.json({ error: "Không tìm thấy tệp" }, { status: 404 });
  }

  const fileUrl = `/api/files/${id}`;

  if (user.role !== "TEACHER") {
    const [material, group] = await Promise.all([
      prisma.material.findFirst({
        where: { fileUrl },
        select: { course: { select: { subjectId: true } } },
      }),
      prisma.questionGroup.findFirst({
        where: { audioUrl: fileUrl },
        select: { test: { select: { course: { select: { subjectId: true } } } } },
      }),
    ]);

    const subjectId =
      material?.course.subjectId ?? group?.test.course.subjectId ?? null;

    if (!subjectId) {
      return NextResponse.json(
        { error: "Không có quyền truy cập tệp này" },
        { status: 403 }
      );
    }

    const hasAccess = await canAccessSubjectContent(user, subjectId);
    if (!hasAccess) {
      return NextResponse.json(
        { error: "Bạn chưa được phân công vào chuyên mục chứa tệp này." },
        { status: 403 }
      );
    }
  }

  const filePath = path.join(
    process.cwd(),
    "storage",
    "uploads",
    stored.storageName
  );

  let fileStat;
  try {
    fileStat = await stat(filePath);
  } catch {
    return NextResponse.json(
      { error: "Tệp không tồn tại trên đĩa" },
      { status: 404 }
    );
  }

  const totalSize = fileStat.size;
  const rangeHeader = req.headers.get("range");
  const safeFilename = encodeURIComponent(stored.originalName);

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = parseInt(startStr, 10);
    const end = endStr ? parseInt(endStr, 10) : totalSize - 1;

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      end >= totalSize ||
      start > end
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${totalSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const stream = createReadStream(filePath, { start, end });
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk) => controller.enqueue(chunk));
        stream.on("end", () => controller.close());
        stream.on("error", (err) => controller.error(err));
      },
      cancel() {
        stream.destroy();
      },
    });

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunkSize),
        "Content-Type": stored.mimeType,
        "Content-Disposition": `inline; filename*=UTF-8''${safeFilename}`,
      },
    });
  }

  const stream = createReadStream(filePath);
  const webStream = new ReadableStream({
    start(controller) {
      stream.on("data", (chunk) => controller.enqueue(chunk));
      stream.on("end", () => controller.close());
      stream.on("error", (err) => controller.error(err));
    },
    cancel() {
      stream.destroy();
    },
  });

  return new NextResponse(webStream, {
    status: 200,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(totalSize),
      "Content-Type": stored.mimeType,
      "Content-Disposition": `inline; filename*=UTF-8''${safeFilename}`,
    },
  });
}
