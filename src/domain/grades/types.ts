/** Grade domain types — minimal, engine-agnostic. */

export type GradeComponent = {
  id: string;
  name: string;
  weightPercent: number;
  score: number | null;
};

export type GradeBand = {
  id: string;
  label: string;
  minScore: number;
  gradePoint: number;
};

export type GradeSummary = {
  weightTotal: number;
  knownWeight: number;
  ungradedWeight: number;
  recordedContribution: number | null;
  currentPerformance: number | null;
  estimatedFinal: number | null;
};

export type CourseGpaInput = {
  id: string;
  sks: number;
  /** Estimated grade point for the course, or null when not estimable. */
  estimatedGradePoint: number | null;
};

export type SemesterGpaResult = {
  ips: number | null;
  includedSks: number;
  includedCourses: number;
  totalCourses: number;
};
