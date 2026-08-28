import { StyleSheet, View, Text, ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PropsWithChildren } from 'react';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

type ScreenProps = PropsWithChildren<{
  title?: string;
  /** Right-side header action (e.g. settings gear). */
  headerRight?: React.ReactNode;
  scroll?: boolean;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
}>;

/**
 * Standard pushed/tab screen: optional header title, safe-area aware,
 * padded scrollable content by default.
 */
export function Screen({ title, headerRight, scroll = true, contentContainerStyle, children }: ScreenProps) {
  const { tokens } = useTheme();
  const insets = useSafeAreaInsets();

  const header = title || headerRight ? (
    <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.headerLeft}>
        {title ? <Text style={[styles.title, { color: tokens.textPrimary }]}>{title}</Text> : null}
      </View>
      {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
    </View>
  ) : null;

  const content = (
    <View style={[styles.content, contentContainerStyle]}>{children}</View>
  );

  return (
    <View style={[styles.container, { backgroundColor: tokens.background }]}>
      {header}
      {scroll ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  headerLeft: { flex: 1 },
  headerRight: { marginLeft: spacing.sm },
  title: { fontSize: textScale.screenTitle, fontWeight: '700' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg },
});
