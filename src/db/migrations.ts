/**
 * Versioned SQLite migrations (DATA_SCHEMA.md §12).
 * Each migration is a pure list of SQL statements so the same runner can be
 * exercised against a real SQLite engine in unit tests (node:sqlite).
 */

export type Migration = {
  version: number;
  statements: string[];
};

export const DEFAULT_GRADE_BANDS: ReadonlyArray<{
  label: string;
  min_score: number;
  grade_point: number;
}> = [
  { label: 'A', min_score: 80, grade_point: 4.0 },
  { label: 'AB', min_score: 75, grade_point: 3.5 },
  { label: 'B', min_score: 70, grade_point: 3.0 },
  { label: 'BC', min_score: 65, grade_point: 2.5 },
  { label: 'C', min_score: 60, grade_point: 2.0 },
  { label: 'D', min_score: 50, grade_point: 1.0 },
  { label: 'E', min_score: 0, grade_point: 0.0 },
];

const v1: Migration = {
  version: 1,
  statements: [
    // 1. semesters
    `CREATE TABLE semesters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );`,
    `CREATE INDEX idx_semesters_name ON semesters(name);`,

    // 2. app_settings (references semesters; created after semesters)
    `CREATE TABLE app_settings (
      id TEXT PRIMARY KEY CHECK (id = 'main'),
      display_name TEXT,
      theme_mode TEXT NOT NULL DEFAULT 'system'
        CHECK (theme_mode IN ('system', 'light', 'dark')),
      active_semester_id TEXT,
      previous_gpa REAL
        CHECK (previous_gpa IS NULL OR (previous_gpa >= 0 AND previous_gpa <= 4)),
      previous_sks INTEGER
        CHECK (previous_sks IS NULL OR previous_sks >= 0),
      focus_minutes INTEGER NOT NULL DEFAULT 25 CHECK (focus_minutes > 0),
      short_break_minutes INTEGER NOT NULL DEFAULT 5 CHECK (short_break_minutes > 0),
      long_break_minutes INTEGER NOT NULL DEFAULT 15 CHECK (long_break_minutes > 0),
      long_break_interval INTEGER NOT NULL DEFAULT 4 CHECK (long_break_interval > 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (active_semester_id) REFERENCES semesters(id) ON DELETE SET NULL
    );`,

    // 3. courses
    `CREATE TABLE courses (
      id TEXT PRIMARY KEY,
      semester_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT,
      sks INTEGER NOT NULL CHECK (sks > 0),
      lecturer TEXT,
      default_room TEXT,
      color_key TEXT NOT NULL DEFAULT 'blue',
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE
    );`,
    `CREATE INDEX idx_courses_semester ON courses(semester_id);`,
    `CREATE INDEX idx_courses_name ON courses(name);`,

    // 4. grade_components
    `CREATE TABLE grade_components (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      name TEXT NOT NULL,
      weight_percent REAL NOT NULL
        CHECK (weight_percent >= 0 AND weight_percent <= 100),
      score REAL
        CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );`,
    `CREATE INDEX idx_grade_components_course
      ON grade_components(course_id, sort_order);`,

    // 5. course_grade_bands
    `CREATE TABLE course_grade_bands (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      label TEXT NOT NULL,
      min_score REAL NOT NULL CHECK (min_score >= 0 AND min_score <= 100),
      grade_point REAL NOT NULL CHECK (grade_point >= 0 AND grade_point <= 4),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
      UNIQUE(course_id, label)
    );`,
    `CREATE INDEX idx_grade_bands_course
      ON course_grade_bands(course_id, min_score DESC);`,

    // 6. schedule_entries
    `CREATE TABLE schedule_entries (
      id TEXT PRIMARY KEY,
      semester_id TEXT NOT NULL,
      course_id TEXT,
      title TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('class', 'study')),
      weekday INTEGER NOT NULL CHECK (weekday >= 0 AND weekday <= 6),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      location TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
    );`,
    `CREATE INDEX idx_schedule_semester_weekday_time
      ON schedule_entries(semester_id, weekday, start_time);`,
    `CREATE INDEX idx_schedule_course ON schedule_entries(course_id);`,

    // 7. tasks
    `CREATE TABLE tasks (
      id TEXT PRIMARY KEY,
      semester_id TEXT NOT NULL,
      course_id TEXT,
      title TEXT NOT NULL,
      notes TEXT,
      due_at TEXT,
      priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high')),
      status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'done')),
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
    );`,
    `CREATE INDEX idx_tasks_semester_status_due
      ON tasks(semester_id, status, due_at);`,
    `CREATE INDEX idx_tasks_course ON tasks(course_id);`,

    // 8. habits
    `CREATE TABLE habits (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      measurement_type TEXT NOT NULL
        CHECK (measurement_type IN ('check', 'minutes', 'count')),
      target_value REAL NOT NULL DEFAULT 1 CHECK (target_value > 0),
      target_frequency TEXT NOT NULL DEFAULT 'daily'
        CHECK (target_frequency IN ('daily', 'weekly')),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );`,
    `CREATE INDEX idx_habits_active_sort ON habits(is_active, sort_order);`,

    // 9. habit_logs
    `CREATE TABLE habit_logs (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      log_date TEXT NOT NULL,
      value REAL NOT NULL DEFAULT 0 CHECK (value >= 0),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
      UNIQUE(habit_id, log_date)
    );`,
    `CREATE INDEX idx_habit_logs_date ON habit_logs(log_date);`,
    `CREATE INDEX idx_habit_logs_habit_date ON habit_logs(habit_id, log_date);`,

    // 10. focus_sessions
    `CREATE TABLE focus_sessions (
      id TEXT PRIMARY KEY,
      semester_id TEXT NOT NULL,
      course_id TEXT,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      planned_minutes INTEGER NOT NULL CHECK (planned_minutes > 0),
      actual_minutes REAL NOT NULL CHECK (actual_minutes >= 0),
      completed INTEGER NOT NULL DEFAULT 1 CHECK (completed IN (0, 1)),
      created_at TEXT NOT NULL,
      FOREIGN KEY (semester_id) REFERENCES semesters(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
    );`,
    `CREATE INDEX idx_focus_sessions_semester_started
      ON focus_sessions(semester_id, started_at);`,
    `CREATE INDEX idx_focus_sessions_course ON focus_sessions(course_id);`,

    // 12. seed singleton settings row
    `INSERT OR IGNORE INTO app_settings
      (id, theme_mode, focus_minutes, short_break_minutes, long_break_minutes,
       long_break_interval, created_at, updated_at)
      VALUES ('main', 'system', 25, 5, 15, 4,
              strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
              strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));`,

    // 13. user_version is set by the runner, not here.
  ],
};

export const MIGRATIONS: Migration[] = [v1];

export const LATEST_SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

/** Migrations needed to go from currentVersion up to latest. */
export function migrationsAbove(currentVersion: number): Migration[] {
  return MIGRATIONS.filter((m) => m.version > currentVersion);
}

/** Generic runner usable with expo-sqlite and node:sqlite. */
export function applyMigrations(
  exec: (sql: string) => void,
  currentVersion: number,
): number {
  let version = currentVersion;
  for (const migration of migrationsAbove(version)) {
    for (const statement of migration.statements) {
      exec(statement);
    }
    version = migration.version;
    exec(`PRAGMA user_version = ${version};`);
  }
  return version;
}
