/**
 * Planner domain helpers: weekday rotation, schedule conflict detection,
 * task date classification.
 */

import { DAY_NAMES, toAppWeekday, toHHmm } from '../../utils/dates';

export type TimeRange = {
  start: string; // HH:mm
  end: string; // HH:mm
};

/** Validate HH:mm shape (DATA_SCHEMA.md §16). */
export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function isEndAfterStart(start: string, end: string): boolean {
  return start < end; // lexical compare is correct for validated HH:mm
}

/**
 * Overlap check: newStart < existingEnd && newEnd > existingStart.
 * Touching boundaries (08:00–09:00 vs 09:00–10:00) do not conflict.
 */
export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && a.end > b.start;
}

/** Find existing entries on the same weekday that overlap the new range. */
export function findConflicts(
  existing: Array<TimeRange & { id: string }>,
  candidate: TimeRange,
  excludeId?: string,
): Array<{ id: string; start: string; end: string }> {
  return existing
    .filter((e) => e.id !== excludeId)
    .filter((e) => rangesOverlap(e, candidate));
}

/** Sort schedule entries by weekday then start time. */
export function compareScheduleEntries(
  a: { weekday: number; start_time: string },
  b: { weekday: number; start_time: string },
): number {
  if (a.weekday !== b.weekday) return a.weekday - b.weekday;
  return a.start_time.localeCompare(b.start_time);
}

export type TaskDueBucket = 'today' | 'upcoming' | 'overdue' | 'none';

/**
 * Classify a task's deadline relative to now.
 * "Today" is any due moment within the current local calendar day.
 */
export function classifyTaskDue(
  dueAtIso: string | null,
  now: Date = new Date(),
): TaskDueBucket {
  if (dueAtIso == null) return 'none';
  const due = new Date(dueAtIso);
  if (Number.isNaN(due.getTime())) return 'none';

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const tomorrowStart = todayStart + 86400000;

  if (due.getTime() < todayStart) return 'overdue';
  if (due.getTime() < tomorrowStart) return 'today';
  return 'upcoming';
}

/** Task sort: unfinished first, due date ascending (nulls last), then priority. */
export function compareTasks(
  a: { due_at: string | null; priority: string },
  b: { due_at: string | null; priority: string },
): number {
  const aHasDue = a.due_at != null ? 0 : 1;
  const bHasDue = b.due_at != null ? 0 : 1;
  if (aHasDue !== bHasDue) return aHasDue - bHasDue;
  if (aHasDue === 0 && bHasDue === 0) {
    if (a.due_at !== b.due_at) return a.due_at! < b.due_at! ? -1 : 1;
  }
  const priorityRank = { high: 0, medium: 1, low: 2 } as const;
  return (
    priorityRank[a.priority as keyof typeof priorityRank] -
    priorityRank[b.priority as keyof typeof priorityRank]
  );
}


export type NextOccurrence = {
  /** Days from today (0 = today, 1 = tomorrow, 7 = next week). */
  daysAhead: number;
  label: string;
};

/**
 * Next occurrence of a weekly schedule entry, e.g. "Sen, 08:00" or
 * "Hari ini, 13:00". Today counts only when the class hasn't started yet.
 */
export function nextOccurrence(
  weekday: number,
  startTime: string,
  now: Date = new Date(),
): NextOccurrence {
  const today = toAppWeekday(now);
  const current = toHHmm(now);
  let daysAhead = (weekday - today + 7) % 7;
  if (daysAhead === 0 && startTime < current) {
    daysAhead = 7; // today's class already passed
  }
  let label: string;
  if (daysAhead === 0) {
    label = `Hari ini, ${startTime}`;
  } else if (daysAhead === 1) {
    label = `Besok, ${startTime}`;
  } else {
    label = `${DAY_NAMES[weekday]}, ${startTime}`;
  }
  return { daysAhead, label };
}
