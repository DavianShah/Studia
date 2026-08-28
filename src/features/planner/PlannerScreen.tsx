import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { getScheduleBySemester } from '../../db/queries/schedule';
import { filterTasks, getTasksBySemester, type TaskFilter } from '../../db/queries/tasks';
import { setTaskStatus } from '../../db/queries/tasks';
import type { ScheduleEntryWithCourse, TaskWithCourse } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { EmptyState } from '../../components/ui/EmptyState';
import { CourseDot } from '../../components/ui/CourseDot';
import { PriorityLabel } from '../../components/ui/PriorityLabel';
import { IconButton } from '../../components/ui/ListItem';
import { spacing, textScale } from '../../theme/tokens';
import { DAY_NAMES } from '../../utils/dates';
import { classifyTaskDue } from '../../domain/planner/dates';
import { relativeDueLabel } from '../../utils/dates';

type PlannerSegment = 'schedule' | 'tasks';

const TASK_FILTERS: Array<{ value: TaskFilter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'today', label: 'Hari ini' },
  { value: 'upcoming', label: 'Mendatang' },
  { value: 'done', label: 'Selesai' },
];

export function PlannerScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const router = useRouter();

  const [segment, setSegment] = useState<PlannerSegment>('schedule');
  const [schedule, setSchedule] = useState<ScheduleEntryWithCourse[]>([]);
  const [tasks, setTasks] = useState<TaskWithCourse[]>([]);
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');

  const load = useCallback(async () => {
    const settings = await getSettings(db);
    if (!settings.active_semester_id) {
      setSchedule([]);
      setTasks([]);
      return;
    }
    const [sched, allTasks] = await Promise.all([
      getScheduleBySemester(db, settings.active_semester_id),
      getTasksBySemester(db, settings.active_semester_id),
    ]);
    setSchedule(sched);
    setTasks(allTasks);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  const toggleTask = async (task: TaskWithCourse) => {
    await setTaskStatus(db, task.id, task.status === 'done' ? 'open' : 'done');
    load();
  };

  const filteredTasks = useMemo(() => filterTasks(tasks, taskFilter), [tasks, taskFilter]);

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>Planner</Text>
        <IconButton
          icon="add"
          label="Tambah"
          onPress={() =>
            segment === 'schedule'
              ? router.push('/planner/schedule/new')
              : router.push('/planner/task/new')
          }
        />
      </View>

      <View style={styles.segmentWrap}>
        <SegmentedControl<PlannerSegment>
          options={[
            { value: 'schedule', label: 'Jadwal' },
            { value: 'tasks', label: 'Tugas' },
          ]}
          value={segment}
          onChange={setSegment}
        />
      </View>

      {segment === 'schedule' ? (
        <ScheduleList schedule={schedule} onAdd={() => router.push('/planner/schedule/new')} />
      ) : (
        <>
          <View style={styles.filters}>
            <FilterTabs options={TASK_FILTERS} value={taskFilter} onChange={setTaskFilter} />
          </View>
          <TaskList
            tasks={filteredTasks}
            onToggle={toggleTask}
            onOpen={(task) => router.push(`/planner/task/${task.id}`)}
            onAdd={() => router.push('/planner/task/new')}
          />
        </>
      )}
    </View>
  );
}

function ScheduleList({
  schedule,
  onAdd,
}: {
  schedule: ScheduleEntryWithCourse[];
  onAdd: () => void;
}) {
  const { tokens } = useTheme();
  const router = useRouter();

  // Days ordered starting from today (today first), then week rotation.
  const groups = useMemo(() => {
    const today = new Date();
    const todayIndex = (today.getDay() + 6) % 7;
    const order = Array.from({ length: 7 }, (_, i) => (todayIndex + i) % 7);
    return order
      .map((weekday) => ({
        weekday,
        entries: schedule.filter((e) => e.weekday === weekday),
      }))
      .filter((g) => g.entries.length > 0);
  }, [schedule]);

  if (groups.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} style={{ flex: 1 }}>
        <EmptyState
          title="Belum ada jadwal di hari ini."
          body="Tambah jadwal kelas atau blok belajar buat pekan ini."
          actionLabel="Tambah jadwal"
          onAction={onAdd}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {groups.map((group) => (
        <View key={group.weekday} style={styles.dayGroup}>
          <Text style={[styles.dayLabel, { color: tokens.textSecondary }]}>
            {DAY_NAMES[group.weekday]}
          </Text>
          {group.entries.map((entry) => (
            <Pressable
              key={entry.id}
              onPress={() => router.push(`/planner/schedule/${entry.id}`)}
              style={({ pressed }) => [styles.entryRow, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.entryTime}>
                <Text style={[styles.entryStart, { color: tokens.textPrimary }]}>
                  {entry.start_time}
                </Text>
                <Text style={[styles.entryEnd, { color: tokens.textTertiary }]}>
                  {entry.end_time}
                </Text>
              </View>
              <View style={styles.entryBody}>
                <View style={styles.entryTitleRow}>
                  {entry.type === 'class' ? (
                    <CourseDot colorKey={entry.course_color_key ?? 'slate'} size={8} />
                  ) : (
                    <Ionicons name="book-outline" size={10} color={tokens.textTertiary} />
                  )}
                  <Text style={[styles.entryTitle, { color: tokens.textPrimary }]}>
                    {entry.title}
                  </Text>
                </View>
                <Text style={[styles.entryMeta, { color: tokens.textSecondary }]}>
                  {entry.type === 'study' ? 'Study' : entry.course_name ?? 'Kelas'}
                  {entry.location ? ` · ${entry.location}` : ''}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function TaskList({
  tasks,
  onToggle,
  onOpen,
  onAdd,
}: {
  tasks: TaskWithCourse[];
  onToggle: (task: TaskWithCourse) => void;
  onOpen: (task: TaskWithCourse) => void;
  onAdd: () => void;
}) {
  const { tokens } = useTheme();
  const today = new Date();

  if (tasks.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} style={{ flex: 1 }}>
        <EmptyState
          title="Belum ada tugas di filter ini."
          body="Tambah tugas biar deadline-nya nggak kelewat."
          actionLabel="Tambah tugas"
          onAction={onAdd}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      {tasks.map((task) => {
        const done = task.status === 'done';
        const bucket = classifyTaskDue(task.due_at, today);
        const overdue = !done && bucket === 'overdue';
        return (
          <Pressable
            key={task.id}
            onPress={() => onOpen(task)}
            style={({ pressed }) => [
              styles.taskRow,
              { borderBottomColor: tokens.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              onPress={() => onToggle(task)}
              hitSlop={10}
              style={[styles.checkbox, { borderColor: done ? tokens.success : tokens.borderStrong }]}
            >
              {done ? (
                <Ionicons name="checkmark" size={14} color={tokens.success} />
              ) : null}
            </Pressable>
            <View style={styles.taskBody}>
              <Text
                style={[
                  styles.taskTitle,
                  { color: done ? tokens.textTertiary : tokens.textPrimary },
                  done && styles.taskDone,
                ]}
              >
                {task.title}
              </Text>
              <View style={styles.taskMeta}>
                {task.course_name ? (
                  <View style={styles.taskCourse}>
                    <CourseDot colorKey={task.course_color_key ?? 'slate'} size={7} />
                    <Text style={{ color: tokens.textSecondary, fontSize: textScale.caption }}>
                      {task.course_name}
                    </Text>
                  </View>
                ) : null}
                <Text
                  style={[
                    styles.taskDue,
                    {
                      color: overdue
                        ? tokens.danger
                        : task.due_at
                          ? tokens.textSecondary
                          : tokens.textTertiary,
                    },
                  ]}
                >
                  {overdue
                    ? 'Terlambat'
                    : task.due_at
                      ? taskDueLabel(task.due_at, today)
                      : 'Tanpa deadline'}
                </Text>
              </View>
            </View>
            <PriorityLabel priority={task.priority} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function taskDueLabel(dueAtIso: string, now: Date): string {
  return relativeDueLabel(dueAtIso, now);
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: textScale.screenTitle, fontWeight: '700' },
  segmentWrap: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  filters: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md },
  dayGroup: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  dayLabel: { fontSize: textScale.label, fontWeight: '600', marginBottom: spacing.sm },
  entryRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.md,
    minHeight: 56,
  },
  entryTime: { width: 48, alignItems: 'flex-end', gap: 1 },
  entryStart: { fontSize: textScale.bodyStrong, fontWeight: '600' },
  entryEnd: { fontSize: textScale.caption },
  entryBody: { flex: 1, gap: 2 },
  entryTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  entryTitle: { fontSize: textScale.body, fontWeight: '500' },
  entryMeta: { fontSize: textScale.caption },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskBody: { flex: 1, gap: 3 },
  taskTitle: { fontSize: textScale.body, fontWeight: '500' },
  taskDone: { textDecorationLine: 'line-through' },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  taskCourse: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  taskDue: { fontSize: textScale.caption },
});
