/** Row types mirroring DATA_SCHEMA.md tables. */

export type AppSettingsRow = {
  id: string;
  display_name: string | null;
  theme_mode: 'system' | 'light' | 'dark';
  active_semester_id: string | null;
  previous_gpa: number | null;
  previous_sks: number | null;
  focus_minutes: number;
  short_break_minutes: number;
  long_break_minutes: number;
  long_break_interval: number;
  created_at: string;
  updated_at: string;
};

export type SemesterRow = {
  id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
};

export type CourseRow = {
  id: string;
  semester_id: string;
  name: string;
  code: string | null;
  sks: number;
  lecturer: string | null;
  default_room: string | null;
  color_key: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type GradeComponentRow = {
  id: string;
  course_id: string;
  name: string;
  weight_percent: number;
  score: number | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type GradeBandRow = {
  id: string;
  course_id: string;
  label: string;
  min_score: number;
  grade_point: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ScheduleEntryRow = {
  id: string;
  semester_id: string;
  course_id: string | null;
  title: string;
  type: 'class' | 'study';
  weekday: number;
  start_time: string;
  end_time: string;
  location: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskRow = {
  id: string;
  semester_id: string;
  course_id: string | null;
  title: string;
  notes: string | null;
  due_at: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'open' | 'done';
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HabitRow = {
  id: string;
  title: string;
  measurement_type: 'check' | 'minutes' | 'count';
  target_value: number;
  target_frequency: 'daily' | 'weekly';
  is_active: 0 | 1;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type HabitLogRow = {
  id: string;
  habit_id: string;
  log_date: string;
  value: number;
  created_at: string;
  updated_at: string;
};

export type FocusSessionRow = {
  id: string;
  semester_id: string;
  course_id: string | null;
  started_at: string;
  ended_at: string;
  planned_minutes: number;
  actual_minutes: number;
  completed: 0 | 1;
  created_at: string;
};

/** Course + its computed academic state, used across screens. */
export type CourseWithEstimate = CourseRow & {
  weightTotal: number;
  recordedContribution: number | null;
  currentPerformance: number | null;
  estimatedFinal: number | null;
  estimatedGradePoint: number | null;
  estimatedLabel: string | null;
};

/** Dashboard aggregation result (features/home/useHomeData.ts). */
export type ScheduleEntryWithCourse = ScheduleEntryRow & {
  course_name: string | null;
  course_color_key: string | null;
};

export type TaskWithCourse = TaskRow & {
  course_name: string | null;
  course_color_key: string | null;
};
