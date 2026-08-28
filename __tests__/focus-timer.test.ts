/**
 * Focus timer math tests — TESTING.md §7 (F001–F006).
 */
import {
  breakPhaseFor,
  formatCountdown,
  isPhaseComplete,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startPhase,
} from '../src/domain/focus/timer';

const settings = { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15 };
const t0 = 1_700_000_000_000;

describe('F001 — normal countdown math', () => {
  test('remaining derived from target timestamp', () => {
    const state = startPhase('focus', settings, t0);
    expect(state.targetEndAt).toBe(t0 + 25 * 60_000);
    expect(remainingMs(state, t0 + 10 * 60_000)).toBe(15 * 60_000);
    expect(formatCountdown(15 * 60_000)).toBe('15:00');
  });
});

describe('F002 — background return recompute', () => {
  test('elapsed wall-clock time is reflected after "background"', () => {
    const state = startPhase('focus', settings, t0);
    // 30s pass while backgrounded (no interval ticks)
    expect(remainingMs(state, t0 + 30_000)).toBe(25 * 60_000 - 30_000);
    expect(formatCountdown(remainingMs(state, t0 + 30_000))).toBe('24:30');
  });
});

describe('F003 — pause stores remaining', () => {
  test('pause at 10min in keeps 15min remaining; wall clock while paused does not reduce it', () => {
    const running = startPhase('focus', settings, t0);
    const paused = pauseTimer(running, t0 + 10 * 60_000);
    expect(paused.status).toBe('paused');
    expect(paused.pausedRemainingMs).toBe(15 * 60_000);
    // 5 minutes of paused wall-clock time
    expect(remainingMs(paused, t0 + 15 * 60_000)).toBe(15 * 60_000);
  });
});

describe('F004 — resume creates new target', () => {
  test('resume sets targetEndAt = now + paused remaining', () => {
    const running = startPhase('focus', settings, t0);
    const paused = pauseTimer(running, t0 + 10 * 60_000);
    const resumed = resumeTimer(paused, t0 + 20 * 60_000);
    expect(resumed.status).toBe('running');
    expect(resumed.targetEndAt).toBe(t0 + 20 * 60_000 + 15 * 60_000);
    expect(remainingMs(resumed, t0 + 20 * 60_000 + 5 * 60_000)).toBe(10 * 60_000);
  });
});

describe('F005 — completion detection', () => {
  test('complete exactly at/after target', () => {
    const state = startPhase('focus', settings, t0);
    expect(isPhaseComplete(state, t0 + 25 * 60_000 - 1)).toBe(false);
    expect(isPhaseComplete(state, t0 + 25 * 60_000)).toBe(true);
    expect(remainingMs(state, t0 + 30 * 60_000)).toBe(0); // clamped, never negative
  });
});

describe('F006 — early finish elapsed minutes', () => {
  test('elapsed focus minutes reflect the run', () => {
    const state = startPhase('focus', settings, t0);
    // emulate finish-early at 7:30
    const elapsed = (t0 + 7.5 * 60_000 - (state.startedAt ?? t0)) / 60_000;
    expect(elapsed).toBeCloseTo(7.5);
  });
});

describe('break cadence', () => {
  test('long break every Nth completed session', () => {
    expect(breakPhaseFor(1, 4)).toBe('short_break');
    expect(breakPhaseFor(4, 4)).toBe('long_break');
    expect(breakPhaseFor(8, 4)).toBe('long_break');
    expect(breakPhaseFor(3, 4)).toBe('short_break');
  });
});

describe('countdown formatting', () => {
  test('never negative, ceil to avoid 00:00 flash', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(-500)).toBe('00:00');
    expect(formatCountdown(90_500)).toBe('01:31');
  });
});
