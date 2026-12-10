// Dates come from the API as "YYYY-MM-DD" (a calendar date in Cambodia).
// Parse and format them as UTC so the browser's timezone can't shift the day.
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-12-06" → "Sun 6 Dec" */
export function formatMatchDate(isoDate: string): string {
  return dayFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

/** "18:00:00" → "18:00" (kick-off times are Cambodia time) */
export function formatKickOff(time: string | null): string | null {
  return time ? time.slice(0, 5) : null;
}

/** +5, 0, −3 (with a real minus sign) */
export function formatGoalDiff(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
}
