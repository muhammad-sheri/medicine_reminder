/** Returns local date as "YYYY-MM-DD". */
export function dateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayStr(): string {
  return dateStr(new Date());
}

/** Parses "HH:mm" into numeric hour/minute. */
export function parseHHMM(hhmm: string): { hour: number; minute: number } {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  return { hour: h || 0, minute: m || 0 };
}

/** Formats "HH:mm" (24h) into a friendly 12h string, e.g. "8:00 PM". */
export function formatTime12(hhmm: string): string {
  const { hour, minute } = parseHHMM(hhmm);
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${period}`;
}

/** Builds a Date for a given "YYYY-MM-DD" + "HH:mm" in local time. */
export function dateTimeFrom(date: string, time: string): Date {
  const [y, mo, d] = date.split('-').map((n) => parseInt(n, 10));
  const { hour, minute } = parseHHMM(time);
  return new Date(y, mo - 1, d, hour, minute, 0, 0);
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Adds whole days to a date and returns a new Date. */
export function addDays(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}
