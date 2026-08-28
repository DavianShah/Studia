import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { spacing, textScale } from '../../theme/tokens';

type ListItemProps = {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
};

/** Flat list row with separators handled by the parent. */
export function ListItem({ title, subtitle, leading, trailing, onPress, disabled }: ListItemProps) {
  const { tokens } = useTheme();
  const body = (
    <>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.texts}>
        <Text
          style={[styles.title, { color: disabled ? tokens.textTertiary : tokens.textPrimary }]}
          numberOfLines={2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: tokens.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? (
        <View style={styles.trailing}>{trailing}</View>
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={18} color={tokens.textTertiary} />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.row, { minHeight: 56 }]}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { minHeight: 56 }, pressed && { opacity: 0.7 }]}
    >
      {body}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name={icon} size={22} color={tokens.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  leading: { justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: textScale.body, fontWeight: '500' },
  subtitle: { fontSize: textScale.caption },
  trailing: { justifyContent: 'center' },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
