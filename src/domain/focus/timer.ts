/**
 * Pomodoro timestamp math (ARCHITECTURE.md §16, TESTING.md §7).
 * Pure functions: remaining time is always derived from timestamps, never
 * from a decrementing counter.
 */

export type TimerPhase = 'focus' | 'short_break' | 'long_break';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export type FocusTimerState = {
  status: TimerStatus;
  phase: TimerPhase;
  /** Wall-clock start of the current phase run. */
  startedAt: number | null;
  /** When the phase ends (null while paused/idle). */
  targetEndAt: number | null;
  /** Remaining ms stored at pause time. */
  pausedRemainingMs: number | null;
};

export const DEFAULT_FOCUS_MINUTES = 25;
export const DEFAULT_SHORT_BREAK_MINUTES = 5;
export const DEFAULT_LONG_BREAK_MINUTES = 15;
export const DEFAULT_LONG_BREAK_INTERVAL = 4;

export function phaseDurationMs(phase: TimerPhase, settings: {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}): number {
  const minutes =
    phase === 'focus'
      ? settings.focusMinutes
      : phase === 'short_break'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;
  return Math.max(1, minutes) * 60_000;
}

export function createIdleState(): FocusTimerState {
  return { status: 'idle', phase: 'focus', startedAt: null, targetEndAt: null, pausedRemainingMs: null };
}

/** Start (or restart) a phase run. */
export function startPhase(
  phase: TimerPhase,
  settings: { focusMinutes: number; shortBreakMinutes: number; longBreakMinutes: number },
  now: number = Date.now(),
): FocusTimerState {
  const duration = phaseDurationMs(phase, settings);
  return {
    status: 'running',
    phase,
    startedAt: now,
    targetEndAt: now + duration,
    pausedRemainingMs: null,
  };
}

export function pauseTimer(state: FocusTimerState, now: number = Date.now()): FocusTimerState {
  if (state.status !== 'running' || state.targetEndAt == null) return state;
  return {
    ...state,
    status: 'paused',
    pausedRemainingMs: Math.max(0, state.targetEndAt - now),
    targetEndAt: null,
  };
}

export function resumeTimer(
  state: FocusTimerState,
  now: number = Date.now(),
): FocusTimerState {
  if (state.status !== 'paused' || state.pausedRemainingMs == null) return state;
  return {
    ...state,
    status: 'running',
    startedAt: now,
    targetEndAt: now + state.pausedRemainingMs,
    pausedRemainingMs: null,
  };
}

/** Remaining ms — clamped to zero, derived from timestamps only. */
export function remainingMs(state: FocusTimerState, now: number = Date.now()): number {
  if (state.status === 'paused') return state.pausedRemainingMs ?? 0;
  if (state.status === 'running' && state.targetEndAt != null) {
    return Math.max(0, state.targetEndAt - now);
  }
  return state.status === 'completed' ? 0 : 0;
}

export function isPhaseComplete(state: FocusTimerState, now: number = Date.now()): boolean {
  return state.status === 'running' && state.targetEndAt != null && now >= state.targetEndAt;
}

/** Elapsed focus minutes for the current run (used for early finish). */
export function elapsedFocusMinutes(state: FocusTimerState, now: number = Date.now()): number {
  if (state.startedAt == null) return 0;
  const end = state.targetEndAt != null && state.status === 'running' ? now : state.startedAt;
  const elapsed = state.status === 'running' ? Math.max(0, end - state.startedAt) : 0;
  return elapsed / 60_000;
}

/** Total elapsed minutes while actually running (pause time excluded). */
export function totalActiveMinutes(
  state: FocusTimerState,
  phase: TimerPhase,
  now: number = Date.now(),
): number {
  if (phase !== 'focus') return 0;
  if (state.status === 'running') {
    const end = Math.min(now, state.targetEndAt ?? now);
    return Math.max(0, end - (state.startedAt ?? end)) / 60_000;
  }
  return 0;
}

/** Format ms as MM:SS for countdown display. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Which break phase follows the Nth completed focus session? */
export function breakPhaseFor(
  completedFocusCount: number,
  longBreakInterval: number,
): TimerPhase {
  return completedFocusCount > 0 && completedFocusCount % longBreakInterval === 0
    ? 'long_break'
    : 'short_break';
}
