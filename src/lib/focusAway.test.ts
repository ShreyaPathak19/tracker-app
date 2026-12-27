import { describe, expect, it } from 'vitest';
import { cameBack } from './focusAway';

const timer = { endsAt: 600_000, seenAt: 100_000 };

describe('leaving the app during a focus timer', () => {
  it('does not count the time away, and counts the visit', () => {
    const back = cameBack(timer, 160_000);
    expect(back.endsAt - 160_000).toBe(timer.endsAt - timer.seenAt);
    expect(back).toMatchObject({ left: 1, unsentMs: 60_000, unsentTimes: 1 });
  });

  it('adds up several visits', () => {
    const twice = cameBack({ ...cameBack(timer, 160_000), seenAt: 200_000 }, 210_000);
    expect(twice).toMatchObject({ left: 2, unsentMs: 70_000, endsAt: 670_000 });
  });

  it('ignores a gap as short as a refresh', () => {
    expect(cameBack(timer, 102_000)).toEqual({ ...timer, seenAt: 102_000 });
  });

  it('still waits if he stayed away past the end', () => {
    expect(cameBack(timer, 900_000).endsAt).toBe(1_400_000);
  });

  it('leaves a stopped or already finished timer alone', () => {
    expect(cameBack({ ...timer, pausedLeft: 5000 }, 900_000).endsAt).toBe(600_000);
    expect(cameBack({ endsAt: 90_000, seenAt: 100_000 }, 900_000).endsAt).toBe(90_000);
  });
});
