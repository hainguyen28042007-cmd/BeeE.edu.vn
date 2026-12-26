import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma";
import { canAccessSubjectContent } from "../src/lib/permissions";
import {
  getEffectiveDeadlineMs,
  isAnswerCorrect,
} from "../src/lib/grading";
import {
  checkLoginRateLimit,
  recordFailedLogin,
  resetLoginRateLimit,
} from "../src/lib/rate-limit";

test("isAnswerCorrect handles MULTIPLE_CHOICE and FILL_BLANK variants", () => {
  assert.equal(isAnswerCorrect("MULTIPLE_CHOICE", "1", "1"), true);
  assert.equal(isAnswerCorrect("MULTIPLE_CHOICE", "1", "2"), false);
  assert.equal(isAnswerCorrect("MULTIPLE_CHOICE", "1", null), false);

  assert.equal(isAnswerCorrect("FILL_BLANK", "residents|citizens", " Residents "), true);
  assert.equal(isAnswerCorrect("FILL_BLANK", "residents|citizens", "CITIZENS"), true);
  assert.equal(isAnswerCorrect("FILL_BLANK", "residents|citizens", "people"), false);
});

test("getEffectiveDeadlineMs caps duration deadline at closeAt", () => {
  const startedAt = new Date("2026-12-27T10:00:00Z");
  const closeAtAfter = new Date("2026-12-27T11:00:00Z");
  const closeAtBefore = new Date("2026-12-27T10:10:00Z");

  assert.equal(
    getEffectiveDeadlineMs(startedAt, 30, null),
    new Date("2026-12-27T10:30:00Z").getTime()
  );
  assert.equal(
    getEffectiveDeadlineMs(startedAt, 30, closeAtAfter),
    new Date("2026-12-27T10:30:00Z").getTime()
  );
  assert.equal(
    getEffectiveDeadlineMs(startedAt, 30, closeAtBefore),
    closeAtBefore.getTime()
  );
});

test("checkLoginRateLimit blocks after 5 failed attempts and resets on success", () => {
  const key = `test-ip:${Date.now()}`;
  for (let i = 0; i < 5; i++) {
    assert.equal(checkLoginRateLimit(key).allowed, true);
    recordFailedLogin(key);
  }
  assert.equal(checkLoginRateLimit(key).allowed, false);
  resetLoginRateLimit(key);
  assert.equal(checkLoginRateLimit(key).allowed, true);
});

test("canAccessSubjectContent enforces subject-based access control", async () => {
  const [teacher, studentIelts, ieltsSub, satSub, vocabSub] = await Promise.all([
    prisma.user.findUnique({ where: { email: "teacher@eduassign.local" } }),
    prisma.user.findUnique({ where: { email: "student.ielts@eduassign.local" } }),
    prisma.subject.findUnique({ where: { slug: "ielts" } }),
    prisma.subject.findUnique({ where: { slug: "sat" } }),
    prisma.subject.findUnique({ where: { slug: "tu-vung-chung" } }),
  ]);

  assert.ok(teacher && studentIelts && ieltsSub && satSub && vocabSub);

  assert.equal(await canAccessSubjectContent(teacher, satSub.id), true);
  assert.equal(await canAccessSubjectContent(studentIelts, ieltsSub.id), true);
  assert.equal(await canAccessSubjectContent(studentIelts, satSub.id), false);
  assert.equal(await canAccessSubjectContent(studentIelts, vocabSub.id), true);

  await prisma.$disconnect();
});
