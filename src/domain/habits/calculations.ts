/**
 * Habit math — pure functions (ARCHITECTURE.md §15, TESTING.md §6).
 */

export type HabitInput = {
  id: string;
  measurementType: 'check' | 'minutes' | 'count';
  targetValue: number;
  targetFrequency: 'daily' | 'weekly';
  isActive: boolean;
};

export type HabitLogInput = {
  habitId: string;
  logDate: string; // YYYY-MM-DD local
  value: number;
};

/** Was the habit's target met on a given date? */
export function isHabitCompleted(habit: HabitInput, value: number): boolean {
  if (habit.measurementType === 'check') {
    return value >= 1;
  }
  return value >= habit.targetValue;
}

/**
 * Current streak for daily-check habits.
 * Consecutive completed local dates ending today (or yesterday when today is
 * not logged yet — an unlogged day does not break the streak before it ends).
 * A logged-but-incomplete day or a missing day breaks the streak.
 */
export function calculateStreak(
  habit: HabitInput,
  logsByDate: Map<string, number>,
  today: string,
): number {
  if (habit.targetFrequency !== 'daily') return 0;

  let cursor = today;
  const loggedToday = logsByDate.has(today);
  if (!loggedToday) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  for (let guard = 0; guard < 3660; guard++) {
    const value = logsByDate.get(cursor);
    if (value == null || !isHabitCompleted(habit, value)) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Weekly completion across active habits over a 7-day window ending at endDate.
 *
 * Model (documented for tests):
 * - daily habit: expected = 7 habit-days; completed = days with value >= target.
 * - weekly habit: expected = 1; completed = 1 when the summed week value >= target.
 * Ratio is capped at 1. Total expected = Σ expected; total completed = Σ completed.
 */
export function calculateWeeklyCompletion(
  habits: HabitInput[],
  logs: HabitLogInput[],
  endDate: string,
): { completed: number; expected: number; ratio: number } {
  const active = habits.filter((h) => h.isActive);
  if (active.length === 0) {
    return { completed: 0, expected: 0, ratio: 0 };
  }

  // Map: habitId -> date -> value
  const byHabit = new Map<string, Map<string, number>>();
  for (const log of logs) {
    let m = byHabit.get(log.habitId);
    if (!m) {
      m = new Map();
      byHabit.set(log.habitId, m);
    }
    m.set(log.logDate, log.value);
  }

  const dateWindow = lastNDates(endDate, 7);
  const windowSet = new Set(dateWindow);

  let completed = 0;
  let expected = 0;

  for (const habit of active) {
    const logsForHabit = byHabit.get(habit.id);
    if (habit.targetFrequency === 'daily') {
      expected += 7;
      let habitDone = 0;
      for (const date of dateWindow) {
        const value = logsForHabit?.get(date);
        if (value != null && isHabitCompleted(habit, value)) {
          habitDone += 1;
        }
      }
      completed += habitDone;
    } else {
      // weekly: summed value over the window vs target
      expected += 1;
      let sum = 0;
      if (logsForHabit) {
        for (const [date, value] of logsForHabit) {
          if (windowSet.has(date)) sum += value;
        }
      }
      if (sum >= habit.targetValue) completed += 1;
    }
  }

  const ratio = expected > 0 ? Math.min(1, completed / expected) : 0;
  return { completed, expected, ratio };
}

/**
 * Per-day completion ratio across active habits (for the 7-day graph).
 * Returns a map date -> ratio (0..1), including zero-data days.
 */
export function calculateDailyCompletionRatios(
  habits: HabitInput[],
  logs: HabitLogInput[],
  endDate: string,
): Map<string, number> {
  const active = habits.filter((h) => h.isActive);
  const byHabit = new Map<string, Map<string, number>>();
  for (const log of logs) {
    let m = byHabit.get(log.habitId);
    if (!m) {
      m = new Map();
      byHabit.set(log.habitId, m);
    }
    m.set(log.logDate, log.value);
  }

  const dates = lastNDates(endDate, 7);
  const result = new Map<string, number>();
  for (const date of dates) {
    if (active.length === 0) {
      result.set(date, 0);
      continue;
    }
    let done = 0;
    for (const habit of active) {
      const value = byHabit.get(habit.id)?.get(date);
      if (value != null && isHabitCompleted(habit, value)) done += 1;
    }
    result.set(date, done / active.length);
  }
  return result;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate(),
  ).padStart(2, '0')}`;
}

function lastNDates(endDate: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(addDays(endDate, -i));
  }
  return out;
}
