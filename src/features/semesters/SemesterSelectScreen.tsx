import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDatabase } from '../../db/client';
import { getSemesters, deleteSemester } from '../../db/queries/semesters';
import { getSettings, updateSettings } from '../../db/queries/settings';
import type { SemesterRow } from '../../db/types';
import { useTheme } from '../../theme/useTheme';
import { AppButton } from '../../components/ui/AppButton';
import { ListItem } from '../../components/ui/ListItem';
import { EmptyState } from '../../components/ui/EmptyState';
import { Divider } from '../../components/layout/Section';
import { spacing } from '../../theme/tokens';

export function SemesterSelectScreen() {
  const db = useDatabase();
  const { tokens } = useTheme();
  const router = useRouter();

  const [semesters, setSemesters] = useState<SemesterRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [sems, settings] = await Promise.all([getSemesters(db), getSettings(db)]);
    setSemesters(sems);
    setActiveId(settings.active_semester_id);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => {});
    }, [load]),
  );

  const switchSemester = async (id: string) => {
    if (id === activeId) {
      router.back();
      return;
    }
    await updateSettings(db, { active_semester_id: id });
    router.back();
  };

  const removeSemester = (semester: SemesterRow) => {
    Alert.alert(
      `Hapus ${semester.name}?`,
      'Semua mata kuliah, nilai, jadwal, tugas, dan sesi fokus semester ini ikut terhapus.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            await deleteSemester(db, semester.id);
            load();
          },
        },
      ],
    );
  };

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: tokens.background }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      data={semesters}
      keyExtractor={(s) => s.id}
      ItemSeparatorComponent={() => <Divider />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.hint, { color: tokens.textSecondary }]}>
            Pilih semester aktif. Mata kuliah, jadwal, dan tugas mengikuti semester ini.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          title="Belum ada semester"
          body="Buat semester pertama biar data akademik punya tempat."
        />
      }
      renderItem={({ item }) => (
        <ListItem
          title={item.name}
          subtitle={activeId === item.id ? 'Semester aktif' : undefined}
          onPress={() => switchSemester(item.id)}
          trailing={
            activeId === item.id ? (
              <Ionicons name="checkmark-circle" size={20} color={tokens.accent} />
            ) : (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => removeSemester(item)}
              >
                <Text style={{ color: tokens.danger, fontSize: 13 }}>Hapus</Text>
              </Pressable>
            )
          }
        />
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          <AppButton
            label="Buat semester baru"
            variant="secondary"
            onPress={() => router.push('/semesters/new')}
          />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.xl, paddingBottom: spacing.md },
  hint: { fontSize: 14, lineHeight: 20 },
  footer: { padding: spacing.xl },
});
