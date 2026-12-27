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
 * Checks whether a user can view materials/flashcards/dictation/tests inside a specific course.
 * Rules:
 * - TEACHER always has full access.
 * - Public subject ("Từ vựng chung") is always open to every student.
 * - If the student has ANY explicit StudentCourse row in the course's subject,
 *   ONLY those explicitly assigned courses are accessible (all other courses in that subject are locked).
 * - Otherwise (no course-level restriction set for that subject), fall back to StudentSubject assignment.
 */
export async function canAccessCourseContent(
  user: AuthUser,
  courseId: string
): Promise<boolean> {
  if (user.role === "TEACHER") return true;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      subjectId: true,
      subject: { select: { isPublic: true } },
    },
  });

  if (!course) return false;
  if (course.subject.isPublic) return true;

  const [directCourse, subjectCourseCount] = await Promise.all([
    prisma.studentCourse.findUnique({
      where: {
        studentId_courseId: {
          studentId: user.id,
          courseId: course.id,
        },
      },
      select: { id: true },
    }),
    prisma.studentCourse.count({
      where: {
        studentId: user.id,
        course: { subjectId: course.subjectId },
      },
    }),
  ]);

  if (directCourse) return true;
  if (subjectCourseCount > 0) return false;

  const subjectAssignment = await prisma.studentSubject.findUnique({
    where: {
      studentId_subjectId: {
        studentId: user.id,
        subjectId: course.subjectId,
      },
    },
    select: { id: true },
  });

  return Boolean(subjectAssignment);
}

/**
 * Given a list of courses in a single subject, returns the set of course IDs
 * the student is allowed to access.
 */
export async function getAccessibleCourseIdsInSubject(
  user: AuthUser,
  subjectId: string,
  subjectIsPublic: boolean,
  courseIds: string[]
): Promise<Set<string>> {
  if (user.role === "TEACHER" || subjectIsPublic) {
    return new Set(courseIds);
  }

  const assignedInSubject = await prisma.studentCourse.findMany({
    where: {
      studentId: user.id,
      course: { subjectId },
    },
    select: { courseId: true },
  });

  if (assignedInSubject.length > 0) {
    return new Set(assignedInSubject.map((r) => r.courseId));
  }

  const subjectAssignment = await prisma.studentSubject.findUnique({
    where: {
      studentId_subjectId: {
        studentId: user.id,
        subjectId,
      },
    },
    select: { id: true },
  });

  return subjectAssignment ? new Set(courseIds) : new Set();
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

export const getStudentAssignedCourseIds = cache(
  async (studentId: string): Promise<Set<string>> => {
    const rows = await prisma.studentCourse.findMany({
      where: { studentId },
      select: { courseId: true },
    });
    return new Set(rows.map((r) => r.courseId));
  }
);
