import { View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import type { CourseColorKey } from '../../types/common';

/** Small semantic color dot for courses (DESIGN.md §4). */
export function CourseDot({ colorKey, size = 10 }: { colorKey: string; size?: number }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tokens.courseColor(colorKey as CourseColorKey),
      }}
    />
  );
}
