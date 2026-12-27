import { Avatar3D } from '../../components/Avatar3D';
import { BackHeader } from '../../components/Layout';
import { Bar, Tag } from '../../components/ui';
import { USER } from '../../store/config';
import { level, nextLevelAt, percent } from '../../store/selectors';
import { useAppState } from '../../store/store';

export function Avatar() {
  const { workoutTotal: total } = useAppState();
  const current = level(total);

  return (
    <>
      <BackHeader to="/gym" label="Gym" aside={<Tag className="text-primary">Level {current}</Tag>} />
      <main className="flex-1 flex flex-col pb-[76px]">
        <div className="relative flex-1 min-h-[360px]">
          <Avatar3D level={current} label={`${USER.first}'s virtual avatar. Drag to rotate.`} />
          <p className="pointer-events-none absolute top-gutter-md inset-x-0 text-center font-mono text-tag text-on-surface-variant">
            ⟲ DRAG TO ROTATE ⟳
          </p>
        </div>
        <section className="flex flex-col items-center gap-gutter-sm text-center px-page py-gutter-md">
          <h1 className="font-display text-hero uppercase">
            {USER.first} · Lv. {current}
          </h1>
          <p className="text-body text-on-surface-variant">
            {total} / {nextLevelAt(total)} workouts toward Level {current + 1}.
          </p>
          <div className="w-full max-w-xs">
            <Bar value={percent(total, nextLevelAt(total))} className="h-2" />
          </div>
        </section>
      </main>
    </>
  );
}
