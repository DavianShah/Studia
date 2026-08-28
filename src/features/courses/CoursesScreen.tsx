import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { getSemester } from '../../db/queries/semesters';
import { getCoursesWithEstimates } from '../../db/queries/courses';
import { getScheduleBySemester } from '../../db/queries/schedule';
import { nextOccurrence } from '../../domain/planner/dates';
import type { CourseWithEstimate } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { CourseDot } from '../../components/ui/CourseDot';
import { EmptyState } from '../../components/ui/EmptyState';
import { Divider } from '../../components/layout/Section';
import { IconButton, ListItem } from '../../components/ui/ListItem';
import { spacing, textScale } from '../../theme/tokens';
import { formatNumber } from '../../utils/numbers';

export function CoursesScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const router = useRouter();

  const [courses, setCourses] = useState<CourseWithEstimate[]>([]);
  const [semesterName, setSemesterName] = useState<string | null>(null);
  const [nextSchedule, setNextSchedule] = useState<Map<string, string>>(new Map());

  const load = useCallback(async () => {
    const settings = await getSettings(db);
    if (!settings.active_semester_id) {
      setCourses([]);
      setSemesterName(null);
      setNextSchedule(new Map());
      return;
    }
    const [list, sems, schedule] = await Promise.all([
      getCoursesWithEstimates(db, settings.active_semester_id),
      getSemester(db, settings.active_semester_id),
      getScheduleBySemester(db, settings.active_semester_id),
    ]);
    setCourses(list);
    setSemesterName(sems?.name ?? null);
    const byCourse = new Map<string, { daysAhead: number; label: string }>();
    for (const entry of schedule) {
      if (!entry.course_id) continue;
      const occ = nextOccurrence(entry.weekday, entry.start_time);
      const existing = byCourse.get(entry.course_id);
      if (!existing || occ.daysAhead < existing.daysAhead) {
        byCourse.set(entry.course_id, occ);
      }
    }
    const labelMap = new Map<string, string>();
    for (const [courseId, occ] of byCourse) labelMap.set(courseId, occ.label);
    setNextSchedule(labelMap);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <View style={styles.header}>
        <View style={styles.headerTexts}>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>Mata Kuliah</Text>
          {semesterName ? (
            <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>{semesterName}</Text>
          ) : null}
        </View>
        <IconButton
          icon="add"
          label="Tambah mata kuliah"
          onPress={() => router.push('/courses/new')}
        />
      </View>

      <FlatList
        data={courses}
        keyExtractor={(c) => c.id}
        ItemSeparatorComponent={() => <Divider />}
        contentContainerStyle={courses.length === 0 ? { flexGrow: 1 } : { paddingBottom: spacing.xxl }}
        ListEmptyComponent={
          <EmptyState
            title="Belum ada mata kuliah"
            body="Tambah matkul semester ini biar jadwal dan nilai bisa mulai dilacak."
            actionLabel="Tambah mata kuliah"
            onAction={() => router.push('/courses/new')}
          />
        }
        renderItem={({ item }) => (
          <ListItem
            title={item.name}
            subtitle={courseSubtitle(item, nextSchedule.get(item.id))}
            leading={<CourseDot colorKey={item.color_key} />}
            onPress={() => router.push(`/courses/${item.id}`)}
          />
        )}
      />
    </View>
  );
}

function courseSubtitle(course: CourseWithEstimate, nextSchedule?: string): string {
  const sks = `${course.sks} SKS`;
  const schedule = nextSchedule ? ` · ${nextSchedule}` : '';
  if (course.estimatedGradePoint != null && course.estimatedLabel) {
    return `${sks}${schedule} · Est. ${course.estimatedLabel} / ${formatNumber(course.estimatedGradePoint, 1)}`;
  }
  return `${sks}${schedule} · Nilai belum cukup`;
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
  headerTexts: { gap: 2 },
  title: { fontSize: textScale.screenTitle, fontWeight: '700' },
  subtitle: { fontSize: textScale.caption },
});
