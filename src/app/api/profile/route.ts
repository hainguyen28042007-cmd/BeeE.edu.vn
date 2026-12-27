import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tên hiển thị tối thiểu 2 ký tự")
    .max(80, "Tên hiển thị tối đa 80 ký tự")
    .optional(),
  avatarUrl: z
    .string()
    .nullable()
    .optional()
    .refine(
      (val) => val === undefined || val === null || /^\/api\/files\/[a-zA-Z0-9_-]+$/.test(val),
      "Đường dẫn ảnh đại diện không hợp lệ"
    ),
});

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data: { name?: string; avatarUrl?: string | null } = {};
    if (parsed.data.name !== undefined) {
      data.name = parsed.data.name;
    }
    if (parsed.data.avatarUrl !== undefined) {
      data.avatarUrl = parsed.data.avatarUrl;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Không có thông tin cần cập nhật" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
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
    console.error("Update profile error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật hồ sơ" },
      { status: 500 }
    );
  }
}
