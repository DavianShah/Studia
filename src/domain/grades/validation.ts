import type { GradeBand } from './types';

export type GradeValidationResult = {
  valid: boolean;
  /** Field-keyed messages; empty when valid. */
  errors: Record<string, string>;
};

/** Validate a grade component form (name/weight/score). */
export function validateGradeComponent(input: {
  name: string;
  weightPercent: number | null;
  score: number | null | '';
}): GradeValidationResult {
  const errors: Record<string, string> = {};

  if (!input.name.trim()) {
    errors.name = 'Nama komponen belum diisi.';
  }
  if (input.weightPercent == null || Number.isNaN(input.weightPercent)) {
    errors.weight = 'Bobot harus diisi.';
  } else if (input.weightPercent < 0 || input.weightPercent > 100) {
    errors.weight = 'Bobot harus antara 0 sampai 100.';
  }
  if (input.score === '' || input.score == null) {
    // score is optional (belum ada nilai)
  } else if (Number.isNaN(input.score)) {
    errors.score = 'Nilai harus antara 0 sampai 100.';
  } else if (input.score < 0 || input.score > 100) {
    errors.score = 'Nilai harus antara 0 sampai 100.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Validate the grade scale editor. */
export function validateGradeBands(
  bands: Array<{ id?: string | null; label: string; minScore: number; gradePoint: number }>,
): GradeValidationResult {
  const errors: Record<string, string> = {};

  for (const band of bands) {
    if (!band.label.trim()) {
      errors.label = 'Label nilai belum diisi.';
      break;
    }
    if (!Number.isFinite(band.minScore) || band.minScore < 0 || band.minScore > 100) {
      errors.min = 'Nilai minimum harus 0–100.';
      break;
    }
    if (!Number.isFinite(band.gradePoint) || band.gradePoint < 0 || band.gradePoint > 4) {
      errors.point = 'Bobot mutu harus 0–4.';
      break;
    }
  }

  if (Object.keys(errors).length === 0) {
    const sorted = [...bands].sort((a, b) => b.minScore - a.minScore);
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i].minScore === sorted[i + 1].minScore) {
        errors.order = 'Batas nilai tidak boleh sama antara dua baris.';
        break;
      }
    }
    if (sorted.length > 0 && sorted[sorted.length - 1].minScore > 0) {
      errors.order = 'Skala paling bawah harus mencakup nilai 0.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
