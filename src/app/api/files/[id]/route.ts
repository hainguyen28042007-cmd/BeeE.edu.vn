import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canAccessCourseContent } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getStoredObject } from "@/lib/storage";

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
    // Allow students to access their own uploaded Speaking recordings
    if (stored.uploadedById !== user.id) {
      const [material, group] = await Promise.all([
        prisma.material.findFirst({
          where: { fileUrl },
          select: { courseId: true },
        }),
        prisma.questionGroup.findFirst({
          where: { audioUrl: fileUrl },
          select: { test: { select: { courseId: true } } },
        }),
      ]);

      const courseId = material?.courseId ?? group?.test.courseId ?? null;

      if (!courseId) {
        return NextResponse.json(
          { error: "Không có quyền truy cập tệp này" },
          { status: 403 }
        );
      }

      const hasAccess = await canAccessCourseContent(user, courseId);
      if (!hasAccess) {
        return NextResponse.json(
          { error: "Bạn chưa được phân công vào khóa học chứa tệp này." },
          { status: 403 }
        );
      }
    }
  }

  let objectRes;
  try {
    objectRes = await getStoredObject({
      storageName: stored.storageName,
      rangeHeader: req.headers.get("range"),
    });
  } catch (err) {
    console.error("File storage fetch error:", err);
    return NextResponse.json(
      { error: "Không thể đọc tệp từ kho lưu trữ" },
      { status: 500 }
    );
  }

  if (!objectRes) {
    return NextResponse.json(
      { error: "Tệp không tồn tại trên kho lưu trữ" },
      { status: 404 }
    );
  }

  if (objectRes.status === 416) {
    return new NextResponse(null, {
      status: 416,
      headers: objectRes.contentRange
        ? { "Content-Range": objectRes.contentRange }
        : undefined,
    });
  }

  const safeFilename = encodeURIComponent(stored.originalName);
  const headers: Record<string, string> = {
    "Accept-Ranges": "bytes",
    "Content-Type": stored.mimeType,
    "Content-Disposition": `inline; filename*=UTF-8''${safeFilename}`,
  };
  if (objectRes.contentLength !== undefined) {
    headers["Content-Length"] = String(objectRes.contentLength);
  }
  if (objectRes.contentRange) {
    headers["Content-Range"] = objectRes.contentRange;
  }

  return new NextResponse(objectRes.stream, {
    status: objectRes.status,
    headers,
  });
}
