/* One saved object in the browser. A backend replaces load/save later. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { deliverDueNotes, rollOver } from './actions';
import { migrate } from './migrate';
import { freshState } from './seed';
import type { AppState } from './types';

const KEY = 'after-hours';

function load(): AppState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AppState | null;
    if (saved?.version === 1) return migrate(saved);
  } catch {
    // Unreadable or blocked storage: start empty.
  }
  return freshState();
}

let state = load();
const listeners = new Set<() => void>();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing or a full disk: keep working in memory.
  }
}

export const getState = () => state;

const watchers = new Set<(before: AppState, after: AppState) => void>();
export const onChange = (watcher: (before: AppState, after: AppState) => void) => void watchers.add(watcher);

export function update(change: (current: AppState) => AppState) {
  const next = change(state);
  if (next === state) return;
  const before = state;
  state = next;
  save();
  watchers.forEach((watcher) => watcher(before, next));
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAppState = () => useSyncExternalStore(subscribe, () => state);

/** Current time, refreshed every `everyMs`. */
export function useNow(everyMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}

/** Keeps the day and due notes current while the app is open. */
export function useHousekeeping() {
  const now = useNow(30_000);
  useEffect(() => {
    // Her own phone doesn't deliver: his does, and reports back.
    const hers = localStorage.getItem('after-hours-role') === 'partner';
    update((current) => (hers ? rollOver(current) : deliverDueNotes(rollOver(current), now)));
  }, [now]);
}

save();
