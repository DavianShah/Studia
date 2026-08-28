/**
 * Grade calculation tests — TESTING.md §3 matrix (G001–G010).
 *
 * NOTE on G002: TESTING.md says "estimated final = 80" for a single
 * 40%-weight component, but PRD §5.4.C and AGENTS.md §7 are explicit that
 * the estimated final score is only produced when configured weights total
 * exactly 100% (G005 also asserts null for 90%). PRD wins per source-of-truth
 * order, so G002 expects estimatedFinal = null here.
 */
import {
  calculateCumulativeGpa,
  calculateEstimatedGradePoint,
  calculateGradeSummary,
  calculateSemesterGpa,
  resolveGradeBand,
} from '../src/domain/grades/calculations';
import type { GradeBand, GradeComponent } from '../src/domain/grades/types';

const comp = (weightPercent: number, score: number | null): GradeComponent => ({
  id: `c-${weightPercent}-${score}`,
  name: 'x',
  weightPercent,
  score,
});

describe('G001 — no components', () => {
  const s = calculateGradeSummary([]);
  test('weight total 0, performance null, estimate null', () => {
    expect(s.weightTotal).toBe(0);
    expect(s.currentPerformance).toBeNull();
    expect(s.estimatedFinal).toBeNull();
    expect(s.recordedContribution).toBeNull();
  });
});

describe('G002 — one known component', () => {
  const s = calculateGradeSummary([comp(40, 80)]);
  test('recorded 32, current performance 80', () => {
    expect(s.recordedContribution).toBeCloseTo(32);
    expect(s.currentPerformance).toBeCloseTo(80);
  });
  test('estimate null because configured weight != 100 (PRD §5.4.C)', () => {
    expect(s.estimatedFinal).toBeNull();
  });
});

describe('G003 — known + unknown', () => {
  const s = calculateGradeSummary([comp(40, 70), comp(40, null), comp(20, 90)]);
  test('known weight 60, recorded 46, performance 76.666', () => {
    expect(s.knownWeight).toBeCloseTo(60);
    expect(s.ungradedWeight).toBeCloseTo(40);
    expect(s.recordedContribution).toBeCloseTo(46);
    expect(s.currentPerformance).toBeCloseTo(76.666, 2);
  });
  test('estimated final ≈ 76.666 (100% configured, projection on UAS)', () => {
    expect(s.estimatedFinal).toBeCloseTo(76.666, 2);
  });
});

describe('G004 — zero score is real data', () => {
  const s = calculateGradeSummary([comp(10, 0)]);
  test('score 0 is included, not treated as missing', () => {
    expect(s.recordedContribution).toBe(0);
    expect(s.currentPerformance).toBe(0);
    expect(s.knownWeight).toBe(10);
  });
});

describe('G005 — total configured weight 90%', () => {
  const s = calculateGradeSummary([comp(50, 80), comp(40, 60)]);
  test('warning case: no silent normalization, estimate null', () => {
    expect(s.weightTotal).toBe(90);
    expect(s.estimatedFinal).toBeNull();
  });
});

describe('G006 — course-specific thresholds', () => {
  const band = (label: string, minScore: number, gradePoint: number): GradeBand => ({
    id: label,
    label,
    minScore,
    gradePoint,
  });
  const courseA = [band('A', 80, 4), band('B', 70, 3)];
  const courseB = [band('A', 75, 4), band('B', 70, 3)];

  test('77 resolves B in course A, A in course B', () => {
    expect(resolveGradeBand(77, courseA)?.label).toBe('B');
    expect(resolveGradeBand(77, courseB)?.label).toBe('A');
  });
});

describe('G007 — IPS weighted by SKS', () => {
  const gpa = calculateSemesterGpa([
    { id: '1', sks: 3, estimatedGradePoint: 4.0 },
    { id: '2', sks: 2, estimatedGradePoint: 3.0 },
  ]);
  test('(3*4 + 2*3)/5 = 3.6', () => {
    expect(gpa.ips).toBeCloseTo(3.6);
    expect(gpa.includedSks).toBe(5);
    expect(gpa.includedCourses).toBe(2);
  });
});

describe('G008 — partial IPS', () => {
  const gpa = calculateSemesterGpa([
    { id: '1', sks: 3, estimatedGradePoint: 3.5 },
    { id: '2', sks: 3, estimatedGradePoint: null },
  ]);
  test('only estimable course included, partial flagged via counts', () => {
    expect(gpa.ips).toBeCloseTo(3.5);
    expect(gpa.includedSks).toBe(3);
    expect(gpa.includedCourses).toBe(1);
    expect(gpa.totalCourses).toBe(2);
  });
});

describe('G009 — cumulative IPK', () => {
  const ipk = calculateCumulativeGpa(3.2, 40, 54, 16);
  test('(3.2*40 + 54)/(40+16)', () => {
    expect(ipk).toBeCloseTo((3.2 * 40 + 54) / 56);
  });
});

describe('G010 — invalid denominator', () => {
  test('null when no previous and no current SKS', () => {
    expect(calculateCumulativeGpa(null, null, 0, 0)).toBeNull();
    expect(calculateCumulativeGpa(null, null, 10, 0)).toBeNull();
  });
});

describe('estimate + grade point resolution', () => {
  test('full config resolves band + grade point', () => {
    const bands: GradeBand[] = [
      { id: 'a', label: 'A', minScore: 80, gradePoint: 4 },
      { id: 'b', label: 'B', minScore: 70, gradePoint: 3 },
    ];
    const result = calculateEstimatedGradePoint([comp(50, 80), comp(50, 90)], bands);
    expect(result.estimatedFinal).toBeCloseTo(85);
    expect(result.band?.label).toBe('A');
    expect(result.band?.gradePoint).toBe(4);
  });

  test('no estimate when weight incomplete -> no band', () => {
    const result = calculateEstimatedGradePoint([comp(50, 80)], []);
    expect(result.estimatedFinal).toBeNull();
    expect(result.band).toBeNull();
  });

  test('zero weight total does not produce NaN', () => {
    const s = calculateGradeSummary([]);
    expect(Number.isNaN(s.currentPerformance ?? 0)).toBe(false);
  });
});
