import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getCourseWithEstimate, deleteCourse, getLinkedRowCounts } from '../../db/queries/courses';
import { getGradeComponents } from '../../db/queries/grades';
import { getScheduleBySemester } from '../../db/queries/schedule';
import { filterTasks, getTasksBySemester } from '../../db/queries/tasks';
import { getSettings } from '../../db/queries/settings';
import type { CourseWithEstimate, GradeComponentRow, ScheduleEntryWithCourse, TaskWithCourse } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { Section } from '../../components/layout/Section';
import { CourseDot } from '../../components/ui/CourseDot';
import { EmptyState } from '../../components/ui/EmptyState';
import { ListItem } from '../../components/ui/ListItem';
import { AppButton } from '../../components/ui/AppButton';
import { PriorityLabel } from '../../components/ui/PriorityLabel';
import { formatNumber } from '../../utils/numbers';
import { formatShortDate, formatTimeRange, toAppWeekday, toHHmm } from '../../utils/dates';
import { DAY_NAMES } from '../../utils/dates';
import { spacing, textScale } from '../../theme/tokens';

export function CourseDetailScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  const [course, setCourse] = useState<CourseWithEstimate | null>(null);
  const [components, setComponents] = useState<GradeComponentRow[]>([]);
  const [schedule, setSchedule] = useState<ScheduleEntryWithCourse[]>([]);
  const [tasks, setTasks] = useState<TaskWithCourse[]>([]);

  const load = useCallback(async () => {
    if (!courseId) return;
    const settings = await getSettings(db);
    const [c, comps, sched, allTasks] = await Promise.all([
      getCourseWithEstimate(db, courseId),
      getGradeComponents(db, courseId),
      settings.active_semester_id
        ? getScheduleBySemester(db, settings.active_semester_id)
        : Promise.resolve([]),
      settings.active_semester_id
        ? getTasksBySemester(db, settings.active_semester_id)
        : Promise.resolve([]),
    ]);
    setCourse(c);
    setComponents(comps);
    setSchedule(sched.filter((s) => s.course_id === courseId));
    setTasks(filterTasks(allTasks.filter((t) => t.course_id === courseId), 'all'));
  }, [db, courseId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  if (!course) {
    return (
      <View style={{ flex: 1, backgroundColor: tokens.background }}>
        <EmptyState title="Mata kuliah tidak ditemukan" />
      </View>
    );
  }

  const weightComplete = course.weightTotal === 100;
  const todayWeekday = toAppWeekday(new Date());
  const todaysSchedule = schedule.filter((s) => s.weekday === todayWeekday);

  const confirmDelete = async () => {
    const counts = await getLinkedRowCounts(db, courseId);
    const extra =
      counts.schedule + counts.tasks + counts.focus > 0
        ? `\n\n${counts.tasks} tugas, ${counts.schedule} jadwal, ${counts.focus} sesi fokus terhubung akan tetap ada tanpa kaitan ke matkul ini.`
        : '';
    Alert.alert(
      'Hapus mata kuliah?',
      `Komponen nilai untuk mata kuliah ini ikut terhapus. Tugas dan jadwal yang terhubung tetap ada, tapi tidak lagi terhubung ke matkul.${extra}`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await deleteCourse(db, courseId);
            router.back();
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ padding: spacing.xl, gap: spacing.xxl, paddingBottom: 40 }}
    >
      {/* Summary */}
      <View style={styles.summaryHeader}>
        <CourseDot colorKey={course.color_key} size={14} />
        <Text style={[styles.courseName, { color: tokens.textPrimary }]}>{course.name}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/courses/${course.id}/edit`)}
          hitSlop={8}
        >
          <Ionicons name="pencil" size={20} color={tokens.accent} />
        </Pressable>
      </View>

      <View style={styles.metaGrid}>
        <MetaCell label="SKS" value={String(course.sks)} />
        <MetaCell label="Kode" value={course.code ?? '—'} />
        <MetaCell label="Dosen" value={course.lecturer ?? '—'} wide />
        <MetaCell label="Ruangan" value={course.default_room ?? '—'} wide />
      </View>

      {todaysSchedule.length > 0 ? (
        <Text style={[styles.nextClass, { color: tokens.textSecondary }]}>
          {DAY_NAMES[todayWeekday]} ini:{' '}
          {todaysSchedule.map((s) => formatTimeRange(s.start_time, s.end_time)).join(', ')}
        </Text>
      ) : null}

      {/* Grade summary */}
      <View style={[styles.gradeCard, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <Text style={[styles.gradeScore, { color: tokens.textPrimary }]}>
          {course.estimatedFinal != null
            ? formatNumber(course.estimatedFinal)
            : '—'}
        </Text>
        <Text style={[styles.gradeMeta, { color: tokens.textSecondary }]}>
          {course.estimatedGradePoint != null && course.estimatedLabel
            ? `Est. ${course.estimatedLabel} / ${formatNumber(course.estimatedGradePoint, 1)}`
            : 'Estimasi belum bisa dihitung'}
        </Text>
        <Text style={[styles.disclaimer, { color: tokens.textTertiary }]}>
          Estimasi, bukan nilai resmi.
        </Text>
      </View>

      {/* Grade components */}
      <Section
        title="Nilai"
        action={
          <Pressable onPress={() => router.push(`/courses/${course.id}/grade-scale`)} hitSlop={6}>
            <Text style={{ color: tokens.accent, fontSize: textScale.label, fontWeight: '600' }}>
              Atur skala nilai
            </Text>
          </Pressable>
        }
      >
        {components.length === 0 ? (
          <Text style={{ color: tokens.textTertiary, fontSize: textScale.body }}>
            Belum ada komponen nilai.
          </Text>
        ) : (
          <View style={[styles.listSurface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
            {components.map((c, index) => (
              <Pressable
                key={c.id}
                onPress={() => router.push(`/courses/${course.id}/components/${c.id}`)}
                style={({ pressed }) => [
                  styles.componentRow,
                  index > 0 && { borderTopWidth: 1, borderTopColor: tokens.border },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <View style={styles.componentTexts}>
                  <Text style={[styles.componentName, { color: tokens.textPrimary }]}>{c.name}</Text>
                  <Text style={[styles.componentScore, { color: c.score != null ? tokens.textSecondary : tokens.textTertiary }]}>
                    {c.score != null ? formatNumber(c.score) : 'Belum ada nilai'}
                  </Text>
                </View>
                <Text style={[styles.componentWeight, { color: tokens.textSecondary }]}>
                  {c.weight_percent}%
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {components.length > 0 ? (
          <View style={styles.summaryLines}>
            <SummaryLine label="Total bobot" value={`${course.weightTotal}%`} />
            {!weightComplete ? (
              <Text style={[styles.warning, { color: tokens.warning }]}>
                Total bobot {course.weightTotal}%. Lengkapi sampai 100% supaya estimasi akhir lebih jelas.
              </Text>
            ) : null}
            <SummaryLine
              label="Performa saat ini"
              value={course.currentPerformance != null ? formatNumber(course.currentPerformance) : '—'}
            />
            <SummaryLine
              label="Kontribusi tercatat"
              value={course.recordedContribution != null ? formatNumber(course.recordedContribution) : '—'}
            />
            <SummaryLine
              label="Estimasi nilai akhir"
              value={course.estimatedFinal != null ? formatNumber(course.estimatedFinal) : '—'}
            />
          </View>
        ) : null}

        {components.length === 0 ? (
          <Text style={[styles.hint, { color: tokens.textTertiary }]}>
            Tambah komponen kayak UTS, UAS, atau Tugas, terus kasih bobotnya.
          </Text>
        ) : null}

        <AppButton
          label="Tambah komponen"
          variant="secondary"
          icon={<Ionicons name="add" size={18} color={tokens.accent} />}
          onPress={() => router.push(`/courses/${course.id}/components/new`)}
        />
      </Section>

      {/* Related schedule */}
      <Section title="Jadwal">
        {schedule.length === 0 ? (
          <Text style={{ color: tokens.textTertiary, fontSize: textScale.body }}>
            Belum ada jadwal untuk matkul ini.
          </Text>
        ) : (
          schedule.map((s) => (
            <ListItem
              key={s.id}
              title={s.title}
              subtitle={`${DAY_NAMES[s.weekday]}, ${formatTimeRange(s.start_time, s.end_time)}${s.location ? ` · ${s.location}` : ''}`}
              onPress={() => router.push(`/planner/schedule/${s.id}`)}
            />
          ))
        )}
      </Section>

      {/* Related tasks */}
      <Section title="Tugas terkait">
        {tasks.length === 0 ? (
          <Text style={{ color: tokens.textTertiary, fontSize: textScale.body }}>
            Belum ada tugas untuk matkul ini.
          </Text>
        ) : (
          tasks.map((t) => (
            <ListItem
              key={t.id}
              title={t.title}
              subtitle={t.due_at ? dueText(t.due_at) : 'Tanpa deadline'}
              trailing={<PriorityLabel priority={t.priority} />}
              onPress={() => router.push(`/planner/task/${t.id}`)}
            />
          ))
        )}
      </Section>

      <AppButton label="Hapus mata kuliah" variant="danger" onPress={confirmDelete} />
    </ScrollView>
  );
}

function MetaCell({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.metaCell, wide && styles.metaCellWide]}>
      <Text style={[styles.metaLabel, { color: tokens.textTertiary }]}>{label}</Text>
      <Text style={[styles.metaValue, { color: tokens.textPrimary }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View style={styles.summaryLine}>
      <Text style={[styles.summaryLabel, { color: tokens.textSecondary }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: tokens.textPrimary }]}>{value}</Text>
    </View>
  );
}

function dueText(dueAtIso: string): string {
  const due = new Date(dueAtIso);
  if (Number.isNaN(due.getTime())) return 'Deadline tidak valid';
  const today = new Date();
  const sameDay =
    due.getFullYear() === today.getFullYear() &&
    due.getMonth() === today.getMonth() &&
    due.getDate() === today.getDate();
  const date = sameDay ? 'Hari ini' : formatShortDate(due);
  return `${date}, ${toHHmm(due)}`;
}

const styles = StyleSheet.create({
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  courseName: { flex: 1, fontSize: textScale.screenTitle, fontWeight: '700' },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaCell: { minWidth: '30%' },
  metaCellWide: { width: '100%' },
  metaLabel: { fontSize: textScale.caption },
  metaValue: { fontSize: textScale.body, fontWeight: '500', marginTop: 1 },
  nextClass: { fontSize: textScale.caption },
  gradeCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 2,
  },
  gradeScore: { fontSize: 28, fontWeight: '700' },
  gradeMeta: { fontSize: textScale.body },
  disclaimer: { fontSize: textScale.caption },
  listSurface: { borderRadius: 12, borderWidth: 1, paddingHorizontal: spacing.lg },
  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    gap: spacing.md,
  },
  componentTexts: { flex: 1, gap: 1 },
  componentName: { fontSize: textScale.body, fontWeight: '500' },
  componentScore: { fontSize: textScale.caption },
  componentWeight: { fontSize: textScale.body, fontWeight: '600' },
  summaryLines: { gap: 4, paddingHorizontal: 2 },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  summaryLabel: { fontSize: textScale.body },
  summaryValue: { fontSize: textScale.bodyStrong, fontWeight: '600' },
  warning: { fontSize: textScale.caption, lineHeight: 18 },
  hint: { fontSize: textScale.caption, lineHeight: 18 },
});
