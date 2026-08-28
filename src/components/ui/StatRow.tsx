import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

type StatRowProps = {
  label: string;
  value: string;
  /** Optional sub-value shown under the main stat. */
  sub?: string;
};

/** Label + value row used in the Home academic surface. */
export function StatRow({ label, value, sub }: StatRowProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Text style={[styles.label, { color: tokens.textSecondary }]}>{label}</Text>
        {sub ? (
          <Text style={[styles.sub, { color: tokens.textTertiary }]}>{sub}</Text>
        ) : null}
      </View>
      <Text style={[styles.value, { color: tokens.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
    gap: spacing.md,
  },
  left: { flex: 1, gap: 1 },
  label: { fontSize: textScale.body },
  sub: { fontSize: textScale.caption },
  value: { fontSize: textScale.largeStat, fontWeight: '700' },
});
