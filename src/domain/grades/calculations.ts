import type { CourseGpaInput, GradeBand, GradeComponent, GradeSummary, SemesterGpaResult } from './types';

/**
 * Pure grade math. No SQLite, no React Native — fully unit-testable.
 * Formulas follow PRD §5.4 / ARCHITECTURE.md §9 / AGENTS.md §7.
 */

/** Σ weightPercent of all configured components. */
export function calculateWeightTotal(components: GradeComponent[]): number {
  return components.reduce((sum, c) => sum + c.weightPercent, 0);
}

/** Full summary for a course's components. */
export function calculateGradeSummary(components: GradeComponent[]): GradeSummary {
  const weightTotal = calculateWeightTotal(components);

  let knownWeight = 0;
  let weightedScoreSum = 0;
  for (const c of components) {
    if (c.score != null) {
      knownWeight += c.weightPercent;
      weightedScoreSum += c.score * c.weightPercent;
    }
  }

  const recordedContribution = knownWeight === 0 ? null : weightedScoreSum / 100;
  const currentPerformance = knownWeight === 0 ? null : weightedScoreSum / knownWeight;
  const ungradedWeight = weightTotal - knownWeight;

  // PRD §5.4.C: estimated final only when configured weight totals exactly 100%.
  let estimatedFinal: number | null = null;
  if (weightTotal === 100 && currentPerformance != null) {
    estimatedFinal = recordedContribution! + (currentPerformance * ungradedWeight) / 100;
  }

  return {
    weightTotal,
    knownWeight,
    ungradedWeight,
    recordedContribution,
    currentPerformance,
    estimatedFinal,
  };
}

/**
 * Resolve a score against course-specific bands.
 * Bands are ordered descending by minScore; first band with score >= minScore wins.
 */
export function resolveGradeBand(score: number, bands: GradeBand[]): GradeBand | null {
  const sorted = [...bands].sort((a, b) => b.minScore - a.minScore);
  for (const band of sorted) {
    if (score >= band.minScore) return band;
  }
  return null;
}

/**
 * Estimated grade point for a course given its components and bands.
 * Null when the estimated final score cannot be resolved.
 */
export function calculateEstimatedGradePoint(
  components: GradeComponent[],
  bands: GradeBand[],
): { estimatedFinal: number | null; band: GradeBand | null } {
  const summary = calculateGradeSummary(components);
  if (summary.estimatedFinal == null) {
    return { estimatedFinal: null, band: null };
  }
  return { estimatedFinal: summary.estimatedFinal, band: resolveGradeBand(summary.estimatedFinal, bands) };
}

/**
 * Semester GPA (IPS): credit-weighted grade points.
 * Only courses with SKS > 0 and a resolvable grade point are included;
 * the result reports includedSks so the UI can label partial estimates.
 */
export function calculateSemesterGpa(courses: CourseGpaInput[]): SemesterGpaResult {
  let qualityPoints = 0;
  let includedSks = 0;
  let includedCourses = 0;
  for (const course of courses) {
    if (course.sks > 0 && course.estimatedGradePoint != null) {
      qualityPoints += course.sks * course.estimatedGradePoint;
      includedSks += course.sks;
      includedCourses += 1;
    }
  }
  const ips = includedSks > 0 ? qualityPoints / includedSks : null;
  return {
    ips,
    includedSks,
    includedCourses,
    totalCourses: courses.length,
  };
}

/**
 * Cumulative GPA (IPK) estimate:
 * (previousGpa * previousSks + semesterQualityPoints) / (previousSks + semesterSks)
 * Returns null when the denominator is 0.
 */
export function calculateCumulativeGpa(
  previousGpa: number | null,
  previousSks: number | null,
  semesterQualityPoints: number,
  semesterSks: number,
): number | null {
  const denominator = (previousSks ?? 0) + semesterSks;
  if (denominator <= 0) return null;
  const previousQualityPoints = (previousGpa ?? 0) * (previousSks ?? 0);
  return (previousQualityPoints + semesterQualityPoints) / denominator;
}
