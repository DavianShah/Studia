# TESTING.md — Test Strategy

## 1. Goal

Testing should catch the bugs most likely to ruin an orientation demo or student usage:
- wrong grade/GPA math
- lost local data
- broken edit/delete flow
- timer drift
- bad date filtering
- dark-mode unreadability
- Android/iOS layout differences

Do not build a huge enterprise test suite.

## 2. Test Layers

### A. Unit tests — required

Prioritize pure domain logic:
- grade calculations
- GPA calculations
- grade-band resolution
- schedule overlap detection
- habit completion/streak
- focus timer math

### B. Database integration tests — recommended

Test migrations and important CRUD behavior against a test SQLite DB where practical.

### C. Manual mobile smoke tests — required

Run on real/simulated mobile because keyboard, safe-area, timer backgrounding, and theme cannot be trusted from unit tests alone.

## 3. Grade Calculation Test Matrix

### G001 — No components
Input: `[]`
Expected:
- weight total = 0
- current performance = null
- estimated final = null

### G002 — One known component
Input:
- UTS 40%, score 80

Expected:
- recorded contribution = 32
- current performance = 80
- estimated final = 80 using the projection assumption

### G003 — Known + unknown
Input:
- UTS 40%, 70
- UAS 40%, null
- Tugas 20%, 90

Expected:
- known weight = 60
- recorded = 46
- current performance = 76.666...
- estimated final ≈ 76.666...

### G004 — Zero score is real data
Input:
- Kuis 10%, score 0

Expected:
- score is included
- it is not treated as null/missing

### G005 — Total configured weight 90%
Expected:
- UI warning
- calculation does not silently rewrite weights to total 100
- estimated final score = null until configured weight is exactly 100%

### G006 — Course-specific grade threshold
Course A:
- A >= 80

Course B:
- A >= 75

Score: 77
Expected:
- Course A resolves below A
- Course B resolves A

### G007 — IPS weighted by SKS
Courses:
- 3 SKS, A = 4.0
- 2 SKS, B = 3.0

Expected:
`(3*4 + 2*3) / 5 = 3.6`

### G008 — Partial IPS
One course has estimate, another has no scores.
Expected:
- only estimable course included
- returned includedSks reflects partial set
- UI labels estimate/partial

### G009 — Cumulative IPK
Previous:
- GPA 3.20
- 40 SKS

Current:
- quality points 54
- 16 SKS included

Expected:
`(3.20*40 + 54)/(40+16)`

### G010 — Invalid denominator
No previous SKS and no current included SKS.
Expected: null, not NaN.

## 4. Schedule Tests

### S001 — Valid schedule
08:00–09:40
Expected save success.

### S002 — Invalid order
10:00–09:00
Expected field validation error.

### S003 — Overlap
Existing 08:00–09:40
New 09:00–10:00
Expected conflict warning.

### S004 — Touching boundary
Existing 08:00–09:00
New 09:00–10:00
Expected no conflict.

### S005 — Different day
Same time but another weekday.
Expected no conflict.

## 5. Task Tests

### TSK001 — No deadline
Task appears in All and remains valid.

### TSK002 — Today
Due today appears in Today.

### TSK003 — Upcoming
Future task appears in Upcoming.

### TSK004 — Overdue
Past due, open task shows overdue state.

### TSK005 — Complete/reopen
Complete sets completed_at.
Reopen clears completed_at.

### TSK006 — Delete linked course
Task remains in the same semester but course_id becomes null.

### TSK007 — Switch semester
A task from Semester A must not appear in Semester B.

## 6. Habit Tests

### H001 — Check habit toggle
0 -> 1 -> 0 on same date.
Only one DB row for the date.

### H002 — Minutes target
Target 60, value 45 => incomplete.
Value 60 => complete.

### H003 — Count target
Target 10, value 12 => complete.

### H004 — Streak
Daily logs complete for 4 consecutive local dates.
Expected streak 4.

### H005 — Streak break
One missing/incomplete date breaks the streak.

### H006 — 7-day range
Exactly seven local date buckets, including zero-data days.

## 7. Focus Timer Tests

### F001 — Normal countdown math
25 minute target.
Remaining is derived from target timestamp.

### F002 — Background return
Start timer.
Background app for ~30 seconds.
Return.
Expected remaining time reflects wall-clock elapsed time, not only interval ticks.

### F003 — Pause
Pause stores remaining duration.
Wall-clock time while paused does not reduce remaining.

### F004 — Resume
Resume creates a new targetEndAt based on paused remaining.

### F005 — Completion
At/after target time:
- remaining = 0
- session can be finalized once
- duplicate completion does not create duplicate focus rows

### F006 — Finish early
Actual minutes calculated from elapsed focus duration.

## 8. SQLite Tests

### DB001 — Fresh migration
Expected user_version = 1 and all tables exist.

### DB002 — Re-run startup
No duplicate settings/default rows.

### DB003 — Cascade course grades
Delete course -> grade components/bands gone.

### DB004 — Set-null task link
Delete course -> linked task remains in its semester with null course_id.

### DB004B — Semester cascade
Delete semester -> its courses, schedule entries, tasks, and focus sessions are deleted.

### DB005 — Habit cascade
Delete habit -> habit logs gone.

### DB006 — Restart persistence
Create records, close app/process, reopen.
All records remain.

## 9. Theme / UI Test Matrix

Run each core screen in:
- Light
- Dark
- System resolving Light
- System resolving Dark

Screens:
- Onboarding
- Home
- Planner Jadwal
- Planner Tugas
- Courses
- Course detail
- Grade edit
- Habits
- Focus
- Settings

Check:
- text contrast
- borders visible but subtle
- input placeholder readable
- disabled state readable
- selected state visible
- no raw white panel in dark mode
- no raw black text in dark mode

## 10. Mobile Manual E2E Scenario

Use this exact demo scenario.

1. Fresh install/reset.
2. Create `Semester 3`.
3. Previous GPA: `3.28`, previous SKS: `38`.
4. Add course `Algoritma & Pemrograman`, 3 SKS.
5. Components:
   - UTS 35%, score 72
   - UAS 35%, unknown
   - Tugas 20%, score 88
   - Kuis 10%, score 80
6. Add `Basis Data`, 3 SKS with a different component mix.
7. Change at least one grade-band threshold in Basis Data.
8. Verify course estimates differ according to configuration.
9. Add Monday class schedule.
10. Add Wednesday study block.
11. Add a task due tomorrow, priority high.
12. Create habit `Review materi`, daily check.
13. Create habit `Belajar fokus`, 60 minutes daily.
14. Log both today.
15. Start a short test focus timer or temporarily use a 1-minute development duration.
16. Background app briefly, return, verify countdown.
17. Complete session.
18. Verify Home study minutes change.
19. Switch dark mode.
20. Force-close and reopen app.
21. Verify all saved data remains.

## 11. Android Checks

- back button behavior
- keyboard does not cover save button/last input
- status/navigation bar contrast
- time/date picker behavior
- physical back does not accidentally discard edited form without expected behavior
- list scrolling smooth

## 12. iOS Checks

- safe area around notch/home indicator
- swipe-back behavior
- keyboard dismissal
- date/time picker behavior
- status bar appearance
- pushed form screens feel native

## 13. Demo Seed QA

Development demo seed must:
- be idempotent or explicitly reset before reseed
- never run automatically in production
- create enough data to populate Home
- include at least two courses with different grade configs
- include one upcoming task
- include weekly schedule
- include seven-day focus/habit history

## 14. Release Blockers

Do not present/release if any exists:
- database resets unexpectedly
- entering score crashes
- GPA returns NaN/Infinity
- timer becomes negative or duplicates sessions
- task completion does not persist
- habit logs overwrite wrong date
- dark mode has unreadable major text
- Add Course flow cannot finish on a phone keyboard
- active semester switch leaks courses from another semester

## 15. Acceptable MVP Limitations

Allowed:
- no cloud sync
- no account
- no backup yet if P1 not implemented
- no notifications
- no attendance tracker
- no home-screen widget
- no tablet-specialized layout
- no advanced recurring rules beyond weekly schedule

These are scope choices, not bugs.
