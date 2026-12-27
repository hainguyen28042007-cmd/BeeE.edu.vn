import { cache } from "react";
import { prisma } from "./prisma";

export interface AuthUser {
  id: string;
  role: string;
}

/**
 * Checks whether a user can view materials/tests and submit tests in a given subject.
 * - TEACHER always has full access.
 * - STUDENT has access if subject.isPublic is true ("Từ vựng chung") OR if assigned in StudentSubject.
 */
export async function canAccessSubjectContent(
  user: AuthUser,
  subjectId: string
): Promise<boolean> {
  if (user.role === "TEACHER") return true;

  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    select: { id: true, isPublic: true },
  });

  if (!subject) return false;
  if (subject.isPublic) return true;

  const assignment = await prisma.studentSubject.findUnique({
    where: {
      studentId_subjectId: {
        studentId: user.id,
        subjectId: subject.id,
      },
    },
  });

  return Boolean(assignment);
}

/**
 * Deduplicated per server request with React.cache() (Vercel best practice: server-cache-react).
 */
export const getStudentAssignedSubjectIds = cache(
  async (studentId: string): Promise<Set<string>> => {
    const rows = await prisma.studentSubject.findMany({
      where: { studentId },
      select: { subjectId: true },
    });
    return new Set(rows.map((r) => r.subjectId));
  }
);
