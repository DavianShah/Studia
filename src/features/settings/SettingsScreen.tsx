import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useDatabase } from '../../db/client';
import { getSettings, updateSettings } from '../../db/queries/settings';
import { getSemester } from '../../db/queries/semesters';
import { resetAllData, seedDemoData } from '../../db/seed';
import type { AppSettingsRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { Section, Divider } from '../../components/layout/Section';
import { ListItem } from '../../components/ui/ListItem';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { NumberField } from '../../components/forms/NumberField';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { spacing, textScale } from '../../theme/tokens';
import type { ThemeMode } from '../../types/common';

const THEME_OPTIONS = [
  { value: 'system' as ThemeMode, label: 'Sistem' },
  { value: 'light' as ThemeMode, label: 'Terang' },
  { value: 'dark' as ThemeMode, label: 'Gelap' },
];

export function SettingsScreen() {
  const db = useDatabase();
  const { tokens, mode, setMode } = useTheme();

  const [settings, setSettings] = useState<AppSettingsRow | null>(null);
  const [semesterName, setSemesterName] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [gpa, setGpa] = useState('');
  const [sks, setSks] = useState('');
  const [focusMin, setFocusMin] = useState('25');
  const [shortBreak, setShortBreak] = useState('5');
  const [longBreak, setLongBreak] = useState('15');
  const [longBreakEvery, setLongBreakEvery] = useState('4');
  const [savedFlash, setSavedFlash] = useState(false);

  const load = useCallback(async () => {
    const s = await getSettings(db);
    setSettings(s);
    setDisplayName(s.display_name ?? '');
    setGpa(s.previous_gpa != null ? String(s.previous_gpa) : '');
    setSks(s.previous_sks != null ? String(s.previous_sks) : '');
    setFocusMin(String(s.focus_minutes));
    setShortBreak(String(s.short_break_minutes));
    setLongBreak(String(s.long_break_minutes));
    setLongBreakEvery(String(s.long_break_interval));
    if (s.active_semester_id) {
      const semester = await getSemester(db, s.active_semester_id);
      setSemesterName(semester?.name ?? null);
    } else {
      setSemesterName(null);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  const flashSaved = () => {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1600);
  };

  const saveAcademic = async () => {
    const gpaNum = gpa.trim() === '' ? null : Number(gpa.trim().replace(',', '.'));
    const sksNum = sks.trim() === '' ? null : Number(sks.trim().replace(',', '.'));
    if (gpaNum != null && (Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4)) {
      Alert.alert('IPK harus antara 0 sampai 4.');
      return;
    }
    if (sksNum != null && (Number.isNaN(sksNum) || sksNum < 0)) {
      Alert.alert('SKS tidak boleh negatif.');
      return;
    }
    await updateSettings(db, {
      display_name: displayName.trim() || null,
      previous_gpa: gpaNum,
      previous_sks: sksNum != null ? Math.round(sksNum) : null,
    });
    flashSaved();
  };

  const savePomodoro = async () => {
    const focus = Number(focusMin);
    const short = Number(shortBreak);
    const long = Number(longBreak);
    const every = Number(longBreakEvery);
    if (
      !Number.isFinite(focus) || focus <= 0 ||
      !Number.isFinite(short) || short <= 0 ||
      !Number.isFinite(long) || long <= 0 ||
      !Number.isFinite(every) || every <= 0
    ) {
      Alert.alert('Durasi harus bilangan positif.');
      return;
    }
    await updateSettings(db, {
      focus_minutes: Math.round(focus),
      short_break_minutes: Math.round(short),
      long_break_minutes: Math.round(long),
      long_break_interval: Math.round(every),
    });
    flashSaved();
  };

  const confirmReset = () => {
    Alert.alert(
      'Reset semua data?',
      'Semua semester, mata kuliah, nilai, jadwal, tugas, habit, dan sesi fokus di perangkat ini akan dihapus.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetAllData(db);
            router.replace('/onboarding');
          },
        },
      ],
    );
  };

  const confirmSeed = () => {
    Alert.alert(
      'Muat data contoh?',
      'Membuat data demo (Semester 3 + matkul + jadwal + habit + sesi fokus). Data yang ada dengan nama sama akan diganti.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Muat',
          onPress: async () => {
            await seedDemoData(db);
            load();
          },
        },
      ],
    );
  };

  if (!settings) return null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Profil akademik */}
      <Section title="Profil akademik">
        <View style={[styles.surface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <ListItem
            title={semesterName ?? 'Belum ada semester'}
            subtitle="Semester aktif"
            onPress={() => router.push('/semesters/select')}
          />
          <Divider />
          <View style={styles.fieldRow}>
            <AppTextInput
              label="Nama panggilan"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Nama panggilan (opsional)"
            />
          </View>
          <View style={styles.fieldRow}>
            <NumberField
              label="IPK sebelumnya"
              value={gpa}
              onChangeText={setGpa}
              placeholder="0.0 – 4.0"
            />
          </View>
          <View style={styles.fieldRow}>
            <NumberField
              label="SKS sebelumnya"
              value={sks}
              onChangeText={setSks}
              placeholder="0"
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.saveRow}>
            <AppButton label="Simpan" variant="secondary" onPress={saveAcademic} style={{ flex: 1 }} />
            {savedFlash ? (
              <Text style={{ color: tokens.success, fontSize: textScale.caption }}>Tersimpan</Text>
            ) : null}
          </View>
        </View>
      </Section>

      {/* Tampilan */}
      <Section title="Tampilan">
        <View style={[styles.surface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <View style={styles.themeRow}>
            <Text style={[styles.label, { color: tokens.textSecondary }]}>Tema</Text>
            <SegmentedControl options={THEME_OPTIONS} value={mode} onChange={setMode} />
          </View>
        </View>
      </Section>

      {/* Pomodoro */}
      <Section title="Pomodoro">
        <View style={[styles.surface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          <View style={styles.fieldRow}>
            <NumberField label="Durasi fokus (menit)" value={focusMin} onChangeText={setFocusMin} keyboardType="number-pad" />
          </View>
          <View style={styles.fieldRow}>
            <NumberField label="Istirahat pendek (menit)" value={shortBreak} onChangeText={setShortBreak} keyboardType="number-pad" />
          </View>
          <View style={styles.fieldRow}>
            <NumberField label="Istirahat panjang (menit)" value={longBreak} onChangeText={setLongBreak} keyboardType="number-pad" />
          </View>
          <View style={styles.fieldRow}>
            <NumberField label="Istirahat panjang setiap (sesi)" value={longBreakEvery} onChangeText={setLongBreakEvery} keyboardType="number-pad" />
          </View>
          <View style={styles.saveRow}>
            <AppButton label="Simpan" variant="secondary" onPress={savePomodoro} style={{ flex: 1 }} />
            {savedFlash ? (
              <Text style={{ color: tokens.success, fontSize: textScale.caption }}>Tersimpan</Text>
            ) : null}
          </View>
        </View>
      </Section>

      {/* Data */}
      <Section title="Data">
        <View style={[styles.surface, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
          {__DEV__ ? (
            <>
              <ListItem
                title="Muat data contoh"
                subtitle="Khusus pengembangan — isi data demo cepat"
                onPress={confirmSeed}
              />
              <Divider />
            </>
          ) : null}
          <PressableDanger label="Reset semua data" onPress={confirmReset} />
        </View>
      </Section>

      {/* Tentang */}
      <Section title="Tentang">
        <Text style={{ color: tokens.textTertiary, fontSize: textScale.caption }}>
          Campus Companion · local-first · data tersimpan di perangkat ini.
        </Text>
      </Section>
    </ScrollView>
  );
}

function PressableDanger({ label, onPress }: { label: string; onPress: () => void }) {
  const { tokens } = useTheme();
  return (
    <Text
      accessibilityRole="button"
      onPress={onPress}
      style={{
        color: tokens.danger,
        fontSize: textScale.body,
        fontWeight: '600',
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.lg,
      }}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.xxl, paddingBottom: 40 },
  surface: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  fieldRow: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  themeRow: { padding: spacing.lg, gap: spacing.sm },
  label: { fontSize: textScale.label, fontWeight: '600' },
});
