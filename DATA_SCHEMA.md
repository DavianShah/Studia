# DATA_SCHEMA.md — SQLite Schema

Database: `campus_companion.db`
Initial schema version: 1

## 1. Conventions

- IDs: TEXT UUID-like values
- timestamps: ISO-8601 UTC TEXT
- local date: `YYYY-MM-DD`
- local time: `HH:mm`
- weekday: INTEGER 0–6
- booleans: INTEGER 0/1
- decimal values: REAL

Always enable:

```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
```

## 2. `app_settings`

Singleton row.

```sql
CREATE TABLE app_settings (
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
);
```

Note: because `app_settings` references `semesters`, create the tables in migration order that permits the FK, or create settings after semesters.

## 3. `semesters`

```sql
CREATE TABLE semesters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_semesters_name ON semesters(name);
```

Examples:
- Semester 1
- Semester 3
- Ganjil 2026/2027

## 4. `courses`

```sql
CREATE TABLE courses (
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
);

CREATE INDEX idx_courses_semester ON courses(semester_id);
CREATE INDEX idx_courses_name ON courses(name);
```

## 5. `grade_components`

One row = one weighted assessment component.

```sql
CREATE TABLE grade_components (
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
);

CREATE INDEX idx_grade_components_course
  ON grade_components(course_id, sort_order);
```

Examples:
- UTS 35%
- UAS 35%
- Tugas 10%
- Kuis 15%
- Keaktifan 5%

For multiple quizzes, create separate rows such as `Kuis 1`, `Kuis 2`, etc.

## 6. `course_grade_bands`

Course-specific letter-grade mapping.

```sql
CREATE TABLE course_grade_bands (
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
);

CREATE INDEX idx_grade_bands_course
  ON course_grade_bands(course_id, min_score DESC);
```

Default rows copied when course is created:

| label | min_score | grade_point |
|---|---:|---:|
| A | 80 | 4.0 |
| AB | 75 | 3.5 |
| B | 70 | 3.0 |
| BC | 65 | 2.5 |
| C | 60 | 2.0 |
| D | 50 | 1.0 |
| E | 0 | 0.0 |

These defaults are editable per course.

## 7. `schedule_entries`

Weekly recurring class or study event.

```sql
CREATE TABLE schedule_entries (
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
);

CREATE INDEX idx_schedule_semester_weekday_time
  ON schedule_entries(semester_id, weekday, start_time);
CREATE INDEX idx_schedule_course
  ON schedule_entries(course_id);
```

Application validation must enforce `end_time > start_time`.
SQLite CHECK is not used here because lexical `HH:mm` validation is handled in app code.

## 8. `tasks`

```sql
CREATE TABLE tasks (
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
);

CREATE INDEX idx_tasks_semester_status_due
  ON tasks(semester_id, status, due_at);
CREATE INDEX idx_tasks_course
  ON tasks(course_id);
```

Behavior:
- setting status to `done` sets `completed_at`
- reopening clears `completed_at`

## 9. `habits`

```sql
CREATE TABLE habits (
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
);

CREATE INDEX idx_habits_active_sort
  ON habits(is_active, sort_order);
```

## 10. `habit_logs`

One row per habit per local date.

```sql
CREATE TABLE habit_logs (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 0 CHECK (value >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
  UNIQUE(habit_id, log_date)
);

CREATE INDEX idx_habit_logs_date
  ON habit_logs(log_date);
CREATE INDEX idx_habit_logs_habit_date
  ON habit_logs(habit_id, log_date);
```

For `check` habits:
- 0 = not done
- 1 = done

## 11. `focus_sessions`

Persist completed focus sessions.

```sql
CREATE TABLE focus_sessions (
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
);

CREATE INDEX idx_focus_sessions_semester_started
  ON focus_sessions(semester_id, started_at);
CREATE INDEX idx_focus_sessions_course
  ON focus_sessions(course_id);
```

MVP only inserts completed sessions.
`completed` remains available for future import/history compatibility.

## 12. Migration Order

Recommended migration v1 order:

1. semesters
2. app_settings
3. courses
4. grade_components
5. course_grade_bands
6. schedule_entries
7. tasks
8. habits
9. habit_logs
10. focus_sessions
11. indexes
12. insert `app_settings` singleton if absent
13. `PRAGMA user_version = 1`

## 13. Default Grade Bands Transaction

When a course is created:

```text
BEGIN
  INSERT course
  INSERT A
  INSERT AB
  INSERT B
  INSERT BC
  INSERT C
  INSERT D
  INSERT E
COMMIT
```

Do not keep grade bands only in TypeScript memory because they must be editable and persist per course.

## 14. Important Queries

### Courses in active semester

```sql
SELECT *
FROM courses
WHERE semester_id = ?
ORDER BY name COLLATE NOCASE;
```

### Grade components

```sql
SELECT *
FROM grade_components
WHERE course_id = ?
ORDER BY sort_order, created_at;
```

### Grade bands

```sql
SELECT *
FROM course_grade_bands
WHERE course_id = ?
ORDER BY min_score DESC;
```

### Today's weekly schedule

```sql
SELECT *
FROM schedule_entries
WHERE semester_id = ? AND weekday = ?
ORDER BY start_time;
```

### Upcoming open tasks

```sql
SELECT *
FROM tasks
WHERE semester_id = ? AND status = 'open'
ORDER BY
  CASE WHEN due_at IS NULL THEN 1 ELSE 0 END,
  due_at ASC,
  CASE priority
    WHEN 'high' THEN 0
    WHEN 'medium' THEN 1
    ELSE 2
  END;
```

### Last 7 days focus sessions

Filter by `semester_id = ?` and query by UTC start/end window generated from local date boundaries.
Do not use `LIKE 'YYYY-MM-DD%'` on UTC timestamps.

### Habit logs range

```sql
SELECT *
FROM habit_logs
WHERE log_date BETWEEN ? AND ?
ORDER BY log_date;
```

## 15. Delete Semantics

Deleting semester:
- cascades courses
- cascades schedule entries, tasks, and focus sessions in that semester
- course grade components/bands cascade through course deletion

Recommended product behavior:
- do not expose hard-delete semester casually
- show destructive confirmation and explain scope

Deleting course:
- grade components cascade
- grade bands cascade
- linked schedule/task/focus rows remain in their semester and `course_id` becomes null

Deleting habit:
- logs cascade

## 16. Data Validation Beyond SQLite

Application layer must validate:
- task/schedule/focus course link, when present, belongs to the same semester_id
- trimmed non-empty titles/names
- `HH:mm` shape
- end time after start time
- grade bands are sensible and descending
- one band covers 0
- no NaN/infinite numeric values
- previous GPA and SKS pairing
- imported backup schema

## 17. Backup Schema Version

Database `user_version` and backup `schemaVersion` are related but not identical.

Start both at 1, but treat backup version as a public import contract.
Future migrations may require transforming imported data.

## 18. Example Academic Data

Example course:

```json
{
  "name": "Algoritma & Pemrograman",
  "sks": 3,
  "components": [
    {"name":"UTS","weightPercent":35,"score":72},
    {"name":"UAS","weightPercent":35,"score":null},
    {"name":"Tugas","weightPercent":20,"score":88},
    {"name":"Kuis","weightPercent":10,"score":80}
  ]
}
```

The schema must support a completely different course without migration or code changes.
