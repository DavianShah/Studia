import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';
import {
  currentRemainingMs,
  finishFocusEarly,
  getTimerSnapshot,
  pauseTimerAction,
  resetTimerAction,
  resumeTimerAction,
  setTimerSettings,
  skipBreakAction,
  startFocus,
  subscribeTimer,
  tickTimer,
  type CompletedFocusRun,
  type TimerSettings,
} from './timerStore';
import { formatCountdown } from '../../domain/focus/timer';

export type FocusTimerApi = {
  snapshot: ReturnType<typeof getTimerSnapshot>;
  /** Current remaining ms, recomputed from timestamps. */
  remainingMs: number;
  countdown: string;
  /** Fraction 0..1 of the phase elapsed (for a thin progress bar). */
  progress: number;
  startFocus: (courseId: string | null) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  /** Skip the current break; back to idle focus. */
  skipBreak: () => void;
  /** Finish the current focus run early; persists via the callback. */
  finishEarly: () => CompletedFocusRun | null;
  /** Update durations from settings; applies to the next phase. */
  applySettings: (settings: TimerSettings) => void;
};

/**
 * Timestamp-based Pomodoro hook:
 * - interval only triggers re-renders; remaining is always derived from timestamps
 * - on app foreground the countdown recomputes from wall-clock time
 */
export function useFocusTimer(
  onFocusCompleted: (run: CompletedFocusRun) => void,
): FocusTimerApi {
  const snapshot = useSyncExternalStore(subscribeTimer, getTimerSnapshot, getTimerSnapshot);
  const [now, setNow] = useState(() => Date.now());
  const onFocusCompletedRef = useRef(onFocusCompleted);
  onFocusCompletedRef.current = onFocusCompleted;

  useEffect(() => {
    const interval = setInterval(() => {
      const run = tickTimer();
      if (run) {
        onFocusCompletedRef.current(run);
      }
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Recompute from timestamps when the app returns to foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const run = tickTimer();
        if (run) onFocusCompletedRef.current(run);
        setNow(Date.now());
      }
    });
    return () => sub.remove();
  }, []);

  const remaining = currentRemainingMs(now);

  const phaseDuration = (() => {
    const ms =
      snapshot.phase === 'focus'
        ? snapshot.targetEndAt != null && snapshot.startedAt != null
          ? snapshot.targetEndAt - snapshot.startedAt
          : 0
        : 0;
    return ms;
  })();

  return {
    snapshot,
    remainingMs: remaining,
    countdown: formatCountdown(remaining),
    progress: phaseDuration > 0 ? Math.min(1, (phaseDuration - remaining) / phaseDuration) : 0,
    startFocus: useCallback((courseId: string | null) => startFocus(courseId), []),
    pause: useCallback(() => {
      pauseTimerAction();
      setNow(Date.now());
    }, []),
    resume: useCallback(() => {
      resumeTimerAction();
      setNow(Date.now());
    }, []),
    reset: useCallback(() => {
      resetTimerAction();
      setNow(Date.now());
    }, []),
    skipBreak: useCallback(() => {
      skipBreakAction();
      setNow(Date.now());
    }, []),
    finishEarly: useCallback(() => finishFocusEarly(), []),
    applySettings: useCallback((s: TimerSettings) => setTimerSettings(s), []),
  };
}
