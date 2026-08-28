import type { Database } from './client';
import { nowIso, toLocalDateString } from '../utils/dates';
import { generateId } from '../utils/ids';
import { getSettings, updateSettings } from './queries/settings';
import { createSemester } from './queries/semesters';
import { createCourse } from './queries/courses';
import { createGradeComponent, getGradeBands, replaceGradeBands } from './queries/grades';
import { saveScheduleEntry } from './queries/schedule';
import { createTask } from './queries/tasks';
import { createHabit, upsertHabitLog } from './queries/habits';
import { createFocusSession } from './queries/focus';

/**
 * Reset all user data while keeping the schema intact (T092).
 * Returns to onboarding by clearing the active semester.
 */
export async function resetAllData(db: Database): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM focus_sessions;');
    await db.execAsync('DELETE FROM habit_logs;');
    await db.execAsync('DELETE FROM habits;');
    await db.execAsync('DELETE FROM tasks;');
    await db.execAsync('DELETE FROM schedule_entries;');
    await db.execAsync('DELETE FROM course_grade_bands;');
    await db.execAsync('DELETE FROM grade_components;');
    await db.execAsync('DELETE FROM courses;');
    await db.execAsync('DELETE FROM semesters;');
    await db.execAsync('DELETE FROM app_settings;');
  });
  await db.runAsync(
    `INSERT INTO app_settings
       (id, theme_mode, focus_minutes, short_break_minutes, long_break_minutes,
        long_break_interval, created_at, updated_at)
     VALUES ('main', 'system', 25, 5, 15, 4, ?, ?)`,
    nowIso(),
    nowIso(),
  );
}

/**
 * Development-only demo seed (T103). Never runs automatically:
 * callers must gate on __DEV__ and explicit user action.
 * Idempotent: reseeding replaces the "Semester 3" demo semester.
 */
export async function seedDemoData(db: Database): Promise<void> {
  const existing = await db.getFirstAsync<{ id: string }>(
    "SELECT id FROM semesters WHERE name = 'Semester 3'",
  );
  if (existing) {
    await db.runAsync('DELETE FROM semesters WHERE id = ?', existing.id);
  }

  const settings = await getSettings(db);
  await updateSettings(db, {
    display_name: 'Demo',
    previous_gpa: 3.28,
    previous_sks: 38,
  });

  const semesterId = await createSemester(db, { name: 'Semester 3' }, true);

  // Course 1 — Algoritma & Pemrograman (UTS/UAS/Tugas/Kuis mix)
  const algoId = await createCourse(db, {
    semesterId,
    name: 'Algoritma & Pemrograman',
    code: 'IF-201',
    sks: 3,
    lecturer: 'Dr. Rina',
    defaultRoom: 'GKA 201',
    colorKey: 'blue',
  });
  await createGradeComponent(db, { courseId: algoId, name: 'UTS', weightPercent: 35, score: 72 });
  await createGradeComponent(db, { courseId: algoId, name: 'UAS', weightPercent: 35, score: null });
  await createGradeComponent(db, { courseId: algoId, name: 'Tugas', weightPercent: 20, score: 88 });
  await createGradeComponent(db, { courseId: algoId, name: 'Kuis', weightPercent: 10, score: 80 });

  // Course 2 — Basis Data (different component mix + custom bands)
  const basisDataId = await createCourse(db, {
    semesterId,
    name: 'Basis Data',
    code: 'IF-215',
    sks: 3,
    lecturer: 'Bpk. Yudi',
    defaultRoom: 'Lab Kom 2',
    colorKey: 'teal',
  });
  await createGradeComponent(db, { courseId: basisDataId, name: 'Kuis', weightPercent: 15, score: 85 });
  await createGradeComponent(db, { courseId: basisDataId, name: 'Praktikum', weightPercent: 25, score: 78 });
  await createGradeComponent(db, { courseId: basisDataId, name: 'UTS', weightPercent: 30, score: 70 });
  await createGradeComponent(db, { courseId: basisDataId, name: 'UAS', weightPercent: 30, score: null });
  // Custom threshold: A starts at 75 instead of 80 (edit existing rows, keep ids)
  const basisDataBands = await getGradeBands(db, basisDataId);
  await replaceGradeBands(
    db,
    basisDataId,
    basisDataBands.map((b, i) => ({
      id: b.id,
      label: b.label,
      minScore: b.label === 'A' ? 75 : b.min_score,
      gradePoint: b.grade_point,
      sortOrder: i,
    })),
  );

  // Course 3 — Kalkulus (partial data)
  const kalkulusId = await createCourse(db, {
    semesterId,
    name: 'Kalkulus',
    code: 'MAT-101',
    sks: 2,
    lecturer: 'Ibu Sari',
    colorKey: 'violet',
  });
  await createGradeComponent(db, { courseId: kalkulusId, name: 'UTS', weightPercent: 40, score: null });
  await createGradeComponent(db, { courseId: kalkulusId, name: 'UAS', weightPercent: 60, score: null });

  // Schedule
  await saveScheduleEntry(db, {
    kind: 'create',
    input: {
      semesterId,
      courseId: algoId,
      title: 'Algoritma & Pemrograman',
      type: 'class',
      weekday: 0, // Senin
      startTime: '08:00',
      endTime: '09:40',
      location: 'GKA 201',
    },
  });
  await saveScheduleEntry(db, {
    kind: 'create',
    input: {
      semesterId,
      courseId: basisDataId,
      title: 'Basis Data',
      type: 'class',
      weekday: 2, // Rabu
      startTime: '10:00',
      endTime: '11:40',
      location: 'Lab Kom 2',
    },
  });
  await saveScheduleEntry(db, {
    kind: 'create',
    input: {
      semesterId,
      courseId: kalkulusId,
      title: 'Belajar Kalkulus',
      type: 'study',
      weekday: 2,
      startTime: '13:00',
      endTime: '14:00',
      location: null,
    },
  });

  // Tasks
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(23, 59, 0, 0);
  const inFiveDays = new Date();
  inFiveDays.setDate(inFiveDays.getDate() + 5);

  const taskId = await createTask(db, {
    semesterId,
    courseId: algoId,
    title: 'Tugas 3 Struktur Data',
    notes: 'Buat program sorting dan laporan.',
    dueAt: tomorrow.toISOString(),
    priority: 'high',
  });
  void taskId;
  await createTask(db, {
    semesterId,
    courseId: basisDataId,
    title: 'Latihan ERD',
    dueAt: inFiveDays.toISOString(),
    priority: 'medium',
  });
  await createTask(db, {
    semesterId,
    courseId: null,
    title: 'Baca materi kelas Jumat',
    priority: 'low',
  });

  // Habits
  const reviewId = await createHabit(db, {
    title: 'Review materi',
    measurementType: 'check',
    targetValue: 1,
    targetFrequency: 'daily',
    isActive: true,
  });
  const focusHabitId = await createHabit(db, {
    title: 'Belajar fokus',
    measurementType: 'minutes',
    targetValue: 60,
    targetFrequency: 'daily',
    isActive: true,
  });
  const latihanId = await createHabit(db, {
    title: 'Latihan soal',
    measurementType: 'count',
    targetValue: 5,
    targetFrequency: 'weekly',
    isActive: true,
  });

  const today = toLocalDateString();
  const dayValues = [1, 1, 0, 1, 1, 1, 1]; // one missed day
  const focusValues = [35, 60, 45, 70, 40, 65, 50];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = toLocalDateString(d);
    await upsertHabitLog(db, reviewId, dayValues[6 - i], date);
    await upsertHabitLog(db, focusHabitId, focusValues[6 - i], date);
  }
  await upsertHabitLog(db, latihanId, 7, today);

  // Focus sessions: one per day for 7 days
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const start = new Date(d);
    start.setHours(14, 0, 0, 0);
    const minutes = 25 + ((6 - i) % 3) * 10; // 25–45 min variety
    const end = new Date(start.getTime() + minutes * 60000);
    await createFocusSession(db, {
      semesterId,
      courseId: i % 2 === 0 ? algoId : basisDataId,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      plannedMinutes: 25,
      actualMinutes: minutes,
    });
  }
}
