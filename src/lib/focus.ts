/*
 * The focus timer. A copy is saved on the phone, so a reload or lost signal does not end it.
 * With an online account the database is in charge (supabase/focus.sql) and this copy follows it.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { cameBack, carryOn, msLeft, type AwayFields } from './focusAway';
import { supabase } from './supabase';

export interface Focus extends AwayFields {
  label: string;
  minutes: number;
  endsAt: number;
  /** Set while stopped from Your Space: the milliseconds still to go. */
  pausedLeft?: number;
  /** When the database says it started; unset without an online account. */
  id?: string;
  /** He has left the app, as seen from another phone. */
  away?: boolean;
}

/** 'partner' is Shreya's account: it can stop a timer and is never locked by one. */
export type Role = 'owner' | 'partner';

const KEY = 'after-hours-focus';
const ROLE_KEY = 'after-hours-role';
const IGNORE_KEY = 'after-hours-focus-ignore';
const listeners = new Set<() => void>();

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage is full or blocked: the timer still runs until the page is closed.
  }
};

function load(): Focus | null {
  try {
    const saved = JSON.parse(read(KEY) ?? 'null');
    return typeof saved?.endsAt === 'number' ? saved : null;
  } catch {
    return null;
  }
}

let current = load();
let role: Role = read(ROLE_KEY) === 'partner' ? 'partner' : 'owner';
/** Goes up on every change made here, so an older answer from the server is not applied over it. */
let version = 0;

const emit = () => listeners.forEach((listener) => listener());

function set(next: Focus | null) {
  current = next;
  version++;
  write(KEY, next && JSON.stringify(next));
  emit();
}

const leaveFullscreen = () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
};

// Not offered on every phone (iPhone Safari), so failing is fine.
const enterFullscreen = () => {
  document.documentElement.requestFullscreen?.().catch(() => {});
};

async function call(name: string, args?: Record<string, unknown>) {
  const { data, error } = await supabase!.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

/** Another window or app has the keyboard. A tab can stay "visible" while that is so, mostly on a computer. */
let blurred = false;

/** On the phone being locked: notes that the app is on screen, adding back any time it wasn't. */
function seen() {
  if (!current || current.pausedLeft || role === 'partner' || document.hidden || blurred) return;
  const next = cameBack(current, Date.now());
  if (next.held) {
    if (!current.held) set(next);
    return;
  }
  if (next.endsAt !== current.endsAt) return set(next);
  // Only the last-seen time moved: save it without redrawing.
  current.seenAt = next.seenAt;
  delete current.leftAt;
  write(KEY, JSON.stringify(current));
}

/** Tells the database the app is on screen, and how long it was away. */
async function report() {
  // Held: stay quiet, so the database keeps the clock standing too.
  if (!current || current.pausedLeft || current.held || role === 'partner') return;
  if (current.endsAt <= Date.now() && !current.unsentMs) return;
  const ms = Math.round(current.unsentMs ?? 0);
  const times = current.unsentTimes ?? 0;
  await call('focus_seen', { away_ms: ms, times });
  if (current && (times || ms)) set({ ...current, unsentMs: (current.unsentMs ?? 0) - ms, unsentTimes: (current.unsentTimes ?? 0) - times });
}

async function refresh() {
  const asked = version;
  const rows = (await call('get_focus')) as { label: string; minutes: number; started_at: string; ms_left: number; paused: boolean; away?: boolean }[];
  if (asked !== version) return;
  const row = rows[0];
  if (!row || row.started_at === read(IGNORE_KEY)) {
    if (current) set(null);
    return;
  }
  const endsAt = Date.now() + row.ms_left;
  const pausedLeft = row.paused ? row.ms_left : undefined;
  const away = role === 'partner' && !!row.away;
  // Waiting for Resume: this phone knows where the clock stands. A stop from Your Space still applies.
  if (current?.held && current.id === row.started_at && !row.paused) return;
  // The same timer with only network jitter: leave it alone.
  if (current?.id === row.started_at && current.pausedLeft === pausedLeft && !!current.away === away && (row.paused || Math.abs(current.endsAt - endsAt) < 2000)) return;
  if (row.paused) leaveFullscreen();
  // What this phone has counted stays with the same timer (a new one has no id until now).
  const same = current && (current.id === row.started_at || (!current.id && current.label === row.label)) ? current : null;
  set({ label: row.label, minutes: row.minutes, id: row.started_at, endsAt, pausedLeft, away, seenAt: Date.now(), leftAt: same?.leftAt, left: same?.left, unsentMs: same?.unsentMs, unsentTimes: same?.unsentTimes });
}

/** Keeps this phone in step with the database while someone is signed in. */
export function useFocusSync() {
  useEffect(() => {
    if (!supabase) return;
    let userId = '';
    let stopped = false;

    const sync = async () => {
      if (stopped || !userId || document.hidden) return;
      // While he is elsewhere his app stays quiet, so the database keeps the clock standing.
      if (blurred && role !== 'partner') return;
      seen();
      try {
        // Time away goes first, so the answer below already allows for it.
        await report().catch((error: Error) => {
          // A database without away.sql still keeps the timer in step.
          if (!error.message.includes('focus_seen')) throw error;
        });
        await refresh();
      } catch {
        // No signal: keep what is saved and try again next time.
      }
    };

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      userId = session?.user.id ?? '';
      if (!userId) return;
      // Supabase calls must not run inside this callback.
      setTimeout(async () => {
        const { data: profile } = await supabase!.from('profiles').select('role').eq('id', userId).maybeSingle();
        if (profile) {
          role = profile.role as Role;
          write(ROLE_KEY, role);
          emit();
        }
        sync();
      });
    });

    const timer = setInterval(sync, 4000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      data.subscription.unsubscribe();
    };
  }, []);
}

// Runs with or without an account: catches a reload or a closed app at once, then keeps watch.
seen();
if (typeof document !== 'undefined') {
  setInterval(seen, 1000);
  // Leaving: note the exact moment.
  const leave = () => {
    if (current && !current.pausedLeft && role !== 'partner') {
      current.leftAt ??= Date.now();
      write(KEY, JSON.stringify(current));
    }
  };
  const back = () => {
    blurred = false;
    seen();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
  window.addEventListener('blur', () => {
    blurred = true;
    leave();
  });
  window.addEventListener('focus', back);
  // In case a phone gives the app back without saying so.
  document.addEventListener('pointerdown', back);
}

export async function startFocus(label: string, minutes: number) {
  enterFullscreen();
  if (supabase) {
    try {
      await call('start_focus', { label: label.slice(0, 200), minutes });
    } catch (error) {
      leaveFullscreen();
      throw error;
    }
  }
  set({ label, minutes, endsAt: Date.now() + minutes * 60_000, seenAt: Date.now() });
}

/** Dismisses a finished or stopped timer. */
export async function endFocus() {
  set(null);
  leaveFullscreen();
  // If this fails, the timer comes back with the next sync.
  if (supabase) await call('end_focus').catch(() => {});
}

export async function pauseFocus() {
  if (!current || current.pausedLeft || msLeft(current, Date.now()) <= 0) return;
  if (supabase) await call('stop_focus');
  set({ ...current, pausedLeft: msLeft(current, Date.now()), held: undefined, leftAt: undefined });
  leaveFullscreen();
}

export async function resumeFocus() {
  if (!current?.pausedLeft) return;
  enterFullscreen();
  if (supabase) await call('resume_focus');
  const { pausedLeft, ...rest } = current;
  set({ ...rest, endsAt: Date.now() + pausedLeft, seenAt: Date.now() });
}

/** Back after leaving the app: start the clock again. */
export function carryOnFocus() {
  if (!current?.held) return;
  enterFullscreen();
  set(carryOn(current, Date.now()));
}

/** Development only: unlocks this phone and ignores that timer. The database still has it. */
export function testUnlock() {
  if (current?.id) write(IGNORE_KEY, current.id);
  set(null);
  leaveFullscreen();
}

export function clockLeft(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useFocus = () => useSyncExternalStore(subscribe, () => current);
export const useRole = () => useSyncExternalStore(subscribe, () => role);
/** Signed in as the owner, Your Space isn't offered or opened. Without an online account the PIN guards it instead. */
export const useSpaceHidden = () => useRole() === 'owner' && !!supabase;
