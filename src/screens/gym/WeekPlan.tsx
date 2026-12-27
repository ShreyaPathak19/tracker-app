import { useState, type FormEvent } from 'react';
import { BottomSheet } from '../../components/BottomSheet';
import { DoneButton, Tag, field, primaryButton, quietButton } from '../../components/ui';
import { addDays, dayKey, fromKey, weekOf } from '../../lib/dates';
import { setDayPlan, toggleGym } from '../../store/actions';
import { planForWeek, workedOut, workoutName } from '../../store/selectors';
import { update, useAppState } from '../../store/store';

const NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const QUICK = [
  { name: 'Push Day', emoji: '🏋️' },
  { name: 'Pull Day', emoji: '🧗' },
  { name: 'Leg Day', emoji: '🦵' },
  { name: 'Cardio', emoji: '🏃' },
  { name: 'Yoga', emoji: '🧘' },
  { name: 'Rest', emoji: '😴' },
];

/** A picture for the workout, guessed from its name. */
function emojiFor(workout: string): string {
  const name = workout.toLowerCase();
  const match: [RegExp, string][] = [
    [/push|chest|shoulder/, '🏋️'],
    [/pull|back/, '🧗'],
    [/leg|squat|lower/, '🦵'],
    [/cardio|run|hiit/, '🏃'],
    [/yoga|stretch|mobility/, '🧘'],
    [/swim/, '🏊'],
    [/cycl|bike|spin/, '🚴'],
    [/box|kick|mma/, '🥊'],
    [/core|abs/, '🔥'],
  ];
  return match.find(([pattern]) => pattern.test(name))?.[1] ?? '💪';
}

/** One card per weekday: tap to name the workout; today's card can be ticked. */
export function WeekPlan() {
  const state = useAppState();
  const today = dayKey();
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [next, setNext] = useState(false);
  const [scope, setScope] = useState<'every' | 'week'>('every');
  const shown = next ? addDays(today, 7) : today;
  const planCount = Object.keys(planForWeek(state, shown)).length;
  const planned = planCount > 0 || Object.keys(state.gymPlan ?? {}).length > 0;

  const save = (day: string, value: string) => {
    update((s) => setDayPlan(s, fromKey(day).getDay(), value, scope, day));
    setEditing(null);
  };

  return (
    <section className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <Tag>My week</Tag>
        {planned && <Tag className="text-primary">{planCount} {planCount === 1 ? 'workout' : 'workouts'} planned</Tag>}
      </div>
      <div role="group" aria-label="Week shown" className="grid grid-cols-2 gap-gutter-sm">
        {[false, true].map((value) => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={next === value}
            onClick={() => setNext(value)}
            className={`${next === value ? primaryButton : quietButton} py-gutter-sm`}
          >
            {value ? 'Next week' : 'This week'}
          </button>
        ))}
      </div>
      <ul className="flex flex-col gap-gutter-sm">
        {weekOf(shown).map((day, i) => {
          const plan = workoutName(state, day);
          const open = editing === day;
          const isToday = day === today;
          const done = workedOut(state, day);
          const past = day < today;
          const status = done
            ? { text: 'Crushed it 💪', tone: 'text-success' }
            : plan && past
              ? { text: 'Skipped 😡', tone: 'text-red-500' }
              : plan && isToday
                ? { text: "Let's go 🔥", tone: 'text-primary' }
                : plan
                  ? { text: 'Coming up', tone: 'text-on-surface-variant' }
                  : planned
                    ? { text: 'Recharge and recover', tone: 'text-on-surface-variant' }
                    : { text: 'Tap to plan a workout', tone: 'text-on-surface-variant' };
          const emoji = plan ? emojiFor(plan) : planned ? '😴' : '➕';
          const look = isToday
            ? 'border-2 border-primary bg-primary-container/50 dark:bg-surface-container-low'
            : done
              ? 'border border-success/40 bg-success/10'
              : plan
                ? 'border border-outline-variant bg-surface-container-low'
                : 'border border-dashed border-outline-variant';
          const submit = (event: FormEvent) => {
            event.preventDefault();
            save(day, name);
          };
          return (
            <li key={day} className={`rounded-lg p-gutter-md flex flex-col gap-gutter-md ${look} ${past && !done ? 'opacity-80' : ''}`}>
              <div className="flex items-center gap-gutter-md">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`${NAMES[i]}: ${plan ?? 'no workout'}. Change`}
                  onClick={() => {
                    setName(plan ?? '');
                    setScope('every');
                    setEditing(day);
                  }}
                  className="flex-1 min-w-0 flex items-center gap-gutter-md text-left"
                >
                  <span
                    className={`size-12 shrink-0 rounded-md flex flex-col items-center justify-center leading-none ${isToday ? 'bg-primary-strong text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}
                  >
                    <span className="font-mono text-tag uppercase">{NAMES[i]}</span>
                    <span className="font-display text-heading">{fromKey(day).getDate()}</span>
                  </span>
                  <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <span className={`font-display text-heading uppercase tracking-wide break-words ${plan ? '' : 'text-on-surface-variant'}`}>
                      {plan ?? (planned ? 'Rest day' : 'Add workout')}
                    </span>
                    <span className={`text-small ${status.tone}`}>{status.text}</span>
                  </span>
                  {!isToday && (
                    <span aria-hidden className={`shrink-0 text-3xl leading-none ${plan || planned ? '' : 'opacity-50'} ${done ? 'motion-safe:animate-[pop_420ms_ease-out]' : ''}`}>
                      {emoji}
                    </span>
                  )}
                </button>
                {/* Today: the tick sits where the emoji would, so the card stays one row. */}
                {isToday && (
                  <DoneButton
                    done={done}
                    what="Gym"
                    onToggle={() => update((s) => toggleGym(s))}
                    className="shrink-0 px-gutter-md py-gutter-sm"
                  />
                )}
              </div>
              {open && (
                <BottomSheet
                  title={`${NAMES[i]} ${fromKey(day).getDate()}${isToday ? ' · Today' : ''}`}
                  emoji={plan ? emojiFor(plan) : '🏋️'}
                  onClose={() => setEditing(null)}
                >
                  <form onSubmit={submit} className="flex flex-col gap-gutter-md">
                    <span className="font-mono text-tag uppercase text-on-surface-variant">Apply to</span>
                    <div role="group" aria-label="Apply to" className="grid grid-cols-2 gap-gutter-sm">
                      {(['every', 'week'] as const).map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={scope === value}
                          onClick={() => setScope(value)}
                          className={`${scope === value ? primaryButton : quietButton} py-gutter-sm`}
                        >
                          {value === 'every' ? 'Every week' : next ? 'Next week only' : 'This week only'}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-tag uppercase text-on-surface-variant">Pick a workout</span>
                    <div className="grid grid-cols-3 gap-gutter-sm">
                      {QUICK.map((option) => {
                        const chosen = option.name === 'Rest' ? planned && !plan : plan === option.name;
                        return (
                          <button
                            key={option.name}
                            type="button"
                            aria-pressed={chosen}
                            onClick={() => save(day, option.name)}
                            className={`rounded-lg border p-gutter-md flex flex-col items-center gap-gutter-xs active:scale-95 transition-transform ${chosen ? 'border-primary bg-primary-container' : 'border-outline-variant bg-surface hover:border-primary'}`}
                          >
                            <span aria-hidden className="text-3xl leading-none">{option.emoji}</span>
                            <span className="text-small font-semibold">{option.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="font-mono text-tag uppercase text-on-surface-variant">Or type your own</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chest & Triceps" aria-label="Workout name" className={field} />
                    <button type="submit" disabled={!name.trim()} className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}>
                      Save workout
                    </button>
                  </form>
                </BottomSheet>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
