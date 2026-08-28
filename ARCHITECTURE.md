# ARCHITECTURE.md — Technical Architecture

## 1. Stack

Use:
- Expo SDK 57 compatible setup
- React Native
- TypeScript (`strict: true`)
- Expo Router
- expo-sqlite

Current Expo docs support a single React Native/Expo codebase across Android and iOS, and `expo-sqlite` persists an on-device SQLite database across app restarts.

Official references:
- https://docs.expo.dev/tutorial/introduction/
- https://docs.expo.dev/router/introduction/
- https://docs.expo.dev/versions/latest/sdk/sqlite/

## 2. Architecture Goal

Use a small local application architecture:

```text
UI routes/screens
      ↓
feature hooks / use-cases
      ↓
domain calculations + validation
      ↓
SQLite query modules
      ↓
expo-sqlite
```

Do not add a server layer.
Do not add an ORM for MVP.

## 3. Proposed Folder Structure

```text
src/
  app/
    _layout.tsx
    onboarding.tsx

    (tabs)/
      _layout.tsx
      index.tsx              # Home
      planner.tsx
      courses.tsx
      habits.tsx
      focus.tsx

    settings/
      index.tsx

    semesters/
      new.tsx
      select.tsx

    courses/
      new.tsx
      [courseId]/
        index.tsx
        edit.tsx
        grades.tsx
        grade-scale.tsx
        grade-component-new.tsx
        grade-component-[componentId].tsx

    planner/
      schedule-new.tsx
      schedule-[entryId].tsx
      task-new.tsx
      task-[taskId].tsx

    habits/
      new.tsx
      [habitId].tsx

  components/
    layout/
      Screen.tsx
      Section.tsx
      Divider.tsx
    ui/
      AppButton.tsx
      AppTextInput.tsx
      SegmentedControl.tsx
      EmptyState.tsx
      StatRow.tsx
      CourseDot.tsx
      ConfirmDialog.tsx
    charts/
      SevenDayBars.tsx
    forms/
      NumberField.tsx
      TimeField.tsx

  db/
    client.ts
    migrations.ts
    seed.ts
    types.ts
    queries/
      settings.ts
      semesters.ts
      courses.ts
      grades.ts
      schedule.ts
      tasks.ts
      habits.ts
      focus.ts
      dashboard.ts

  domain/
    grades/
      calculations.ts
      validation.ts
      types.ts
    habits/
      calculations.ts
    planner/
      dates.ts
    focus/
      timer.ts

  features/
    home/
      HomeScreen.tsx
      useHomeData.ts
    planner/
      PlannerScreen.tsx
      usePlannerData.ts
    courses/
      CoursesScreen.tsx
      CourseDetailScreen.tsx
    habits/
      HabitsScreen.tsx
    focus/
      FocusScreen.tsx

  theme/
    colors.ts
    tokens.ts
    ThemeProvider.tsx
    useTheme.ts

  utils/
    ids.ts
    dates.ts
    numbers.ts
    devLog.ts

  types/
    common.ts
```

Adjust exact route filenames to Expo Router conventions if needed, but preserve responsibility boundaries.

## 4. Root App Lifecycle

`src/app/_layout.tsx` responsibilities:

1. initialize SQLite provider/database
2. run migrations
3. load app settings
4. apply theme
5. decide onboarding vs main route
6. render router stack

App must not render database-dependent screens before migration completes.

Possible initialization states:
- booting
- ready
- failed

On migration failure:
- show a simple recoverable error screen
- do not silently wipe data

## 5. Database Initialization

Use one database, e.g. `campus_companion.db`.

On startup:
- open database
- `PRAGMA journal_mode = WAL;`
- `PRAGMA foreign_keys = ON;`
- read `PRAGMA user_version;`
- run ordered migrations inside transactions
- set new `user_version`

Never recreate all tables on every launch.

## 6. Query Layer

Query modules should expose small typed functions.

Example:

```ts
export async function getCoursesBySemester(
  db: SQLiteDatabase,
  semesterId: string,
): Promise<Course[]>;

export async function createCourse(
  db: SQLiteDatabase,
  input: CreateCourseInput,
): Promise<string>;
```

Rules:
- route/screen components do not contain raw SQL
- raw SQL stays under `src/db/`
- queries return typed objects
- user input is passed as bound parameters

## 7. Transactions

Use transactions for multi-step mutations.

Examples:

Create course:
1. insert course
2. insert default grade bands
3. commit

Delete course:
- depend on foreign keys / cascade behavior defined in schema
- if destructive behavior affects tasks/sessions, show counts in confirmation UI where practical

Backup import:
- P1 only
- validate first
- replace data in one transaction

## 8. Domain Logic

Keep grade math independent from React Native and SQLite.

Example domain input:

```ts
type GradeComponent = {
  weightPercent: number;
  score: number | null;
};
```

Pure functions make it easy to test edge cases and prevent UI-specific math bugs.

## 9. Grade Calculation Model

### Weight total

```text
weightTotal = Σ weightPercent
```

### Recorded contribution

```text
recorded = Σ(score_i × weight_i / 100)
for score_i != null
```

### Current performance

```text
knownWeight = Σ weight_i for scored components
currentPerformance = Σ(score_i × weight_i) / knownWeight
```

Return null when `knownWeight == 0`.

### Estimated final score

First compute:

```text
configuredWeight = Σ all component weights
ungradedConfiguredWeight = Σ weight_i where score_i is null
```

Only when `configuredWeight == 100` and currentPerformance is available:

```text
estimatedFinal = recorded
  + currentPerformance × ungradedConfiguredWeight / 100
```

This assumes future configured assessments perform at the current normalized level.
It is an estimate, not an official grade.

If configured total weight is not 100, return no final projection and show the configuration warning. Never invent or normalize missing/excess weight.

### Letter / grade point

Sort grade bands descending by `min_score`.
Return the first band where `score >= min_score`.

### Semester GPA

Only include courses with:
- SKS > 0
- resolvable estimated grade point

```text
qualityPoints = Σ(sks × gradePoint)
IPS = qualityPoints / includedSks
```

Return included SKS so UI can label partial estimates.

### Cumulative GPA

```text
previousQualityPoints = previousGpa × previousSks
IPK = (previousQualityPoints + semesterQualityPoints)
      / (previousSks + includedSemesterSks)
```

## 10. Dashboard Query Strategy

Do not load each card using a separate waterfall of screen effects.

Create a dashboard query/use-case that fetches:
- active semester
- course grade inputs
- next schedule today
- nearest open task
- focus minutes for last 7 days in the active semester
- habit completion for last 7 days

Then compute presentation models in memory.

Dataset is small, so clarity matters more than micro-optimization.

## 11. Date / Time Model

There are three different kinds of time data. Do not mix them.

### Absolute timestamp
Use ISO UTC timestamp:
- task due_at
- focus started_at / ended_at
- created_at / updated_at

### Weekly recurring local schedule
Use:
- weekday integer 0–6
- `HH:mm` start/end

This avoids timezone bugs for a simple semester timetable.

### Local calendar date
Use `YYYY-MM-DD`:
- habit log date

Habit date is intentionally local because "today" belongs to the user's local day.

## 12. Planner Conflict Detection

When saving a weekly schedule entry:
- query entries on same weekday
- overlap if `newStart < existingEnd && newEnd > existingStart`

Conflict is a warning, not a hard block.
Student schedules may intentionally overlap due to alternate weeks or temporary study blocks.

## 13. Theme Architecture

`ThemeProvider` resolves:

```text
saved setting: system | light | dark
      ↓
if system -> useColorScheme()
      ↓
resolved theme: light | dark
      ↓
semantic tokens
```

Screens consume semantic tokens only.

## 14. Home Graph Architecture

Avoid a chart dependency.

`SevenDayBars` props:

```ts
type DayBar = {
  date: string;
  label: string;
  value: number;
};
```

Render seven flex bars with heights normalized against the maximum value.

Rules:
- if all values are zero, render baseline bars with empty-state caption
- cap visual height, not data
- show numeric weekly total separately

## 15. Habit Completion Model

For a habit on a date:

Check habit:
`completed = value >= 1`

Minutes/count:
`completed = value >= targetValue`

Weekly completion can be computed as:

```text
completed expected habit-days / expected habit-days
```

For weekly habits, compare summed weekly value to target.
For MVP, the dashboard can display a simpler percentage based on active habits and recorded targets.
Document the exact denominator in code tests.

## 16. Pomodoro State Machine

States:
- idle
- running
- paused
- completed

Runtime state:
- phase: focus | short_break | long_break
- startedAt
- targetEndAt
- pausedRemainingMs
- selectedCourseId
- completedFocusCountInCycle

Persist only completed sessions for analytics in MVP, tagged with the active semester.
Optional active-timer persistence across force-kill is not required for P0.

## 17. Notifications

P1 only.

If implemented:
- schedule local notification when user explicitly enables reminder
- store notification identifier on task/schedule row or a side table
- cancel/update notification when item is edited/deleted

Core data must remain usable if notification permission is denied.

## 18. Backup / Restore Architecture

P1 export envelope:

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-08-28T12:00:00.000Z",
  "app": "campus-companion",
  "data": {
    "settings": [],
    "semesters": [],
    "courses": [],
    "gradeComponents": [],
    "courseGradeBands": [],
    "scheduleEntries": [],
    "tasks": [],
    "habits": [],
    "habitLogs": [],
    "focusSessions": []
  }
}
```

Restore process:
1. parse JSON
2. validate top-level schemaVersion
3. validate record shapes/ranges
4. show preview counts
5. confirm
6. transactionally replace local data
7. refresh app state

## 19. ID Strategy

Use app-generated string IDs.

Recommended simple implementation:
- `crypto.randomUUID()` where available through Expo-compatible API
- otherwise a stable UUID helper

Do not depend on SQLite auto-increment IDs in navigation URLs.

## 20. Error Boundaries

At minimum:
- database boot failure screen
- per-form save error state
- safe fallback for calculation errors

Do not wrap every component in an error boundary.

## 21. Security / Privacy

The app holds ordinary personal academic tracking data locally.

Rules:
- no network transmission in MVP
- no logging full database rows in production
- parameterize SQL input
- backup exports are user-triggered only
- reset action requires confirmation

SQLCipher is not required for this orientation MVP.

## 22. Build / Distribution

Development:
- Expo Go where compatible
- local Android emulator / physical Android
- iOS simulator/physical iPhone when available

Preview distribution can use EAS Build later.

Do not block MVP completion on Play Store/App Store publishing.

## 23. Architecture Acceptance Criteria

- no raw SQL in route components
- no grade math in JSX
- all persistent features survive app restart
- migrations are versioned
- theme has no feature-screen raw color constants
- no network request required for core flow
- no backend environment variables required
