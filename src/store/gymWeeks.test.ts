import { describe, expect, it } from 'vitest';
import { setDayPlan, setGymDays } from './actions';
import { workoutName } from './selectors';
import { freshState } from './seed';

// Sunday 27 December 2026; the next week starts on Monday the 28th.
const today = '2026-12-27';
const [mon, nextMon, later] = ['2026-12-21', '2026-12-28', '2027-01-04'];
const base = setDayPlan(freshState(), 1, 'Yoga', 'every', today, today);

describe('gym weeks', () => {
  it('repeats the plan every week', () => {
    expect([mon, nextMon, later].map((day) => workoutName(base, day))).toEqual(['Yoga', 'Yoga', 'Yoga']);
  });

  it('can change next week only', () => {
    const state = setDayPlan(base, 1, 'Leg Day', 'week', nextMon, today);
    expect([mon, nextMon, later].map((day) => workoutName(state, day))).toEqual(['Yoga', 'Leg Day', 'Yoga']);
  });

  it('leaves this week alone when every week is set from next week', () => {
    const state = setDayPlan(base, 1, 'Cardio', 'every', nextMon, today);
    expect([mon, nextMon, later].map((day) => workoutName(state, day))).toEqual(['Yoga', 'Cardio', 'Cardio']);
  });

  it('can rest for one week, and gym days chosen in Goals replace one-off weeks', () => {
    const rest = setDayPlan(base, 1, 'Rest', 'week', nextMon, today);
    expect(workoutName(rest, nextMon)).toBeUndefined();
    expect(workoutName(setGymDays(rest, [1]), nextMon)).toBe('Yoga');
  });
});
