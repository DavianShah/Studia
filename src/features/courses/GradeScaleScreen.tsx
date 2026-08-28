import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import { getGradeBands, replaceGradeBands } from '../../db/queries/grades';
import type { GradeBandRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { validateGradeBands } from '../../domain/grades/validation';
import { spacing, textScale } from '../../theme/tokens';

type BandDraft = {
  id: string | null;
  label: string;
  min: string;
  point: string;
};

export function GradeScaleScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  const [drafts, setDrafts] = useState<BandDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!courseId) return;
    const bands = await getGradeBands(db, courseId);
    setDrafts(
      bands.map((b) => ({
        id: b.id,
        label: b.label,
        min: String(b.min_score),
        point: String(b.grade_point),
      })),
    );
  }, [db, courseId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  const updateDraft = (index: number, patch: Partial<BandDraft>) => {
    setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
    if (error) setError(null);
  };

  const save = async () => {
    const parsed = drafts.map((d) => ({
      id: d.id,
      label: d.label,
      minScore: d.min.trim() === '' ? Number.NaN : Number(d.min.trim().replace(',', '.')),
      gradePoint: d.point.trim() === '' ? Number.NaN : Number(d.point.trim().replace(',', '.')),
    }));
    const validation = validateGradeBands(parsed);
    if (!validation.valid) {
      setError(Object.values(validation.errors)[0] ?? 'Skala nilai belum valid.');
      return;
    }
    setSaving(true);
    try {
      await replaceGradeBands(
        db,
        courseId,
        parsed.map((b, index) => ({ ...b, sortOrder: index })),
      );
      router.back();
    } catch {
      setSaving(false);
      setError('Gagal menyimpan. Coba lagi.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: tokens.textSecondary, fontSize: textScale.body }}>
        Batas nilai bisa beda tiap mata kuliah. Sesuaikan dengan aturan dosen atau RPS.
      </Text>

      <View style={[styles.table, { borderColor: tokens.border }]}>
        <View style={[styles.row, styles.tableHeader, { borderBottomColor: tokens.border }]}>
          <Text style={[styles.headerCell, { color: tokens.textTertiary }]}>Mutu</Text>
          <Text style={[styles.headerCell, { color: tokens.textTertiary }]}>Nilai min</Text>
          <Text style={[styles.headerCell, { color: tokens.textTertiary }]}>Bobot mutu</Text>
        </View>
        {drafts.map((d, index) => (
          <View key={d.id ?? index} style={[styles.row, { borderBottomColor: tokens.border }]}>
            <AppTextInput
              value={d.label}
              onChangeText={(v) => updateDraft(index, { label: v })}
              style={styles.cell}
            />
            <AppTextInput
              value={d.min}
              onChangeText={(v) => updateDraft(index, { min: v })}
              keyboardType="decimal-pad"
              style={styles.cell}
            />
            <AppTextInput
              value={d.point}
              onChangeText={(v) => updateDraft(index, { point: v })}
              keyboardType="decimal-pad"
              style={styles.cell}
            />
          </View>
        ))}
      </View>

      {error ? (
        <Text style={{ color: tokens.danger, fontSize: textScale.body }}>{error}</Text>
      ) : null}

      <AppButton label="Simpan skala nilai" onPress={save} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  table: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  tableHeader: { minHeight: 40 },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  headerCell: { flex: 1, fontSize: textScale.caption, fontWeight: '600' },
  cell: { flex: 1, minHeight: 44 },
});
