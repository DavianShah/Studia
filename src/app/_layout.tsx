import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { openDatabase, DatabaseProvider, type Database } from '../db/client';
import { getSettings, updateSettings } from '../db/queries/settings';
import type { AppSettingsRow } from '../db/types';
import { ThemeProvider } from '../theme/ThemeProvider';
import { useTheme } from '../theme/useTheme';
import { resolveTokens } from '../theme/tokens';
import { devError } from '../utils/devLog';
import type { ThemeMode } from '../types/common';

type BootState = 'booting' | 'ready' | 'failed';

export default function RootLayout() {
  const [boot, setBoot] = useState<BootState>('booting');
  const [db, setDb] = useState<Database | null>(null);
  const [settings, setSettings] = useState<AppSettingsRow | null>(null);

  const runBoot = (async () => {
    try {
      const database = await openDatabase();
      const s = await getSettings(database);
      setDb(database);
      setSettings(s);
      setBoot('ready');
    } catch (error) {
      devError('boot failed', error);
      setBoot('failed');
    }
  });

  useEffect(() => {
    runBoot();
  }, []);

  const setMode = useMemo(
    () => (mode: ThemeMode) => {
      if (!db || !settings) return;
      setSettings({ ...settings, theme_mode: mode });
      updateSettings(db, { theme_mode: mode }).catch((e) => devError('theme save failed', e));
    },
    [db, settings],
  );

  if (boot === 'booting' || !db || !settings) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="small" />
      </View>
    );
  }

  if (boot === 'failed') {
    return (
      <View style={styles.boot}>
        <Text style={styles.bootTitle}>Gagal memuat data.</Text>
        <Pressable onPress={runBoot} style={styles.retry}>
          <Text style={styles.retryLabel}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <DatabaseProvider value={db}>
        <ThemeProvider mode={settings.theme_mode} onSetMode={setMode}>
          <RootNavigator onboarded={settings.active_semester_id != null} />
        </ThemeProvider>
      </DatabaseProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator({ onboarded }: { onboarded: boolean }) {
  const { resolved, tokens } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: tokens.background }}>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tokens.background },
        }}
      >
        {!onboarded ? (
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        ) : null}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings/index" options={nativeHeader(tokens, 'Pengaturan')} />
        <Stack.Screen name="semesters/new" options={nativeHeader(tokens, 'Semester baru')} />
        <Stack.Screen name="semesters/select" options={nativeHeader(tokens, 'Pilih semester')} />
        <Stack.Screen name="courses/new" options={nativeHeader(tokens, 'Tambah mata kuliah')} />
        <Stack.Screen name="courses/[courseId]/index" options={nativeHeader(tokens, '')} />
        <Stack.Screen name="courses/[courseId]/edit" options={nativeHeader(tokens, 'Edit mata kuliah')} />
        <Stack.Screen name="courses/[courseId]/grade-scale" options={nativeHeader(tokens, 'Skala nilai')} />
        <Stack.Screen name="courses/[courseId]/components/new" options={nativeHeader(tokens, 'Komponen nilai')} />
        <Stack.Screen name="courses/[courseId]/components/[componentId]" options={nativeHeader(tokens, 'Komponen nilai')} />
        <Stack.Screen name="planner/schedule/new" options={nativeHeader(tokens, 'Jadwal baru')} />
        <Stack.Screen name="planner/schedule/[entryId]" options={nativeHeader(tokens, 'Edit jadwal')} />
        <Stack.Screen name="planner/task/new" options={nativeHeader(tokens, 'Tugas baru')} />
        <Stack.Screen name="planner/task/[taskId]" options={nativeHeader(tokens, 'Edit tugas')} />
        <Stack.Screen name="habits/new" options={nativeHeader(tokens, 'Habit baru')} />
        <Stack.Screen name="habits/[habitId]" options={nativeHeader(tokens, 'Edit habit')} />
      </Stack>
    </View>
  );
}

function nativeHeader(tokens: ReturnType<typeof resolveTokens>, title: string) {
  return {
    headerShown: true,
    title,
    headerStyle: { backgroundColor: tokens.background },
    headerTintColor: tokens.accent,
    headerTitleStyle: { color: tokens.textPrimary, fontWeight: '600' as const },
    headerShadowVisible: false,
  };
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#F6F7F8',
  },
  bootTitle: { fontSize: 15, color: '#626973' },
  retry: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#4F67E8',
  },
  retryLabel: { color: '#fff', fontWeight: '600' },
});
