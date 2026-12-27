import { useState, type FormEvent, type ReactNode } from 'react';
import { CancelButton, Tag, field, primaryButton, rows } from '../components/ui';
import { clockTime } from '../lib/dates';
import { saveGoals, setGymDays } from '../store/actions';
import { goals, gymWeekdays } from '../store/selectors';
import { update, useAppState } from '../store/store';

/** Monday first; the numbers are JavaScript weekdays. */
const WEEK = [
  ['Mon', 1],
  ['Tue', 2],
  ['Wed', 3],
  ['Thu', 4],
  ['Fri', 5],
  ['Sat', 6],
  ['Sun', 0],
] as const;

function show(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return clockTime(new Date(2000, 0, 1, hours, minutes));
}

type Key = 'study' | 'gym';

export function Goals() {
  const state = useAppState();
  const saved = goals(state);
  const savedDays = gymWeekdays(state);
  const [editing, setEditing] = useState<Key | null>(null);
  const [draft, setDraft] = useState(saved);
  const [days, setDays] = useState(savedDays);

  const open = (key: Key) => {
    setDraft(saved);
    setDays(savedDays);
    setEditing(editing === key ? null : key);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const changedDays = days.length !== savedDays.length || days.some((day) => !savedDays.includes(day));
    update((s) => {
      const next = saveGoals(s, draft);
      return editing === 'gym' && changedDays ? setGymDays(next, days) : next;
    });
    setEditing(null);
  };

  const time = (label: string, key: 'studyFrom' | 'studyTo' | 'gymTime') => (
    <label className="flex-1 flex flex-col gap-gutter-xs text-small text-on-surface-variant">
      {label}
      <input type="time" required value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className={field} />
    </label>
  );

  const row = (key: Key, title: string, detail: string, tag: string, inputs: ReactNode) => (
    <div className="py-gutter-md flex flex-col gap-gutter-md">
      <button type="button" aria-expanded={editing === key} onClick={() => open(key)} className="flex items-center justify-between gap-gutter-md text-left">
        <span className="flex flex-col min-w-0">
          <span className="text-title">{title}</span>
          <span className="text-small text-on-surface-variant break-words">{detail}</span>
        </span>
        <span className="flex flex-col items-end gap-gutter-xs shrink-0">
          <span className="font-mono text-tag text-on-surface-variant">{tag}</span>
          <span className="text-small text-primary">{editing === key ? 'Close' : 'Edit'}</span>
        </span>
      </button>
      {editing === key && (
        <form onSubmit={submit} className="flex flex-col gap-gutter-sm">
          {inputs}
          <div className="flex gap-gutter-sm">
            <CancelButton onClick={() => setEditing(null)} />
            <button type="submit" disabled={key === 'gym' && !days.length} className={`${primaryButton} flex-1 py-gutter-sm disabled:opacity-50`}>
              Save
            </button>
          </div>
        </form>
      )}
    </div>
  );

  const dayNames = WEEK.filter(([, day]) => savedDays.includes(day)).map(([name]) => name);

  return (
    <section className="flex flex-col gap-gutter-sm">
      <Tag>Goals &amp; schedule</Tag>
      <div className={rows}>
        {row(
          'study',
          'Study Target',
          `${show(saved.studyFrom)} – ${show(saved.studyTo)}`,
          'DAILY',
          <div className="flex gap-gutter-sm">
            {time('From', 'studyFrom')}
            {time('To', 'studyTo')}
          </div>,
        )}
        {row(
          'gym',
          'Gym Schedule',
          dayNames.length ? `${dayNames.join(', ')} · ${show(saved.gymTime)}` : 'No days picked yet',
          savedDays.length ? `${savedDays.length}x / WK` : 'NOT SET',
          <>
            <div className="flex flex-wrap gap-gutter-xs" role="group" aria-label="Gym days">
              {WEEK.map(([name, day]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={days.includes(day)}
                  onClick={() => setDays(days.includes(day) ? days.filter((d) => d !== day) : [...days, day])}
                  className={`px-gutter-md py-gutter-xs rounded-full border text-small ${days.includes(day) ? 'border-primary bg-primary-container text-primary' : 'border-outline-variant text-on-surface-variant'}`}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="flex">{time('Time', 'gymTime')}</div>
          </>,
        )}
      </div>
    </section>
  );
}
