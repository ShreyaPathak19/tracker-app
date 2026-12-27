import { describe, expect, it } from 'vitest';
import { cameBack, carryOn, msLeft, type AwayFields } from './focusAway';

const timer: AwayFields = { endsAt: 600_000, seenAt: 100_000 };

describe('leaving the app during a focus timer', () => {
  it('holds the clock and counts the visit', () => {
    const back = cameBack(timer, 160_000);
    expect(back).toMatchObject({ held: true, left: 1, unsentTimes: 1 });
    expect(msLeft(back, 160_000)).toBe(500_000);
    expect(msLeft(back, 900_000)).toBe(500_000);
  });

  it('stands still from the moment of leaving', () => {
    expect(msLeft({ ...timer, leftAt: 100_000 }, 900_000)).toBe(500_000);
  });

  it('runs again from the same place after Resume, however late', () => {
    const resumed = carryOn(cameBack(timer, 160_000), 200_000);
    expect(resumed.held).toBeUndefined();
    expect(msLeft(resumed, 200_000)).toBe(500_000);
    expect(resumed.unsentMs).toBe(100_000);
  });

  it('does not count the same absence twice while held', () => {
    const held = cameBack(timer, 160_000);
    expect(cameBack(held, 300_000)).toBe(held);
  });

  it('carries on by itself after a blink, without counting it', () => {
    const back = cameBack({ ...timer, leftAt: 100_000 }, 102_000);
    expect(back).toMatchObject({ endsAt: 602_000, unsentMs: 2000 });
    expect(back.held).toBeUndefined();
    expect(back.left).toBeUndefined();
  });

  it('treats a slow tick as time on screen', () => {
    expect(cameBack(timer, 102_000).endsAt).toBe(600_000);
  });

  it('leaves a stopped or already finished timer alone', () => {
    expect(cameBack({ ...timer, pausedLeft: 5000 }, 900_000).held).toBeUndefined();
    expect(cameBack<AwayFields>({ endsAt: 90_000, seenAt: 100_000 }, 900_000).held).toBeUndefined();
  });
});
