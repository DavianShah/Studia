import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import { createSemester, updateSemester, getSemester } from '../../db/queries/semesters';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { spacing } from '../../theme/tokens';
import { useEffect } from 'react';

/**
 * Create a new semester (and make it active), or edit an existing one
 * (edit mode reached from the semester select screen via query param).
 */
export function SemesterFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();

  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const editId = params.id;

  useEffect(() => {
    if (editId) {
      getSemester(db, editId).then((semester) => {
        if (semester) setName(semester.name);
      });
    }
  }, [db, editId]);

  const save = async () => {
    if (!name.trim()) {
      setError('Wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        await updateSemester(db, editId, { name });
      } else {
        await createSemester(db, { name }, true);
      }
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
      <AppTextInput
        label="Nama semester"
        value={name}
        onChangeText={(v) => {
          setName(v);
          if (error) setError(null);
        }}
        placeholder="Semester 3 / Ganjil 2026/2027"
        error={error}
        autoFocus={!editId}
      />
      <Text style={[styles.hint, { color: tokens.textTertiary }]}>
        {editId
          ? 'Ubah nama semester ini.'
          : 'Semester baru langsung jadi semester aktif.'}
      </Text>
      <AppButton label={editId ? 'Simpan perubahan' : 'Simpan semester'} onPress={save} loading={saving} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  hint: { fontSize: 13 },
});
