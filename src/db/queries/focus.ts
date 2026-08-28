import type { Database } from '../client';
import type { FocusSessionRow } from '../types';
import { nowIso, toLocalDateString } from '../../utils/dates';
import { generateId } from '../../utils/ids';

export type CreateFocusSessionInput = {
  semesterId: string;
  courseId?: string | null;
  startedAt: string; // ISO UTC
  endedAt: string; // ISO UTC
  plannedMinutes: number;
  actualMinutes: number;
};

export async function createFocusSession(
  db: Database,
  input: CreateFocusSessionInput,
): Promise<string> {
  const id = generateId();
  await db.runAsync(
    `INSERT INTO focus_sessions
       (id, semester_id, course_id, started_at, ended_at, planned_minutes, actual_minutes, completed, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    id,
    input.semesterId,
    input.courseId ?? null,
    input.startedAt,
    input.endedAt,
    Math.max(1, Math.round(input.plannedMinutes)),
    input.actualMinutes,
    nowIso(),
  );
  return id;
}

export async function getFocusSessionsBySemester(
  db: Database,
  semesterId: string,
): Promise<FocusSessionRow[]> {
  return db.getAllAsync<FocusSessionRow>(
    'SELECT * FROM focus_sessions WHERE semester_id = ? ORDER BY started_at DESC',
    semesterId,
  );
}

/**
 * Completed focus minutes grouped by local calendar day for the last 7 days.
 * UTC ISO timestamps are converted to local dates via JS (never LIKE on UTC text).
 */
export async function getFocusMinutesByLocalDate(
  db: Database,
  semesterId: string,
  days: number,
  today: string = toLocalDateString(),
): Promise<Map<string, number>> {
  const startDate = new Date(today + 'T00:00:00');
  startDate.setDate(startDate.getDate() - (days - 1));
  const fromIso = startDate.toISOString();
  const toIso = new Date(today + 'T23:59:59.999').toISOString();

  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE semester_id = ? AND completed = 1
       AND started_at >= ? AND started_at <= ?
     ORDER BY started_at`,
    semesterId,
    fromIso,
    toIso,
  );

  const byDate = new Map<string, number>();
  for (const row of rows) {
    const date = toLocalDateString(new Date(row.started_at));
    if (!byDate.has(date)) byDate.set(date, 0);
    byDate.set(date, byDate.get(date)! + row.actual_minutes);
  }

  // Fill zero buckets for every requested day.
  for (let i = 0; i < days; i++) {
    const d = new Date(today + 'T00:00:00');
    d.setDate(d.getDate() - i);
    const key = toLocalDateString(d);
    if (!byDate.has(key)) byDate.set(key, 0);
  }

  return byDate;
}

/** Completed focus minutes for a single local date (e.g. "today"). */
export async function getFocusMinutesForDate(
  db: Database,
  semesterId: string,
  date: string = toLocalDateString(),
): Promise<{ sessions: number; minutes: number }> {
  const fromIso = new Date(date + 'T00:00:00').toISOString();
  const toIso = new Date(date + 'T23:59:59.999').toISOString();
  const rows = await db.getAllAsync<FocusSessionRow>(
    `SELECT * FROM focus_sessions
     WHERE semester_id = ? AND completed = 1
       AND started_at >= ? AND started_at <= ?`,
    semesterId,
    fromIso,
    toIso,
  );
  const minutes = rows.reduce((sum, r) => sum + r.actual_minutes, 0);
  return { sessions: rows.length, minutes };
}
