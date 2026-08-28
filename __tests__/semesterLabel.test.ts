/**
 * Semester display label tests — Home header presentation logic.
 */
import { formatSemesterLabel } from '../src/utils/semesterLabel';

describe('formatSemesterLabel', () => {
  test('bare number gets a "Semester " prefix', () => {
    expect(formatSemesterLabel('1')).toBe('Semester 1');
    expect(formatSemesterLabel('3')).toBe('Semester 3');
    expect(formatSemesterLabel(' 7 ')).toBe('Semester 7');
  });

  test('standard labels pass through unchanged', () => {
    expect(formatSemesterLabel('Semester 3')).toBe('Semester 3');
    expect(formatSemesterLabel('Ganjil 2026/2027')).toBe('Ganjil 2026/2027');
    expect(formatSemesterLabel('Genap 2025/2026')).toBe('Genap 2025/2026');
  });

  test('custom names pass through unchanged', () => {
    expect(formatSemesterLabel('Fokus Skripsi')).toBe('Fokus Skripsi');
    expect(formatSemesterLabel('Semester Pendek')).toBe('Semester Pendek');
  });

  test('null/empty falls back to a dash', () => {
    expect(formatSemesterLabel(null)).toBe('—');
    expect(formatSemesterLabel(undefined)).toBe('—');
    expect(formatSemesterLabel('   ')).toBe('—');
  });
});
