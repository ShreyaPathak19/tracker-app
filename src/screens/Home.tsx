import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { BottomSheet } from '../components/BottomSheet';
import { EditForm } from '../components/EditForm';
import { ResumeFocusCard } from '../components/FocusTimer';
import { Icon } from '../components/Icon';
import { BrandHeader, Main } from '../components/Layout';
import { NightBike } from '../components/NightBike';
import { NightHero } from '../components/NightHero';
import { CheckRow, Gauge, Initial, SectionTitle, Tag, field, flatInDark, primaryButton } from '../components/ui';
import { addDays, clockTime, dayKey, fromKey, greeting, longDate } from '../lib/dates';
import { addTask, removeTask, renameTask, toggleTask } from '../store/actions';
import { PARTNER, USER } from '../store/config';
import {
  bestStudyStreak,
  dailyPercent,
  isGymDay,
  latestNote,
  studied,
  studyStreak,
  todayTaskCount,
  todayTasks,
  workedOut,
  workoutName,
} from '../store/selectors';
import { update, useAppState } from '../store/store';

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** A line that grows with the streak. */
function streakLine(streak: number, studiedToday: boolean): string {
  if (streak === 0) return 'Study today to light the first flame.';
  if (!studiedToday) return "Don't let it burn out. Study today to keep it going.";
  if (streak < 3) return 'Warming up. Keep it going tomorrow.';
  if (streak < 7) return "You're on fire. Don't stop now.";
  if (streak < 14) return 'A full week and counting. Unstoppable.';
  return 'Legendary streak. Respect.';
}

export function Home() {
  const state = useAppState();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  const today = dayKey();
  const studiedToday = studied(state, today);
  const gymDay = isGymDay(state, today);
  const trained = workedOut(state, today);
  const gymLeft = gymDay && !trained;
  const note = latestNote(state);
  const streak = studyStreak(state, today);
  const best = Math.max(streak, bestStudyStreak(state));
  const tasks = todayTaskCount(state, today);
  const score = dailyPercent(state, today);
  const lastWeek = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  const left = [!studiedToday && 'one study block', gymLeft && (workoutName(state, today) ?? 'workout')].filter(Boolean).join(' & ');
  const summary = left ? `${left[0].toUpperCase()}${left.slice(1)} left.` : 'Study and training done. Rest well.';
  const mood = score >= 100 ? '🏆' : score >= 50 ? '⚡' : score > 0 ? '🚀' : '🌙';

  const tiles = [
    {
      to: '/study',
      emoji: studiedToday ? '✅' : '📚',
      label: 'Study',
      value: studiedToday ? 'Done' : 'To do',
      look: studiedToday ? 'from-emerald-500/25 to-emerald-500/5 border-emerald-500/40' : 'from-sky-500/25 to-sky-500/5 border-sky-500/40',
    },
    {
      to: '/gym',
      emoji: trained ? '💪' : gymDay ? '🏋️' : '😴',
      label: 'Gym',
      value: trained ? 'Done' : gymDay ? (workoutName(state, today) ?? 'Workout') : 'Rest day',
      look: trained ? 'from-emerald-500/25 to-emerald-500/5 border-emerald-500/40' : 'from-pink-500/25 to-pink-500/5 border-pink-500/40',
    },
    {
      to: '#tasks',
      emoji: tasks.total && tasks.done === tasks.total ? '🎯' : '📝',
      label: 'Tasks',
      value: tasks.total ? `${tasks.done}/${tasks.total}` : 'None yet',
      look: 'from-teal-500/25 to-teal-500/5 border-teal-500/40',
    },
  ];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update((s) => addTask(s, title));
    setTitle('');
    setAdding(false);
  };

  return (
    <>
      <BrandHeader />
      <Main className="!px-0 !pt-0">
        <NightHero art={<NightBike className="pointer-events-none absolute -right-3 bottom-1 w-[250px] text-violet-300/25 dark:text-on-surface-variant/30" />}>
          <div className="relative flex items-center justify-between">
            <span className="px-gutter-sm py-0.5 rounded-full bg-white/10 font-mono text-tag uppercase tracking-wider text-white/80">{longDate(today)}</span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-0.5 rounded-full bg-white/10 font-mono text-tag text-white/90">
              <span aria-hidden>🔥</span>
              {streak} DAY{streak === 1 ? '' : 'S'}
            </span>
          </div>
          <div className="relative flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-display text-display text-balance">
                {greeting()}, {USER.first} <span aria-hidden>{mood}</span>
              </h1>
              <p className="text-body text-white/70">{summary}</p>
            </div>
            <Gauge value={score} size={104} stroke={9} color="#a371f7" track="rgba(255,255,255,0.12)">
              <span className="font-display text-headline leading-none">{score}%</span>
              <span className="font-mono text-tag text-white/60">TODAY</span>
            </Gauge>
          </div>
        </NightHero>

        <ResumeFocusCard />

        {note && (
          <section className="px-page" aria-label={`Message from ${PARTNER}`}>
            <div className={`relative overflow-hidden flex items-start gap-gutter-md p-gutter-lg rounded-lg bg-linear-to-br from-love-container to-love-container/30 border border-love/30 ${flatInDark} dark:border-l-2 dark:border-l-love`}>
              <span aria-hidden className="pointer-events-none absolute -right-3 -bottom-5 text-7xl opacity-15 rotate-12">💌</span>
              <Initial name={PARTNER} size={44} love />
              <div className="relative flex-1 min-w-0 flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <Tag className="text-love">
                    {PARTNER} · {clockTime(new Date(note.deliveredAt!))}
                  </Tag>
                  <Icon name="heartFill" size={16} className="text-love motion-safe:animate-pulse" />
                </div>
                <p className="text-title font-normal break-words">"{note.text}"</p>
              </div>
            </div>
          </section>
        )}

        {/* Today at a glance. */}
        <section className="px-page grid grid-cols-3 gap-gutter-sm" aria-label="Today at a glance">
          {tiles.map((tile) => {
            const body = (
              <>
                <span aria-hidden className="text-2xl leading-none">{tile.emoji}</span>
                <span className="font-mono text-tag uppercase text-on-surface-variant">{tile.label}</span>
                <span className="text-label font-semibold truncate max-w-full">{tile.value}</span>
              </>
            );
            const style = `rounded-lg border bg-linear-to-br ${flatInDark} p-gutter-md flex flex-col items-start gap-gutter-xs active:scale-95 transition-transform ${tile.look}`;
            return tile.to.startsWith('#') ? (
              <a key={tile.label} href={tile.to} className={style}>{body}</a>
            ) : (
              <Link key={tile.label} to={tile.to} className={style}>{body}</Link>
            );
          })}
        </section>

        {/* Streak. */}
        <section className="px-page" aria-label="Study streak">
          <div className={`relative overflow-hidden rounded-lg border border-primary/40 bg-linear-to-br from-violet-500/20 via-fuchsia-500/10 to-pink-500/10 ${flatInDark} p-gutter-lg flex flex-col gap-gutter-md`}>
            <div className="flex items-center gap-gutter-md">
              <span
                aria-hidden
                className={`leading-none origin-bottom ${streak > 0 ? 'motion-safe:animate-[flicker_1.6s_ease-in-out_infinite]' : 'grayscale opacity-50'}`}
                style={{ fontSize: `${Math.min(56, 36 + streak * 2)}px` }}
              >
                🔥
              </span>
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="font-display text-display leading-none">
                  {streak}
                  <span className="font-display text-heading text-on-surface-variant"> day study streak</span>
                </span>
                <span className="text-small text-on-surface-variant">{streakLine(streak, studiedToday)}</span>
              </div>
              <span className="shrink-0 flex flex-col items-end">
                <span className="font-mono text-tag text-on-surface-variant">BEST</span>
                <span className="font-display text-headline leading-none">🏆 {best}</span>
              </span>
            </div>
            <ol className="grid grid-cols-7 gap-gutter-xs" aria-label="Last 7 days">
              {lastWeek.map((day) => {
                const lit = studied(state, day);
                const isToday = day === today;
                return (
                  <li key={day} className="flex flex-col items-center gap-gutter-xs">
                    <span
                      role="img"
                      aria-label={`${longDate(day)}: ${lit ? 'studied' : 'no study'}`}
                      className={`size-9 rounded-full flex items-center justify-center text-lg leading-none ${lit ? 'bg-primary-container ring-2 ring-primary' : isToday ? 'border-2 border-dashed border-primary/60' : 'bg-surface-container-high'}`}
                    >
                      <span className={lit ? '' : 'grayscale opacity-30'}>🔥</span>
                    </span>
                    <span className={`font-mono text-tag ${isToday ? 'text-primary' : 'text-on-surface-variant'}`}>{LETTERS[fromKey(day).getDay()]}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section id="tasks" className="px-page flex flex-col gap-gutter-sm scroll-mt-20">
          <SectionTitle
            aside={
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border border-primary text-primary text-small hover:bg-primary-container"
              >
                <Icon name="add" size={14} />
                Quick Task
              </button>
            }
          >
            Today's tasks
          </SectionTitle>
          {adding && (
            <BottomSheet
              title="Quick task"
              emoji="📝"
              tall
              onClose={() => {
                setTitle('');
                setAdding(false);
              }}
            >
              <form onSubmit={submit} className="flex flex-col gap-gutter-md">
                <input data-autofocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing today?" aria-label="New task" className={field} />
                <button type="submit" disabled={!title.trim()} className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}>
                  Add task
                </button>
              </form>
            </BottomSheet>
          )}
          {todayTasks(state, today).length === 0 && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="rounded-lg border border-dashed border-outline-variant p-gutter-lg flex items-center gap-gutter-md text-left hover:border-primary"
            >
              <span aria-hidden className="text-3xl leading-none">📝</span>
              <span className="flex flex-col">
                <span className="text-title">Nothing on the list yet</span>
                <span className="text-small text-on-surface-variant">Tap to add a quick task for today.</span>
              </span>
            </button>
          )}
          <ul className="divide-y divide-outline-variant">
            {todayTasks(state, today).map((task) => (
              <li key={task.id}>
                {editing === task.id ? (
                  <EditForm
                    value={task.title}
                    label="Task"
                    deleteQuestion={`Delete "${task.title}"?`}
                    onSave={(text) => update((s) => renameTask(s, task.id, text))}
                    onDelete={() => update((s) => removeTask(s, task.id))}
                    onCancel={() => setEditing(null)}
                  />
                ) : (
                  <div className="flex items-center gap-gutter-md">
                    <CheckRow
                      shape="circle"
                      done={task.doneOn !== null}
                      label={task.title}
                      onToggle={() => update((s) => toggleTask(s, task.id))}
                      tag={<Tag className={task.tag === 'CMA' || task.tag === 'NEW' ? 'text-primary' : 'text-on-surface-variant'}>{task.tag}</Tag>}
                    />
                    <button type="button" aria-label={`Edit ${task.title}`} onClick={() => setEditing(task.id)} className="shrink-0 py-gutter-sm text-small text-primary">
                      Edit
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      </Main>
    </>
  );
}
