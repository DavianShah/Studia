/**
 * Human-friendly semester display label.
 *
 * Semester names are user-typed and may be a bare number ("1"), a standard
 * label ("Semester 3", "Ganjil 2026/2027"), or a custom name. A bare number
 * is ambiguous as standalone text, so it gets a "Semester " prefix.
 */
export function formatSemesterLabel(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '—';
  // Already descriptive: "Semester 3", "Ganjil 2026/2027", "Genap ...", custom names.
  if (/^(semester|ganjil|genap)\b/i.test(trimmed)) return trimmed;
  // Bare number: "1" -> "Semester 1".
  if (/^\d+$/.test(trimmed)) return `Semester ${trimmed}`;
  return trimmed;
}
