# Campus Companion Spec Pack

This ZIP is a build specification for a small local-first student companion app intended for an orientation/faculty socialization project.

## What to Build

One mobile app that runs on Android and iOS from one codebase.

Core features:
- courses
- weekly class/study schedule
- configurable grade weights
- course-specific grade thresholds
- IPS/IPK estimation
- todo list
- study habits + 7-day graph
- Pomodoro focus timer
- Light / Dark / System theme
- local SQLite persistence

No backend and no account are required for MVP.

## Recommended Stack

- Expo SDK 57 compatible project
- React Native
- TypeScript
- Expo Router
- expo-sqlite

Official docs:
- https://docs.expo.dev/tutorial/introduction/
- https://docs.expo.dev/router/introduction/
- https://docs.expo.dev/versions/latest/sdk/sqlite/

## Why SQLite

The app is intentionally local-first.

`expo-sqlite` provides on-device SQLite storage on Android and iOS and persists the database across normal app restarts.

This keeps the orientation build simple:
- no auth
- no API
- no hosting
- no backend cost
- no internet required for normal usage

## Documents

Read in this order:

1. `PRD.md` — product behavior and scope
2. `AGENTS.md` — rules for an AI coding agent
3. `DESIGN.md` — UI/UX system and wireframes
4. `ARCHITECTURE.md` — code structure and technical decisions
5. `DATA_SCHEMA.md` — SQLite schema and relationships
6. `CONTENT.md` — Indonesian UI copy
7. `TASKS.md` — implementation milestones
8. `TESTING.md` — tests and demo QA

## Fast Start for a Coding Agent

Give the entire folder to the agent and instruct it:

```text
Read README.md, then read all referenced spec files.
Implement only P0 tasks from TASKS.md first.
Follow AGENTS.md as hard implementation rules.
Do not add backend/auth/cloud sync.
Do not change product scope unless a requirement is technically impossible.
After every phase, run relevant tests and report task IDs completed.
```

## Suggested Bootstrap

Create the app using the current Expo SDK 57 default template:

```bash
npx create-expo-app@latest campus-companion --template default@sdk-57
cd campus-companion
npx expo install expo-sqlite
```

Expo Router is included/configured in the default Expo template referenced by current Expo Router guidance. Verify the generated project before adding duplicate navigation dependencies.

Then copy this spec pack into the repository root or `/docs/spec/`.

## Development

Typical start:

```bash
npx expo start
```

Then open on:
- Android emulator/device
- iPhone/iOS simulator when available
- Expo Go where all used native modules are supported

## Delivery Strategy

For the orientation/socialization demo:

1. Finish all P0 features.
2. Test on at least one physical Android device.
3. Test iOS through Expo Go / simulator / device if accessible.
4. Keep a development-only demo seed so the presentation does not depend on manually entering 20 records on stage.
5. Do not block the project on Play Store/App Store publication.

## Scope Discipline

Do not add these before MVP works:
- Supabase
- Firebase
- login
- sync
- AI assistant
- public profile
- leaderboard
- campus SSO
- LMS integration
- complex calendar sync

The app should feel like a useful student utility, not a mini university ERP.

## Most Important Product Detail

Grade tracking must be configurable per course.

A course can define its own:
- assessment names
- weights
- scores
- letter-grade minimum thresholds
- grade points

That is required because real courses do not necessarily share one grading formula.

## Useful P1 After MVP

If there is time for exactly one extension, implement local JSON backup/restore first.

Local-only data is simple and private, but a backup option protects students if they reinstall or change devices.

## Final Demo Story

A clean 60–90 second demo can be:

1. Open Home: show today's class + nearest deadline.
2. Open Courses: show two matkul with different assessment weights.
3. Enter a new score: estimated grade/IPS updates.
4. Open Habits: show weekly consistency graph.
5. Start Focus timer.
6. Switch Dark mode.

That communicates the whole project without needing a long explanation.

---

## Implementation Status & Development

This repository now contains the working implementation (Expo SDK 57 + React Native + TypeScript + Expo Router + expo-sqlite), local-first, no backend.

### Project structure

```
src/
  app/          # Expo Router routes (thin wrappers)
  features/     # screen components + data hooks per feature
  components/   # shared UI (layout, ui, charts, forms)
  domain/       # pure calculations (grades, habits, planner, focus)
  db/           # client, migrations, typed query modules, demo seed
  theme/        # semantic tokens + ThemeProvider (system/light/dark)
  utils/        # ids, dates, numbers, dev logging
__tests__/      # unit + integration tests (jest)
```

### Setup

```bash
npm install
```

### Run

```bash
npx expo start          # then open in Expo Go / emulator / simulator
npx expo start --android
npx expo start --ios
```

Requires the Expo Go app on a device, or an Android emulator / iOS simulator.

### Checks

```bash
npm run typecheck       # tsc --noEmit (strict)
npm test                # jest unit + SQLite integration tests
```

### Demo data

A development-only demo seed (Semester 3 + courses + schedule + tasks + habits + 7-day focus history) is available in **Settings → Data → "Muat data contoh"**. It is gated behind `__DEV__` and never runs automatically, so first-time users always start empty.

### Known limitations

- Web (`npx expo start --web`) is not supported: expo-sqlite's WASM shim is not bundled; the app targets Android/iOS.
- Active Pomodoro timer is not persisted across a force-kill (per P0 spec: only completed sessions persist).
- Notifications, JSON backup/import, and attendance tracking are P1/P2 and intentionally not implemented in this build.
