import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useDatabase } from '../../db/client';
import { getSettings } from '../../db/queries/settings';
import { getCoursesBySemester } from '../../db/queries/courses';
import {
  createTask,
  deleteTask,
  getTask,
  setTaskStatus,
  updateTask,
} from '../../db/queries/tasks';
import type { CourseRow, TaskRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { SelectField, courseOptions } from '../../components/ui/SelectField';
import { DateField } from '../../components/forms/DateTimeField';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { spacing, textScale } from '../../theme/tokens';
import type { Priority } from '../../types/common';

const PRIORITY_OPTIONS = [
  { value: 'low' as Priority, label: 'Rendah' },
  { value: 'medium' as Priority, label: 'Sedang' },
  { value: 'high' as Priority, label: 'Tinggi' },
];

export function TaskFormScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const params = useLocalSearchParams<{ taskId?: string }>();
  const taskId = params.taskId;
  const isEdit = taskId != null;

  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [dueAt, setDueAt] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority>('medium');
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [task, setTask] = useState<TaskRow | null>(null);

  const loadCourses = useCallback(async () => {
    const settings = await getSettings(db);
    if (settings.active_semester_id) {
      setCourses(await getCoursesBySemester(db, settings.active_semester_id));
    }
  }, [db]);

  useEffect(() => {
    loadCourses().catch(() => {});
    if (taskId) {
      getTask(db, taskId).then((t) => {
        if (t) {
          setTask(t);
          setTitle(t.title);
          setCourseId(t.course_id);
          setNotes(t.notes ?? '');
          setDueAt(t.due_at);
          setPriority(t.priority);
        }
      });
    }
  }, [db, taskId, loadCourses]);

  const save = async () => {
    if (!title.trim()) {
      setError('Wajib diisi.');
      return;
    }
    const settings = await getSettings(db);
    if (!settings.active_semester_id) {
      setError('Belum ada semester aktif. Buat semester dulu.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (taskId) {
        await updateTask(db, taskId, { title, courseId, notes, dueAt, priority });
      } else {
        await createTask(db, {
          semesterId: settings.active_semester_id,
          title,
          courseId,
          notes,
          dueAt,
          priority,
        });
      }
      router.back();
    } catch {
      setSaving(false);
      setError('Gagal menyimpan. Coba lagi.');
    }
  };

  const toggleStatus = async () => {
    if (!taskId) return;
    const next = task?.status === 'done' ? 'open' : 'done';
    await setTaskStatus(db, taskId, next);
    router.back();
  };

  const confirmDelete = () => {
    Alert.alert('Hapus tugas?', 'Tugas ini akan dihapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteTask(db, taskId!);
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
          label="Judul tugas"
          value={title}
          onChangeText={setTitle}
          placeholder="Tugas 3 Struktur Data"
          error={error}
        />
        <SelectField
          label="Mata kuliah (opsional)"
          value={courseId}
          options={courseOptions(courses)}
          onChange={setCourseId}
          placeholder="Pilih matkul"
          clearable
        />
        <AppTextInput
          label="Catatan"
          value={notes}
          onChangeText={setNotes}
          placeholder="Catatan tambahan (opsional)"
          multiline
          numberOfLines={3}
          style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: 12 }}
        />
        <DateField label="Deadline" value={dueAt} onChange={setDueAt} />

        <View style={styles.priorityRow}>
          <Text style={[styles.label, { color: tokens.textSecondary }]}>Prioritas</Text>
          <SegmentedControl options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />
        </View>

        {isEdit ? (
          <AppButton
            label={task?.status === 'done' ? 'Buka lagi' : 'Tandai selesai'}
            variant="secondary"
            onPress={toggleStatus}
          />
        ) : null}

        <AppButton label="Simpan tugas" onPress={save} loading={saving} />
        {isEdit ? (
          <AppButton label="Hapus tugas" variant="danger" onPress={confirmDelete} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.lg },
  priorityRow: { gap: spacing.sm },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
});
