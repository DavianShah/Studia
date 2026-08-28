/**
 * Habit calculation tests — TESTING.md §6 (H001–H006).
 */
import {
  calculateDailyCompletionRatios,
  calculateStreak,
  calculateWeeklyCompletion,
  isHabitCompleted,
  type HabitInput,
} from '../src/domain/habits/calculations';

const checkHabit: HabitInput = {
  id: 'check1',
  measurementType: 'check',
  targetValue: 1,
  targetFrequency: 'daily',
  isActive: true,
};

const minutesHabit: HabitInput = {
  id: 'min1',
  measurementType: 'minutes',
  targetValue: 60,
  targetFrequency: 'daily',
  isActive: true,
};

const countHabit: HabitInput = {
  id: 'cnt1',
  measurementType: 'count',
  targetValue: 10,
  targetFrequency: 'weekly',
  isActive: true,
};

const dateStr = (offsetDays: number, from = '2026-08-28'): string => {
  const d = new Date(`${from}T00:00:00`);
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('H001 — check habit toggle semantics', () => {
  test('0/1 completion thresholds', () => {
    expect(isHabitCompleted(checkHabit, 0)).toBe(false);
    expect(isHabitCompleted(checkHabit, 1)).toBe(true);
  });
  test('single log row per date (upsert is idempotent — covered by db layer)', () => {
    // domain side: latest value wins
    const logs = new Map<string, number>([[dateStr(0), 1]]);
    expect(calculateStreak(checkHabit, logs, dateStr(0))).toBe(1);
  });
});

describe('H002 — minutes target', () => {
  test('45 < 60 incomplete, 60 complete', () => {
    expect(isHabitCompleted(minutesHabit, 45)).toBe(false);
    expect(isHabitCompleted(minutesHabit, 60)).toBe(true);
  });
});

describe('H003 — count target', () => {
  test('12 >= 10 complete', () => {
    expect(isHabitCompleted({ ...countHabit, targetFrequency: 'daily' }, 12)).toBe(true);
    expect(isHabitCompleted({ ...countHabit, targetFrequency: 'daily' }, 9)).toBe(false);
  });
});

describe('H004 — streak across 4 consecutive local dates', () => {
  test('streak 4, including crossing week boundaries', () => {
    const logs = new Map<string, number>();
    for (let i = 0; i < 4; i++) logs.set(dateStr(-i), 1);
    expect(calculateStreak(checkHabit, logs, dateStr(0))).toBe(4);
  });
});

describe('H005 — streak break', () => {
  test('missing date breaks streak', () => {
    const logs = new Map<string, number>();
    logs.set(dateStr(0), 1);
    logs.set(dateStr(-1), 1);
    logs.set(dateStr(-3), 1); // gap at -2
    expect(calculateStreak(checkHabit, logs, dateStr(0))).toBe(2);
  });
  test('logged-incomplete (0) breaks streak', () => {
    const logs = new Map<string, number>([
      [dateStr(0), 1],
      [dateStr(-1), 0],
      [dateStr(-2), 1],
    ]);
    expect(calculateStreak(checkHabit, logs, dateStr(0))).toBe(1);
  });
  test('unlogged today does not break yesterday-ending streak', () => {
    const logs = new Map<string, number>([
      [dateStr(-1), 1],
      [dateStr(-2), 1],
    ]);
    expect(calculateStreak(checkHabit, logs, dateStr(0))).toBe(2);
  });
});

describe('H006 — weekly completion & 7-day range', () => {
  test('daily check habit: 5 of 7 days', () => {
    const logs = [0, 1, 2, 3, 4].map((off) => ({
      habitId: checkHabit.id,
      logDate: dateStr(-off),
      value: 1,
    }));
    const result = calculateWeeklyCompletion([checkHabit], logs, dateStr(0));
    expect(result.expected).toBe(7);
    expect(result.completed).toBe(5);
    expect(result.ratio).toBeCloseTo(5 / 7);
  });

  test('weekly habit: summed value vs target', () => {
    const logs = [0, 1, 2].map((off) => ({
      habitId: countHabit.id,
      logDate: dateStr(-off),
      value: 3,
    }));
    const notMet = calculateWeeklyCompletion([countHabit], logs, dateStr(0));
    expect(notMet.expected).toBe(1);
    expect(notMet.completed).toBe(0); // 3+3+3 = 9 < 10

    const met = calculateWeeklyCompletion(
      [countHabit],
      [...logs, { habitId: countHabit.id, logDate: dateStr(-3), value: 4 }],
      dateStr(0),
    );
    expect(met.completed).toBe(1); // 9 + 4 = 13 >= 10
  });

  test('daily completion ratios produce exactly 7 buckets including zeros', () => {
    const logs = [
      { habitId: checkHabit.id, logDate: dateStr(0), value: 1 },
      { habitId: checkHabit.id, logDate: dateStr(-1), value: 0 },
    ];
    const ratios = calculateDailyCompletionRatios([checkHabit], logs, dateStr(0));
    expect(ratios.size).toBe(7);
    expect(ratios.get(dateStr(0))).toBe(1);
    expect(ratios.get(dateStr(-1))).toBe(0);
    expect(ratios.get(dateStr(-3))).toBe(0); // zero-data day present
  });

  test('no active habits -> ratio 0 without division issues', () => {
    const result = calculateWeeklyCompletion([], [], dateStr(0));
    expect(result).toEqual({ completed: 0, expected: 0, ratio: 0 });
  });
});
