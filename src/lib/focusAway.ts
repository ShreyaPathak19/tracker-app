/** Shorter absences, such as a page refresh, carry on by themselves and aren't counted. */
export const GRACE_MS = 3000;

export interface AwayFields {
  endsAt: number;
  pausedLeft?: number;
  /** The last moment the app was on screen. */
  seenAt?: number;
  /** Set the moment the app goes off screen. */
  leftAt?: number;
  /** Back after leaving: the clock stays where it was until Resume is tapped. */
  held?: boolean;
  /** Times the app was left during this timer. */
  left?: number;
  /** Time away the database hasn't been told about yet. */
  unsentMs?: number;
  unsentTimes?: number;
}

/** Milliseconds still to go. From the moment the app is left, the clock stands still. */
export const msLeft = (focus: AwayFields, now: number) => focus.endsAt - (focus.leftAt ?? now);

/** Adds the time since `from` back on, so it doesn't count. */
function giveBack<T extends AwayFields>(focus: T, from: number, now: number): T {
  return {
    ...focus,
    held: undefined,
    leftAt: undefined,
    seenAt: now,
    endsAt: focus.endsAt + (now - from),
    unsentMs: (focus.unsentMs ?? 0) + (now - from),
  };
}

/** The app is on screen at `now`. After a real absence the timer is held; a blink carries straight on. */
export function cameBack<T extends AwayFields>(focus: T, now: number): T {
  if (focus.pausedLeft || focus.held) return focus;
  const from = focus.leftAt ?? focus.seenAt ?? now;
  const away = now - from;
  // Nothing to do if the timer had already finished when the app was left.
  if (focus.endsAt <= from) return { ...focus, seenAt: now, leftAt: undefined };
  if (away > GRACE_MS) {
    return { ...focus, held: true, leftAt: from, seenAt: now, left: (focus.left ?? 0) + 1, unsentTimes: (focus.unsentTimes ?? 0) + 1 };
  }
  // With no record of leaving, a short gap is just a slow tick.
  return focus.leftAt !== undefined && away > 0 ? giveBack(focus, from, now) : { ...focus, seenAt: now, leftAt: undefined };
}

/** Resume was tapped: the clock runs again from where it was left. */
export const carryOn = <T extends AwayFields>(focus: T, now: number): T =>
  focus.held ? giveBack(focus, focus.leftAt ?? now, now) : focus;
