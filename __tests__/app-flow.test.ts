/**
 * End-to-end data-layer test: runs the REAL seed + query modules + dashboard
 * aggregation against an in-memory SQLite engine via a tiny adapter that
 * mimics the expo-sqlite surface used by src/db (execAsync/runAsync/
 * getFirstAsync/getAllAsync/withTransactionAsync). Verifies semester
 * isolation, dashboard numbers, habit/focus aggregation and the demo seed.
 */
import { DatabaseSync } from 'node:sqlite';
import { applyMigrations, LATEST_SCHEMA_VERSION } from '../src/db/migrations';
import { seedDemoData, resetAllData } from '../src/db/seed';
import { getHomeDashboard } from '../src/db/queries/dashboard';
import { getSettings, updateSettings } from '../src/db/queries/settings';
import { createSemester, getSemesters } from '../src/db/queries/semesters';
import { createCourse, getCoursesWithEstimates } from '../src/db/queries/courses';
import { createGradeComponent, getGradeComponents, getGradeBands } from '../src/db/queries/grades';
import { saveScheduleEntry } from '../src/db/queries/schedule';
import { createTask, filterTasks, getTasksBySemester, setTaskStatus } from '../src/db/queries/tasks';
import { createHabit, getHabits, upsertHabitLog } from '../src/db/queries/habits';
import { createFocusSession, getFocusMinutesForDate } from '../src/db/queries/focus';
import { toLocalDateString } from '../src/utils/dates';

type QueryParams = Array<string | number | null>;

/** Minimal expo-sqlite-compatible adapter over node:sqlite. */
function createAdapter() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');

  return {
    db,
    execAsync: async (sql: string) => {
      db.exec(sql);
    },
    runAsync: async (sql: string, ...params: QueryParams) => {
      db.prepare(sql).run(...params);
    },
    getFirstAsync: async <T>(sql: string, ...params: QueryParams): Promise<T | null> => {
      const stmt = db.prepare(sql);
      const row = params.length > 0 ? stmt.get(...params) : stmt.get();
      return (row as T) ?? null;
    },
    getAllAsync: async <T>(sql: string, ...params: QueryParams): Promise<T[]> => {
      const stmt = db.prepare(sql);
      const rows = params.length > 0 ? stmt.all(...params) : stmt.all();
      return rows as T[];
    },
    withTransactionAsync: async <T>(fn: () => Promise<T>): Promise<T> => {
      db.exec('BEGIN');
      try {
        const result = await fn();
        db.exec('COMMIT');
        return result;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

type AdapterDb = ReturnType<typeof createAdapter>;

async function initSchema(adapter: AdapterDb) {
  applyMigrations((sql) => adapter.db.exec(sql), 0);
  // mirror openDatabase(): set user_version (applyMigrations does this too)
  const v = adapter.db.prepare('PRAGMA user_version').get() as { user_version: number };
  expect(v.user_version).toBe(LATEST_SCHEMA_VERSION);
}

describe('app data layer end-to-end', () => {
  test('fresh DB → dashboard empty states (no crash)', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const dash = await getHomeDashboard(adapter);
    expect(dash.ips).toBeNull();
    expect(dash.ipk).toBeNull();
    expect(dash.hasEnoughGradeData).toBe(false);
    expect(dash.studyBars).toHaveLength(0); // no active semester yet
    expect(dash.habitBars).toHaveLength(0);
    expect(dash.nextTask).toBeNull();
    expect(dash.nextClassToday).toBeNull();
    adapter.db.close();
  });

  test('demo seed → correct academic estimates + persistence-ready rows', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    await seedDemoData(adapter);

    const settings = await getSettings(adapter);
    expect(settings.active_semester_id).toBeTruthy();
    expect(settings.previous_gpa).toBe(3.28);
    expect(settings.previous_sks).toBe(38);

    const courses = await getCoursesWithEstimates(adapter, settings.active_semester_id!);
    expect(courses).toHaveLength(3);

    const algo = courses.find((c) => c.name === 'Algoritma & Pemrograman')!;
    // recorded = 72*.35 + 88*.20 + 80*.10 = 50.8 ; perf = 50.8/.65 ≈ 78.15
    expect(algo.estimatedFinal).toBeCloseTo(78.15, 1);
    expect(algo.estimatedLabel).toBe('AB'); // A>=80, AB>=75
    expect(algo.estimatedGradePoint).toBeCloseTo(3.5, 5);

    const basisData = courses.find((c) => c.name === 'Basis Data')!;
    expect(basisData.estimatedLabel).toBe('A'); // custom A>=75
    expect(basisData.estimatedGradePoint).toBeCloseTo(4.0, 5);

    const kalkulus = courses.find((c) => c.name === 'Kalkulus')!;
    expect(kalkulus.estimatedFinal).toBeNull();
    expect(kalkulus.estimatedLabel).toBeNull();

    const dash = await getHomeDashboard(adapter);
    // IPS = (3*3.5 + 3*4.0)/6 = 3.75 ; IPK = (3.28*38 + 22.5)/(38+6) ≈ 3.344
    expect(dash.ips).toBeCloseTo(3.75, 2);
    expect(dash.ipk).toBeCloseTo(3.344, 2);
    expect(dash.includedSks).toBe(6);
    expect(dash.isPartial).toBe(true); // Kalkulus has no scores

    expect(dash.studyMinutesTotal).toBeGreaterThan(0);
    expect(dash.studyBars.some((b) => b.value > 0)).toBe(true);
    expect(dash.habitRatio).toBeGreaterThan(0);

    // tasks: one high-priority due tomorrow should surface as nextTask
    expect(dash.nextTask?.priority).toBe('high');

    adapter.db.close();
  });

  test('seed is idempotent (reseed replaces Semester 3)', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    await seedDemoData(adapter);
    await seedDemoData(adapter);
    const sems = await getSemesters(adapter);
    expect(sems).toHaveLength(1);
    expect(sems[0].name).toBe('Semester 3');
    adapter.db.close();
  });

  test('semester isolation: switching active semester hides other data', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    await seedDemoData(adapter);
    const s1 = (await getSettings(adapter)).active_semester_id!;

    const s2 = await createSemester(adapter, { name: 'Semester 4' }, true);
    expect(s2).not.toBe(s1);

    const courses2 = await getCoursesWithEstimates(adapter, s2);
    expect(courses2).toHaveLength(0);
    const tasks2 = await getTasksBySemester(adapter, s2);
    expect(tasks2).toHaveLength(0);

    // switch back
    await updateSettings(adapter, { active_semester_id: s1 });
    const courses1 = await getCoursesWithEstimates(adapter, s1);
    expect(courses1).toHaveLength(3);
    adapter.db.close();
  });

  test('task lifecycle: create → done → reopen persists status/completed_at', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const sem = await createSemester(adapter, { name: 'Semester 1' }, true);
    const course = await createCourse(adapter, { semesterId: sem, name: 'Alpro', sks: 3 });
    const taskId = await createTask(adapter, {
      semesterId: sem,
      courseId: course,
      title: 'Tugas 1',
      priority: 'medium',
    });
    await setTaskStatus(adapter, taskId, 'done');
    let tasks = await filterTasks(await getTasksBySemester(adapter, sem), 'all');
    expect(tasks.find((t) => t.id === taskId)?.status).toBe('done');
    expect(tasks.find((t) => t.id === taskId)?.completed_at).toBeTruthy();

    await setTaskStatus(adapter, taskId, 'open');
    tasks = await filterTasks(await getTasksBySemester(adapter, sem), 'all');
    expect(tasks.find((t) => t.id === taskId)?.status).toBe('open');
    expect(tasks.find((t) => t.id === taskId)?.completed_at).toBeNull();
    adapter.db.close();
  });

  test('grade component CRUD updates estimates live', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const sem = await createSemester(adapter, { name: 'Semester 1' }, true);
    const course = await createCourse(adapter, { semesterId: sem, name: 'Matematika', sks: 3 });
    const bands = await getGradeBands(adapter, course);
    expect(bands).toHaveLength(7); // default starter bands persisted as rows
    expect(bands[0].label).toBe('A');

    await createGradeComponent(adapter, { courseId: course, name: 'UTS', weightPercent: 50, score: 80 });
    await createGradeComponent(adapter, { courseId: course, name: 'UAS', weightPercent: 50, score: null });
    let comps = await getGradeComponents(adapter, course);
    expect(comps).toHaveLength(2);

    const [estimate] = await getCoursesWithEstimates(adapter, sem);
    expect(estimate.estimatedFinal).toBeCloseTo(80); // perf projects onto UAS

    adapter.db.close();
  });

  test('habit upsert: one row per date, values overwrite', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const habitId = await createHabit(adapter, {
      title: 'Review',
      measurementType: 'check',
      targetValue: 1,
      targetFrequency: 'daily',
      isActive: true,
    });
    await upsertHabitLog(adapter, habitId, 1);
    await upsertHabitLog(adapter, habitId, 0); // same date toggle
    const rows = adapter.db.prepare('SELECT * FROM habit_logs WHERE habit_id = ?').all(habitId);
    expect(rows).toHaveLength(1);
    expect((rows[0] as { value: number }).value).toBe(0);
    adapter.db.close();
  });

  test('focus session persistence + today stats', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const sem = await createSemester(adapter, { name: 'Semester 1' }, true);
    const start = new Date();
    start.setHours(9, 0, 0, 0);
    const end = new Date(start.getTime() + 25 * 60000);
    await createFocusSession(adapter, {
      semesterId: sem,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      plannedMinutes: 25,
      actualMinutes: 25,
    });
    const today = toLocalDateString();
    const stats = await getFocusMinutesForDate(adapter, sem, today);
    expect(stats.sessions).toBe(1);
    expect(stats.minutes).toBeCloseTo(25);
    adapter.db.close();
  });

  test('schedule conflict warning surfaces, save still succeeds', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    const sem = await createSemester(adapter, { name: 'Semester 1' }, true);
    await saveScheduleEntry(adapter, {
      kind: 'create',
      input: { semesterId: sem, title: 'Kelas A', type: 'class', weekday: 0, startTime: '08:00', endTime: '09:40' },
    });
    const second = await saveScheduleEntry(adapter, {
      kind: 'create',
      input: { semesterId: sem, title: 'Kelas B', type: 'class', weekday: 0, startTime: '09:00', endTime: '10:00' },
    });
    expect(second.conflicts).toHaveLength(1);
    adapter.db.close();
  });

  test('resetAllData clears everything and returns to onboarding state', async () => {
    const adapter = createAdapter();
    await initSchema(adapter);
    await seedDemoData(adapter);
    await resetAllData(adapter);
    const settings = await getSettings(adapter);
    expect(settings.active_semester_id).toBeNull();
    expect(settings.previous_gpa).toBeNull();
    expect((await getHabits(adapter)).length).toBe(0);
    const dash = await getHomeDashboard(adapter);
    expect(dash.semesterName).toBeNull();
    adapter.db.close();
  });
});
