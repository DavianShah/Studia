import type { Database } from '../client';
import type { CourseRow, CourseWithEstimate, GradeBandRow, GradeComponentRow } from '../types';
import { nowIso } from '../../utils/dates';
import { generateId } from '../../utils/ids';
import { DEFAULT_GRADE_BANDS } from '../migrations';
import { calculateEstimatedGradePoint, calculateGradeSummary } from '../../domain/grades/calculations';
import { getGradeBands, getGradeComponents } from './grades';

export type CreateCourseInput = {
  semesterId: string;
  name: string;
  code?: string | null;
  sks: number;
  lecturer?: string | null;
  defaultRoom?: string | null;
  colorKey?: string | null;
  notes?: string | null;
};

export async function getCoursesBySemester(
  db: Database,
  semesterId: string,
): Promise<CourseRow[]> {
  return db.getAllAsync<CourseRow>(
    'SELECT * FROM courses WHERE semester_id = ? ORDER BY name COLLATE NOCASE',
    semesterId,
  );
}

export async function getCourse(db: Database, courseId: string): Promise<CourseRow | null> {
  return db.getFirstAsync<CourseRow>('SELECT * FROM courses WHERE id = ?', courseId);
}

/** Create course + default grade bands in one transaction. */
export async function createCourse(db: Database, input: CreateCourseInput): Promise<string> {
  const id = generateId();
  const now = nowIso();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO courses
         (id, semester_id, name, code, sks, lecturer, default_room, color_key, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.semesterId,
      input.name.trim(),
      input.code?.trim() || null,
      input.sks,
      input.lecturer?.trim() || null,
      input.defaultRoom?.trim() || null,
      input.colorKey || 'blue',
      input.notes?.trim() || null,
      now,
      now,
    );

    for (const [index, band] of DEFAULT_GRADE_BANDS.entries()) {
      await db.runAsync(
        `INSERT INTO course_grade_bands
           (id, course_id, label, min_score, grade_point, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        generateId(),
        id,
        band.label,
        band.min_score,
        band.grade_point,
        index,
        now,
        now,
      );
    }
  });

  return id;
}

export async function updateCourse(
  db: Database,
  courseId: string,
  input: Omit<CreateCourseInput, 'semesterId'>,
): Promise<void> {
  await db.runAsync(
    `UPDATE courses SET
       name = ?, code = ?, sks = ?, lecturer = ?, default_room = ?,
       color_key = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    input.name.trim(),
    input.code?.trim() || null,
    input.sks,
    input.lecturer?.trim() || null,
    input.defaultRoom?.trim() || null,
    input.colorKey || 'blue',
    input.notes?.trim() || null,
    nowIso(),
    courseId,
  );
}

/** Delete a course; grade rows cascade, linked schedule/task/focus set null. */
export async function deleteCourse(db: Database, courseId: string): Promise<void> {
  await db.runAsync('DELETE FROM courses WHERE id = ?', courseId);
}

/** Count of schedule/task/focus rows linked to the course (for confirm copy). */
export async function getLinkedRowCounts(
  db: Database,
  courseId: string,
): Promise<{ schedule: number; tasks: number; focus: number }> {
  const [schedule, tasks, focus] = await Promise.all([
    db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM schedule_entries WHERE course_id = ?',
      courseId,
    ),
    db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM tasks WHERE course_id = ?',
      courseId,
    ),
    db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM focus_sessions WHERE course_id = ?',
      courseId,
    ),
  ]);
  return {
    schedule: schedule?.n ?? 0,
    tasks: tasks?.n ?? 0,
    focus: focus?.n ?? 0,
  };
}

/** Course + grade math in one object, ready for list/detail rendering. */
export async function getCoursesWithEstimates(
  db: Database,
  semesterId: string,
): Promise<CourseWithEstimate[]> {
  const courses = await getCoursesBySemester(db, semesterId);
  return computeCourseEstimates(db, courses);
}

export async function computeCourseEstimates(
  db: Database,
  courses: CourseRow[],
): Promise<CourseWithEstimate[]> {
  const result: CourseWithEstimate[] = [];
  for (const course of courses) {
    const [components, bands] = await Promise.all([
      getGradeComponents(db, course.id),
      getGradeBands(db, course.id),
    ]);
    result.push(mergeEstimate(course, components, bands));
  }
  return result;
}

export async function getCourseWithEstimate(
  db: Database,
  courseId: string,
): Promise<CourseWithEstimate | null> {
  const course = await getCourse(db, courseId);
  if (!course) return null;
  const [components, bands] = await Promise.all([
    getGradeComponents(db, courseId),
    getGradeBands(db, courseId),
  ]);
  return mergeEstimate(course, components, bands);
}

function mergeEstimate(
  course: CourseRow,
  components: GradeComponentRow[],
  bands: GradeBandRow[],
): CourseWithEstimate {
  const gradeComponents = components.map((c) => ({
    id: c.id,
    name: c.name,
    weightPercent: c.weight_percent,
    score: c.score,
  }));
  const gradeBands = bands.map((b) => ({
    id: b.id,
    label: b.label,
    minScore: b.min_score,
    gradePoint: b.grade_point,
  }));

  const summary = calculateGradeSummary(gradeComponents);
  const estimate = calculateEstimatedGradePoint(gradeComponents, gradeBands);

  return {
    ...course,
    weightTotal: summary.weightTotal,
    recordedContribution: summary.recordedContribution,
    currentPerformance: summary.currentPerformance,
    estimatedFinal: estimate.estimatedFinal,
    estimatedGradePoint: estimate.band?.gradePoint ?? null,
    estimatedLabel: estimate.band?.label ?? null,
  };
}
