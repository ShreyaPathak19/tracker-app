/* Notes: written from her account, read on his phone once they are due (supabase/notes.sql). */
import { supabase } from '../lib/supabase';
import { mergeNotes, type NoteQueue } from './cloudRules';
import { getState, onChange, update } from './store';
import type { Note } from './types';

const QUEUE_KEY = 'after-hours-note-queue';
const isPartner = () => localStorage.getItem('after-hours-role') === 'partner';

const readQueue = (): NoteQueue => {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '') as NoteQueue;
  } catch {
    return { edited: [], deleted: [] };
  }
};
const writeQueue = (queue: NoteQueue) => localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));

let applying = false;
onChange((before, after) => {
  if (applying || !isPartner() || before.notes === after.notes) return;
  const now = new Map(after.notes.map((note) => [note.id, note]));
  const queue = readQueue();
  for (const old of before.notes) {
    const note = now.get(old.id);
    if (!note) queue.deleted.push(old.id);
    else if (note.text !== old.text) queue.edited.push(old.id);
  }
  writeQueue(queue);
});

interface Row {
  id: string;
  text: string;
  delivery: Note['delivery'];
  time: string | null;
  from_day: string | null;
  delivered_at: number | null;
}

const fromRow = (row: Row): Note => ({
  id: row.id,
  text: row.text,
  delivery: row.delivery,
  time: row.time?.slice(0, 5),
  fromDay: row.from_day ?? undefined,
  deliveredAt: row.delivered_at,
  remote: true,
});

/** Takes what was sent off the queue, keeping anything added to it meanwhile. */
function done(sent: NoteQueue) {
  const queue = readQueue();
  writeQueue({ edited: queue.edited.slice(sent.edited.length), deleted: queue.deleted.slice(sent.deleted.length) });
}

async function send() {
  const table = () => supabase!.from('notes');
  const fresh = getState().notes.filter((note) => !note.remote);
  if (fresh.length) {
    const rows = fresh.map((note) => ({
      id: note.id,
      text: note.text,
      delivery: note.delivery,
      time: note.time ?? null,
      from_day: note.fromDay ?? null,
      delivered_at: note.deliveredAt,
    }));
    const { error } = await table().upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
  }
  const queue = readQueue();
  for (const id of queue.edited) {
    const note = getState().notes.find((n) => n.id === id);
    if (!note) continue;
    const { error } = await table().update({ text: note.text }).eq('id', id);
    if (error) throw error;
  }
  if (queue.deleted.length) {
    const { error } = await table().delete().in('id', queue.deleted);
    if (error) throw error;
  }
  done(queue);
}

export async function syncNotes(partner: boolean) {
  if (partner) await send();
  const { data, error } = await supabase!.rpc('get_notes', { tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  if (error) throw error;
  const saved = (data as Row[]).map(fromRow);
  const notes = mergeNotes(getState().notes, saved, partner ? readQueue() : { edited: [], deleted: [] });
  if (JSON.stringify(notes) !== JSON.stringify(getState().notes)) {
    applying = true;
    update((state) => ({ ...state, notes }));
    applying = false;
  }
  if (partner) return;
  // Tell her phone what has reached him.
  for (const note of notes) {
    if (!note.remote || note.deliveredAt === null || note.deliveredAt <= (saved.find((s) => s.id === note.id)?.deliveredAt ?? 0)) continue;
    const result = await supabase!.rpc('mark_delivered', { note_id: note.id, at_ms: note.deliveredAt });
    if (result.error) throw result.error;
  }
}
