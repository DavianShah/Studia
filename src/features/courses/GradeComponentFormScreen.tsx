import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import {
  createGradeComponent,
  deleteGradeComponent,
  getGradeComponent,
  updateGradeComponent,
} from '../../db/queries/grades';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { NumberField } from '../../components/forms/NumberField';
import { validateGradeComponent } from '../../domain/grades/validation';
import { spacing, textScale } from '../../theme/tokens';
import { Alert } from 'react-native';

export function GradeComponentFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ courseId: string; componentId?: string }>();
  const { courseId } = params;
  const componentId = params.componentId;

  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [score, setScore] = useState('');
  const [hasScore, setHasScore] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const isEdit = componentId != null;

  useEffect(() => {
    if (componentId) {
      getGradeComponent(db, componentId).then((component) => {
        if (component) {
          setName(component.name);
          setWeight(String(component.weight_percent));
          setHasScore(component.score != null);
          setScore(component.score != null ? String(component.score) : '');
        }
      });
    }
  }, [db, componentId]);

  const save = async () => {
    const weightNum = weight.trim() === '' ? Number.NaN : Number(weight.trim().replace(',', '.'));
    const scoreNum = !hasScore || score.trim() === '' ? null : Number(score.trim().replace(',', '.'));
    const validation = validateGradeComponent({
      name,
      weightPercent: Number.isNaN(weightNum) ? null : weightNum,
      score: scoreNum,
    });
    setErrors(validation.errors);
    if (!validation.valid) return;

    setSaving(true);
    try {
      if (componentId) {
        await updateGradeComponent(db, componentId, {
          name,
          weightPercent: weightNum,
          score: scoreNum,
        });
      } else {
        await createGradeComponent(db, {
          courseId,
          name,
          weightPercent: weightNum,
          score: scoreNum,
        });
      }
      router.back();
    } catch {
      setSaving(false);
      setErrors({ form: 'Gagal menyimpan. Coba lagi.' });
    }
  };

  const confirmDelete = () => {
    Alert.alert('Hapus komponen?', 'Komponen nilai ini akan dihapus dari matkul.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteGradeComponent(db, componentId!);
          router.back();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: tokens.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppTextInput
          label="Nama komponen"
          value={name}
          onChangeText={setName}
          placeholder="UTS / UAS / Tugas / Kuis 1"
          error={errors.name}
        />
        <NumberField
          label="Bobot (%)"
          value={weight}
          onChangeText={setWeight}
          placeholder="30"
          suffix="%"
          error={errors.weight}
        />

        <View style={styles.scoreRow}>
          <Text style={[styles.scoreLabel, { color: tokens.textSecondary }]}>Nilai (0–100)</Text>
          <View style={styles.scoreToggleRow}>
            <AppButton
              label="Belum ada"
              variant={hasScore ? 'ghost' : 'secondary'}
              onPress={() => {
                setHasScore(false);
                setScore('');
              }}
              style={styles.toggleButton}
            />
            <AppButton
              label="Ada nilai"
              variant={hasScore ? 'secondary' : 'ghost'}
              onPress={() => setHasScore(true)}
              style={styles.toggleButton}
            />
          </View>
          {hasScore ? (
            <NumberField
              label=""
              value={score}
              onChangeText={setScore}
              placeholder="78"
              error={errors.score}
            />
          ) : null}
        </View>

        {errors.form ? (
          <Text style={{ color: tokens.danger, fontSize: textScale.body }}>{errors.form}</Text>
        ) : null}

        <AppButton
          label={isEdit ? 'Simpan perubahan' : 'Simpan komponen'}
          onPress={save}
          loading={saving}
        />

        {isEdit ? (
          <AppButton label="Hapus komponen" variant="danger" onPress={confirmDelete} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  scoreRow: { gap: spacing.sm },
  scoreLabel: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  scoreToggleRow: { flexDirection: 'row', gap: spacing.sm },
  toggleButton: { flex: 1 },
});
