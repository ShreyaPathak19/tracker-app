/* Past focus timers, from the database (supabase/history.sql). Hidden without an online account. */
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { clockTime, dayKey, longDate, monthLabel, monthOf, weekOf } from '../lib/dates';
import { useFocus } from '../lib/focus';
import { supabase } from '../lib/supabase';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';
import { BackHeader, Main } from './Layout';
import { PageIntro, Tag, card, primaryButton, quietButton, rows } from './ui';

interface Session {
  label: string;
  minutes: number;
  started_at: string;
  studied_ms: number;
  times_left: number;
}

const minutesOf = (ms: number) => Math.round(ms / 60_000);
/** How many the card itself shows; the rest are behind "See all". */
const SHOWN = 3;

function SessionList({ sessions }: { sessions: Session[] }) {
  return (
    <ul className={rows}>
      {sessions.map((s) => (
        <li key={s.started_at} className="py-gutter-sm flex flex-col gap-0.5">
          <span className="text-body break-words">{s.label}</span>
          <span className="font-mono text-small text-on-surface-variant">
            {longDate(dayKey(new Date(s.started_at)))} · {clockTime(new Date(s.started_at))} · {minutesOf(s.studied_ms)} of {s.minutes} min
            {s.times_left > 0 && ` · left app ${s.times_left}×`}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** undefined until loaded. */
function useSessions() {
  const focus = useFocus();
  const [sessions, setSessions] = useState<Session[]>();
  const [error, setError] = useState('');

  // Read again whenever a timer starts, stops or ends, and once a minute while it runs.
  useEffect(() => {
    if (!supabase) return;
    let current = true;
    const load = async () => {
      const { data, error } = await supabase!.rpc('get_focus_history');
      if (!current) return;
      setError(error?.message ?? '');
      if (!error) setSessions(data as Session[]);
    };
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [focus?.id, focus?.pausedLeft]);

  return { sessions, error };
}

/** The short version, with a link to the page listing everything. */
export function FocusHistory({ allTo }: { allTo: string }) {
  const { sessions, error } = useSessions();
  if (!supabase) return null;

  const today = dayKey();
  const week = weekOf(today);
  const total = (keep: (day: string) => boolean) =>
    minutesOf((sessions ?? []).filter((s) => keep(dayKey(new Date(s.started_at)))).reduce((sum, s) => sum + s.studied_ms, 0));

  return (
    <section aria-label="Focus timer history" className={`${card} p-gutter-lg flex flex-col gap-gutter-md`}>
      <Tag>Focus timer</Tag>
      {error && <p role="alert" className="text-small text-love">Couldn't load: {error}</p>}
      <div className="grid grid-cols-2 gap-gutter-sm text-center">
        {[
          [total((day) => day === today), 'min today'],
          [total((day) => week.includes(day)), 'min this week'],
        ].map(([value, name]) => (
          <div key={name} className="bg-surface-container rounded-md p-gutter-sm">
            <span className="block font-mono text-reading">{sessions ? value : '–'}</span>
            <span className="text-small text-on-surface-variant">{name}</span>
          </div>
        ))}
      </div>
      {sessions?.length === 0 && <p className="text-small text-on-surface-variant">No timers yet.</p>}
      {!!sessions?.length && <SessionList sessions={sessions.slice(0, SHOWN)} />}
      {!!sessions?.length && (
        <Link to={allTo} className="self-center py-gutter-xs text-small text-primary underline underline-offset-4">
          View all
        </Link>
      )}
    </section>
  );
}

const roundButton = 'size-9 rounded-full border border-outline-variant flex items-center justify-center disabled:opacity-30';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A year of months. A dot marks the ones with a timer. */
function MonthGrid({ selected, first, last, hasData, onPick }: {
  selected: string;
  first: string;
  last: string;
  hasData: (month: string) => boolean;
  onPick: (month: string) => void;
}) {
  const [year, setYear] = useState(Number(selected.slice(0, 4)));

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Year before" disabled={year <= Number(first.slice(0, 4))} onClick={() => setYear(year - 1)} className={roundButton}>
          <Icon name="prev" size={20} />
        </button>
        <span className="text-title">{year}</span>
        <button type="button" aria-label="Year after" disabled={year >= Number(last.slice(0, 4))} onClick={() => setYear(year + 1)} className={roundButton}>
          <Icon name="next" size={20} />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-gutter-sm">
        {MONTHS.map((name, i) => {
          const value = `${year}-${String(i + 1).padStart(2, '0')}`;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={value === selected}
              disabled={value < first || value > last}
              onClick={() => onPick(value)}
              className={`${value === selected ? primaryButton : quietButton} flex-col py-gutter-sm disabled:opacity-30`}
            >
              {name}
              <span aria-hidden className={`size-1 rounded-full ${hasData(value) ? 'bg-current' : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Every timer on record, as its own page. */
export function FocusHistoryPage({ back, backLabel }: { back: string; backLabel: string }) {
  const { sessions, error } = useSessions();
  const [chosen, setChosen] = useState<string | null>(null); // YYYY-MM; null means this month
  const [picking, setPicking] = useState(false);
  // Without an online account there is nothing to show here.
  if (!supabase) return <Navigate to={back} replace />;

  const thisMonth = dayKey().slice(0, 7);
  const month = chosen ?? thisMonth;
  const inMonth = (value: string) => (sessions ?? []).filter((s) => dayKey(new Date(s.started_at)).startsWith(value));
  const shown = inMonth(month);
  // Newest first, so the last one is the oldest on record.
  const firstMonth = sessions?.length ? dayKey(new Date(sessions[sessions.length - 1].started_at)).slice(0, 7) : thisMonth;
  const step = (by: number) => setChosen(monthOf(`${month}-01`, by)[0].slice(0, 7));

  return (
    <>
      <BackHeader to={back} label={backLabel} />
      <Main>
        <PageIntro title="Focus history" text="Every timer, and how long was studied." />
        {error && <p role="alert" className="text-small text-love">Couldn't load: {error}</p>}
        {!sessions && !error && <p className="text-body text-on-surface-variant">Loading…</p>}
        {sessions?.length === 0 && <p className="text-body text-on-surface-variant">No timers yet.</p>}
        {!!sessions?.length && (
          <>
            <div className="flex items-center justify-between gap-gutter-sm">
              <button type="button" aria-label="Month before" disabled={month <= firstMonth} onClick={() => step(-1)} className={roundButton}>
                <Icon name="prev" size={20} />
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setPicking(true)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-surface-container-high text-label hover:bg-surface-container-highest"
              >
                <Icon name="calendar" size={18} />
                {monthLabel(`${month}-01`)}
              </button>
              <button type="button" aria-label="Month after" disabled={month >= thisMonth} onClick={() => step(1)} className={roundButton}>
                <Icon name="next" size={20} />
              </button>
            </div>
            <div className={`${card} p-gutter-md flex flex-col items-center gap-0.5`}>
              <span className="font-mono text-readout">{minutesOf(shown.reduce((sum, s) => sum + s.studied_ms, 0))}</span>
              <span className="text-small text-on-surface-variant">
                min studied · {shown.length} {shown.length === 1 ? 'timer' : 'timers'}
              </span>
            </div>
            {shown.length ? <SessionList sessions={shown} /> : <p className="text-body text-on-surface-variant">No timers this month.</p>}
            {picking && (
              <BottomSheet title="Pick a month" emoji="📅" tall onClose={() => setPicking(false)}>
                <MonthGrid
                  selected={month}
                  first={firstMonth}
                  last={thisMonth}
                  hasData={(value) => inMonth(value).length > 0}
                  onPick={(value) => {
                    setChosen(value);
                    setPicking(false);
                  }}
                />
              </BottomSheet>
            )}
          </>
        )}
      </Main>
    </>
  );
}
