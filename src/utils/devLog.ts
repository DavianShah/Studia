/**
 * Development-only logging. Never logs full database rows in production.
 */
export function devLog(...args: unknown[]): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.log('[dev]', ...args);
  }
}

export function devError(...args: unknown[]): void {
  if (__DEV__) {
    // eslint-disable-next-line no-console
    console.error('[dev]', ...args);
  }
}
