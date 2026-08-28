import type { Database } from '../client';
import type { HabitLogRow, HabitRow } from '../types';
import { nowIso, toLocalDateString } from '../../utils/dates';
import { generateId } from '../../utils/ids';
import type { MeasurementType, TargetFrequency } from '../../types/common';

export async function getHabits(db: Database, includeInactive = true): Promise<HabitRow[]> {
  const where = includeInactive ? '' : ' WHERE is_active = 1';
  return db.getAllAsync<HabitRow>(
    `SELECT * FROM habits${where} ORDER BY is_active DESC, sort_order, created_at`,
  );
}

export async function getHabit(db: Database, habitId: string): Promise<HabitRow | null> {
  return db.getFirstAsync<HabitRow>('SELECT * FROM habits WHERE id = ?', habitId);
}

export type CreateHabitInput = {
  title: string;
  measurementType: MeasurementType;
  targetValue: number;
  targetFrequency: TargetFrequency;
  isActive: boolean;
};

export async function createHabit(db: Database, input: CreateHabitInput): Promise<string> {
  const id = generateId();
  const now = nowIso();
  const nextOrder = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM habits',
  );
  await db.runAsync(
    `INSERT INTO habits
       (id, title, measurement_type, target_value, target_frequency, is_active, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.title.trim(),
    input.measurementType,
    input.targetValue,
    input.targetFrequency,
    input.isActive ? 1 : 0,
    nextOrder?.n ?? 0,
    now,
    now,
  );
  return id;
}

export async function updateHabit(
  db: Database,
  habitId: string,
  input: CreateHabitInput,
): Promise<void> {
  await db.runAsync(
    `UPDATE habits SET
       title = ?, measurement_type = ?, target_value = ?, target_frequency = ?,
       is_active = ?, updated_at = ?
     WHERE id = ?`,
    input.title.trim(),
    input.measurementType,
    input.targetValue,
    input.targetFrequency,
    input.isActive ? 1 : 0,
    nowIso(),
    habitId,
  );
}

export async function deleteHabit(db: Database, habitId: string): Promise<void> {
  await db.runAsync('DELETE FROM habits WHERE id = ?', habitId);
}

// ---- Habit logs ----

export async function getHabitLogs(
  db: Database,
  habitId: string,
  fromDate?: string,
  toDate?: string,
): Promise<HabitLogRow[]> {
  if (fromDate && toDate) {
    return db.getAllAsync<HabitLogRow>(
      'SELECT * FROM habit_logs WHERE habit_id = ? AND log_date BETWEEN ? AND ? ORDER BY log_date',
      habitId,
      fromDate,
      toDate,
    );
  }
  return db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE habit_id = ? ORDER BY log_date DESC LIMIT 60',
    habitId,
  );
}

/** All logs for all habits in a date range (dashboard/graph queries). */
export async function getHabitLogsInRange(
  db: Database,
  fromDate: string,
  toDate: string,
): Promise<HabitLogRow[]> {
  return db.getAllAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE log_date BETWEEN ? AND ? ORDER BY log_date',
    fromDate,
    toDate,
  );
}

export async function getHabitLogForDate(
  db: Database,
  habitId: string,
  date: string,
): Promise<HabitLogRow | null> {
  return db.getFirstAsync<HabitLogRow>(
    'SELECT * FROM habit_logs WHERE habit_id = ? AND log_date = ?',
    habitId,
    date,
  );
}

/**
 * Upsert today's log (one row per habit/date). For check habits, calling with
 * value 1/0 toggles; using the existing row keeps it idempotent.
 */
export async function upsertHabitLog(
  db: Database,
  habitId: string,
  value: number,
  date: string = toLocalDateString(),
): Promise<void> {
  const existing = await getHabitLogForDate(db, habitId, date);
  const now = nowIso();
  if (existing) {
    await db.runAsync(
      'UPDATE habit_logs SET value = ?, updated_at = ? WHERE id = ?',
      value,
      now,
      existing.id,
    );
  } else {
    await db.runAsync(
      `INSERT INTO habit_logs (id, habit_id, log_date, value, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      generateId(),
      habitId,
      date,
      value,
      now,
      now,
    );
  }
}

export async function toggleCheckHabit(
  db: Database,
  habitId: string,
  date: string = toLocalDateString(),
): Promise<number> {
  const existing = await getHabitLogForDate(db, habitId, date);
  const next = existing ? (existing.value >= 1 ? 0 : 1) : 1;
  await upsertHabitLog(db, habitId, next, date);
  return next;
}
