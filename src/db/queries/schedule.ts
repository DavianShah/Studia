import type { Database } from '../client';
import type { ScheduleEntryRow, ScheduleEntryWithCourse } from '../types';
import { nowIso } from '../../utils/dates';
import { generateId } from '../../utils/ids';
import { findConflicts, isValidTime, isEndAfterStart } from '../../domain/planner/dates';
import type { ScheduleType } from '../../types/common';

export type CreateScheduleEntryInput = {
  semesterId: string;
  courseId?: string | null;
  title: string;
  type: ScheduleType;
  weekday: number;
  startTime: string;
  endTime: string;
  location?: string | null;
};

export async function getScheduleBySemester(
  db: Database,
  semesterId: string,
): Promise<ScheduleEntryWithCourse[]> {
  return db.getAllAsync<ScheduleEntryWithCourse>(
    `SELECT s.*, c.name AS course_name, c.color_key AS course_color_key
     FROM schedule_entries s
     LEFT JOIN courses c ON c.id = s.course_id
     WHERE s.semester_id = ?
     ORDER BY s.weekday, s.start_time`,
    semesterId,
  );
}

export async function getScheduleForWeekday(
  db: Database,
  semesterId: string,
  weekday: number,
): Promise<ScheduleEntryWithCourse[]> {
  return db.getAllAsync<ScheduleEntryWithCourse>(
    `SELECT s.*, c.name AS course_name, c.color_key AS course_color_key
     FROM schedule_entries s
     LEFT JOIN courses c ON c.id = s.course_id
     WHERE s.semester_id = ? AND s.weekday = ?
     ORDER BY s.start_time`,
    semesterId,
    weekday,
  );
}

export async function getScheduleEntry(
  db: Database,
  entryId: string,
): Promise<ScheduleEntryRow | null> {
  return db.getFirstAsync<ScheduleEntryRow>(
    'SELECT * FROM schedule_entries WHERE id = ?',
    entryId,
  );
}

export type ScheduleEntryMutation =
  | { kind: 'create'; input: CreateScheduleEntryInput }
  | { kind: 'update'; id: string; input: CreateScheduleEntryInput };

export type ScheduleSaveResult = {
  entryId: string;
  conflicts: Array<{ id: string; start: string; end: string }>;
};

/**
 * Validate + save a schedule entry. Returns existing overlapping entries as a
 * non-blocking warning (PRD §5.7: conflict is a warning, not a block).
 */
export async function saveScheduleEntry(
  db: Database,
  mutation: ScheduleEntryMutation,
): Promise<ScheduleSaveResult> {
  const { semesterId, weekday, startTime, endTime } = mutation.input;

  if (!mutation.input.title.trim()) {
    throw new Error('Judul jadwal wajib diisi.');
  }
  if (weekday < 0 || weekday > 6) {
    throw new Error('Hari tidak valid.');
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    throw new Error('Format jam harus HH:mm.');
  }
  if (!isEndAfterStart(startTime, endTime)) {
    throw new Error('Jam selesai harus setelah jam mulai.');
  }

  const sameDay = await getScheduleForWeekday(db, semesterId, weekday);
  const excludeId = mutation.kind === 'update' ? mutation.id : undefined;
  const conflicts = findConflicts(
    sameDay.map((e) => ({ id: e.id, start: e.start_time, end: e.end_time })),
    { start: startTime, end: endTime },
    excludeId,
  );

  const now = nowIso();
  if (mutation.kind === 'create') {
    const id = generateId();
    await db.runAsync(
      `INSERT INTO schedule_entries
         (id, semester_id, course_id, title, type, weekday, start_time, end_time, location, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      semesterId,
      mutation.input.courseId ?? null,
      mutation.input.title.trim(),
      mutation.input.type,
      weekday,
      startTime,
      endTime,
      mutation.input.location?.trim() || null,
      now,
      now,
    );
    return { entryId: id, conflicts };
  }

  await db.runAsync(
    `UPDATE schedule_entries SET
       course_id = ?, title = ?, type = ?, weekday = ?, start_time = ?, end_time = ?,
       location = ?, updated_at = ?
     WHERE id = ?`,
    mutation.input.courseId ?? null,
    mutation.input.title.trim(),
    mutation.input.type,
    weekday,
    startTime,
    endTime,
    mutation.input.location?.trim() || null,
    now,
    mutation.id,
  );
  return { entryId: mutation.id, conflicts };
}

export async function deleteScheduleEntry(db: Database, entryId: string): Promise<void> {
  await db.runAsync('DELETE FROM schedule_entries WHERE id = ?', entryId);
}
