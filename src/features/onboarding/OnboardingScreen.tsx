import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDatabase } from '../../db/client';
import { createSemester } from '../../db/queries/semesters';
import { updateSettings } from '../../db/queries/settings';
import { useTheme } from '../../theme/useTheme';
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

export function OnboardingScreen() {
  const db = useDatabase();
  const { tokens, mode, setMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [displayName, setDisplayName] = useState('');
  const [semesterName, setSemesterName] = useState('');
  const [gpa, setGpa] = useState('');
  const [sks, setSks] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const finish = async (includePrevious: boolean) => {
    const nextErrors: Record<string, string> = {};
    if (!semesterName.trim()) {
      nextErrors.semester = 'Wajib diisi.';
    }
    const gpaNum = gpa.trim() === '' ? null : Number(gpa.trim().replace(',', '.'));
    const sksNum = sks.trim() === '' ? null : Number(sks.trim().replace(',', '.'));
    if (includePrevious && gpa.trim() !== '') {
      if (gpaNum == null || Number.isNaN(gpaNum) || gpaNum < 0 || gpaNum > 4) {
        nextErrors.gpa = 'IPK harus antara 0 sampai 4.';
      }
    }
    if (includePrevious && sks.trim() !== '') {
      if (sksNum == null || Number.isNaN(sksNum) || sksNum < 0) {
        nextErrors.sks = 'SKS tidak boleh negatif.';
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const semesterId = await createSemester(
        db,
        { name: semesterName.trim() },
        true,
      );
      await updateSettings(db, {
        display_name: displayName.trim() || null,
        previous_gpa: includePrevious ? gpaNum : null,
        previous_sks: includePrevious ? Math.round(sksNum ?? 0) : null,
      });
      void semesterId;
      router.replace('/(tabs)');
    } catch (error) {
      setSaving(false);
      setErrors({ form: 'Gagal menyimpan. Coba lagi.' });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: tokens.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.scroll, { paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xl }]}>
        <Text style={[styles.title, { color: tokens.textPrimary }]}>Atur semester dulu</Text>
        <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>
          Biar jadwal, nilai, dan tugas masuk ke semester yang benar.
        </Text>

        <View style={styles.form}>
          <AppTextInput
            label="Nama panggilan (opsional)"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Misal: Davi"
            autoCapitalize="words"
          />
          <AppTextInput
            label="Nama semester"
            value={semesterName}
            onChangeText={setSemesterName}
            placeholder="Semester 3 atau Ganjil 2026/2027"
            error={errors.semester}
          />
          <NumberField
            label="IPK sebelumnya (opsional)"
            value={gpa}
            onChangeText={setGpa}
            placeholder="0.0 – 4.0"
            error={errors.gpa}
          />
          <NumberField
            label="SKS yang sudah ditempuh (opsional)"
            value={sks}
            onChangeText={setSks}
            placeholder="Jumlah SKS"
            keyboardType="number-pad"
            error={errors.sks}
          />

          <View style={styles.themeRow}>
            <Text style={[styles.themeLabel, { color: tokens.textSecondary }]}>Tema</Text>
            <SegmentedControl options={THEME_OPTIONS} value={mode} onChange={setMode} />
          </View>

          {errors.form ? (
            <Text style={[styles.formError, { color: tokens.danger }]}>{errors.form}</Text>
          ) : null}

          <View style={styles.actions}>
            <AppButton
              label="Mulai"
              onPress={() => finish(true)}
              loading={saving}
            />
            <AppButton
              label="Lewati data IPK"
              variant="ghost"
              onPress={() => finish(false)}
              disabled={saving}
            />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, paddingHorizontal: spacing.xl, gap: spacing.sm },
  title: { fontSize: textScale.screenTitle, fontWeight: '700' },
  subtitle: { fontSize: textScale.body, marginBottom: spacing.md },
  form: { gap: spacing.lg, marginTop: spacing.lg },
  themeRow: { gap: spacing.sm },
  themeLabel: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  formError: { fontSize: textScale.body },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
});
