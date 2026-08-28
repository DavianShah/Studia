# TASKS.md — Implementation Plan

Legend:
- P0 = required MVP
- P1 = useful after MVP
- P2 = optional

Coding agents should complete tasks roughly in order.

## Phase 0 — Bootstrap

### T001 — Create Expo project [P0]

Implement:
- Expo SDK 57 compatible TypeScript project
- Expo Router
- strict TypeScript
- Android/iOS targets

Acceptance:
- app launches to a placeholder route on Android
- project type-checks
- no backend/env configuration required

### T002 — Establish folder structure [P0]

Create the architecture from ARCHITECTURE.md.

Acceptance:
- route files are separated from feature/domain/db modules
- no business logic duplicated in routes

### T003 — Implement theme tokens [P0]

Implement semantic light/dark tokens from DESIGN.md.

Acceptance:
- System/Light/Dark can resolve correctly
- screens never require raw hardcoded palette values

## Phase 1 — SQLite Foundation

### T010 — Database client and provider [P0]

Implement:
- SQLite open/init
- foreign keys
- WAL
- provider/hook access

Acceptance:
- DB opens on app boot
- restart does not recreate/wipe data

### T011 — Migration v1 [P0]

Create all P0 tables/indexes from DATA_SCHEMA.md.

Acceptance:
- fresh install reaches user_version 1
- running migration twice is safe
- FK behavior matches schema

### T012 — Typed query modules [P0]

Create basic CRUD query modules per domain.

Acceptance:
- screens do not contain raw SQL
- user values use bound parameters

### T013 — Seed singleton settings [P0]

Acceptance:
- exactly one `app_settings` row with id `main`
- defaults match schema

## Phase 2 — Onboarding / Semester

### T020 — Onboarding screen [P0]

Fields:
- display name optional
- semester name required
- previous GPA optional
- previous SKS optional
- theme

Acceptance:
- validates GPA 0–4
- validates previous SKS >= 0
- creates semester + sets active semester
- next launch skips onboarding

### T021 — Semester selection/change [P0]

Acceptance:
- user can create another semester
- user can switch active semester
- Courses/Home reflect active semester

## Phase 3 — Grade Domain

### T030 — Pure grade calculation functions [P0]

Implement all functions specified in AGENTS.md.

Acceptance:
- no NaN/Infinity outputs
- null-score behavior correct
- weight total/current performance/estimate correct

### T031 — Grade calculation unit tests [P0]

Must include:
- no scores
- one score
- incomplete total weight
- 100% total weight
- 0 score
- 100 score
- course-specific grade scale
- weighted IPS
- cumulative IPK

### T032 — Default course grade bands [P0]

Acceptance:
- new course gets the 7 starter bands
- bands are persisted rows
- editing one course does not affect another

## Phase 4 — Courses

### T040 — Courses list [P0]

Acceptance:
- active semester only
- empty state from CONTENT.md
- course row shows name, SKS, grade estimate if available

### T041 — Add course [P0]

Acceptance:
- required: name + SKS
- optional metadata saves correctly
- default grade bands inserted transactionally

### T042 — Edit/delete course [P0]

Acceptance:
- edits persist after restart
- delete shows destructive confirmation
- cascade/set-null behavior matches schema

### T043 — Course detail [P0]

Show:
- metadata
- grade summary
- grade component list
- schedule related to course
- open tasks related to course

Acceptance:
- updates after child edits
- handles empty grades cleanly

### T044 — Grade component CRUD [P0]

Acceptance:
- name required
- weight 0–100
- score nullable or 0–100
- total weight warning shown
- editing score immediately updates course estimate

### T045 — Grade scale editor [P0]

Acceptance:
- min score 0–100
- grade point 0–4
- lowest band covers 0
- resolve logic uses saved course bands

## Phase 5 — Planner

### T050 — Planner segmented screen [P0]

Implement:
- Jadwal
- Tugas

Acceptance:
- selection state is obvious in both themes
- segment state does not require a network/data reload

### T051 — Weekly schedule CRUD [P0]

Support:
- class
- study

Acceptance:
- automatically scoped to active semester
- weekday + start/end
- optional same-semester course link
- end > start
- entries sorted by day/time
- data persists

### T052 — Schedule conflict warning [P0]

Acceptance:
- overlapping same-weekday entries generate warning
- user can still save
- non-overlap does not warn

### T053 — Task CRUD [P0]

Acceptance:
- automatically scoped to active semester
- optional same-semester course
- optional deadline
- priority
- status
- complete/reopen works
- overdue state calculated correctly

### T054 — Task filters and sort [P0]

Acceptance:
- All / Today / Upcoming / Done
- unfinished due tasks sorted by date then priority
- undated tasks still visible

## Phase 6 — Habits

### T060 — Habit CRUD [P0]

Support:
- check
- minutes
- count
- daily/weekly

Acceptance:
- validation matches schema
- inactive/deleted habit behavior is clear

### T061 — Habit daily logging [P0]

Acceptance:
- one log row per habit/date
- updating today's value is idempotent/upserted
- check habit toggles between 0 and 1

### T062 — Habit calculations [P0]

Implement:
- target completion
- 7-day progress
- daily-check streak

Acceptance:
- streak crosses week boundaries correctly
- local date is used

### T063 — Habit 7-day graph [P0]

Use React Native Views only.

Acceptance:
- exactly 7 day positions
- supports all-zero state
- readable in light/dark
- no chart dependency

## Phase 7 — Focus Timer

### T070 — Pomodoro state machine [P0]

Acceptance:
- idle/running/paused/completed
- focus/short/long break
- long break cadence setting

### T071 — Timestamp-based countdown [P0]

Acceptance:
- timer remains accurate after app background/foreground
- no negative display
- interval is only for re-rendering

### T072 — Focus session persistence [P0]

Acceptance:
- completed focus session saves actual minutes
- saved with active semester id
- optional same-semester course link
- Home weekly study total updates for active semester

### T073 — Pomodoro settings [P0]

Acceptance:
- positive duration validation
- settings persist after restart

## Phase 8 — Home Dashboard

### T080 — Dashboard data aggregator [P0]

Fetch/compute:
- active semester
- IPS estimate
- IPK estimate
- included SKS
- next class today
- nearest open task
- focus minutes last 7 days
- habit progress last 7 days

Acceptance:
- one coherent loading state
- no SQL in HomeScreen JSX

### T081 — Home UI [P0]

Acceptance:
- matches DESIGN.md hierarchy
- empty states do not leave broken cards
- quick actions work

### T082 — Study 7-day graph [P0]

Acceptance:
- based on completed focus sessions
- 7 local calendar days
- weekly total shown separately

## Phase 9 — Settings / Theme / Polish

### T090 — Settings screen [P0]

Acceptance:
- academic baseline editable
- active semester accessible
- theme selectable
- Pomodoro durations editable

### T091 — Light/dark/system QA pass [P0]

Acceptance:
- all main screens checked
- no unreadable border/text/input states
- status bar style responds correctly

### T092 — Reset all data [P0]

Acceptance:
- destructive confirmation
- clears all app data intentionally
- returns to onboarding
- database schema itself remains valid

### T093 — Empty/error states pass [P0]

Acceptance:
- all primary lists have empty state
- form save failure does not discard typed values

### T094 — Keyboard/safe-area pass [P0]

Acceptance:
- bottom fields/buttons not trapped under keyboard
- no content under notches/home indicators

## Phase 10 — Test / Demo Readiness

### T100 — Android end-to-end manual run [P0]

Run full scenario from TESTING.md.

### T101 — iOS end-to-end manual run [P0]

Run full scenario on iOS Simulator/iPhone/Expo Go when available.

If unavailable, record limitation explicitly instead of claiming success.

### T102 — Persistence restart test [P0]

Acceptance:
- create data across every domain
- force close/restart
- all saved records remain

### T103 — Orientation demo seed option [P0]

Implement a development-only/demo seed function, not automatically enabled in production.

Acceptance:
- creates realistic courses/tasks/habits quickly
- no fake data appears for normal first-time users
- easy to reset before presentation

## Phase 11 — P1 Useful Extensions

### T110 — Export JSON backup [P1]

Acceptance:
- versioned JSON
- native share sheet
- includes all user tables

### T111 — Import JSON backup [P1]

Acceptance:
- validates before mutation
- previews record counts
- confirmation required
- transactionally replaces data

### T112 — Task local notifications [P1]

Acceptance:
- opt-in
- denial does not break task save
- edit/delete updates scheduled notification

### T113 — Study block reminders [P1]

Same permission principles as tasks.

## Phase 12 — P2 Optional

### T120 — Attendance tracker [P2]

Only after P0/P1 stability.

### T121 — Home screen widget [P2]

Possible future experiment, not needed for orientation delivery.

## Final Release Gate

Do not call the project ready until all are true:

- T001–T103 P0 complete
- no known data-loss bug
- no crash in core flows
- grade calculations pass unit tests
- SQLite persistence verified
- dark/light verified
- Android verified
- iOS verified when accessible, otherwise limitation stated
- README setup commands still work
- no backend/network requirement introduced
