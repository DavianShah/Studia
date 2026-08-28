import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getHabits, getHabitLogsInRange, toggleCheckHabit, upsertHabitLog } from '../../db/queries/habits';
import type { HabitLogRow, HabitRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { SevenDayBars } from '../../components/charts/SevenDayBars';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconButton } from '../../components/ui/ListItem';
import {
  calculateDailyCompletionRatios,
  calculateStreak,
  calculateWeeklyCompletion,
} from '../../domain/habits/calculations';
import { lastLocalDates, toLocalDateString } from '../../utils/dates';
import { DAY_LETTERS } from '../../utils/dates';
import { spacing, textScale } from '../../theme/tokens';

export function HabitsScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const router = useRouter();

  const [habits, setHabits] = useState<HabitRow[]>([]);
  const [logs, setLogs] = useState<HabitLogRow[]>([]);

  const load = useCallback(async () => {
    const today = toLocalDateString();
    const weekStart = lastLocalDates(7, today)[0];
    const [habitList, logList] = await Promise.all([
      getHabits(db, false),
      getHabitLogsInRange(db, weekStart, today),
    ]);
    setHabits(habitList);
    setLogs(logList);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  const today = toLocalDateString();

  const weekly = useMemo(
    () =>
      calculateWeeklyCompletion(
        habits.map((h) => ({
          id: h.id,
          measurementType: h.measurement_type,
          targetValue: h.target_value,
          targetFrequency: h.target_frequency,
          isActive: h.is_active === 1,
        })),
        logs.map((l) => ({ habitId: l.habit_id, logDate: l.log_date, value: l.value })),
        today,
      ),
    [habits, logs, today],
  );

  const dailyRatios = useMemo(
    () =>
      calculateDailyCompletionRatios(
        habits.map((h) => ({
          id: h.id,
          measurementType: h.measurement_type,
          targetValue: h.target_value,
          targetFrequency: h.target_frequency,
          isActive: h.is_active === 1,
        })),
        logs.map((l) => ({ habitId: l.habit_id, logDate: l.log_date, value: l.value })),
        today,
      ),
    [habits, logs, today],
  );

  const bars = lastLocalDates(7, today).map((date) => {
    const d = new Date(date + 'T00:00:00');
    return { date, label: DAY_LETTERS[(d.getDay() + 6) % 7], value: dailyRatios.get(date) ?? 0 };
  });

  const valueFor = (habitId: string) => {
    const log = logs.find((l) => l.habit_id === habitId && l.log_date === today);
    return log?.value ?? 0;
  };

  const logToday = async (habit: HabitRow, nextValue: number) => {
    await upsertHabitLog(db, habit.id, Math.max(0, nextValue));
    load();
  };

  const toggleCheck = async (habit: HabitRow) => {
    await toggleCheckHabit(db, habit.id);
    load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>Study Habits</Text>
        <IconButton icon="add" label="Tambah habit" onPress={() => router.push('/habits/new')} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Weekly progress */}
        <View
          style={[
            styles.progressBlock,
            { backgroundColor: tokens.surface, borderColor: tokens.border },
          ]}
        >
          <View style={styles.progressHeader}>
            <Text style={{ color: tokens.textSecondary, fontSize: textScale.body }}>
              Progress minggu ini
            </Text>
            <Text style={[styles.percent, { color: tokens.accent }]}>
              {Math.round(weekly.ratio * 100)}%
            </Text>
          </View>
          {habits.length > 0 ? (
            <>
              <SevenDayBars bars={bars} todayDate={today} emptyCaption="Belum ada log minggu ini." />
              <Text style={{ color: tokens.textTertiary, fontSize: textScale.caption }}>
                {weekly.completed} dari {weekly.expected} target tercapai
              </Text>
            </>
          ) : null}
        </View>

        {habits.length === 0 ? (
          <EmptyState
            title="Belum ada habit"
            body="Bikin satu habit yang emang mau lu pantau. Gak perlu banyak."
            actionLabel="Buat habit"
            onAction={() => router.push('/habits/new')}
          />
        ) : (
          <View
            style={[
              styles.list,
              { backgroundColor: tokens.surface, borderColor: tokens.border },
            ]}
          >
            {habits.map((habit) => (
              <HabitRowView
                key={habit.id}
                habit={habit}
                todayValue={valueFor(habit.id)}
                logs={logs}
                today={today}
                onToggle={toggleCheck}
                onLog={logToday}
                onOpen={() => router.push(`/habits/${habit.id}`)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function HabitRowView({
  habit,
  todayValue,
  logs,
  today,
  onToggle,
  onLog,
  onOpen,
}: {
  habit: HabitRow;
  todayValue: number;
  logs: HabitLogRow[];
  today: string;
  onToggle: (habit: HabitRow) => void;
  onLog: (habit: HabitRow, value: number) => void;
  onOpen: () => void;
}) {
  const { tokens } = useTheme();
  const isCheck = habit.measurement_type === 'check';
  const done = isCheck ? todayValue >= 1 : todayValue >= habit.target_value;

  const streak = useMemo(() => {
    if (habit.measurement_type !== 'check' || habit.target_frequency !== 'daily') return 0;
    const byDate = new Map(logs.filter((l) => l.habit_id === habit.id).map((l) => [l.log_date, l.value]));
    return calculateStreak(
      {
        id: habit.id,
        measurementType: habit.measurement_type,
        targetValue: habit.target_value,
        targetFrequency: habit.target_frequency,
        isActive: habit.is_active === 1,
      },
      byDate,
      today,
    );
  }, [habit, logs, today]);

  const unitLabel =
    habit.measurement_type === 'minutes' ? 'menit' : habit.measurement_type === 'count' ? 'kali' : '';
  const step = habit.measurement_type === 'minutes' ? 10 : 1;

  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [styles.habitRow, pressed && { opacity: 0.8 }]}>
      <View style={styles.habitBody}>
        <Text style={[styles.habitTitle, { color: tokens.textPrimary }]}>{habit.title}</Text>
        <Text style={[styles.habitMeta, { color: tokens.textSecondary }]}>
          {habit.target_frequency === 'daily' ? 'Target harian' : 'Target mingguan'}
          {habit.measurement_type === 'check' && habit.target_frequency === 'daily' && streak > 0
            ? ` · Streak ${streak} hari`
            : ''}
        </Text>
      </View>

      {isCheck ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          onPress={() => onToggle(habit)}
          hitSlop={10}
          style={[
            styles.checkCircle,
            { borderColor: done ? tokens.success : tokens.borderStrong },
            done && { backgroundColor: tokens.success },
          ]}
        >
          {done ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
        </Pressable>
      ) : (
        <View style={styles.counter}>
          <Pressable
            onPress={() => onLog(habit, todayValue - step)}
            hitSlop={8}
            style={[styles.stepButton, { borderColor: tokens.border }]}
          >
            <Ionicons name="remove" size={16} color={tokens.textSecondary} />
          </Pressable>
          <Text style={[styles.counterValue, { color: tokens.textPrimary }]} numberOfLines={1}>
            {Math.round(todayValue)} / {habit.target_value}
          </Text>
          <Pressable
            onPress={() => onLog(habit, todayValue + step)}
            hitSlop={8}
            style={[styles.stepButton, { borderColor: done ? tokens.success : tokens.border }]}
          >
            <Ionicons name="add" size={16} color={done ? tokens.success : tokens.textSecondary} />
          </Pressable>
        </View>
      )}
      {!isCheck ? (
        <Text style={[styles.unit, { color: tokens.textTertiary }]}>{unitLabel}</Text>
      ) : null}
    </Pressable>
  );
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
  progressBlock: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: 12,
    gap: spacing.sm,
  },
  percent: { fontSize: textScale.bodyStrong, fontWeight: '700' },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: {
    marginHorizontal: spacing.xl,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 60,
  },
  habitBody: { flex: 1, gap: 2 },
  habitTitle: { fontSize: textScale.body, fontWeight: '500' },
  habitMeta: { fontSize: textScale.caption },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterValue: { fontSize: textScale.body, fontWeight: '600', minWidth: 64, textAlign: 'center' },
  unit: { fontSize: textScale.caption, width: 36 },
});
