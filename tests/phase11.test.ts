import test from "node:test";
import assert from "node:assert/strict";
import {
  computeAssignmentStatus,
  computeStudyStreak,
  escapeCsvCell,
} from "../src/lib/progress";

test("computeAssignmentStatus returns SUBMITTED, LATE, OVERDUE, or PENDING", () => {
  const due = new Date("2026-12-27T12:00:00Z");
  const before = new Date("2026-12-27T10:00:00Z");
  const after = new Date("2026-12-27T14:00:00Z");

  assert.equal(computeAssignmentStatus(due, before, after), "SUBMITTED");
  assert.equal(computeAssignmentStatus(due, after, after), "LATE");
  assert.equal(computeAssignmentStatus(due, null, after), "OVERDUE");
  assert.equal(computeAssignmentStatus(due, null, before), "PENDING");
});

test("computeStudyStreak counts consecutive days ending today or yesterday", () => {
  const now = new Date("2026-12-27T05:00:00Z");
  assert.equal(computeStudyStreak([], now), 0);

  const streak3 = [
    new Date("2026-12-27T05:00:00Z"),
    new Date("2026-12-26T05:00:00Z"),
    new Date("2026-12-25T05:00:00Z"),
    new Date("2026-12-23T05:00:00Z"), // gap on 24th
  ];
  assert.equal(computeStudyStreak(streak3, now), 3);

  const streakYesterday = [
    new Date("2026-12-26T05:00:00Z"),
    new Date("2026-12-25T05:00:00Z"),
  ];
  assert.equal(computeStudyStreak(streakYesterday, now), 2);
});

test("escapeCsvCell quotes cells with commas or quotes", () => {
  assert.equal(escapeCsvCell("Nguyễn Gia Bảo"), "Nguyễn Gia Bảo");
  assert.equal(escapeCsvCell('A, "B"'), '"A, ""B"""');
  assert.equal(escapeCsvCell(null), "");
});
