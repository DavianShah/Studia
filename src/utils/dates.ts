/**
 * Date/time helpers.
 *
 * Three time models (see ARCHITECTURE.md §11):
 * - absolute timestamps: ISO-8601 UTC TEXT  (task due_at, focus started/ended)
 * - weekly schedule: weekday 0–6 (Monday-based) + "HH:mm"
 * - local calendar date: "YYYY-MM-DD" (habit logs)
 */

export const DAY_NAMES = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export const DAY_NAMES_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

/** 7-day graph labels from DESIGN.md: S S R K J S M */
export const DAY_LETTERS = ['S', 'S', 'R', 'K', 'J', 'S', 'M'] as const;

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Local date as YYYY-MM-DD for a given Date (defaults to now). */
export function toLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parse a YYYY-MM-DD string into a local Date (midnight). Returns null when invalid. */
export function parseLocalDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
  return d;
}

/** Local time as HH:mm. */
export function toHHmm(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** Parse "HH:mm" into {hour, minute} or null when invalid. */
export function parseHHmm(value: string): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!m) return null;
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

/**
 * Weekday mapping. JS Date.getDay() returns 0=Sunday..6=Saturday.
 * The app uses 0=Monday (Senin)..6=Sunday (Minggu), matching DESIGN graph labels.
 */
export function toAppWeekday(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7;
}


/** ISO-8601 UTC timestamp for now. */
export function nowIso(): string {
  return new Date().toISOString();
}

/** "Jumat, 28 Agustus" style long local date. */
export function formatLongDate(date: Date = new Date()): string {
  return `${DAY_NAMES[toAppWeekday(date)]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

/** "Jum, 28 Agu" style short local date. */
export function formatShortDate(date: Date): string {
  return `${DAY_NAMES_SHORT[toAppWeekday(date)]}, ${date.getDate()} ${MONTH_NAMES_SHORT[date.getMonth()]}`;
}

/** "28 Agu 2026" */
export function formatDateWithYear(date: Date): string {
  return `${date.getDate()} ${MONTH_NAMES_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** Relative task deadline label: "Hari ini", "Besok", "Terlambat N hari". */
export function relativeDueLabel(dueAtIso: string, now: Date = new Date()): string {
  const due = new Date(dueAtIso);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const dayDiff = Math.round((dueStart - todayStart) / 86400000);
  if (dayDiff < 0) return `Terlambat ${-dayDiff} hari`;
  if (dayDiff === 0) return 'Hari ini';
  if (dayDiff === 1) return 'Besok';
  return `Dalam ${dayDiff} hari`;
}

/** "13:00–14:40" */
export function formatTimeRange(start: string, end: string): string {
  return `${start}–${end}`;
}

/** Local date string for the given local date string offset by N days. */
export function addDaysToDateString(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr;
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

/** Array of the last `count` local date strings ending at endDate (inclusive). */
export function lastLocalDates(count: number, endDate: string = toLocalDateString()): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(addDaysToDateString(endDate, -i));
  }
  return dates;
}
