import type { Database } from '../client';
import type { AppSettingsRow } from '../types';
import { nowIso } from '../../utils/dates';
import type { ThemeMode } from '../../types/common';

export const DEFAULT_SETTINGS = {
  theme_mode: 'system' as ThemeMode,
  focus_minutes: 25,
  short_break_minutes: 5,
  long_break_minutes: 15,
  long_break_interval: 4,
};

export async function getSettings(db: Database): Promise<AppSettingsRow> {
  const row = await db.getFirstAsync<AppSettingsRow>(
    'SELECT * FROM app_settings WHERE id = ?',
    'main',
  );
  if (!row) {
    throw new Error('app_settings singleton missing');
  }
  return row;
}

export type UpdateSettingsInput = {
  display_name?: string | null;
  theme_mode?: ThemeMode;
  active_semester_id?: string | null;
  previous_gpa?: number | null;
  previous_sks?: number | null;
  focus_minutes?: number;
  short_break_minutes?: number;
  long_break_minutes?: number;
  long_break_interval?: number;
};

export async function updateSettings(
  db: Database,
  input: UpdateSettingsInput,
): Promise<void> {
  const current = await getSettings(db);
  const merged = { ...current, ...input, updated_at: nowIso() };
  await db.runAsync(
    `UPDATE app_settings SET
       display_name = ?, theme_mode = ?, active_semester_id = ?,
       previous_gpa = ?, previous_sks = ?,
       focus_minutes = ?, short_break_minutes = ?, long_break_minutes = ?,
       long_break_interval = ?, updated_at = ?
     WHERE id = 'main'`,
    merged.display_name,
    merged.theme_mode,
    merged.active_semester_id,
    merged.previous_gpa,
    merged.previous_sks,
    merged.focus_minutes,
    merged.short_break_minutes,
    merged.long_break_minutes,
    merged.long_break_interval,
    merged.updated_at,
  );
}
