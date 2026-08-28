import { StyleSheet, Text } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { textScale } from '../../theme/tokens';
import type { Priority } from '../../types/common';

const LABELS: Record<Priority, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
};

/** Small text priority indicator (not a huge colored chip — DESIGN.md §11). */
export function PriorityLabel({ priority }: { priority: Priority }) {
  const { tokens } = useTheme();
  const color =
    priority === 'high' ? tokens.danger : priority === 'medium' ? tokens.warning : tokens.textTertiary;
  return <Text style={[styles.label, { color }]}>{LABELS[priority]}</Text>;
}

const styles = StyleSheet.create({
  label: { fontSize: textScale.caption, fontWeight: '600' },
});
