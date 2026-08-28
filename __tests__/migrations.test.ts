/**
 * SQLite migration + cascade integration tests (TESTING.md §8: DB001–DB005).
 * Runs the real migration SQL against an in-memory SQLite engine via
 * node:sqlite (Node 22+), no native Expo module needed.
 */
import { DatabaseSync } from 'node:sqlite';
import {
  applyMigrations,
  LATEST_SCHEMA_VERSION,
  migrationsAbove,
} from '../src/db/migrations';

function freshDb() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  applyMigrations((sql) => db.exec(sql), 0);
  return db;
}

const now = '2026-08-28T10:00:00.000Z';

function insertFixture(db: DatabaseSync) {
  db.prepare(`INSERT INTO semesters (id, name, created_at, updated_at) VALUES ('s1', 'Semester 3', ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO courses (id, semester_id, name, sks, color_key, created_at, updated_at) VALUES ('c1', 's1', 'Alpro', 3, 'blue', ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO grade_components (id, course_id, name, weight_percent, sort_order, created_at, updated_at) VALUES ('g1', 'c1', 'UTS', 35, 0, ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO course_grade_bands (id, course_id, label, min_score, grade_point, sort_order, created_at, updated_at) VALUES ('b1', 'c1', 'A', 80, 4, 0, ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO schedule_entries (id, semester_id, course_id, title, type, weekday, start_time, end_time, created_at, updated_at) VALUES ('sch1', 's1', 'c1', 'Kelas', 'class', 0, '08:00', '09:40', ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO tasks (id, semester_id, course_id, title, priority, created_at, updated_at) VALUES ('t1', 's1', 'c1', 'Tugas 1', 'high', ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO habits (id, title, measurement_type, created_at, updated_at) VALUES ('h1', 'Review', 'check', ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO habit_logs (id, habit_id, log_date, value, created_at, updated_at) VALUES ('l1', 'h1', '2026-08-28', 1, ?, ?)`).run(now, now);
  db.prepare(`INSERT INTO focus_sessions (id, semester_id, course_id, started_at, ended_at, planned_minutes, actual_minutes, created_at) VALUES ('f1', 's1', 'c1', ?, ?, 25, 25, ?)`).run(now, now, now);
}

describe('DB001 — fresh migration', () => {
  test('user_version = 1 and all tables exist', () => {
    const db = freshDb();
    const version = db.prepare('PRAGMA user_version').get() as { user_version: number };
    expect(version.user_version).toBe(LATEST_SCHEMA_VERSION);
    const tables = [
      'app_settings', 'semesters', 'courses', 'grade_components',
      'course_grade_bands', 'schedule_entries', 'tasks', 'habits',
      'habit_logs', 'focus_sessions',
    ];
    for (const table of tables) {
      const row = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(table);
      expect(row).toBeTruthy();
    }
    db.close();
  });

  test('settings singleton seeded exactly once', () => {
    const db = freshDb();
    const rows = db.prepare(`SELECT * FROM app_settings`).all() as Array<{ id: string }>;
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('main');
    db.close();
  });
});

describe('DB002 — re-run startup is safe', () => {
  test('applying migrations again (user_version=1) is a no-op', () => {
    const db = freshDb();
    const after = applyMigrations((sql) => db.exec(sql), 1);
    expect(after).toBe(1);
    const rows = db.prepare(`SELECT * FROM app_settings`).all() as unknown[];
    expect(rows).toHaveLength(1);
    db.close();
  });
});

describe('DB003 — cascade course grades', () => {
  test('delete course removes components + bands', () => {
    const db = freshDb();
    insertFixture(db);
    db.prepare('DELETE FROM courses WHERE id = ?').run('c1');
    expect(db.prepare('SELECT COUNT(*) n FROM grade_components').get()).toEqual({ n: 0 });
    expect(db.prepare('SELECT COUNT(*) n FROM course_grade_bands').get()).toEqual({ n: 0 });
    db.close();
  });
});

describe('DB004 — set-null task link', () => {
  test('delete course keeps task but nulls course_id', () => {
    const db = freshDb();
    insertFixture(db);
    db.prepare('DELETE FROM courses WHERE id = ?').run('c1');
    const task = db.prepare('SELECT course_id FROM tasks WHERE id = ?').get('t1') as { course_id: string | null };
    expect(task.course_id).toBeNull();
    db.close();
  });

  test('schedule + focus rows also set null', () => {
    const db = freshDb();
    insertFixture(db);
    db.prepare('DELETE FROM courses WHERE id = ?').run('c1');
    expect((db.prepare('SELECT course_id FROM schedule_entries WHERE id=?').get('sch1') as { course_id: string | null }).course_id).toBeNull();
    expect((db.prepare('SELECT course_id FROM focus_sessions WHERE id=?').get('f1') as { course_id: string | null }).course_id).toBeNull();
    db.close();
  });
});

describe('DB004B — semester cascade', () => {
  test('deleting semester removes courses, schedule, tasks, focus; settings FK set null', () => {
    const db = freshDb();
    insertFixture(db);
    db.prepare(`UPDATE app_settings SET active_semester_id = 's1' WHERE id='main'`).run();
    db.prepare('DELETE FROM semesters WHERE id = ?').run('s1');
    expect(db.prepare('SELECT COUNT(*) n FROM courses').get()).toEqual({ n: 0 });
    expect(db.prepare('SELECT COUNT(*) n FROM schedule_entries').get()).toEqual({ n: 0 });
    expect(db.prepare('SELECT COUNT(*) n FROM tasks').get()).toEqual({ n: 0 });
    expect(db.prepare('SELECT COUNT(*) n FROM focus_sessions').get()).toEqual({ n: 0 });
    expect((db.prepare('SELECT active_semester_id FROM app_settings WHERE id=?').get('main') as { active_semester_id: string | null }).active_semester_id).toBeNull();
    db.close();
  });
});

describe('DB005 — habit cascade', () => {
  test('deleting habit removes its logs', () => {
    const db = freshDb();
    insertFixture(db);
    db.prepare('DELETE FROM habits WHERE id = ?').run('h1');
    expect(db.prepare('SELECT COUNT(*) n FROM habit_logs').get()).toEqual({ n: 0 });
    db.close();
  });
});

describe('schema constraints', () => {
  test('out-of-range GPA rejected by CHECK', () => {
    const db = freshDb();
    expect(() =>
      db.prepare(`UPDATE app_settings SET previous_gpa = 4.5 WHERE id='main'`).run(),
    ).toThrow();
    db.close();
  });

  test('duplicate habit log date rejected by UNIQUE', () => {
    const db = freshDb();
    insertFixture(db);
    expect(() =>
      db.prepare(`INSERT INTO habit_logs (id, habit_id, log_date, value, created_at, updated_at) VALUES ('l2','h1','2026-08-28',1,?,?)`).run(now, now),
    ).toThrow();
    db.close();
  });
});
