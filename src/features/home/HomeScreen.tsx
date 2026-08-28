import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { Screen } from '../../components/layout/Screen';
import { Section } from '../../components/layout/Section';
import { StatRow } from '../../components/ui/StatRow';
import { SevenDayBars } from '../../components/charts/SevenDayBars';
import { CourseDot } from '../../components/ui/CourseDot';
import { PriorityLabel } from '../../components/ui/PriorityLabel';
import { IconButton } from '../../components/ui/ListItem';
import { useHomeData } from './useHomeData';
import { formatLongDate, formatTimeRange, relativeDueLabel, toLocalDateString } from '../../utils/dates';
import { formatNumber } from '../../utils/numbers';
import { spacing, textScale } from '../../theme/tokens';

export function HomeScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const { data, loading } = useHomeData();

  if (loading || !data) {
    return <Screen title="Home"><View /></Screen>;
  }

  const semesterLabel = data.semesterName ?? '—';
  const today = toLocalDateString();

  return (
    <Screen
      title="Home"
      headerRight={
        <IconButton icon="settings-outline" label="Pengaturan" onPress={() => router.push('/settings')} />
      }
    >
      {/* Semester + date */}
      <View>
        <Text style={[styles.semester, { color: tokens.textPrimary }]}>{semesterLabel}</Text>
        <Text style={[styles.date, { color: tokens.textSecondary }]}>{formatLongDate()}</Text>
      </View>

      {/* Academic estimates */}
      <View style={[styles.surface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
        <Section title="Estimasi akademik">
          {data.hasEnoughGradeData ? (
            <>
              <StatRow
                label="Estimasi IPS"
                value={data.ips != null ? formatNumber(data.ips) : '—'}
                sub={data.isPartial ? 'Sebagian matkul terhitung' : undefined}
              />
              {data.ipk != null ? (
                <StatRow label="Estimasi IPK" value={formatNumber(data.ipk)} />
              ) : null}
              <StatRow
                label={data.includedSks > 0 ? `${data.includedSks} SKS terhitung` : 'Belum ada SKS terhitung'}
                value={''}
              />
            </>
          ) : (
            <View style={styles.noDataRow}>
              <Text style={{ color: tokens.textSecondary, fontSize: textScale.body }}>
                Data nilai belum cukup
              </Text>
              <Text style={{ color: tokens.textTertiary, fontSize: textScale.caption }}>
                Masukin nilai minimal satu matkul buat mulai lihat estimasi.
              </Text>
            </View>
          )}
        </Section>
      </View>

      {/* Next class */}
      <Section title="Selanjutnya">
        {data.nextClassToday ? (
          <View style={styles.rowItem}>
            <CourseDot colorKey={data.nextClassToday.course_color_key ?? 'slate'} />
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {data.nextClassToday.title}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textSecondary }]}>
                {formatTimeRange(data.nextClassToday.start_time, data.nextClassToday.end_time)}
                {data.nextClassToday.location ? ` · ${data.nextClassToday.location}` : ''}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.emptyLine, { color: tokens.textTertiary }]}>
            Belum ada jadwal lagi hari ini.
          </Text>
        )}
      </Section>

      {/* Nearest task */}
      <Section title="Deadline terdekat">
        {data.nextTask ? (
          <View style={styles.rowItem}>
            <View style={styles.rowTexts}>
              <Text style={[styles.rowTitle, { color: tokens.textPrimary }]}>
                {data.nextTask.course_name ? `${data.nextTask.course_name} — ` : ''}
                {data.nextTask.title}
              </Text>
              <Text style={[styles.rowSub, { color: tokens.textSecondary }]}>
                {data.nextTask.due_at
                  ? relativeDueLabel(data.nextTask.due_at)
                  : 'Tanpa deadline'}
              </Text>
            </View>
            <PriorityLabel priority={data.nextTask.priority} />
          </View>
        ) : (
          <Text style={[styles.emptyLine, { color: tokens.textTertiary }]}>
            Tugas aman. Belum ada deadline terdekat.
          </Text>
        )}
      </Section>

      {/* Study this week */}
      <Section title="Belajar minggu ini">
        <View style={styles.surfaceRow}>
          <View style={styles.surfaceRowHeader}>
            <Text style={[styles.rowSub, { color: tokens.textSecondary }]}>
              {Math.round(data.studyMinutesTotal)} mnt
            </Text>
          </View>
          <SevenDayBars
            bars={data.studyBars}
            todayDate={today}
            emptyCaption="Belum ada sesi fokus minggu ini."
          />
        </View>
      </Section>

      {/* Habits this week */}
      <Section title="Habit minggu ini">
        <View style={styles.surfaceRow}>
          <View style={styles.surfaceRowHeader}>
            <Text style={[styles.rowSub, { color: tokens.textSecondary }]}>
              {data.habitExpected > 0
                ? `${data.habitCompleted} dari ${data.habitExpected} target tercapai`
                : 'Belum ada habit aktif'}
            </Text>
            <Text style={[styles.percent, { color: tokens.accent }]}>
              {Math.round(data.habitRatio * 100)}%
            </Text>
          </View>
          <SevenDayBars
            bars={data.habitBars}
            todayDate={today}
            emptyCaption="Log habit tiap hari buat lihat progres."
          />
        </View>
      </Section>

      {/* Quick actions */}
      <View style={styles.quickActions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/planner/task/new')}
          style={[styles.quickAction, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
        >
          <Ionicons name="add" size={18} color={tokens.accent} />
          <Text style={[styles.quickLabel, { color: tokens.textPrimary }]}>Tambah tugas</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/courses/new')}
          style={[styles.quickAction, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
        >
          <Ionicons name="add" size={18} color={tokens.accent} />
          <Text style={[styles.quickLabel, { color: tokens.textPrimary }]}>Tambah matkul</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(tabs)/focus')}
          style={[styles.quickActionFocus, { backgroundColor: tokens.accent }]}
        >
          <Ionicons name="play" size={16} color={tokens.onAccent} />
          <Text style={[styles.quickLabel, { color: tokens.onAccent }]}>Fokus</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  semester: { fontSize: 18, fontWeight: '700' },
  date: { fontSize: textScale.body, marginTop: 2 },
  surface: { borderWidth: 1, borderRadius: 12, padding: spacing.lg },
  surfaceRow: { gap: spacing.md },
  surfaceRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  percent: { fontSize: textScale.bodyStrong, fontWeight: '700' },
  noDataRow: { gap: 2, paddingVertical: spacing.sm },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 2 },
  rowTexts: { flex: 1, gap: 2 },
  rowTitle: { fontSize: textScale.bodyStrong, fontWeight: '500' },
  rowSub: { fontSize: textScale.caption },
  emptyLine: { fontSize: textScale.body, paddingVertical: 2 },
  quickActions: { flexDirection: 'row', gap: spacing.sm },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
  },
  quickActionFocus: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: 10,
  },
  quickLabel: { fontSize: textScale.body, fontWeight: '600' },
});
