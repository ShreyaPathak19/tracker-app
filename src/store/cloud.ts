/* Keeps the phone and the database in step (supabase/data.sql). The phone's copy still works without signal. */
import { useEffect, useSyncExternalStore } from 'react';
import { supabase } from '../lib/supabase';
import { syncNotes } from './cloudNotes';
import { SECTIONS, apply, decide, hasContent, pick, type Meta, type Section, type SectionData } from './cloudRules';
import { getState, onChange, update } from './store';

const META_KEY = 'after-hours-sync';
type AllMeta = Record<string, Partial<Record<Section, Meta>>>;

const readMeta = (): AllMeta => {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? '{}');
  } catch {
    return {};
  }
};

function writeMeta(user: string, section: Section, meta: Meta) {
  const all = readMeta();
  all[user] = { ...all[user], [section]: meta };
  localStorage.setItem(META_KEY, JSON.stringify(all));
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// Remember every change made on this phone until it has been saved.
let applying = false;
onChange((before, after) => {
  if (applying) return;
  const all = readMeta();
  let changed = false;
  for (const section of Object.keys(SECTIONS) as Section[]) {
    if (same(pick(before, section), pick(after, section))) continue;
    for (const user of Object.values(all)) {
      const meta = user[section];
      if (meta && !meta.dirty) {
        meta.dirty = true;
        changed = true;
      }
    }
  }
  if (changed) localStorage.setItem(META_KEY, JSON.stringify(all));
});

/** Kept before the saved copy replaces something different. The very first one is never overwritten. */
function backUp(first: boolean) {
  const key = first ? 'after-hours-before-sync' : 'after-hours-backup';
  if (first && localStorage.getItem(key)) return;
  localStorage.setItem(key, JSON.stringify(getState()));
}

async function syncSection(user: string, ownerId: string, section: Section, canWrite: boolean) {
  const table = () => supabase!.from('app_data');
  const head = await table().select('updated_at').eq('owner_id', ownerId).eq('section', section).maybeSingle();
  if (head.error) throw head.error;
  const meta = readMeta()[user]?.[section];
  const action = decide({ meta, remote: head.data?.updated_at ?? null, content: hasContent(getState(), section), canWrite });
  if (action === 'none') return;

  if (action === 'pull') {
    const row = await table().select('data, updated_at').eq('owner_id', ownerId).eq('section', section).single();
    if (row.error) throw row.error;
    const data = row.data.data as SectionData;
    if (hasContent(getState(), section) && !same(pick(getState(), section), pick(apply(getState(), section, data), section))) backUp(!meta);
    applying = true;
    update((state) => apply(state, section, data));
    applying = false;
    writeMeta(user, section, { version: row.data.updated_at, dirty: false });
    return;
  }

  const sent = pick(getState(), section);
  const query =
    action === 'insert'
      ? table().insert({ owner_id: ownerId, section, data: sent })
      : table().update({ data: sent }).eq('owner_id', ownerId).eq('section', section).eq('updated_at', meta!.version);
  const saved = await query.select('updated_at').single();
  if (saved.error) throw saved.error;
  // He may have changed something while this was on its way.
  writeMeta(user, section, { version: saved.data.updated_at, dirty: !same(sent, pick(getState(), section)) });
}

/** '' until the first sync; then 'saved', or why it could not save. */
let status = '';
const listeners = new Set<() => void>();
const setStatus = (next: string) => {
  status = next;
  listeners.forEach((listener) => listener());
};

export const useCloudStatus = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
  );

export function useCloudSync() {
  useEffect(() => {
    if (!supabase) return;
    let user = '';
    let busy = false;

    const sync = async () => {
      if (busy || !user || document.hidden) return;
      busy = true;
      const asked = user;
      try {
        const profile = await supabase!.from('profiles').select('role').eq('id', asked).single();
        if (profile.error) throw profile.error;
        const partner = profile.data.role === 'partner';
        await syncNotes(partner);
        let ownerId = asked;
        if (partner) {
          // The database only lets her see his shared section.
          const found = await supabase!.from('app_data').select('owner_id').eq('section', 'shared').maybeSingle();
          if (found.error) throw found.error;
          if (!found.data) return setStatus('saved');
          ownerId = found.data.owner_id;
        }
        for (const section of partner ? (['shared'] as const) : (['shared', 'private'] as const)) {
          if (user !== asked) return;
          await syncSection(asked, ownerId, section, !partner);
        }
        setStatus('saved');
      } catch (problem) {
        setStatus((problem as { message?: string }).message ?? 'No connection');
      } finally {
        busy = false;
      }
    };

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      user = session?.user.id ?? '';
      // Supabase calls must not run inside this callback.
      setTimeout(sync);
    });
    const timer = setInterval(sync, 5000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
      data.subscription.unsubscribe();
    };
  }, []);
}
