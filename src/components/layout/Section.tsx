import { StyleSheet, Text, View } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

type SectionProps = PropsWithChildren<{
  title?: string;
  /** Extra element rendered on the right of the title row. */
  action?: React.ReactNode;
}>;

/** A titled content section with consistent vertical rhythm. */
export function Section({ title, action, children }: SectionProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.section}>
      {title || action ? (
        <View style={styles.header}>
          {title ? (
            <Text style={[styles.title, { color: tokens.textSecondary }]}>{title}</Text>
          ) : (
            <View style={styles.headerSpacer} />
          )}
          {action ? <View style={styles.action}>{action}</View> : null}
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

export function Divider() {
  const { tokens } = useTheme();
  return <View style={[styles.divider, { backgroundColor: tokens.border }]} />;
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headerSpacer: { flex: 1 },
  action: { marginLeft: spacing.sm },
  title: { fontSize: textScale.label, fontWeight: '600' },
  body: { gap: spacing.sm },
  divider: { height: StyleSheet.hairlineWidth },
});
