import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

type EmptyStateProps = {
  title: string;
  body?: string;
  /** Primary action label (e.g. "Tambah mata kuliah"). */
  actionLabel?: string;
  onAction?: () => void;
};

/** Text-first compact empty state (CONTENT.md pattern). */
export function EmptyState({ title, body, actionLabel, onAction }: EmptyStateProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: tokens.textPrimary }]}>{title}</Text>
      {body ? (
        <Text style={[styles.body, { color: tokens.textSecondary }]}>{body}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <Text
          accessibilityRole="button"
          onPress={onAction}
          style={[styles.action, { color: tokens.accent }]}
        >
          {actionLabel}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: { fontSize: textScale.bodyStrong, fontWeight: '600', textAlign: 'center' },
  body: { fontSize: textScale.body, textAlign: 'center' },
  action: { fontSize: textScale.bodyStrong, fontWeight: '600', marginTop: spacing.sm },
});
