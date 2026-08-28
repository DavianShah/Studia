import type { Database } from '../client';
import type { GradeBandRow, GradeComponentRow } from '../types';
import { nowIso } from '../../utils/dates';
import { generateId } from '../../utils/ids';

export async function getGradeComponents(
  db: Database,
  courseId: string,
): Promise<GradeComponentRow[]> {
  return db.getAllAsync<GradeComponentRow>(
    'SELECT * FROM grade_components WHERE course_id = ? ORDER BY sort_order, created_at',
    courseId,
  );
}

export async function getGradeComponent(
  db: Database,
  componentId: string,
): Promise<GradeComponentRow | null> {
  return db.getFirstAsync<GradeComponentRow>(
    'SELECT * FROM grade_components WHERE id = ?',
    componentId,
  );
}

export type CreateGradeComponentInput = {
  courseId: string;
  name: string;
  weightPercent: number;
  score: number | null;
};

export async function createGradeComponent(
  db: Database,
  input: CreateGradeComponentInput,
): Promise<string> {
  const id = generateId();
  const now = nowIso();
  const nextOrder = await db.getFirstAsync<{ n: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM grade_components WHERE course_id = ?',
    input.courseId,
  );
  await db.runAsync(
    `INSERT INTO grade_components
       (id, course_id, name, weight_percent, score, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.courseId,
    input.name.trim(),
    input.weightPercent,
    input.score,
    nextOrder?.n ?? 0,
    now,
    now,
  );
  return id;
}

export type UpdateGradeComponentInput = {
  name: string;
  weightPercent: number;
  score: number | null;
};

export async function updateGradeComponent(
  db: Database,
  componentId: string,
  input: UpdateGradeComponentInput,
): Promise<void> {
  await db.runAsync(
    `UPDATE grade_components SET name = ?, weight_percent = ?, score = ?, updated_at = ?
     WHERE id = ?`,
    input.name.trim(),
    input.weightPercent,
    input.score,
    nowIso(),
    componentId,
  );
}

export async function deleteGradeComponent(db: Database, componentId: string): Promise<void> {
  await db.runAsync('DELETE FROM grade_components WHERE id = ?', componentId);
}


// ---- Grade bands ----

export async function getGradeBands(db: Database, courseId: string): Promise<GradeBandRow[]> {
  return db.getAllAsync<GradeBandRow>(
    'SELECT * FROM course_grade_bands WHERE course_id = ? ORDER BY min_score DESC',
    courseId,
  );
}

export type UpsertGradeBandInput = {
  id: string | null;
  label: string;
  minScore: number;
  gradePoint: number;
  sortOrder: number;
};

/**
 * Replace the full band list for a course inside one transaction.
 * Keeps ids stable for existing rows; inserts new rows; deletes removed rows.
 */
export async function replaceGradeBands(
  db: Database,
  courseId: string,
  bands: UpsertGradeBandInput[],
): Promise<void> {
  const now = nowIso();
  const existing = await getGradeBands(db, courseId);
  const existingIds = new Set(existing.map((b) => b.id));
  const incomingIds = new Set(
    bands.map((b) => b.id).filter((id): id is string => id != null),
  );

  await db.withTransactionAsync(async () => {
    for (const band of bands) {
      if (band.id && existingIds.has(band.id)) {
        await db.runAsync(
          `UPDATE course_grade_bands SET label = ?, min_score = ?, grade_point = ?, sort_order = ?, updated_at = ?
           WHERE id = ?`,
          band.label.trim(),
          band.minScore,
          band.gradePoint,
          band.sortOrder,
          now,
          band.id,
        );
      } else {
        await db.runAsync(
          `INSERT INTO course_grade_bands
             (id, course_id, label, min_score, grade_point, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          generateId(),
          courseId,
          band.label.trim(),
          band.minScore,
          band.gradePoint,
          band.sortOrder,
          now,
          now,
        );
      }
    }
    // Remove bands the user deleted.
    const keepIds = new Set(incomingIds);
    for (const existingBand of existing) {
      if (!keepIds.has(existingBand.id)) {
        await db.runAsync('DELETE FROM course_grade_bands WHERE id = ?', existingBand.id);
      }
    }
  });
}
