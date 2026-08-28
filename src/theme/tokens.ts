import type { ResolvedTheme } from '../types/common';
import { courseColorValues, darkPalette, lightPalette } from './colors';

export type ThemeTokens = {
  /** App background */
  background: string;
  /** Standard surface (screens, rows) */
  surface: string;
  /** Raised surface (pressed states, popovers) */
  surfaceRaised: string;
  /** Input field background */
  input: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  warning: string;
  danger: string;
  overlay: string;
  placeholder: string;
  disabled: string;
  tabBar: string;
  tabBarBorder: string;
  graphTrack: string;
  courseColor: (key: keyof typeof courseColorValues.light) => string;
};

export function resolveTokens(resolved: ResolvedTheme): ThemeTokens {
  const palette = resolved === 'dark' ? darkPalette : lightPalette;
  const courseColors =
    resolved === 'dark' ? courseColorValues.dark : courseColorValues.light;

  const textPrimary = palette.textPrimary;
  const textSecondary = palette.textSecondary;

  return {
    background: palette.background,
    surface: palette.surface,
    surfaceRaised: palette.surfaceRaised,
    input: resolved === 'dark' ? '#101318' : '#F1F3F5',
    textPrimary,
    textSecondary,
    textTertiary: palette.textTertiary,
    border: palette.border,
    borderStrong: resolved === 'dark' ? '#3A4150' : '#CCD2DA',
    accent: palette.accent,
    accentSoft: palette.accentSoft,
    onAccent: resolved === 'dark' ? '#10131C' : '#FFFFFF',
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    overlay: palette.overlay,
    placeholder: palette.textTertiary,
    disabled: resolved === 'dark' ? '#262B33' : '#E9ECEF',
    tabBar: palette.surface,
    tabBarBorder: palette.border,
    graphTrack: resolved === 'dark' ? '#242A33' : '#E9ECEF',
    courseColor: (key) => courseColors[key],
  };
}

/** Shared layout/metrics tokens. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
} as const;

export const textScale = {
  screenTitle: 26,
  largeStat: 28,
  sectionTitle: 17,
  body: 15,
  bodyStrong: 15,
  label: 13,
  caption: 12,
  numeric: 14,
} as const;

export type { ResolvedTheme };
