import {
  createIdleState,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startPhase,
  type FocusTimerState,
  type TimerPhase,
} from '../../domain/focus/timer';

export type TimerSettings = {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
};

export type CompletedFocusRun = {
  phase: TimerPhase;
  startedAt: number;
  endedAt: number;
  plannedMinutes: number;
  actualMinutes: number;
};

type TimerSnapshot = FocusTimerState & {
  completedFocusCount: number;
  selectedCourseId: string | null;
};

/**
 * Module-level timer store so the countdown survives tab switches and
 * pushed screens. App restart intentionally resets the active timer
 * (P0 does not require active-timer persistence across force-kill).
 */

let state: TimerSnapshot = {
  ...createIdleState(),
  completedFocusCount: 0,
  selectedCourseId: null,
};

let settings: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeTimer(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTimerSnapshot(): TimerSnapshot {
  return state;
}

export function setTimerSettings(next: TimerSettings): void {
  settings = next;
}

export function startFocus(courseId: string | null): void {
  state = {
    ...startPhase('focus', settings),
    completedFocusCount: state.completedFocusCount,
    selectedCourseId: courseId,
  };
  emit();
}


export function pauseTimerAction(): void {
  state = { ...pauseTimer(state), completedFocusCount: state.completedFocusCount, selectedCourseId: state.selectedCourseId };
  emit();
}

export function resumeTimerAction(): void {
  state = { ...resumeTimer(state), completedFocusCount: state.completedFocusCount, selectedCourseId: state.selectedCourseId };
  emit();
}

export function resetTimerAction(): void {
  state = {
    ...createIdleState(),
    completedFocusCount: state.completedFocusCount,
    selectedCourseId: null,
  };
  emit();
}

/** Skip the current break and return to idle focus. */
export function skipBreakAction(): void {
  if (state.phase === 'focus') return;
  state = {
    ...createIdleState(),
    completedFocusCount: state.completedFocusCount,
    selectedCourseId: null,
  };
  emit();
}

/**
 * Advance the clock. Called from an interval (re-render) and on app
 * foreground (recompute from timestamps). Returns a completed focus run
 * when a focus phase just finished so the caller can persist it.
 */
export function tickTimer(now: number = Date.now()): CompletedFocusRun | null {
  if (state.status !== 'running' || state.targetEndAt == null || now < state.targetEndAt) {
    return null;
  }

  const finishedPhase = state.phase;
  const startedAt = state.startedAt ?? state.targetEndAt;
  const plannedMs = state.targetEndAt - startedAt;

  let completedRun: CompletedFocusRun | null = null;
  if (finishedPhase === 'focus') {
    completedRun = {
      phase: 'focus',
      startedAt,
      endedAt: state.targetEndAt,
      plannedMinutes: Math.round(plannedMs / 60000),
      actualMinutes: plannedMs / 60000,
    };
    state = {
      ...state,
      completedFocusCount: state.completedFocusCount + 1,
    };
  }

  if (finishedPhase === 'focus') {
    // Auto-start the appropriate break.
    const breakPhase =
      state.completedFocusCount > 0 &&
      state.completedFocusCount % settings.longBreakInterval === 0
        ? 'long_break'
        : 'short_break';
    state = { ...startPhase(breakPhase, settings), completedFocusCount: state.completedFocusCount, selectedCourseId: null };
  } else {
    // Break finished -> back to idle focus.
    state = { ...createIdleState(), completedFocusCount: state.completedFocusCount, selectedCourseId: null };
  }

  emit();
  return completedRun;
}

/** Finish the current focus run early and return to idle. */
export function finishFocusEarly(now: number = Date.now()): CompletedFocusRun | null {
  if (state.phase !== 'focus' || (state.status !== 'running' && state.status !== 'paused')) {
    return null;
  }
  const startedAt = state.startedAt ?? now;
  const elapsed = state.status === 'running' ? Math.max(0, now - startedAt) : 0;
  const planned = state.targetEndAt ? state.targetEndAt - startedAt : 0;
  const run: CompletedFocusRun = {
    phase: 'focus',
    startedAt,
    endedAt: now,
    plannedMinutes: Math.max(1, Math.round(planned / 60000)),
    actualMinutes: elapsed / 60000,
  };
  state = {
    ...createIdleState(),
    completedFocusCount: state.completedFocusCount + 1,
    selectedCourseId: null,
  };
  emit();
  return run;
}

/** Remaining display ms for the current snapshot (paused-aware). */
export function currentRemainingMs(now: number = Date.now()): number {
  return remainingMs(state, now);
}
