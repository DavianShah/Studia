import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { createCourse, getCourse, updateCourse } from '../../db/queries/courses';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { NumberField } from '../../components/forms/NumberField';
import { spacing, textScale } from '../../theme/tokens';
import { courseColorValues } from '../../theme/colors';
import type { CourseColorKey } from '../../types/common';

const COLOR_KEYS = Object.keys(courseColorValues.light) as CourseColorKey[];

export function CourseFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const editId = params.id;

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [sks, setSks] = useState('');
  const [lecturer, setLecturer] = useState('');
  const [room, setRoom] = useState('');
  const [colorKey, setColorKey] = useState<CourseColorKey>('blue');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editId) {
      getCourse(db, editId).then((course) => {
        if (course) {
          setName(course.name);
          setCode(course.code ?? '');
          setSks(String(course.sks));
          setLecturer(course.lecturer ?? '');
          setRoom(course.default_room ?? '');
          setColorKey((course.color_key as CourseColorKey) ?? 'blue');
        }
      });
    }
  }, [db, editId]);

  const save = async () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Wajib diisi.';
    const sksNum = Number(sks.trim().replace(',', '.'));
    if (sks.trim() === '' || Number.isNaN(sksNum) || sksNum <= 0 || !Number.isInteger(sksNum)) {
      nextErrors.sks = 'SKS harus bilangan bulat positif.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      if (editId) {
        await updateCourse(db, editId, {
          name,
          code,
          sks: sksNum,
          lecturer,
          defaultRoom: room,
          colorKey,
        });
        router.back();
      } else {
        const settings = await getSettings(db);
        if (!settings.active_semester_id) {
          setSaving(false);
          setErrors({ form: 'Belum ada semester aktif. Buat semester dulu.' });
          return;
        }
        const id = await createCourse(db, {
          semesterId: settings.active_semester_id,
          name,
          code,
          sks: sksNum,
          lecturer,
          defaultRoom: room,
          colorKey,
        });
        router.replace(`/courses/${id}`);
      }
    } catch {
      setSaving(false);
      setErrors({ form: 'Gagal menyimpan. Coba lagi.' });
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: tokens.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <AppTextInput
          label="Nama mata kuliah"
          value={name}
          onChangeText={setName}
          placeholder="Algoritma & Pemrograman"
          error={errors.name}
        />
        <AppTextInput
          label="Kode matkul"
          value={code}
          onChangeText={setCode}
          placeholder="IF-201"
          autoCapitalize="characters"
        />
        <NumberField
          label="SKS"
          value={sks}
          onChangeText={setSks}
          placeholder="3"
          keyboardType="number-pad"
          maxLength={2}
          error={errors.sks}
        />
        <AppTextInput label="Dosen" value={lecturer} onChangeText={setLecturer} placeholder="Nama dosen" />
        <AppTextInput label="Ruangan default" value={room} onChangeText={setRoom} placeholder="GKA 201" />

        <View style={styles.colorSection}>
          <Text style={[styles.label, { color: tokens.textSecondary }]}>Warna</Text>
          <View style={styles.colorRow}>
            {COLOR_KEYS.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={key}
                onPress={() => setColorKey(key)}
                style={[
                  styles.colorOption,
                  colorKey === key && { borderColor: tokens.accent, borderWidth: 2 },
                ]}
              >
                <View
                  style={[styles.colorDot, { backgroundColor: tokens.courseColor(key) }]}
                />
              </Pressable>
            ))}
          </View>
        </View>

        {editId ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/courses/${editId}/grade-scale`)}
            style={[styles.scaleLink, { borderColor: tokens.border }]}
          >
            <Ionicons name="options" size={18} color={tokens.accent} />
            <Text style={{ color: tokens.accent, fontSize: textScale.body, fontWeight: '600' }}>
              Skala nilai
            </Text>
          </Pressable>
        ) : null}

        {errors.form ? (
          <Text style={{ color: tokens.danger, fontSize: textScale.body }}>{errors.form}</Text>
        ) : null}

        <AppButton
          label={editId ? 'Simpan perubahan' : 'Simpan mata kuliah'}
          onPress={save}
          loading={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  colorSection: { gap: spacing.sm },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: { width: 26, height: 26, borderRadius: 13 },
  scaleLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
  },
});
