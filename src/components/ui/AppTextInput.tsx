import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';

type AppTextInputProps = TextInputProps & {
  label?: string;
  error?: string | null;
};

/** Native-feeling text input with label + inline field error. */
export function AppTextInput({ label, error, style, ...rest }: AppTextInputProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[styles.label, { color: tokens.textSecondary }]}>{label}</Text>
      ) : null}
      <TextInput
        placeholderTextColor={tokens.placeholder}
        selectionColor={tokens.accent}
        style={[
          styles.input,
          {
            backgroundColor: tokens.input,
            borderColor: error ? tokens.danger : tokens.border,
            color: tokens.textPrimary,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[styles.error, { color: tokens.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    fontSize: textScale.body,
  },
  error: { fontSize: textScale.caption, paddingHorizontal: 2 },
});
