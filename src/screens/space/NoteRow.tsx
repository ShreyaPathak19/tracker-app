/* One queued note: when it arrives, its state, and a way to delete it. */
import { useState } from 'react';
import { EditForm } from '../../components/EditForm';
import { Tag } from '../../components/ui';
import { useRole } from '../../lib/focus';
import { supabase } from '../../lib/supabase';
import { clockTime, dayKey, shortDate } from '../../lib/dates';
import { editNote, removeNote } from '../../store/actions';
import { update } from '../../store/store';
import type { Note } from '../../store/types';

const TRIGGER_TITLES = { workout: 'On workout complete', study: 'On study done', streak: 'On 21-day streak' } as const;

function title(note: Note): string {
  if (note.delivery === 'workout' || note.delivery === 'study' || note.delivery === 'streak') return TRIGGER_TITLES[note.delivery];
  if (note.delivery === 'now') return 'Sent';
  const [hour, minute] = (note.time ?? '00:00').split(':').map(Number);
  const time = clockTime(new Date(2000, 0, 1, hour, minute));
  if (note.delivery === 'daily') return `${time} · Daily`;
  if (note.delivery === 'gymDays') return `${time} · Gym days`;
  return `${time} · ${note.fromDay && note.fromDay > dayKey() ? shortDate(note.fromDay) : 'Today'}`;
}

function status(note: Note): { text: string; color: string } {
  if (note.delivery === 'daily' || note.delivery === 'gymDays') return { text: 'Repeats', color: 'text-success' };
  if (note.delivery === 'workout' || note.delivery === 'study' || note.delivery === 'streak') {
    return { text: note.deliveredAt === null ? 'Not sent yet' : 'Sent before', color: 'text-on-surface-variant' };
  }
  if (note.deliveredAt !== null) return { text: 'Sent', color: 'text-success' };
  return { text: 'Scheduled', color: 'text-on-surface-variant' };
}

export function NoteRow({ note, className = 'py-gutter-md' }: { note: Note; className?: string }) {
  const state = status(note);
  const [editing, setEditing] = useState(false);
  // Online, only her account can change a saved note.
  const locked = useRole() === 'owner' && !!supabase && note.remote;
  return (
    <li className={`flex flex-col gap-gutter-xs ${className}`}>
      <div className="flex items-center justify-between gap-gutter-md">
        <Tag className={note.delivery === 'workout' || note.delivery === 'study' || note.delivery === 'gymDays' ? 'text-primary' : 'text-love'}>
          {title(note)}
        </Tag>
        <Tag className={state.color}>{state.text}</Tag>
      </div>
      {editing ? (
        <EditForm
          value={note.text}
          label="Note"
          deleteQuestion="Delete this note?"
          onSave={(text) => update((s) => editNote(s, note.id, text))}
          onDelete={() => update((s) => removeNote(s, note.id))}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="flex items-start justify-between gap-gutter-md">
          <p className="text-body min-w-0 break-words">"{note.text}"</p>
          {!locked && (
            <button type="button" aria-label="Edit note" onClick={() => setEditing(true)} className="shrink-0 text-small text-love">
              Edit
            </button>
          )}
        </div>
      )}
    </li>
  );
}
