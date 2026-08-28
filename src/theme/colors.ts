/**
 * Raw palette values from DESIGN.md §3.
 * Screens must consume semantic tokens (tokens.ts), never these directly.
 */

export const lightPalette = {
  background: '#F6F7F8',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  textPrimary: '#17191C',
  textSecondary: '#626973',
  textTertiary: '#8A919B',
  border: '#E2E5E9',
  accent: '#4F67E8',
  accentSoft: '#EEF1FF',
  success: '#1D7A55',
  warning: '#A66A16',
  danger: '#C44747',
  overlay: 'rgba(16, 18, 22, 0.42)',
} as const;

export const darkPalette = {
  background: '#0E1013',
  surface: '#15181D',
  surfaceRaised: '#1A1E24',
  textPrimary: '#F2F4F6',
  textSecondary: '#A6ADB7',
  textTertiary: '#747C87',
  border: '#292E36',
  accent: '#7E91F2',
  accentSoft: '#20294B',
  success: '#52B88A',
  warning: '#D5A14D',
  danger: '#E07171',
  overlay: 'rgba(0, 0, 0, 0.56)',
} as const;

/**
 * Course color labels (DESIGN.md §4). Stored as semantic keys in the DB,
 * mapped to theme-aware values here. Used for small dots / rails only.
 */
export const courseColorValues = {
  light: {
    blue: '#4F67E8',
    teal: '#2E8B8B',
    green: '#2F7D4F',
    amber: '#B07D1F',
    orange: '#C56A2B',
    red: '#B84A4A',
    violet: '#7A5AA8',
    slate: '#5B6572',
  },
  dark: {
    blue: '#7E91F2',
    teal: '#4DB6AC',
    green: '#5FBF8C',
    amber: '#D5A14D',
    orange: '#E08A52',
    red: '#E07B7B',
    violet: '#A98BD6',
    slate: '#8A94A3',
  },
} as const;
