import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const student = await prisma.user.findUnique({
      where: { id, role: "STUDENT" },
      select: { id: true, name: true, email: true },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản học sinh" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // Remove any files uploaded by this student (e.g. avatar, speaking audio)
      // because StoredFile.uploadedBy does not have onDelete: Cascade
      await tx.storedFile.deleteMany({
        where: { uploadedById: id },
      });

      // All other student-owned relations cascade automatically
      await tx.user.delete({
        where: { id },
      });
    });

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error("Delete student error:", err);
    return NextResponse.json(
      { error: "Không thể xóa tài khoản học sinh" },
      { status: 500 }
    );
  }
}
