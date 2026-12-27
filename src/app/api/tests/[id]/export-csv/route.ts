import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { escapeCsvCell } from "@/lib/progress";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      attempts: {
        where: { status: { not: "IN_PROGRESS" } },
        orderBy: { submittedAt: "desc" },
        include: {
          student: { select: { name: true, email: true } },
        },
      },
    },
  });

  if (!test) {
    return NextResponse.json(
      { error: "Không tìm thấy bài kiểm tra" },
      { status: 404 }
    );
  }

  const header = [
    "Họ tên",
    "Email",
    "Chế độ",
    "Điểm",
    "Tổng điểm",
    "Trạng thái",
    "Chuyển tab",
    "Thời gian nộp",
  ]
    .map(escapeCsvCell)
    .join(",");

  const rows = test.attempts.map((a) =>
    [
      a.student.name,
      a.student.email,
      a.mode === "PRACTICE" ? "Luyện tập" : "Thi thử",
      a.score,
      a.maxScore,
      a.status,
      a.tabSwitchCount,
      a.submittedAt ? a.submittedAt.toISOString() : "",
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  // Add UTF-8 BOM for proper Vietnamese rendering in Excel
  const csv = "\uFEFF" + [header, ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="scores-${test.id}.csv"`,
    },
  });
}
