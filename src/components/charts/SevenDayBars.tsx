import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

export type DayBar = {
  date: string;
  label: string;
  value: number;
};

type SevenDayBarsProps = {
  bars: DayBar[];
  /** Caption shown when all values are zero. */
  emptyCaption: string;
  /** Fixed max for normalization; when null, use data max (min 1). */
  maxValue?: number;
  /** Optional marker for the current day (accent outline). */
  todayDate?: string;
};

/**
 * Simple 7-bar chart built from Views (no chart dependency).
 * Bars are normalized against max; all-zero renders baseline + caption.
 */
export function SevenDayBars({ bars, emptyCaption, maxValue, todayDate }: SevenDayBarsProps) {
  const { tokens } = useTheme();

  const max = maxValue ?? Math.max(1, ...bars.map((b) => b.value));
  const anyValue = bars.some((b) => b.value > 0);

  return (
    <View style={styles.container}>
      <View style={styles.chartRow}>
        {bars.map((bar) => {
          const heightPct = bar.value > 0 ? Math.max(6, (bar.value / max) * 100) : 0;
          const isToday = bar.date === todayDate;
          return (
            <View key={bar.date} style={styles.column}>
              <View style={styles.track}>
                {bar.value > 0 ? (
                  <View
                    style={[
                      styles.bar,
                      {
                        height: `${heightPct}%`,
                        backgroundColor: isToday ? tokens.accent : tokens.accent,
                        opacity: isToday ? 1 : 0.75,
                      },
                    ]}
                  />
                ) : (
                  <View style={[styles.baseline, { backgroundColor: tokens.graphTrack }]} />
                )}
              </View>
              <View
                style={[
                  styles.labelWrap,
                  isToday && {
                    borderWidth: 1,
                    borderColor: tokens.accent,
                    borderRadius: 4,
                  },
                ]}
              >
                <Text
                  style={[styles.label, { color: isToday ? tokens.accent : tokens.textTertiary }]}
                >
                  {bar.label}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
      {!anyValue ? (
        <Text style={[styles.caption, { color: tokens.textTertiary }]}>{emptyCaption}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 72,
    gap: spacing.sm,
  },
  column: { flex: 1, height: '100%', justifyContent: 'flex-end', gap: 4 },
  track: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: { width: 12, borderRadius: 3, minHeight: 6 },
  baseline: { width: 12, height: 3, borderRadius: 2 },
  labelWrap: {
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  label: { fontSize: textScale.caption },
  caption: { fontSize: textScale.caption, textAlign: 'center' },
});
