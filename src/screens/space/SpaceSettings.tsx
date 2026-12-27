import { AccountCard } from '../../components/Auth';
import { BackHeader, Main } from '../../components/Layout';
import { PageIntro, Tag, ToggleRow, rows } from '../../components/ui';
import { setPin } from '../../store/actions';
import { SPACE_ALERTS, USER } from '../../store/config';
import { update } from '../../store/store';
import { ChangePin } from './ChangePin';

export function SpaceSettings() {
  return (
    <>
      <BackHeader to="/space" label="Your Space" aside={<Tag className="text-love">Settings</Tag>} />
      <Main>
        <PageIntro title="Settings & Privacy" text={`Your PIN, and what you can see about ${USER.first}.`} />
        <section className="flex flex-col gap-gutter-sm">
          <Tag>Alerts</Tag>
          <p className="text-small text-on-surface-variant">Not available yet. Alerts arrive once online sync is added.</p>
          <div className={rows}>
            {SPACE_ALERTS.map((name) => (
              <ToggleRow key={name} love disabled label={name} on={false} onToggle={() => {}} />
            ))}
          </div>
        </section>
        <ChangePin onSave={(pin) => update((s) => setPin(s, pin))} />
        <section className="bg-surface-container-low border-l-2 border-outline p-gutter-md rounded-r-md flex flex-col gap-gutter-xs">
          <Tag>Privacy boundary</Tag>
          <p className="text-small text-on-surface-variant">
            You see study days, workouts, task completion, streaks, "Not yet" answers and taken-back ticks.
          </p>
        </section>
        <AccountCard />
      </Main>
    </>
  );
}
