import { useState } from 'react';
import { BottomSheet } from '../components/BottomSheet';
import { FocusHistory } from '../components/FocusHistory';
import { Icon } from '../components/Icon';
import { BrandHeader, Main } from '../components/Layout';
import { card } from '../components/ui';
import { WEEK_LETTERS, addDays, dayKey, fromKey, longDate, monthLabel, monthOf, rangeLabel, weekOf } from '../lib/dates';
import { bestStudyStreak, dayCount, firstTrackedDay, studied, studyStreak, type Metric } from '../store/selectors';
import { useAppState } from '../store/store';

/** Soft colours per metric. Full class names so Tailwind keeps them. */
const METRICS: { id: Metric; emoji: string; label: string; one: string; many: string; fill: string; picked: string; text: string; dot: string }[] = [
  {
    id: 'chapters', emoji: '📖', label: 'Chapters', one: 'chapter', many: 'chapters',
    fill: 'bg-violet-300/80 dark:bg-violet-400/40', picked: 'bg-linear-to-t from-violet-500 to-violet-400', text: 'text-violet-600 dark:text-violet-300', dot: 'bg-violet-400',
  },
  {
    id: 'tasks', emoji: '✅', label: 'Tasks', one: 'task', many: 'tasks',
    fill: 'bg-teal-300/80 dark:bg-teal-400/40', picked: 'bg-linear-to-t from-teal-500 to-teal-400', text: 'text-teal-600 dark:text-teal-300', dot: 'bg-teal-400',
  },
  {
    id: 'gym', emoji: '💪', label: 'Gym', one: 'session', many: 'sessions',
    fill: 'bg-sky-300/80 dark:bg-sky-400/40', picked: 'bg-linear-to-t from-sky-500 to-sky-400', text: 'text-sky-600 dark:text-sky-300', dot: 'bg-sky-400',
  },
];

const segment = 'flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-small transition-colors';
const segmentOn = 'bg-surface-container-lowest dark:bg-surface-container-highest text-on-surface font-semibold shadow-sm';
const segmentOff = 'text-on-surface-variant';
const roundButton = 'size-9 rounded-full border border-outline-variant flex items-center justify-center disabled:opacity-30';

/** The study streak, then a step-counter style week: one bar per day, any week back. */
export function Progress() {
  const state = useAppState();
  const today = dayKey();
  const [metricId, setMetricId] = useState<Metric>('chapters');
  const [day, setDay] = useState(today);
  const [picking, setPicking] = useState(false);

  const streak = studyStreak(state, today);
  const bestStreak = Math.max(bestStudyStreak(state), streak);
  const studiedToday = studied(state, today);
  // Like Snapchat: the number is the streak, and ⌛ means it breaks tonight unless you study.
  const streakNote = streak === 0 ? 'Tick a study day to light it up' : studiedToday ? 'Safe for today ✓' : '⌛ Study today or it ends tonight';

  const metric = METRICS.find((m) => m.id === metricId) ?? METRICS[0];
  const unit = (n: number) => `${n} ${n === 1 ? metric.one : metric.many}`;
  const count = (key: string) => dayCount(state, metric.id, key, today);

  const days = weekOf(day);
  const counts = days.map((key) => (key > today ? null : count(key)));
  const past = counts.filter((n): n is number => n !== null);
  const total = past.reduce((a, b) => a + b, 0);
  const average = past.length ? total / past.length : 0;
  // Compare like with like: the same days of the week before.
  const previous = weekOf(addDays(day, -7)).slice(0, past.length).reduce((sum, key) => sum + count(key), 0);
  const change = total - previous;
  const top = Math.max(1, ...past);

  const first = firstTrackedDay(state);
  const thisWeek = days.includes(today);
  const title = thisWeek ? 'This week' : days.includes(addDays(today, -7)) ? 'Last week' : rangeLabel(days[0], days[6]);

  return (
    <>
      <BrandHeader />
      <Main className="!gap-gutter-lg">
        <h1 className="font-display text-headline uppercase">Progress</h1>

        <section
          aria-label={`Study streak ${streak}`}
          className="relative overflow-hidden rounded-[20px] border border-amber-200 bg-linear-to-br from-amber-50 via-white to-white dark:border-amber-500/25 dark:from-amber-500/10 dark:via-surface-container-low dark:to-surface-container-low p-gutter-lg flex items-center gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-xs">
            <span className="font-display text-[64px] leading-none tabular-nums">{streak}</span>
            <span
              aria-hidden
              className={`text-[52px] leading-none ${streak > 0 ? 'motion-safe:animate-[flicker_1.6s_ease-in-out_infinite]' : 'grayscale opacity-40'}`}
            >
              🔥
            </span>
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
            <span className="text-title">Study streak</span>
            <span className={`text-small ${streak > 0 && !studiedToday ? 'text-amber-700 dark:text-amber-300' : 'text-on-surface-variant'}`}>{streakNote}</span>
          </div>
          {bestStreak > 0 && (
            <div className="shrink-0 flex flex-col items-center gap-0.5 rounded-lg border border-amber-300 bg-amber-100 px-gutter-md py-gutter-sm text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200">
              <span aria-hidden className="text-2xl leading-none">🏆</span>
              <span className="font-display text-headline leading-none tabular-nums">{bestStreak}</span>
              <span className="font-mono text-tag">BEST</span>
            </div>
          )}
        </section>

        <section className={`${card} p-gutter-lg flex flex-col gap-gutter-lg`} aria-label="Week history">
          <div className="flex rounded-full bg-surface-container-high p-1" role="tablist" aria-label="What to show">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={m.id === metric.id}
                onClick={() => setMetricId(m.id)}
                className={`${segment} ${m.id === metric.id ? segmentOn : segmentOff}`}
              >
                <span aria-hidden>{m.emoji}</span>
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-gutter-sm">
            <button type="button" aria-label="Week before" disabled={!first || days[0] <= first} onClick={() => setDay(addDays(day, -7))} className={roundButton}>
              <Icon name="prev" size={20} />
            </button>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-surface-container-high text-label hover:bg-surface-container-highest"
            >
              <Icon name="calendar" size={18} />
              {title}
            </button>
            <button
              type="button"
              aria-label="Week after"
              disabled={thisWeek}
              onClick={() => setDay(addDays(day, 7) > today ? today : addDays(day, 7))}
              className={roundButton}
            >
              <Icon name="next" size={20} />
            </button>
          </div>

          <div className="flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col">
              <span className="font-display text-[44px] leading-none tabular-nums">{total}</span>
              <span className="text-small text-on-surface-variant">{metric.many} {thisWeek ? 'this week' : 'that week'}</span>
            </div>
            <div className="flex flex-col items-end gap-0.5 text-right">
              <span className="font-mono text-tag text-on-surface-variant">AVG {average.toFixed(1)} / DAY</span>
              <span className={`text-small ${change > 0 ? 'text-success' : 'text-on-surface-variant'}`}>
                {change === 0 ? 'Same as the week before' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)} vs the week before`}
              </span>
            </div>
          </div>

          {/* One capsule per day: a soft track with the day's count filled from the bottom. */}
          <div className="grid grid-cols-7 gap-gutter-xs">
            {days.map((key, i) => {
              const value = counts[i];
              const isPicked = key === day;
              const height = value ? Math.max(12, (value / top) * 100) : 0;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={value === null}
                  onClick={() => setDay(key)}
                  aria-label={`${longDate(key)}: ${value === null ? 'not yet' : unit(value)}`}
                  aria-pressed={isPicked}
                  className="flex flex-col items-center gap-gutter-xs disabled:opacity-40"
                >
                  <span className={`font-mono text-tag h-4 ${isPicked ? `${metric.text} font-semibold` : 'text-on-surface-variant'}`}>{value ?? ''}</span>
                  <span className={`relative w-7 h-32 rounded-full overflow-hidden bg-surface-container-high ${isPicked ? 'ring-2 ring-offset-2 ring-offset-surface-container-low ring-outline-variant' : ''}`}>
                    <span
                      className={`absolute inset-x-0 bottom-0 rounded-full transition-[height] duration-300 ${isPicked ? metric.picked : metric.fill}`}
                      style={{ height: `${height}%` }}
                    />
                  </span>
                  <span
                    className={`size-6 rounded-full flex items-center justify-center font-mono text-[11px] ${
                      key === today ? 'bg-on-surface text-surface font-semibold' : isPicked ? 'text-on-surface font-semibold' : 'text-on-surface-variant'
                    }`}
                  >
                    {WEEK_LETTERS[i]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-md bg-surface-container-high px-gutter-md py-gutter-sm">
            <span className="text-small text-on-surface-variant">{day === today ? 'Today' : longDate(day)}</span>
            <span className={`text-label font-semibold ${count(day) ? metric.text : 'text-on-surface-variant'}`}>{unit(count(day))}</span>
          </div>
        </section>

        <FocusHistory allTo="/progress/focus" />

        {picking && (
          <BottomSheet title="Pick a day" emoji="📅" onClose={() => setPicking(false)}>
            <MonthPicker
              selected={day}
              today={today}
              first={first}
              hasData={(key) => count(key) > 0}
              dot={metric.dot}
              onPick={(key) => {
                setDay(key);
                setPicking(false);
              }}
            />
          </BottomSheet>
        )}
      </Main>
    </>
  );
}

/** A month calendar. Days with something recorded get a dot; the chosen week is shaded. */
function MonthPicker({ selected, today, first, hasData, dot, onPick }: {
  selected: string;
  today: string;
  first: string | null;
  hasData: (key: string) => boolean;
  dot: string;
  onPick: (key: string) => void;
}) {
  const [month, setMonth] = useState(() => monthOf(selected)[0]);
  const days = monthOf(month);
  const blanks = (fromKey(days[0]).getDay() + 6) % 7;
  const week = weekOf(selected);
  const earliest = first ?? today;

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Month before" disabled={days[0] <= earliest} onClick={() => setMonth(monthOf(month, -1)[0])} className={roundButton}>
          <Icon name="prev" size={20} />
        </button>
        <span className="text-title">{monthLabel(month)}</span>
        <button type="button" aria-label="Month after" disabled={days[days.length - 1] >= today} onClick={() => setMonth(monthOf(month, 1)[0])} className={roundButton}>
          <Icon name="next" size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEK_LETTERS.map((letter, i) => (
          <span key={i} className="font-mono text-tag text-on-surface-variant pb-gutter-xs">{letter}</span>
        ))}
        {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
        {days.map((key) => {
          const disabled = key > today || key < earliest;
          const inWeek = week.includes(key);
          const isSelected = key === selected;
          const weekday = (fromKey(key).getDay() + 6) % 7;
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onPick(key)}
              aria-label={longDate(key)}
              aria-pressed={isSelected}
              className={`relative h-11 flex flex-col items-center justify-center disabled:opacity-30 ${
                inWeek ? `bg-primary-container ${weekday === 0 ? 'rounded-l-full' : ''} ${weekday === 6 ? 'rounded-r-full' : ''}` : ''
              }`}
            >
              <span
                className={`size-9 rounded-full flex items-center justify-center text-body ${
                  isSelected ? 'bg-primary-strong text-on-primary font-semibold' : key === today ? 'ring-1 ring-primary text-primary font-semibold' : ''
                }`}
              >
                {fromKey(key).getDate()}
              </span>
              {hasData(key) && !isSelected && <span aria-hidden className={`absolute bottom-0.5 size-1 rounded-full ${dot}`} />}
            </button>
          );
        })}
      </div>

      <button type="button" onClick={() => onPick(today)} className="self-center text-small text-primary underline underline-offset-4">
        Back to today
      </button>
    </div>
  );
}
