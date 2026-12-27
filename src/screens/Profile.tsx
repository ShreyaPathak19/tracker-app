import { AccountCard } from '../components/Auth';
import { useState } from 'react';
import { ConfirmModal } from '../components/ConfirmModal';
import { BrandHeader, Main } from '../components/Layout';
import { Initial, Tag, card } from '../components/ui';
import { startAgain, toggleTheme } from '../store/actions';
import { USER } from '../store/config';
import { update, useAppState } from '../store/store';
import { Goals } from './Goals';

export function Profile() {
  const state = useAppState();
  const [erasing, setErasing] = useState(false);
  const dark = state.theme === 'dark';

  return (
    <>
      <BrandHeader />
      <Main>
        <section className="flex items-center gap-gutter-lg">
          <Initial name={USER.full} size={64} />
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-headline">{USER.full}</h1>
            <p className="text-body text-on-surface-variant">{state.courses.map((course) => [course.name, course.exam].filter(Boolean).join(' · ')).join(' | ')}</p>
          </div>
        </section>

        <Goals />

        <AccountCard />

        <section className="flex flex-col gap-gutter-md">
          <Tag>Preferences</Tag>
          <button type="button" onClick={() => update(toggleTheme)} className={`${card} p-gutter-lg flex items-center justify-between text-left hover:border-primary`}>
            <span className="flex flex-col">
              <span className="text-title">Appearance</span>
              <span className="text-small text-on-surface-variant">{dark ? 'Deep Charcoal' : 'Warm Chalk'} · Racing Orange</span>
            </span>
            <Tag className="text-primary">{dark ? 'Switch light' : 'Switch dark'}</Tag>
          </button>
          <button
            type="button"
            onClick={() => setErasing(true)}
            className="self-center py-gutter-sm text-small text-on-surface-variant underline hover:text-primary"
          >
            Erase my data and start again
          </button>
          {erasing && (
            <ConfirmModal
              question="Erase all your tasks, subjects, study days and workouts? This can't be undone."
              confirmLabel="Erase"
              onConfirm={() => update(startAgain)}
              onClose={() => setErasing(false)}
            />
          )}
        </section>
      </Main>
    </>
  );
}
