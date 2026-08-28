import type { Database } from '../client';
import type { TaskRow, TaskWithCourse } from '../types';
import { nowIso } from '../../utils/dates';
import { generateId } from '../../utils/ids';
import { classifyTaskDue } from '../../domain/planner/dates';
import type { Priority } from '../../types/common';

export type TaskFilter = 'all' | 'today' | 'upcoming' | 'done';

export async function getTasksBySemester(
  db: Database,
  semesterId: string,
): Promise<TaskWithCourse[]> {
  return db.getAllAsync<TaskWithCourse>(
    `SELECT t.*, c.name AS course_name, c.color_key AS course_color_key
     FROM tasks t
     LEFT JOIN courses c ON c.id = t.course_id
     WHERE t.semester_id = ?
     ORDER BY
       CASE WHEN t.due_at IS NULL THEN 1 ELSE 0 END,
       t.due_at ASC,
       CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END`,
    semesterId,
  );
}

export async function getTask(db: Database, taskId: string): Promise<TaskRow | null> {
  return db.getFirstAsync<TaskRow>('SELECT * FROM tasks WHERE id = ?', taskId);
}

export type CreateTaskInput = {
  semesterId: string;
  courseId?: string | null;
  title: string;
  notes?: string | null;
  dueAt?: string | null;
  priority: Priority;
};

export async function createTask(db: Database, input: CreateTaskInput): Promise<string> {
  const id = generateId();
  const now = nowIso();
  await db.runAsync(
    `INSERT INTO tasks
       (id, semester_id, course_id, title, notes, due_at, priority, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
    id,
    input.semesterId,
    input.courseId ?? null,
    input.title.trim(),
    input.notes?.trim() || null,
    input.dueAt ?? null,
    input.priority,
    now,
    now,
  );
  return id;
}

export async function updateTask(
  db: Database,
  taskId: string,
  input: Omit<CreateTaskInput, 'semesterId'>,
): Promise<void> {
  await db.runAsync(
    `UPDATE tasks SET
       course_id = ?, title = ?, notes = ?, due_at = ?, priority = ?, updated_at = ?
     WHERE id = ?`,
    input.courseId ?? null,
    input.title.trim(),
    input.notes?.trim() || null,
    input.dueAt ?? null,
    input.priority,
    nowIso(),
    taskId,
  );
}

export async function deleteTask(db: Database, taskId: string): Promise<void> {
  await db.runAsync('DELETE FROM tasks WHERE id = ?', taskId);
}

/** Set done (records completed_at) or reopen (clears it). */
export async function setTaskStatus(
  db: Database,
  taskId: string,
  status: 'open' | 'done',
): Promise<void> {
  await db.runAsync(
    `UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
    status,
    status === 'done' ? nowIso() : null,
    nowIso(),
    taskId,
  );
}

/**
 * Filter + sort tasks for the Tugas segment (TESTING.md TSK001–TSK004).
 * "Today" = due within the current local day. "Upcoming" = due after today.
 * Undated tasks appear in All only.
 */
export function filterTasks(
  tasks: TaskWithCourse[],
  filter: TaskFilter,
  now: Date = new Date(),
): TaskWithCourse[] {
  const dueBuckets = new Map<string, ReturnType<typeof classifyTaskDue>>();
  for (const task of tasks) {
    dueBuckets.set(task.id, classifyTaskDue(task.due_at, now));
  }

  let filtered: TaskWithCourse[];
  switch (filter) {
    case 'done':
      filtered = tasks.filter((t) => t.status === 'done');
      break;
    case 'today':
      filtered = tasks.filter(
        (t) => t.status === 'open' && dueBuckets.get(t.id) === 'today',
      );
      break;
    case 'upcoming':
      filtered = tasks.filter(
        (t) => t.status === 'open' && dueBuckets.get(t.id) === 'upcoming',
      );
      break;
    case 'all':
    default:
      filtered = tasks;
      break;
  }

  return [...filtered].sort((a, b) => {
    // done last
    if (a.status !== b.status) return a.status === 'done' ? 1 : -1;
    if (a.status === 'done') {
      return (b.completed_at ?? '').localeCompare(a.completed_at ?? '');
    }
    return compareOpenTasks(a, b);
  });
}

function compareOpenTasks(a: TaskRow, b: TaskRow): number {
  const aDue = a.due_at != null ? 0 : 1;
  const bDue = b.due_at != null ? 0 : 1;
  if (aDue !== bDue) return aDue - bDue;
  if (aDue === 0 && bDue === 0) {
    if (a.due_at !== b.due_at) return a.due_at! < b.due_at! ? -1 : 1;
  }
  const rank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  return rank[a.priority] - rank[b.priority];
}
