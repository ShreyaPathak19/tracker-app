/* What is saved online, and which copy wins. Kept apart from the network code so it can be tested. */
import { freshState } from './seed';
import type { AppState, Note } from './types';

/** Notes, the PIN and the theme are not in either list: they stay on the phone. */
export const SECTIONS = {
  shared: ['courses', 'subjects', 'tasks', 'taskHistory', 'studyDays', 'skips', 'notYetCount', 'takenBack', 'chapterLog', 'workoutDays', 'workoutTotal', 'gymPlan', 'gymWeeks'],
  private: ['activeCourse', 'weights', 'goals', 'profileAlerts'],
} as const satisfies Record<string, readonly (keyof AppState)[]>;

export type Section = keyof typeof SECTIONS;
export type SectionData = Partial<AppState>;

export const pick = (state: AppState, section: Section): SectionData =>
  Object.fromEntries(SECTIONS[section].map((key) => [key, state[key]]));

/** Every key is replaced, so something removed on one phone is removed here too. */
export function apply(state: AppState, section: Section, data: SectionData): AppState {
  const empty = freshState();
  return { ...state, ...Object.fromEntries(SECTIONS[section].map((key) => [key, data[key] ?? empty[key]])) };
}

/** Whether there is anything he entered. An untouched phone must never become the saved copy. */
export function hasContent(state: AppState, section: Section): boolean {
  const empty = freshState();
  // Sorted and stripped of empty values, so only real differences count.
  const text = (data: SectionData) => JSON.stringify(Object.entries(data).filter(([, value]) => value !== undefined));
  return text(pick(state, section)) !== text(pick(empty, section));
}

/** What this phone remembers about one section: the online version it last matched, and unsaved changes. */
export interface Meta {
  version: string;
  dirty: boolean;
}

export function decide({ meta, remote, content, canWrite }: {
  meta: Meta | undefined;
  /** Version of the online copy, or null when there is none. */
  remote: string | null;
  content: boolean;
  canWrite: boolean;
}): 'insert' | 'update' | 'pull' | 'none' {
  if (remote === null) return canWrite && content ? 'insert' : 'none';
  // A phone joining for the first time takes the saved copy.
  if (!meta || meta.version !== remote) return 'pull';
  return meta.dirty && canWrite ? 'update' : 'none';
}

/** Changes to notes made on her phone and not yet saved. */
export interface NoteQueue {
  edited: string[];
  deleted: string[];
}

/** The saved notes, plus any on this phone that haven't been saved (or were never meant to be). */
export function mergeNotes(local: Note[], saved: Note[], queue: NoteQueue): Note[] {
  const mine = new Map(local.map((note) => [note.id, note]));
  const known = new Set(saved.map((note) => note.id));
  const merged = saved
    .filter((note) => !queue.deleted.includes(note.id))
    .map((note) => {
      const here = mine.get(note.id);
      if (!here) return note;
      // A delivery his phone hasn't reported yet, and an edit she hasn't saved yet, both stay.
      const deliveredAt = Math.max(here.deliveredAt ?? 0, note.deliveredAt ?? 0) || null;
      return { ...note, deliveredAt, text: queue.edited.includes(note.id) ? here.text : note.text };
    });
  // A saved note that is no longer online was deleted.
  return [...local.filter((note) => !note.remote && !known.has(note.id)), ...merged];
}
