import { createContext, useContext } from 'react';
import type { ResolvedTheme, ThemeMode } from '../types/common';
import type { ThemeTokens } from './tokens';

export type ThemeContextValue = {
  /** The saved preference from app_settings. */
  mode: ThemeMode;
  /** Resolved theme after applying system preference. */
  resolved: ResolvedTheme;
  tokens: ThemeTokens;
  /** Persist a new mode (also writes to app_settings). */
  setMode: (mode: ThemeMode) => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
