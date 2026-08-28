/** Shared application types. */

export type ThemeMode = 'system' | 'light' | 'dark';

export type ResolvedTheme = 'light' | 'dark';

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Priority = 'low' | 'medium' | 'high';

export type TaskStatus = 'open' | 'done';

export type ScheduleType = 'class' | 'study';

export type MeasurementType = 'check' | 'minutes' | 'count';

export type TargetFrequency = 'daily' | 'weekly';

export type CourseColorKey =
  | 'blue'
  | 'teal'
  | 'green'
  | 'amber'
  | 'orange'
  | 'red'
  | 'violet'
  | 'slate';
