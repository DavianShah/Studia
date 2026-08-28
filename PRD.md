# Campus Companion — Product Requirements Document

Working title: Campus Companion
Platform: Android + iOS
Implementation target: Expo / React Native / TypeScript
Storage model: local-first, on-device SQLite only
Primary language: Indonesian UI copy
Primary delivery goal: a reliable faculty-orientation demo that students can actually use on their own phones

## 1. Product Goal

Build a lightweight student companion that puts the repetitive parts of university life in one app:

- course setup
- weekly class schedule
- planned study schedule
- grade tracking and GPA estimation
- study habits with simple progress graphs
- assignments / todo list
- Pomodoro focus timer
- semester overview

The app must work without creating an account and without an internet connection after installation.

## 2. Product Principles

1. Local-first
   - No account, backend, cloud database, analytics SDK, or network dependency in MVP.
   - User data lives in SQLite on the device.

2. Fast to understand
   - A new user should be able to add the first course in under 60 seconds.
   - Every core action should be reachable within 2–3 taps from a main tab.

3. Flexible academic model
   - Do not assume all courses use the same assessment components.
   - Do not assume all courses use the same grade boundaries.
   - A course may use UTS/UAS/Tugas only, while another may use Kuis/Praktikum/Kehadiran/Keaktifan/etc.

4. Useful, not overloaded
   - Avoid social features, gamification currency, AI assistant, chat, community feed, LMS integration, or cloud sync in MVP.

5. Native-feeling UI
   - Respect Android/iOS safe areas, keyboard behavior, touch targets, and system theme.
   - No webview-style layout.

## 3. Reference Model from the Uploaded Grade Workbook

The provided workbook demonstrates why the grade system must be configurable:

- courses can have different credit loads (SKS)
- assessment weights differ per course
- some courses use only UTS/UAS/Tugas
- other courses include Kuis, Keaktifan, Kehadiran, or similar components
- letter-grade thresholds may differ by course
- semester GPA is credit-weighted

Therefore, the app must model assessment components and grade bands per course rather than hardcoding one global formula.

## 4. Target Users

Primary:
- undergraduate students who want one simple personal tracker for a semester
- students with different course structures and grading policies

Usage context:
- checking today's classes between lectures
- adding tasks when a lecturer announces them
- recording a quiz/UTS/UAS score after grades are released
- planning study blocks
- checking habit consistency
- running a focus timer while studying

## 5. MVP Scope

### 5.1 Onboarding

User can:
- enter an optional display name
- create/select an active semester
- optionally enter previous cumulative GPA and completed SKS
- choose System / Light / Dark theme

Previous academic data is optional. If provided, the app can estimate cumulative GPA after adding current-semester predicted grades.

### 5.2 Home Dashboard

Show only actionable/current information:

- active semester
- estimated semester GPA (IPS)
- estimated cumulative GPA (IPK), only if previous GPA + SKS exist
- next class today
- nearest unfinished task
- study minutes this week
- habit completion this week
- compact 7-day study graph

Quick actions:
- Add task
- Add course
- Start focus

Do not create a huge analytics dashboard.

### 5.3 Courses

User can:
- add course
- edit course
- archive/delete course
- assign course to a semester
- enter course name
- optional course code
- SKS
- optional lecturer
- optional room/default location
- choose one of a restrained set of course color labels

Course list should show:
- course name
- SKS
- next schedule if relevant
- current grade estimate if enough score data exists

### 5.4 Grade Tracker

For every course, user can add arbitrary grade components.

Examples:
- UTS
- UAS
- Tugas
- Kuis 1
- Kuis 2
- Praktikum
- Kehadiran
- Keaktifan
- Project

Each component has:
- name
- weight percentage
- score from 0–100, nullable until known
- ordering position

Rules:
- total configured weight may be below 100 while the user is still setting it up
- show a warning when total weight is not 100%
- never silently normalize configured weights for the final-score formula
- final weighted score is only considered complete when known component weights cover 100%

Metrics:

A. Recorded weighted contribution
`sum(score * weight / 100)` for scored components.

B. Current performance
`sum(score * weight) / sum(weight of scored components)`.
This answers: "Across the assessments already graded, how am I doing?"

C. Estimated final score
Only calculate this when the configured component weights total exactly 100%.
Use current performance as the projection for still-ungraded configured components.
`recorded contribution + current performance * ungraded_configured_weight / 100`
If configured weight is not 100%, return no final projection and show the weight warning instead of inventing missing weight.
Show the projection explicitly as an estimate.

D. Estimated letter grade
Map estimated final score to course-specific grade bands.

### 5.5 Grade Bands

Each course has editable grade bands.

Default starter preset:
- A: minimum 80, point 4.0
- AB: minimum 75, point 3.5
- B: minimum 70, point 3.0
- BC: minimum 65, point 2.5
- C: minimum 60, point 2.0
- D: minimum 50, point 1.0
- E: minimum 0, point 0.0

Important:
- this is only a convenience preset
- user must be able to edit the minimum score and grade point per course
- bands must be ordered descending by minimum score
- the lowest band must cover 0

### 5.6 GPA / IPK Tracking

Semester GPA (IPS):
`sum(course grade point * course SKS) / sum(course SKS)`

Use estimated course grade points when a course has a usable estimated final score.
If a course has no score data, exclude it from the estimate and label the GPA as partial.

Cumulative GPA estimate (IPK), if previous GPA and completed SKS are available:
`((previous_gpa * previous_sks) + current_semester_quality_points) / (previous_sks + included_current_sks)`

UI must label predicted values as "Estimasi".

### 5.7 Schedule / Planner

Planner has two segments:
- Jadwal
- Tugas

Jadwal supports two event types:
1. Class
2. Study block

Schedule entry fields:
- active semester (assigned automatically)
- title
- optional linked course
- weekday
- start time
- end time
- location
- type

MVP recurrence:
- weekly only

Show:
- week view or day-grouped list
- today's schedule first
- time conflicts with a non-blocking warning

### 5.8 Todo List

Task fields:
- active semester (assigned automatically)
- title
- optional linked course
- optional notes
- due date/time
- priority: low / medium / high
- status: open / done

Features:
- add/edit/delete
- complete/uncomplete
- filter: All / Today / Upcoming / Done
- overdue indicator
- sort unfinished tasks by due date, then priority

No Kanban board in MVP.

### 5.9 Study Habits

Users can create habits such as:
- Review materi
- Latihan soal
- Baca sebelum kelas
- Belajar 60 menit
- Rapihin catatan

Habit fields:
- title
- measurement type: check / minutes / count
- target value
- target frequency: daily / weekly
- active flag

Daily logging:
- check: 0/1
- minutes: integer >= 0
- count: integer >= 0

Show:
- today's habits
- weekly completion percentage
- current streak for daily check habits
- 7-day graph

Graph design:
- simple bars or cells
- no 3D charts
- no pie chart
- no gradient fill

### 5.10 Focus / Pomodoro

Default cycle:
- Focus: 25 min
- Short break: 5 min
- Long break: 15 min
- Long break every 4 completed focus sessions

User can edit durations in Settings.

Focus session belongs to the active semester and can optionally link to a course.

Timer rules:
- store a target end timestamp instead of trusting only a decrementing interval
- when app returns from background, recalculate remaining time from timestamps
- prevent negative timer values
- user can pause, resume, reset, or finish early
- only completed focus sessions count toward study-minute statistics

MVP does not require a persistent lock-screen/live-activity timer.

### 5.11 Settings

- display name
- active semester
- previous GPA
- previous completed SKS
- theme: System / Light / Dark
- Pomodoro durations
- export data (P1)
- import data (P1)
- reset all local data with destructive confirmation

## 6. Recommended Extra Features

### P1 — Backup / Restore

Because the app is local-only, backup is the most useful extension.

Export:
- all user data to one versioned JSON file
- share using native share sheet

Import:
- pick JSON file
- validate schema version
- preview counts before replacing data
- require confirmation

### P1 — Local Notifications

Optional reminders for:
- task deadlines
- scheduled study blocks

Avoid notification spam. Notifications should be opt-in per item.

### P2 — Attendance Tracker

Course-level attendance counter:
- attended
- absent
- permission/sick
- percentage

Keep this out of MVP unless the core product is already stable.

## 7. Explicit Non-Goals

Do not implement in the orientation build:
- authentication
- cloud sync
- Supabase/Firebase
- chat
- social leaderboard
- AI recommendations
- public profiles
- lecturer/admin dashboard
- course scraping
- campus SSO
- calendar-provider sync
- ads
- payments
- LMS integration

## 8. Navigation

Bottom tabs:
1. Home
2. Planner
3. Courses
4. Habits
5. Focus

Settings is opened from the Home top-right icon.

Course grades live inside Course Detail, not as another bottom tab.

## 9. Core User Flows

### First use
Onboarding -> create semester -> Home -> Add Course -> add grade components -> optional add class schedule

### Record a score
Courses -> Course -> Grades -> tap component -> enter score -> Save -> score/GPA estimates update

### Add class
Planner -> Jadwal -> Add -> Class -> select course -> weekday/time/location -> Save

### Plan study
Planner -> Jadwal -> Add -> Study -> optional course -> weekday/time -> Save

### Add task
Planner -> Tugas -> Add -> title/course/due date/priority -> Save

### Log habit
Habits -> tap/check or enter value -> today's progress and weekly graph update

### Focus
Focus -> optional course -> Start -> Finish -> focus session saved -> weekly study minutes update

## 10. Empty States

Every empty state must answer what the user should do next.

Examples:
- Courses: "Belum ada mata kuliah" + "Tambah mata kuliah"
- Planner: "Belum ada jadwal hari ini" + "Tambah jadwal"
- Tasks: "Tugas aman. Belum ada yang perlu dikerjain."
- Habits: "Belum ada habit" + "Buat habit"

No decorative illustration is required.

## 11. Error Handling

- validate required fields before DB write
- weight must be 0–100
- score must be 0–100
- SKS must be positive
- end time must be after start time
- GPA must be 0–4
- previous SKS must be >= 0
- habit numeric value must be >= 0
- all destructive actions require confirmation
- database errors show a short user-facing message and log a development error

## 12. Accessibility / Mobile Usability

- minimum touch target: 44x44 logical px
- do not communicate status using color only
- support dynamic text reasonably; avoid hard-coded single-line containers for important labels
- honor safe areas
- inputs must remain visible when keyboard opens
- dark mode contrast must remain readable

## 13. Performance Requirements

For the expected personal dataset:
- home screen should render without visible blocking on modern midrange phones
- list queries should be indexed by semester/course/date where relevant
- avoid loading all historical logs when only 7 days are displayed
- no network requests are needed for core screens

## 14. Definition of Done

MVP is done when a fresh install can complete all of these without a crash:

1. Create semester
2. Add three courses with different SKS
3. Give each course different assessment components and weights
4. Customize grade bands on at least one course
5. Enter several scores and see estimated course grade + IPS
6. Enter prior GPA/SKS and see estimated IPK
7. Add recurring weekly classes and study blocks
8. Add and complete tasks
9. Create and log study habits
10. See a 7-day habit/study graph
11. Complete a Pomodoro session and see study minutes update
12. Switch Light/Dark/System theme
13. Restart app and retain all data

## 15. Success Criteria for the Orientation Demo

The demo should make sense without an explanation longer than one minute.

A presenter should be able to show:
- "Ini jadwal gue hari ini"
- "Ini tugas yang deket deadline"
- "Ini progress belajar minggu ini"
- "Nilai tiap matkul bisa beda bobot"
- "Aplikasi ngitung estimasi IPS/IPK"
- "Kalau mau belajar, ada focus timer"

That is enough. Do not turn the orientation project into a full student information system.
