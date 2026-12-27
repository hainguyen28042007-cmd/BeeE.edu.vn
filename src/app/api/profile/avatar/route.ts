import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { putStoredObject } from "@/lib/storage";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp ảnh hợp lệ" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh JPG, PNG, WebP hoặc GIF" },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: "Dung lượng ảnh tối đa 2 MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const storageName = `avatar-${user.id}-${randomUUID()}.${ext}`;

    await putStoredObject({
      storageName,
      body: buffer,
      contentType: file.type,
    });

    const stored = await prisma.storedFile.create({
      data: {
        storageName,
        originalName: file.name || `avatar.${ext}`,
        mimeType: file.type,
        size: buffer.length,
        uploadedById: user.id,
      },
      select: { id: true },
    });

    const avatarUrl = `/api/files/${stored.id}`;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        role: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Avatar upload error:", err);
    return NextResponse.json(
      { error: "Không thể tải ảnh đại diện lên" },
      { status: 500 }
    );
  }
}
