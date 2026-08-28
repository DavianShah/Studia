# AGENTS.md — Implementation Rules for Coding Agents

This repository/spec is intended to be implemented with an AI coding agent. Follow these rules exactly unless a human explicitly overrides them.

## 1. Product Context

Build a local-first student companion for Android and iOS.

Core stack:
- Expo SDK 57 compatible project
- React Native
- TypeScript with strict mode
- Expo Router
- expo-sqlite

No backend.
No authentication.
No cloud database.
No analytics.
No AI features.

The product is an orientation assignment, so reliability and clarity beat architecture flexing.

## 2. Source of Truth Order

When documents conflict, use this priority:

1. PRD.md
2. DATA_SCHEMA.md
3. DESIGN.md
4. ARCHITECTURE.md
5. CONTENT.md
6. TASKS.md
7. TESTING.md
8. README.md

Do not invent product behavior that contradicts higher-priority docs.

## 3. Implementation Style

Prefer boring code.

Good:
- explicit functions
- small feature modules
- prepared SQLite parameters
- pure calculation functions
- predictable screen state
- straightforward navigation

Avoid:
- custom framework abstractions
- dependency injection containers
- event buses
- Redux unless a real need appears
- premature generic repositories
- unnecessary animation systems
- complex design-system packages
- server architecture in a local app

## 4. Dependency Policy

Keep dependencies minimal.

Required / expected:
- expo
- react
- react-native
- expo-router
- expo-sqlite

Use Expo-supported packages when native capability is needed.

Do not install a library if the feature can be implemented safely in less than ~80 lines of normal React Native code.

Examples:
- weekly habit bars: use Views, not a chart library
- simple segmented control: build it, do not install a UI kit
- theme tokens: plain TypeScript object/context, not a theme framework

Do not add:
- Tailwind/NativeWind unless specifically requested
- UI component kits
- Firebase/Supabase
- ORM for MVP
- charting library for MVP

## 5. Expo / Platform Rules

- Use Expo Router file-based routing.
- Keep platform-specific code minimal.
- Use SafeAreaView or safe-area insets appropriately.
- Use system keyboard-safe layouts on forms.
- Test both Android and iOS layout assumptions.
- Do not use browser-only APIs for core features.

## 6. SQLite Rules

- SQLite is the source of truth for user data.
- Use migrations with a schema version.
- Turn on WAL mode during initialization when supported.
- Enable foreign keys.
- Use parameterized queries / prepared statements for user-controlled values.
- Never concatenate user input into SQL strings.
- All writes that touch multiple related tables must use a transaction.
- Store timestamps as ISO-8601 UTC strings unless the value is intentionally date-only or local-time-only.
- Store weekday as integer 0–6.
- Store time-of-day as `HH:mm` local-time string.
- Store habit log date as local `YYYY-MM-DD`.

## 7. Calculation Rules

Put academic calculations in pure functions under `src/domain/grades/`.

Do not calculate GPA inside JSX.

Required pure functions:
- calculateRecordedContribution(components)
- calculateCurrentPerformance(components)
- calculateEstimatedFinalScore(components)
- resolveGradeBand(score, bands)
- calculateSemesterGpa(courses)
- calculateCumulativeGpa(previousGpa, previousSks, semesterQualityPoints, semesterSks)
- calculateWeightTotal(components)

Edge cases:
- no scored components -> return null where a performance estimate is impossible
- zero total weight -> null, not NaN
- unknown score must remain null, not zero
- incomplete courses must be labeled partial/estimate
- never silently clamp invalid saved data during calculation; validate before save

## 8. Timer Rules

Pomodoro must be timestamp-based.

Do not implement the timer only as:
`setInterval(() => remaining--, 1000)`

Correct model:
- record startedAt
- record targetEndAt
- derive remaining milliseconds from `targetEndAt - now`
- interval only triggers re-render
- on app foreground, recompute from timestamps

Persist completed focus sessions to SQLite.
Do not persist every second of countdown.

## 9. UI Rules

The UI must not look AI-generated.

Do:
- use flat surfaces
- use spacing and typography for hierarchy
- use 1px borders/dividers
- use restrained corner radii
- use one accent color
- use standard native-feeling forms
- keep cards only for data that genuinely benefits from grouping

Do not:
- use gradients
- use glassmorphism
- use giant glowing blobs
- use purple-blue neon palettes
- put every row inside a rounded card
- use excessive pills
- use decorative illustrations
- use random motivational copy
- use fake charts/data after onboarding
- use emoji as primary icons
- animate everything

Use system font by default.

## 10. Theme Rules

Implement three options:
- system
- light
- dark

Theme must affect:
- app background
- surfaces
- borders
- text
- muted text
- inputs
- navigation
- graphs
- status colors

Never hardcode a raw UI color inside feature screens. Use tokens from the theme module.

Course colors are semantic labels and can have theme-adjusted variants.

## 11. Navigation Rules

Bottom tabs:
- Home
- Planner
- Courses
- Habits
- Focus

Settings is not a bottom tab.

Use nested routes for:
- add/edit course
- course detail
- grade component editing
- grade band editing
- task editing
- schedule editing
- habit editing
- settings

Do not use a modal for every form. Standard pushed screens are easier to reason about and more native.

## 12. Data Ownership

A record belongs to exactly one local user profile/app install.
No multi-account system is needed.

Semester is the top-level academic scope.
Courses belong to a semester.
Every task, schedule entry, and focus session belongs to a semester.
Tasks, schedule entries, and focus sessions may optionally link to a course from the same semester.
Habits are global to the local profile, not course-owned.

## 13. Forms

Every form must:
- preload existing values when editing
- validate before save
- disable duplicate submits while saving
- show field-level validation when possible
- navigate back only after successful save
- preserve typed values on validation errors

Avoid giant forms. Group advanced fields under optional sections.

## 14. State Management

Use:
- local React state for forms and transient UI
- small Context(s) for theme and active semester if needed
- database hooks/functions for persistent data

Do not mirror the entire SQLite database in a global store.

After mutations, refresh only affected screen/query state.

## 15. File Structure Discipline

Keep route files thin.

Route file responsibilities:
- read route params
- call feature hook/query
- render feature screen

Feature logic belongs outside route files.

Do not create 1000-line screen components.
Aim for:
- screen <= ~250 lines
- reusable component <= ~180 lines
- pure utility/domain modules much smaller

These are soft limits, not reasons for nonsense splitting.

## 16. Error Handling

For user-facing failures:
- concise Indonesian message
- keep entered data
- allow retry

For development:
- log error details to console in development only

Never show raw SQL errors to users.

## 17. No Fake Completion

Before marking a task done:
- run relevant tests
- launch the affected flow
- verify SQLite persistence after app reload if persistence changed
- verify dark mode if UI changed

Do not claim iOS compatibility based only on Android rendering.
At minimum inspect platform-sensitive code and run in an iOS simulator/device/Expo Go when available.

## 18. Definition of "MVP"

MVP means all P0 tasks in TASKS.md pass the acceptance criteria.

Do not implement P1/P2 features before P0 is stable unless a human explicitly requests it.

## 19. Commit / Change Hygiene

For each task:
- keep changes scoped
- do not refactor unrelated files
- update docs if behavior changes
- preserve existing working flows

If an architectural decision changes, update ARCHITECTURE.md and DATA_SCHEMA.md in the same change.

## 20. Final Agent Handoff Format

When implementation is finished, report:
- completed task IDs
- files materially changed
- database migration version
- tests run + result
- Android manual test result
- iOS manual test result if available
- remaining known issues
- P1 features intentionally not implemented

No vague "everything is complete" report without evidence.
