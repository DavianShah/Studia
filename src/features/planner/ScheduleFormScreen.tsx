import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { getCoursesBySemester } from '../../db/queries/courses';
import {
  deleteScheduleEntry,
  getScheduleEntry,
  saveScheduleEntry,
} from '../../db/queries/schedule';
import type { CourseRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { SelectField, courseOptions } from '../../components/ui/SelectField';
import { TimeField } from '../../components/forms/DateTimeField';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { spacing, textScale } from '../../theme/tokens';
import { DAY_NAMES } from '../../utils/dates';
import type { ScheduleType } from '../../types/common';

const DAY_OPTIONS = DAY_NAMES.map((label, index) => ({ value: String(index), label }));

export function ScheduleFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ entryId?: string }>();
  const entryId = params.entryId;
  const isEdit = entryId != null;

  const [type, setType] = useState<ScheduleType>('class');
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState<string | null>(null);
  const [weekday, setWeekday] = useState('0');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:40');
  const [location, setLocation] = useState('');
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadCourses = useCallback(async () => {
    const settings = await getSettings(db);
    if (settings.active_semester_id) {
      setCourses(await getCoursesBySemester(db, settings.active_semester_id));
    }
  }, [db]);

  useEffect(() => {
    loadCourses().catch(() => {});
    if (entryId) {
      getScheduleEntry(db, entryId).then((entry) => {
        if (entry) {
          setType(entry.type);
          setTitle(entry.title);
          setCourseId(entry.course_id);
          setWeekday(String(entry.weekday));
          setStartTime(entry.start_time);
          setEndTime(entry.end_time);
          setLocation(entry.location ?? '');
        }
      });
    }
  }, [db, entryId, loadCourses]);

  const save = async () => {
    const settings = await getSettings(db);
    if (!settings.active_semester_id) {
      setError('Belum ada semester aktif. Buat semester dulu.');
      return;
    }
    setSaving(true);
    setError(null);
    setConflictWarning(null);
    try {
      const result = await saveScheduleEntry(db, {
        kind: isEdit ? 'update' : 'create',
        id: entryId!,
        input: {
          semesterId: settings.active_semester_id,
          courseId,
          title,
          type,
          weekday: Number(weekday),
          startTime,
          endTime,
          location,
        },
      });
      if (result.conflicts.length > 0) {
        setConflictWarning('Ada jadwal lain di jam yang sama. Tetap bisa disimpan.');
      }
      setSaving(false);
      router.back();
    } catch (e) {
      setSaving(false);
      setError(e instanceof Error ? e.message : 'Gagal menyimpan. Coba lagi.');
    }
  };

  const confirmDelete = () => {
    Alert.alert('Hapus jadwal?', 'Jadwal mingguan ini akan dihapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteScheduleEntry(db, entryId!);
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
        <SegmentedControl<ScheduleType>
          options={[
            { value: 'class', label: 'Jadwal kelas' },
            { value: 'study', label: 'Jadwal belajar' },
          ]}
          value={type}
          onChange={setType}
        />

        <AppTextInput
          label="Judul"
          value={title}
          onChangeText={setTitle}
          placeholder={type === 'class' ? 'Algoritma & Pemrograman' : 'Belajar Kalkulus'}
        />
        <SelectField
          label="Mata kuliah (opsional)"
          value={courseId}
          options={courseOptions(courses)}
          onChange={setCourseId}
          placeholder="Pilih matkul"
          clearable
        />
        <SelectField
          label="Hari"
          value={weekday}
          options={DAY_OPTIONS}
          onChange={(v) => {
            if (v) setWeekday(v);
          }}
        />
        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <TimeField label="Mulai" value={startTime} onChange={setStartTime} />
          </View>
          <View style={{ flex: 1 }}>
            <TimeField label="Selesai" value={endTime} onChange={setEndTime} />
          </View>
        </View>
        <AppTextInput
          label="Lokasi"
          value={location}
          onChangeText={setLocation}
          placeholder="GKA 201"
        />

        {conflictWarning ? (
          <Text style={{ color: tokens.warning, fontSize: textScale.body }}>{conflictWarning}</Text>
        ) : null}
        {error ? (
          <Text style={{ color: tokens.danger, fontSize: textScale.body }}>{error}</Text>
        ) : null}

        <AppButton label="Simpan jadwal" onPress={save} loading={saving} />
        {isEdit ? (
          <AppButton label="Hapus jadwal" variant="danger" onPress={confirmDelete} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  timeRow: { flexDirection: 'row', gap: spacing.md },
});
