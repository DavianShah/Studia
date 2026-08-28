import type { Database } from '../client';
import type { AppSettingsRow, ScheduleEntryWithCourse, TaskWithCourse } from '../types';
import { getSettings } from './settings';
import { getSemester } from './semesters';
import { getCoursesWithEstimates } from './courses';
import {
  calculateCumulativeGpa,
  calculateSemesterGpa,
} from '../../domain/grades/calculations';
import { getScheduleForWeekday } from './schedule';
import { filterTasks, getTasksBySemester } from './tasks';
import { getFocusMinutesByLocalDate } from './focus';
import { getHabitLogsInRange, getHabits } from './habits';
import { toAppWeekday, toHHmm, toLocalDateString, lastLocalDates, DAY_LETTERS } from '../../utils/dates';
import { calculateDailyCompletionRatios, calculateWeeklyCompletion } from '../../domain/habits/calculations';

export type HomeDashboardData = {
  settings: AppSettingsRow;
  semesterName: string | null;
  ips: number | null;
  ipk: number | null;
  includedSks: number;
  totalCourseSks: number;
  isPartial: boolean;
  hasEnoughGradeData: boolean;
  nextClassToday: ScheduleEntryWithCourse | null;
  nextTask: TaskWithCourse | null;
  studyMinutesByDay: Map<string, number>;
  studyMinutesTotal: number;
  habitRatio: number;
  habitCompleted: number;
  habitExpected: number;
  /** day label (S S R K J S M) -> minutes, aligned to the last 7 local dates */
  studyBars: Array<{ date: string; label: string; value: number }>;
  habitBars: Array<{ date: string; label: string; value: number }>;
};

/**
 * One aggregate read for the Home screen (ARCHITECTURE.md §10).
 * Computes presentation models in memory; no SQL in JSX.
 */
export async function getHomeDashboard(db: Database): Promise<HomeDashboardData> {
  const settings = await getSettings(db);
  const semesterId = settings.active_semester_id;

  if (!semesterId) {
    return emptyDashboard(settings);
  }

  const [semester, courses] = await Promise.all([
    getSemester(db, semesterId),
    getCoursesWithEstimates(db, semesterId),
  ]);

  // Academic estimates
  const gpaResult = calculateSemesterGpa(
    courses.map((c) => ({ id: c.id, sks: c.sks, estimatedGradePoint: c.estimatedGradePoint })),
  );
  const ips = gpaResult.ips;
  const semesterQualityPoints = courses.reduce(
    (sum, c) => sum + (c.estimatedGradePoint != null ? c.estimatedGradePoint * c.sks : 0),
    0,
  );
  const ipk = calculateCumulativeGpa(
    settings.previous_gpa,
    settings.previous_sks,
    semesterQualityPoints,
    gpaResult.includedSks,
  );

  // Next class today
  const now = new Date();
  const todayWeekday = toAppWeekday(now);
  const todaySchedule = await getScheduleForWeekday(db, semesterId, todayWeekday);
  const currentTime = toHHmm(now);
  const remainingToday = todaySchedule.filter((e) => e.end_time > currentTime);
  const nextClassToday =
    remainingToday.length > 0
      ? remainingToday[0]
      : todaySchedule.length > 0
        ? null // classes are over for today
        : null;

  // Nearest open task
  const allTasks = await getTasksBySemester(db, semesterId);
  const openTasks = filterTasks(allTasks, 'all');
  const nextTask = openTasks.find((t) => t.status === 'open') ?? null;

  // Study minutes, last 7 days
  const todayStr = toLocalDateString(now);
  const minutesByDay = await getFocusMinutesByLocalDate(db, semesterId, 7, todayStr);
  const studyBars = buildBars(minutesByDay, todayStr);
  const studyMinutesTotal = [...minutesByDay.values()].reduce((s, v) => s + v, 0);

  // Habit progress, last 7 days
  const fromDate = studyBars[0].date;
  const [habits, logs] = await Promise.all([
    getHabits(db, false),
    getHabitLogsInRange(db, fromDate, todayStr),
  ]);
  const weekly = calculateWeeklyCompletion(
    habits.map((h) => ({
      id: h.id,
      measurementType: h.measurement_type,
      targetValue: h.target_value,
      targetFrequency: h.target_frequency,
      isActive: h.is_active === 1,
    })),
    logs.map((l) => ({ habitId: l.habit_id, logDate: l.log_date, value: l.value })),
    todayStr,
  );
  const dailyRatios = calculateDailyCompletionRatios(
    habits.map((h) => ({
      id: h.id,
      measurementType: h.measurement_type,
      targetValue: h.target_value,
      targetFrequency: h.target_frequency,
      isActive: h.is_active === 1,
    })),
    logs.map((l) => ({ habitId: l.habit_id, logDate: l.log_date, value: l.value })),
    todayStr,
  );
  const habitBars = studyBars.map((b) => ({
    ...b,
    value: dailyRatios.get(b.date) ?? 0,
  }));

  return {
    settings,
    semesterName: semester?.name ?? null,
    ips,
    ipk,
    includedSks: gpaResult.includedSks,
    totalCourseSks: courses.reduce((s, c) => s + c.sks, 0),
    isPartial: gpaResult.includedCourses < gpaResult.totalCourses,
    hasEnoughGradeData: gpaResult.includedCourses > 0,
    nextClassToday,
    nextTask,
    studyMinutesByDay: minutesByDay,
    studyMinutesTotal,
    habitRatio: weekly.ratio,
    habitCompleted: weekly.completed,
    habitExpected: weekly.expected,
    studyBars,
    habitBars,
  };
}

function buildBars(
  byDate: Map<string, number>,
  todayStr: string,
): Array<{ date: string; label: string; value: number }> {
  const dates = lastLocalDates(7, todayStr);
  return dates.map((date) => {
    const d = new Date(date + 'T00:00:00');
    return { date, label: DAY_LETTERS[toAppWeekday(d)], value: byDate.get(date) ?? 0 };
  });
}

function emptyDashboard(settings: AppSettingsRow): HomeDashboardData {
  return {
    settings,
    semesterName: null,
    ips: null,
    ipk: null,
    includedSks: 0,
    totalCourseSks: 0,
    isPartial: false,
    hasEnoughGradeData: false,
    nextClassToday: null,
    nextTask: null,
    studyMinutesByDay: new Map(),
    studyMinutesTotal: 0,
    habitRatio: 0,
    habitCompleted: 0,
    habitExpected: 0,
    studyBars: [],
    habitBars: [],
  };
}
