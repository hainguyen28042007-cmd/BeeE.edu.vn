export type AssignmentStatus = "PENDING" | "OVERDUE" | "SUBMITTED" | "LATE";

export function computeAssignmentStatus(
  dueAt: Date,
  submittedAt: Date | null | undefined,
  now: Date = new Date()
): AssignmentStatus {
  if (submittedAt) {
    return submittedAt.getTime() <= dueAt.getTime() ? "SUBMITTED" : "LATE";
  }
  return now.getTime() > dueAt.getTime() ? "OVERDUE" : "PENDING";
}

function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Counts consecutive study days ending today (or yesterday if not studied yet today).
 */
export function computeStudyStreak(
  activityDates: Date[],
  now: Date = new Date()
): number {
  if (activityDates.length === 0) return 0;

  const days = new Set(activityDates.map(dayKey));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor))) return 0;
  }

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
