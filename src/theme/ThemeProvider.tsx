import { useColorScheme } from 'react-native';
import type { PropsWithChildren } from 'react';
import type { ThemeMode } from '../types/common';
import { resolveTokens } from './tokens';
import { ThemeContext } from './useTheme';

type Props = PropsWithChildren<{
  mode: ThemeMode;
  onSetMode: (mode: ThemeMode) => void;
}>;

/**
 * Resolves saved preference (system|light|dark) against the device scheme
 * and exposes semantic tokens. Screens consume tokens only.
 */
export function ThemeProvider({ mode, onSetMode, children }: Props) {
  const systemScheme = useColorScheme();
  const resolved = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  const tokens = resolveTokens(resolved);

  return (
    <ThemeContext.Provider value={{ mode, resolved, tokens, setMode: onSetMode }}>
      {children}
    </ThemeContext.Provider>
  );
}
