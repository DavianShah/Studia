import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';

type AppButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Restrained native-feeling button. Touch target >= 44px. */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  style,
}: AppButtonProps) {
  const { tokens } = useTheme();

  const background =
    variant === 'primary'
      ? tokens.accent
      : variant === 'danger'
        ? 'transparent'
        : variant === 'ghost'
          ? 'transparent'
          : tokens.surface;

  const border =
    variant === 'secondary' || variant === 'danger' ? tokens.border : 'transparent';

  const labelColor =
    variant === 'primary'
      ? tokens.onAccent
      : variant === 'danger'
        ? tokens.danger
        : variant === 'ghost'
          ? tokens.accent
          : tokens.textPrimary;

  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: isDisabled
            ? variant === 'primary'
              ? tokens.disabled
              : tokens.surface
            : background,
          borderColor: border,
        },
        pressed && !isDisabled ? styles.pressed : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={[
              styles.label,
              { color: isDisabled ? tokens.textTertiary : labelColor },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  pressed: { opacity: 0.82 },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    fontSize: textScale.bodyStrong,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
});
