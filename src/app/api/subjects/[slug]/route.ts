import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessSubjectContent } from "@/lib/permissions";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { slug } = await params;
  const subject = await prisma.subject.findUnique({
    where: { slug },
    include: {
      courses: {
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
        include: {
          _count: {
            select: { materials: true, flashcards: true, tests: true },
          },
        },
      },
    },
  });

  if (!subject) {
    return NextResponse.json(
      { error: "Không tìm thấy chuyên mục" },
      { status: 404 }
    );
  }

  const hasAccess = await canAccessSubjectContent(user, subject.id);

  return NextResponse.json({
    subject: {
      id: subject.id,
      slug: subject.slug,
      name: subject.name,
      description: subject.description,
      isPublic: subject.isPublic,
      hasAccess,
      courses: subject.courses.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        order: c.order,
        _count: hasAccess
          ? c._count
          : { materials: 0, flashcards: 0, tests: 0 },
      })),
    },
  });
}
