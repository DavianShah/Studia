import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import {
  createHabit,
  deleteHabit,
  getHabit,
  updateHabit,
} from '../../db/queries/habits';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { NumberField } from '../../components/forms/NumberField';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { spacing, textScale } from '../../theme/tokens';
import type { MeasurementType, TargetFrequency } from '../../types/common';

const TYPE_OPTIONS: Array<{ value: MeasurementType; label: string }> = [
  { value: 'check', label: 'Checklist' },
  { value: 'minutes', label: 'Menit' },
  { value: 'count', label: 'Jumlah' },
];

const FREQ_OPTIONS: Array<{ value: TargetFrequency; label: string }> = [
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
];

export function HabitFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ habitId?: string }>();
  const habitId = params.habitId;
  const isEdit = habitId != null;

  const [title, setTitle] = useState('');
  const [type, setType] = useState<MeasurementType>('check');
  const [target, setTarget] = useState('');
  const [frequency, setFrequency] = useState<TargetFrequency>('daily');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (habitId) {
      getHabit(db, habitId).then((habit) => {
        if (habit) {
          setTitle(habit.title);
          setType(habit.measurement_type);
          setTarget(String(habit.target_value));
          setFrequency(habit.target_frequency);
          setIsActive(habit.is_active === 1);
        }
      });
    }
  }, [db, habitId]);

  const save = async () => {
    if (!title.trim()) {
      setError('Wajib diisi.');
      return;
    }
    let targetValue = 1;
    if (type !== 'check') {
      targetValue = Number(target.trim().replace(',', '.'));
      if (target.trim() === '' || Number.isNaN(targetValue) || targetValue <= 0) {
        setError('Target harus angka lebih dari 0.');
        return;
      }
    }
    setSaving(true);
    setError(null);
    try {
      if (habitId) {
        await updateHabit(db, habitId, {
          title,
          measurementType: type,
          targetValue,
          targetFrequency: frequency,
          isActive,
        });
      } else {
        await createHabit(db, {
          title,
          measurementType: type,
          targetValue,
          targetFrequency: frequency,
          isActive,
        });
      }
      router.back();
    } catch {
      setSaving(false);
      setError('Gagal menyimpan. Coba lagi.');
    }
  };

  const confirmDelete = () => {
    Alert.alert('Hapus habit?', 'Habit dan riwayatnya akan dihapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteHabit(db, habitId!);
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
          label="Nama habit"
          value={title}
          onChangeText={setTitle}
          placeholder="Review materi"
          error={error}
        />

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: tokens.textSecondary }]}>Cara ngitung</Text>
          <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={setType} />
        </View>

        {type !== 'check' ? (
          <NumberField
            label="Target"
            value={target}
            onChangeText={setTarget}
            placeholder={type === 'minutes' ? '60' : '5'}
            suffix={type === 'minutes' ? 'menit' : 'kali'}
            keyboardType={type === 'minutes' ? 'decimal-pad' : 'number-pad'}
          />
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: tokens.textSecondary }]}>Frekuensi</Text>
          <SegmentedControl options={FREQ_OPTIONS} value={frequency} onChange={setFrequency} />
        </View>

        {isEdit ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: tokens.textSecondary }]}>Status</Text>
            <SegmentedControl<'active' | 'inactive'>
              options={[
                { value: 'active', label: 'Aktif' },
                { value: 'inactive', label: 'Nonaktif' },
              ]}
              value={isActive ? 'active' : 'inactive'}
              onChange={(v) => setIsActive(v === 'active')}
            />
          </View>
        ) : null}

        <AppButton
          label={isEdit ? 'Simpan perubahan' : 'Buat habit'}
          onPress={save}
          loading={saving}
        />
        {isEdit ? (
          <AppButton label="Hapus habit" variant="danger" onPress={confirmDelete} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  fieldGroup: { gap: spacing.sm },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
});
