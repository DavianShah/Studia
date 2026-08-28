import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, textScale } from '../../theme/tokens';
import { CourseDot } from './CourseDot';
import type { CourseRow } from '../../db/types';

type SelectOption = {
  value: string;
  label: string;
  colorKey?: string | null;
};

type SelectFieldProps = {
  label: string;
  /** Selected value or null */
  value: string | null;
  options: SelectOption[];
  onChange: (value: string | null) => void;
  placeholder?: string;
  clearable?: boolean;
  error?: string | null;
};

/** Dropdown-style select backed by a native modal list. */
export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Pilih',
  clearable = false,
  error,
}: SelectFieldProps) {
  const { tokens } = useTheme();
  const [open, setOpen] = useState(false);

  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: tokens.textSecondary }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[
          styles.field,
          {
            backgroundColor: tokens.input,
            borderColor: error ? tokens.danger : tokens.border,
          },
        ]}
      >
        <View style={styles.fieldInner}>
          {selected?.colorKey ? <CourseDot colorKey={selected.colorKey} /> : null}
          <Text
            numberOfLines={1}
            style={[
              styles.value,
              { color: selected ? tokens.textPrimary : tokens.placeholder },
            ]}
          >
            {selected?.label ?? placeholder}
          </Text>
          <Ionicons name="chevron-down" size={16} color={tokens.textTertiary} />
        </View>
      </Pressable>
      {error ? (
        <Text style={[styles.error, { color: tokens.danger }]}>{error}</Text>
      ) : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: tokens.overlay }]} onPress={() => setOpen(false)}>
          <View
            style={[
              styles.sheet,
              { backgroundColor: tokens.surfaceRaised, borderColor: tokens.border },
            ]}
          >
            <View style={[styles.sheetHeader, { borderBottomColor: tokens.border }]}>
              <Text style={[styles.sheetTitle, { color: tokens.textPrimary }]}>{label}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={tokens.textSecondary} />
              </Pressable>
            </View>
            <FlatList
              data={options}
              keyExtractor={(o) => o.value}
              style={styles.list}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    {item.colorKey ? <CourseDot colorKey={item.colorKey} /> : null}
                    <Text
                      style={[
                        styles.optionLabel,
                        {
                          color: isSelected ? tokens.accent : tokens.textPrimary,
                          fontWeight: isSelected ? '600' : '400',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {isSelected ? (
                      <Ionicons name="checkmark" size={18} color={tokens.accent} />
                    ) : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={[styles.empty, { color: tokens.textTertiary }]}>
                  Belum ada pilihan.
                </Text>
              }
            />
            {clearable ? (
              <Pressable
                onPress={() => {
                  onChange(null);
                  setOpen(false);
                }}
                style={[styles.clearButton, { borderTopColor: tokens.border }]}
              >
                <Text style={{ color: tokens.danger, fontSize: textScale.bodyStrong }}>
                  Hapus pilihan
                </Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export function courseOptions(courses: CourseRow[]): SelectOption[] {
  return courses.map((c) => ({ value: c.id, label: c.name, colorKey: c.color_key }));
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
  fieldInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  value: { flex: 1, fontSize: textScale.body },
  error: { fontSize: textScale.caption, paddingHorizontal: 2 },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  sheet: {
    maxHeight: 420,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: { fontSize: textScale.bodyStrong, fontWeight: '600' },
  list: { maxHeight: 300 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
  optionLabel: { flex: 1, fontSize: textScale.body },
  empty: { textAlign: 'center', padding: spacing.xl },
  clearButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
