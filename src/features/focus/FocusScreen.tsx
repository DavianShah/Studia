import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { getCoursesBySemester } from '../../db/queries/courses';
import { createFocusSession, getFocusMinutesForDate } from '../../db/queries/focus';
import type { CourseRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { SelectField, courseOptions } from '../../components/ui/SelectField';
import { useFocusTimer } from './useFocusTimer';
import { spacing, textScale } from '../../theme/tokens';
import { formatNumber } from '../../utils/numbers';

export function FocusScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();

  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [todayStats, setTodayStats] = useState({ sessions: 0, minutes: 0 });
  const [settings, setSettings] = useState({
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
  });

  const commitSession = useCallback(
    async (run: { startedAt: number; endedAt: number; plannedMinutes: number; actualMinutes: number }) => {
      try {
        const appSettings = await getSettings(db);
        if (!appSettings.active_semester_id) return;
        await createFocusSession(db, {
          semesterId: appSettings.active_semester_id,
          courseId: selectedCourseId,
          startedAt: new Date(run.startedAt).toISOString(),
          endedAt: new Date(run.endedAt).toISOString(),
          plannedMinutes: run.plannedMinutes,
          actualMinutes: run.actualMinutes,
        });
        refreshToday();
      } catch {
        // never crash the timer on a failed save; show a short message next tick
      }
    },
    [db, selectedCourseId],
  );

  const timer = useFocusTimer(commitSession);

  const refreshToday = useCallback(async () => {
    try {
      const appSettings = await getSettings(db);
      if (!appSettings.active_semester_id) return;
      const stats = await getFocusMinutesForDate(db, appSettings.active_semester_id);
      setTodayStats(stats);
    } catch {
      // ignore
    }
  }, [db]);

  const loadSettings = useCallback(async () => {
    try {
      const appSettings = await getSettings(db);
      const next = {
        focusMinutes: appSettings.focus_minutes,
        shortBreakMinutes: appSettings.short_break_minutes,
        longBreakMinutes: appSettings.long_break_minutes,
        longBreakInterval: appSettings.long_break_interval,
      };
      setSettings(next);
      timer.applySettings(next);
      const semesterId = appSettings.active_semester_id;
      if (semesterId) {
        setCourses(await getCoursesBySemester(db, semesterId));
      } else {
        setCourses([]);
      }
    } catch {
      // ignore
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
      refreshToday();
    }, [loadSettings, refreshToday]),
  );

  const snapshot = timer.snapshot;
  const isFocusPhase = snapshot.phase === 'focus';
  const phaseLabel =
    snapshot.phase === 'focus'
      ? 'Fokus'
      : snapshot.phase === 'short_break'
        ? 'Istirahat pendek'
        : 'Istirahat panjang';

  const confirmFinishEarly = () => {
    Alert.alert(
      'Selesaiin sesi sekarang?',
      'Waktu aktual tetap dicatat kalau sesi disimpan sebagai selesai.',
      [
        { text: 'Lanjut fokus', style: 'cancel' },
        {
          text: 'Selesai',
          style: 'destructive',
          onPress: () => {
            const run = timer.finishEarly();
            if (run) commitSession(run);
          },
        },
      ],
    );
  };

  const idle = snapshot.status === 'idle';

  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>Fokus</Text>
      </View>

      <View style={styles.body}>
        {idle ? (
          <>
            <View style={styles.idleBlock}>
              <Text style={[styles.idleDuration, { color: tokens.textPrimary }]}>
                {settings.focusMinutes} menit fokus
              </Text>
              <Text style={[styles.idleHint, { color: tokens.textTertiary }]}>
                {settings.shortBreakMinutes} mnt istirahat pendek ·{' '}
                {settings.longBreakMinutes} mnt istirahat panjang tiap{' '}
                {settings.longBreakInterval} sesi
              </Text>
            </View>
            <SelectField
              label="Pilih mata kuliah (opsional)"
              value={selectedCourseId}
              options={courseOptions(courses)}
              onChange={setSelectedCourseId}
              placeholder="Tanpa matkul"
              clearable
            />
            <AppButton
              label="Mulai"
              icon={<Ionicons name="play" size={18} color={tokens.onAccent} />}
              onPress={() => timer.startFocus(selectedCourseId)}
            />
          </>
        ) : (
          <View style={styles.runningBlock}>
            <Text style={[styles.phaseLabel, { color: tokens.textSecondary }]}>{phaseLabel}</Text>

            {/* thin linear progress, no glow */}
            <View style={[styles.progressTrack, { backgroundColor: tokens.graphTrack }]}>
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: isFocusPhase ? tokens.accent : tokens.success, width: `${timer.progress * 100}%` },
                ]}
              />
            </View>

            <Text style={[styles.countdown, { color: tokens.textPrimary }]}>{timer.countdown}</Text>
            <Text style={[styles.courseLabel, { color: tokens.textSecondary }]}>
              {snapshot.selectedCourseId
                ? courses.find((c) => c.id === snapshot.selectedCourseId)?.name ?? ''
                : ''}
            </Text>

            <View style={styles.controls}>
              {snapshot.status === 'running' ? (
                <>
                  <AppButton
                    label="Pause"
                    variant="secondary"
                    icon={<Ionicons name="pause" size={18} color={tokens.textPrimary} />}
                    onPress={timer.pause}
                    style={styles.controlButton}
                  />
                  <AppButton
                    label="Selesai"
                    variant="secondary"
                    onPress={isFocusPhase ? confirmFinishEarly : () => timer.reset()}
                    style={styles.controlButton}
                  />
                  <AppButton
                    label="Reset"
                    variant="ghost"
                    onPress={timer.reset}
                    style={styles.controlButton}
                  />
                </>
              ) : snapshot.status === 'paused' ? (
                <>
                  <AppButton
                    label="Lanjut"
                    icon={<Ionicons name="play" size={18} color={tokens.onAccent} />}
                    onPress={timer.resume}
                    style={styles.controlButton}
                  />
                  <AppButton
                    label="Selesai"
                    variant="secondary"
                    onPress={isFocusPhase ? confirmFinishEarly : () => timer.reset()}
                    style={styles.controlButton}
                  />
                </>
              ) : null}
            </View>

            {!isFocusPhase ? (
              <AppButton
                label="Lewati istirahat"
                variant="ghost"
                onPress={timer.skipBreak}
              />
            ) : null}
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <View style={[styles.statsCard, { borderColor: tokens.border }]}>
          <View style={styles.statCol}>
            <Text style={[styles.statValue, { color: tokens.textPrimary }]}>
              {todayStats.sessions}
            </Text>
            <Text style={[styles.statLabel, { color: tokens.textTertiary }]}>Sesi hari ini</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: tokens.border }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statValue, { color: tokens.textPrimary }]}>
              {formatNumber(todayStats.minutes, 0)} mnt
            </Text>
            <Text style={[styles.statLabel, { color: tokens.textTertiary }]}>Total hari ini</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: textScale.screenTitle, fontWeight: '700' },
  body: { flex: 1, paddingHorizontal: spacing.xl, gap: spacing.lg },
  idleBlock: { alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.sm },
  idleDuration: { fontSize: 22, fontWeight: '700' },
  idleHint: { fontSize: textScale.caption, textAlign: 'center' },
  runningBlock: { alignItems: 'center', gap: spacing.lg, paddingTop: spacing.xxl },
  phaseLabel: { fontSize: textScale.label, fontWeight: '600' },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 2 },
  countdown: { fontSize: 56, fontWeight: '700', fontVariant: ['tabular-nums'] },
  courseLabel: { fontSize: textScale.body, minHeight: 22 },
  controls: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  controlButton: { flex: 1 },
  footer: { padding: spacing.xl },
  statsCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: spacing.lg,
  },
  statCol: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: textScale.bodyStrong, fontWeight: '700' },
  statLabel: { fontSize: textScale.caption },
  statDivider: { width: 1 },
});
