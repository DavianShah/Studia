import type { Database } from '../client';
import type { SemesterRow } from '../types';
import { nowIso } from '../../utils/dates';
import { generateId } from '../../utils/ids';
import { getSettings, updateSettings } from './settings';

export type CreateSemesterInput = {
  name: string;
  startDate?: string | null;
  endDate?: string | null;
};

export async function getSemesters(db: Database): Promise<SemesterRow[]> {
  return db.getAllAsync<SemesterRow>(
    'SELECT * FROM semesters ORDER BY created_at ASC',
  );
}

export async function getSemester(db: Database, id: string): Promise<SemesterRow | null> {
  return db.getFirstAsync<SemesterRow>('SELECT * FROM semesters WHERE id = ?', id);
}

/**
 * Create a semester and, when requested, make it the active one.
 * Returns the new semester id.
 */
export async function createSemester(
  db: Database,
  input: CreateSemesterInput,
  makeActive = false,
): Promise<string> {
  const id = generateId();
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO semesters (id, name, start_date, end_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    input.name.trim(),
    input.startDate ?? null,
    input.endDate ?? null,
    now,
    now,
  );
  if (makeActive) {
    await updateSettings(db, { active_semester_id: id });
  }
  return id;
}

export async function updateSemester(
  db: Database,
  id: string,
  input: { name: string; startDate?: string | null; endDate?: string | null },
): Promise<void> {
  await db.runAsync(
    `UPDATE semesters SET name = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?`,
    input.name.trim(),
    input.startDate ?? null,
    input.endDate ?? null,
    nowIso(),
    id,
  );
}

/** Hard-delete a semester; cascades via FK (see DATA_SCHEMA.md §15). */
export async function deleteSemester(db: Database, id: string): Promise<void> {
  const settings = await getSettings(db);
  if (settings.active_semester_id === id) {
    await updateSettings(db, { active_semester_id: null });
  }
  await db.runAsync('DELETE FROM semesters WHERE id = ?', id);
}
