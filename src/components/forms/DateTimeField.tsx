import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';
import { formatDateWithYear, toHHmm } from '../../utils/dates';

type PickerFieldProps = {
  label: string;
  error?: string | null;
  onPress: () => void;
  displayValue: string;
  placeholder?: string;
};

function PickerField({ label, error, onPress, displayValue, placeholder }: PickerFieldProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: tokens.textSecondary }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.field,
          {
            backgroundColor: tokens.input,
            borderColor: error ? tokens.danger : tokens.border,
          },
        ]}
      >
        <Text
          style={[
            styles.value,
            { color: displayValue ? tokens.textPrimary : tokens.placeholder },
          ]}
        >
          {displayValue || placeholder || 'Pilih'}
        </Text>
      </Pressable>
      {error ? (
        <Text style={[styles.error, { color: tokens.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

type TimeFieldProps = {
  label: string;
  /** HH:mm or '' when unset */
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
};

/** Time picker using the native platform picker; stores HH:mm. */
export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const { resolved } = useTheme();
  const [show, setShow] = useState(false);

  const dateValue = (() => {
    const [h = 8, m = 0] = value.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  })();

  const onPick = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (event.type === 'set' && selected) {
      onChange(toHHmm(selected));
    }
    if (Platform.OS === 'ios' && selected) {
      onChange(toHHmm(selected));
    }
  };

  return (
    <>
      <PickerField
        label={label}
        error={error}
        displayValue={value}
        placeholder="HH:mm"
        onPress={() => setShow(true)}
      />
      {show ? (
        <DateTimePicker
          value={dateValue}
          mode="time"
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant={resolved}
          onChange={onPick}
        />
      ) : null}
    </>
  );
}

type DateFieldProps = {
  label: string;
  /** ISO timestamp or null (no deadline). */
  value: string | null;
  onChange: (value: string | null) => void;
  error?: string | null;
  clearLabel?: string;
};

/** Date picker for task deadlines; supports clearing back to "no deadline". */
export function DateField({ label, value, onChange, error, clearLabel = 'Tanpa deadline' }: DateFieldProps) {
  const { resolved, tokens } = useTheme();
  const [show, setShow] = useState(false);

  const dateValue = value ? new Date(value) : new Date();
  const displayValue = value ? formatDateWithYear(new Date(value)) : '';

  const onPick = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (event.type === 'set' && selected) {
      const d = new Date(selected);
      // keep the previously selected time-of-day when only the date changed
      if (value) {
        const prev = new Date(value);
        d.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
      }
      onChange(d.toISOString());
    }
  };

  return (
    <>
      <PickerField
        label={label}
        error={error}
        displayValue={displayValue}
        placeholder="Pilih tanggal"
        onPress={() => setShow(true)}
      />
      {value ? (
        <Pressable onPress={() => onChange(null)} hitSlop={6}>
          <Text style={{ color: tokens.accent, fontSize: textScale.caption }}>
            {clearLabel}
          </Text>
        </Pressable>
      ) : null}
      {show ? (
        <DateTimePicker
          value={dateValue}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          themeVariant={resolved}
          onChange={onPick}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: textScale.label, fontWeight: '600', paddingHorizontal: 2 },
  field: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  value: { fontSize: textScale.body },
  error: { fontSize: textScale.caption, paddingHorizontal: 2 },
});
