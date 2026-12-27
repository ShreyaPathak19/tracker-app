import { BrandHeader, Main } from '../../components/Layout';
import { Initial, Tag } from '../../components/ui';
import { WEEK_LETTERS, dayKey, weekOf } from '../../lib/dates';
import { USER } from '../../store/config';
import { isGymDay, level, percent, weekSummary, workedOut } from '../../store/selectors';
import { useAppState } from '../../store/store';
import { WeekPlan } from './WeekPlan';

type Look = 'done' | 'rest' | 'skipped' | 'today' | 'later' | 'unplanned';

/** How each day of the week shows. Today shows its session number instead of an emoji. */
const LOOKS: Record<Look, { emoji: string; circle: string; label: string }> = {
  done: { emoji: '💪', circle: 'bg-primary-container ring-2 ring-primary motion-safe:animate-[pop_420ms_ease-out]', label: 'done' },
  rest: { emoji: '😴', circle: 'bg-surface-container-high', label: 'rest day' },
  skipped: { emoji: '😡', circle: 'bg-red-500/15 ring-1 ring-red-500/40', label: 'skipped' },
  today: { emoji: '', circle: 'border-2 border-primary text-primary', label: 'today' },
  later: { emoji: '', circle: 'bg-surface-container-high', label: 'coming up' },
  unplanned: { emoji: '', circle: 'bg-surface-container-high', label: 'nothing planned' },
};

export function GymOverview() {
  const state = useAppState();
  const today = dayKey();
  const week = weekSummary(state, today);
  const days = weekOf(today).map((day) => {
    const look: Look = workedOut(state, day)
      ? 'done'
      : week.workoutTarget > 0 && !isGymDay(state, day)
        ? 'rest'
        : day === today
          ? 'today'
          : day > today
            ? 'later'
            : // Only a planned day can be skipped.
              week.workoutTarget > 0
              ? 'skipped'
              : 'unplanned';
    return { day, look };
  });

  return (
    <>
      <BrandHeader />
      <Main>
        <section className="flex items-center gap-gutter-md">
          <Initial name={USER.full} size={56} />
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-headline">Ready to train, {USER.first}</h1>
            <div className="flex items-center gap-gutter-sm">
              <span className="px-gutter-sm py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-tag">
                LEVEL {level(state.workoutTotal)}
              </span>
              <span className="text-small text-on-surface-variant">
                {week.workoutTarget ? `${week.workouts} / ${week.workoutTarget} sessions this week` : 'Plan your week below'}
              </span>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md py-gutter-md border-y border-outline-variant">
          <div className="flex items-center justify-between">
            <Tag>Weekly consistency</Tag>
            {week.workoutTarget > 0 && <Tag className="text-success">{percent(week.workouts, week.workoutTarget)}% on track</Tag>}
          </div>
          <div className="grid grid-cols-7 gap-gutter-sm">
            {days.map(({ day, look }, i) => {
              const { emoji, circle, label } = LOOKS[look];
              return (
                <div key={day} className="flex flex-col items-center gap-gutter-xs">
                  <span
                    role="img"
                    aria-label={`${WEEK_LETTERS[i]}: ${label}`}
                    title={label}
                    className={`size-9 rounded-full flex items-center justify-center ${emoji ? 'text-lg leading-none' : 'font-mono text-tag'} ${circle}`}
                  >
                    {look === 'today' ? week.workouts + 1 : emoji}
                  </span>
                  <span className={`font-mono text-tag ${day === today ? 'text-primary' : 'text-on-surface-variant'}`}>{WEEK_LETTERS[i]}</span>
                </div>
              );
            })}
          </div>
        </section>

        <WeekPlan />
      </Main>
    </>
  );
}
