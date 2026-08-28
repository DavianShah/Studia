/** Number formatting / safe math helpers. */

/** Round to `digits` decimals, keeping trailing formatting off. */
export function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Format a number for display: "3.54" (id-ID style decimal point). */
export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return round(value, digits).toFixed(digits);
}

/** Percent display 0–100, clamped. */
export function formatPercent(ratio: number): string {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return `${Math.round(pct)}%`;
}
