import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';

type FilterTabsProps<T extends string> = {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
};

/** Compact horizontal filter chips (Semua/Hari ini/Mendatang/Selesai). */
export function FilterTabs<T extends string>({ options, value, onChange }: FilterTabsProps<T>) {
  const { tokens } = useTheme();
  return (
    <View style={styles.container}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? tokens.accent : tokens.surface,
                borderColor: selected ? tokens.accent : tokens.border,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: selected ? tokens.onAccent : tokens.textSecondary },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 34,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: textScale.body, fontWeight: '500' },
});
