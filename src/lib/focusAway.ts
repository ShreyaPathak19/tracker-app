/** Shorter gaps, such as a page refresh, aren't counted as leaving. */
export const GRACE_MS = 3000;

export interface AwayFields {
  endsAt: number;
  pausedLeft?: number;
  /** The last moment the app was on screen. */
  seenAt?: number;
  /** Times the app was left during this timer. */
  left?: number;
  /** Time away the database hasn't been told about yet. */
  unsentMs?: number;
  unsentTimes?: number;
}

/** The app is on screen at `now`: time since it was last seen is added back, so it doesn't count. */
export function cameBack<T extends AwayFields>(focus: T, now: number): T {
  if (focus.pausedLeft) return focus;
  const seenAt = focus.seenAt ?? now;
  const away = now - seenAt;
  // Nothing to add if the timer had already finished when the app was left.
  if (away <= GRACE_MS || focus.endsAt <= seenAt) return { ...focus, seenAt: now };
  return {
    ...focus,
    seenAt: now,
    endsAt: focus.endsAt + away,
    left: (focus.left ?? 0) + 1,
    unsentMs: (focus.unsentMs ?? 0) + away,
    unsentTimes: (focus.unsentTimes ?? 0) + 1,
  };
}
