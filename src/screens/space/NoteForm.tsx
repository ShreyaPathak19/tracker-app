/* Write-and-schedule form, shared by Your Space home and the Message Studio. */
import { useState, type FormEvent } from 'react';
import { field } from '../../components/ui';
import { addDays, dayKey } from '../../lib/dates';
import { addNote } from '../../store/actions';
import { USER } from '../../store/config';
import { update } from '../../store/store';
import type { Note } from '../../store/types';

const EMOJIS = ['❤️', '🔥', '💪', '✨'];

const TIMINGS = [
  { id: 'now', label: 'Send now', done: `Sent to ${USER.first} ❤️` },
  { id: 'once', label: 'On a date and time', done: 'Scheduled ❤️' },
  { id: 'daily', label: 'Every day', done: 'Will arrive every day ❤️' },
  { id: 'gymDays', label: 'On gym days', done: 'Will arrive on his gym days ❤️' },
  { id: 'workout', label: 'After a workout', done: 'Will arrive after his workout ❤️' },
  { id: 'study', label: 'After study is done', done: 'Will arrive when he ticks study done ❤️' },
  { id: 'streak', label: 'At a 21-day study streak', done: 'Waiting for his 21-day streak ❤️' },
] as const;

type Timing = (typeof TIMINGS)[number]['id'];

function toNote(text: string, timing: Timing, day: string, time: string): Omit<Note, 'id' | 'deliveredAt'> {
  if (timing === 'once') return { text, delivery: timing, time, fromDay: day };
  if (timing === 'daily' || timing === 'gymDays') return { text, delivery: timing, time, fromDay: dayKey() };
  return { text, delivery: timing };
}

export function NoteForm({ submitLabel, rows = 3 }: { submitLabel: string; rows?: number }) {
  const [text, setText] = useState('');
  const [timing, setTiming] = useState<Timing>('once');
  const [day, setDay] = useState(() => addDays(dayKey(), 1));
  const [time, setTime] = useState('07:30');
  const [message, setMessage] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    update((s) => addNote(s, toNote(text, timing, day, time)));
    setText('');
    setMessage(TIMINGS.find((t) => t.id === timing)!.done);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <textarea
        rows={rows}
        maxLength={280}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setMessage('');
        }}
        placeholder={`Write something personal for ${USER.first}…`}
        aria-label="Your note"
        className={`${field} !py-gutter-md focus:!border-love`}
      />
      <div className="flex gap-gutter-sm">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => setText((t) => (t ? `${t} ${emoji}` : emoji))}
            className="px-gutter-md py-gutter-xs rounded-md bg-surface-container border border-outline-variant hover:bg-surface-container-high"
          >
            {emoji}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-gutter-sm">
        <span className="font-mono text-tag uppercase text-on-surface-variant">Delivery timing</span>
        <select value={timing} onChange={(e) => setTiming(e.target.value as Timing)} className={`${field} focus:!border-love`}>
          {TIMINGS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {(timing === 'once' || timing === 'daily' || timing === 'gymDays') && (
        <div className="flex gap-gutter-sm">
          {timing === 'once' && <input type="date" required min={dayKey()} value={day} onChange={(e) => setDay(e.target.value)} aria-label="Date" className={field} />}
          <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" className={field} />
        </div>
      )}
      <button type="submit" disabled={!text.trim()} className="w-full py-gutter-md rounded-full bg-love text-on-love text-label hover:opacity-90 disabled:opacity-50">
        {submitLabel}
      </button>
      <p role="status" className="text-small text-love text-center empty:hidden">
        {message}
      </p>
    </form>
  );
}
