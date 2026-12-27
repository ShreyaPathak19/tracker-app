import { FocusHistory } from '../../components/FocusHistory';
import { StopFocusCard } from '../../components/FocusTimer';
import { Icon } from '../../components/Icon';
import { BackHeader, Main } from '../../components/Layout';
import { Initial, Tag, card, rows } from '../../components/ui';
import { clockTime, dayKey, longDate } from '../../lib/dates';
import { PARTNER, USER } from '../../store/config';
import { studyStreak, weekSummary } from '../../store/selectors';
import { useAppState } from '../../store/store';
import { NoteRow } from './NoteRow';

export function SpaceHome() {
  const state = useAppState();
  const week = weekSummary(state);
  // Shared stats only: no journal, weights or photos on this side.
  const shared = [
    [`${week.studyDays} / 7`, 'Study days'],
    [week.workoutTarget ? `${week.workouts} / ${week.workoutTarget}` : `${week.workouts}`, 'Workouts'],
    [`${week.taskPercent}%`, 'Tasks'],
  ];
  const queued = state.notes.filter((note) => note.delivery !== 'now' && !(note.delivery === 'once' && note.deliveredAt !== null));

  return (
    <>
      <BackHeader
        to="/"
        label={`${USER.first}'s App`}
        aside={
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-love-container text-on-love-container font-mono text-tag">
            <Icon name="lock" size={12} className="text-love" />
            YOUR SPACE
          </span>
        }
      />
      <Main>
        <section className="flex items-center gap-gutter-md">
          <Initial name={PARTNER} size={56} love />
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-headline">Hey {PARTNER}</h1>
            <p className="text-body text-on-surface-variant">Write a note, schedule a reminder, or cheer him on.</p>
          </div>
        </section>

        <StopFocusCard />

        <FocusHistory allTo="/space/focus" />

        <section className={`${card} p-gutter-lg flex flex-col gap-gutter-md`}>
          <div className="flex items-center justify-between">
            <Tag>{USER.first}'s week (shared)</Tag>
            <Tag className="text-success">{studyStreak(state)}D streak</Tag>
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm text-center">
            {shared.map(([value, name]) => (
              <div key={name} className="bg-surface-container rounded-md p-gutter-sm">
                <span className="block font-mono text-reading">{value}</span>
                <span className="text-small text-on-surface-variant">{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-gutter-sm">
          <Tag className="text-love">😠 Caught him</Tag>
          <div className="grid grid-cols-2 gap-gutter-sm text-center">
            {[
              [state.takenBack ?? 0, 'Fibs: took back a "Yes"'],
              [state.notYetCount ?? state.skips?.length ?? 0, 'Said "Not yet"'],
            ].map(([count, name]) => (
              <div key={name} className="bg-surface-container-low border border-love/30 rounded-lg p-gutter-md">
                <span className="block font-mono text-readout text-love">{count}</span>
                <span className="text-small text-on-surface-variant">{name}</span>
              </div>
            ))}
          </div>
        </section>

        {state.skips && state.skips.length > 0 && (
          <section className="flex flex-col gap-gutter-sm">
            <Tag>Latest "Not yet"</Tag>
            <ul className={rows}>
              {state.skips.slice(0, 5).map((skip) => (
                <li key={skip.at} className="py-gutter-md flex items-center justify-between gap-gutter-md">
                  <span className="text-body">{skip.what}</span>
                  <span className="font-mono text-small text-on-surface-variant">
                    {longDate(dayKey(new Date(skip.at)))} · {clockTime(new Date(skip.at))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-gutter-md">
          <Tag>Your notes</Tag>
          {queued.length === 0 && <p className="text-body text-on-surface-variant">Nothing waiting. Write one in the Studio.</p>}
          <ul className="flex flex-col gap-gutter-sm">
            {queued.map((note) => (
              <NoteRow key={note.id} note={note} className={`${card} p-gutter-md`} />
            ))}
          </ul>
        </section>
      </Main>
    </>
  );
}
