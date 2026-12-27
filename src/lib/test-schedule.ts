export const ALWAYS_OPEN_DATE_ISO = "2020-01-01T00:00:00.000Z";

/**
 * Returns true when a test is configured as "Mở thoải mái" (no schedule restriction):
 * closeAt is null and openAt is set to the sentinel date (year <= 2020).
 */
export function isTestAlwaysOpen(
  openAt: string | Date,
  closeAt: string | Date | null | undefined
): boolean {
  if (closeAt) return false;
  const d = typeof openAt === "string" ? new Date(openAt) : openAt;
  return !Number.isNaN(d.getTime()) && d.getUTCFullYear() <= 2020;
}

export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
