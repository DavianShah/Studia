import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';

type NumberFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  suffix?: string;
  error?: string | null;
  keyboardType?: 'decimal-pad' | 'number-pad';
  maxLength?: number;
};

/** Numeric input with label + optional unit suffix. */
export function NumberField({
  label,
  value,
  onChangeText,
  placeholder,
  suffix,
  error,
  keyboardType = 'decimal-pad',
  maxLength,
}: NumberFieldProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: tokens.textSecondary }]}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={tokens.placeholder}
          keyboardType={keyboardType}
          selectionColor={tokens.accent}
          maxLength={maxLength}
          style={[
            styles.input,
            {
              backgroundColor: tokens.input,
              borderColor: error ? tokens.danger : tokens.border,
              color: tokens.textPrimary,
            },
          ]}
        />
        {suffix ? (
          <Text style={[styles.suffix, { color: tokens.textSecondary }]}>{suffix}</Text>
        ) : null}
      </View>
      {error ? (
        <Text style={[styles.error, { color: tokens.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  inputWrap: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    fontSize: textScale.body,
  },
  suffix: { position: 'absolute', right: spacing.lg, fontSize: textScale.body },
  error: { fontSize: textScale.caption, paddingHorizontal: 2 },
});
