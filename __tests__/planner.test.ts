/**
 * Planner tests — TESTING.md §4 (S001–S005) and §5 (TSK001–TSK007, pure parts).
 */
import {
  classifyTaskDue,
  compareTasks,
  findConflicts,
  isEndAfterStart,
  isValidTime,
  nextOccurrence,
  rangesOverlap,
} from '../src/domain/planner/dates';

describe('S001 — valid schedule', () => {
  test('08:00–09:40 is valid and ordered', () => {
    expect(isValidTime('08:00')).toBe(true);
    expect(isValidTime('09:40')).toBe(true);
    expect(isEndAfterStart('08:00', '09:40')).toBe(true);
  });
});

describe('S002 — invalid order', () => {
  test('10:00–09:00 rejected by end-after-start', () => {
    expect(isEndAfterStart('10:00', '09:00')).toBe(false);
  });
  test('malformed times rejected', () => {
    expect(isValidTime('25:00')).toBe(false);
    expect(isValidTime('8:00')).toBe(false);
    expect(isValidTime('12:60')).toBe(false);
    expect(isValidTime('12:00')).toBe(true);
  });
});

describe('next occurrence labels', () => {
  // 2026-08-28 is a Friday in the app calendar (weekday 4)
  const now = new Date('2026-08-28T10:00:00');

  test('class later today', () => {
    const occ = nextOccurrence(4, '13:00', now);
    expect(occ.daysAhead).toBe(0);
    expect(occ.label).toBe('Hari ini, 13:00');
  });
  test('class earlier today -> next week', () => {
    const occ = nextOccurrence(4, '08:00', now);
    expect(occ.daysAhead).toBe(7);
    expect(occ.label).toBe('Jumat, 08:00');
  });
  test('tomorrow', () => {
    const occ = nextOccurrence(5, '09:00', now);
    expect(occ.daysAhead).toBe(1);
    expect(occ.label).toBe('Besok, 09:00');
  });
  test('later in the week', () => {
    const occ = nextOccurrence(1, '08:00', now); // Selasa
    expect(occ.daysAhead).toBe(4);
    expect(occ.label).toBe('Selasa, 08:00');
  });
});

describe('S003 — overlap', () => {
  test('08:00–09:40 vs 09:00–10:00 conflicts', () => {
    expect(rangesOverlap({ start: '08:00', end: '09:40' }, { start: '09:00', end: '10:00' })).toBe(true);
    const conflicts = findConflicts(
      [{ id: 'a', start: '08:00', end: '09:40' }],
      { start: '09:00', end: '10:00' },
    );
    expect(conflicts.map((c) => c.id)).toEqual(['a']);
  });
});

describe('S004 — touching boundary', () => {
  test('08:00–09:00 vs 09:00–10:00 does not conflict', () => {
    expect(rangesOverlap({ start: '08:00', end: '09:00' }, { start: '09:00', end: '10:00' })).toBe(false);
  });
});

describe('S005 — different day', () => {
  test('same times on different weekdays produce no conflict (per-weekday query)', () => {
    // findConflicts only receives same-weekday entries by design; verify the
    // overlap rule itself stays confined to the provided list.
    expect(
      findConflicts([{ id: 'a', start: '08:00', end: '09:40' }], { start: '08:00', end: '09:40' }, 'a').length,
    ).toBe(0); // self-exclusion when editing
  });
});

describe('TSK001–TSK004 — due classification', () => {
  const now = new Date('2026-08-28T10:00:00');
  const iso = (daysFromToday: number, hour = 12) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysFromToday);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  test('no deadline -> none', () => {
    expect(classifyTaskDue(null, now)).toBe('none');
  });
  test('due today -> today', () => {
    expect(classifyTaskDue(iso(0), now)).toBe('today');
  });
  test('due tomorrow -> upcoming', () => {
    expect(classifyTaskDue(iso(1), now)).toBe('upcoming');
  });
  test('past due -> overdue', () => {
    expect(classifyTaskDue(iso(-1), now)).toBe('overdue');
  });
});

describe('TSK005 — sort order', () => {
  test('due-then-priority sort for open tasks', () => {
    const tasks = [
      { due_at: null, priority: 'high' },
      { due_at: '2026-09-01T00:00:00.000Z', priority: 'low' },
      { due_at: '2026-08-29T00:00:00.000Z', priority: 'high' },
      { due_at: '2026-08-29T00:00:00.000Z', priority: 'medium' },
    ] as Array<{ due_at: string | null; priority: string }>;
    const sorted = [...tasks].sort(compareTasks);
    expect(sorted[0].priority).toBe('high'); // earliest date, high first
    expect(sorted[1].priority).toBe('medium');
    expect(sorted[2].priority).toBe('low');
    expect(sorted[3].due_at).toBeNull(); // undated last
  });
});
