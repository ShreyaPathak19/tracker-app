import { useEffect, useRef } from 'react';
import { useSpaceHidden } from '../lib/focus';
import { PARTNER } from '../store/config';
import { Icon } from './Icon';
import { primaryButton } from './ui';

const TIPS: [emoji: string, title: string, text: string][] = [
  ['📚', 'Study', 'Add your courses and subjects, then tick each day you study.'],
  ['🏋️', 'Gym', 'Plan your week, then tick your workout.'],
  ['📊', 'Today %', "How much of today's study, tasks and workout is done."],
  ['🔥', 'Streak', 'Study every day to keep the flame alive.'],
  ['💗', 'Your Space', `${PARTNER}'s private corner, locked with a PIN.`],
];

/** How the app works. Opened from the ? in the top bar. Render it only while open. */
export function WelcomeModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const spaceHidden = useSpaceHidden();

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // The card fills the dialog, so a click on the dialog itself is on the backdrop.
      onClick={(event) => event.target === ref.current && ref.current.close()}
      aria-labelledby="welcome-title"
      className="m-auto w-[min(360px,calc(100%-32px))] p-0 rounded-[24px] border border-outline-variant bg-surface-container-low text-on-surface backdrop:bg-black/70 motion-safe:animate-[modal-in_220ms_ease-out]"
    >
      <div className="relative overflow-hidden px-gutter-xl pt-gutter-xl pb-gutter-lg bg-linear-to-b from-[#1e1338] to-[#160f2b] dark:from-surface-container-high dark:to-surface-container-low dark:border-b dark:border-outline-variant text-white">
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-14 size-40 rounded-full bg-violet-500/25 blur-2xl dark:hidden" />
        <button
          type="button"
          aria-label="Close"
          onClick={() => ref.current?.close()}
          className="absolute right-gutter-md top-gutter-md size-9 rounded-full flex items-center justify-center bg-white/10 text-white/80 hover:text-white"
        >
          <Icon name="close" size={18} />
        </button>
        <span aria-hidden className="relative block text-[44px] leading-none">👋</span>
        <h2 id="welcome-title" className="relative mt-gutter-sm font-display text-headline">Welcome to After Hours</h2>
        <p className="relative text-small text-white/70">Here's how it all works.</p>
      </div>
      <div className="p-gutter-xl pt-gutter-lg flex flex-col gap-gutter-lg">
        <ul className="flex flex-col gap-gutter-md">
          {TIPS.filter(([, title]) => !(spaceHidden && title === 'Your Space')).map(([emoji, title, text]) => (
            <li key={title} className="flex items-start gap-gutter-md">
              <span aria-hidden className="shrink-0 size-10 rounded-md bg-surface-container-high flex items-center justify-center text-xl leading-none">
                {emoji}
              </span>
              <span className="flex flex-col">
                <span className="text-label">{title}</span>
                <span className="text-small text-on-surface-variant">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className={`${primaryButton} w-full py-gutter-md`}>
          Got it, let's go 🚀
        </button>
      </div>
    </dialog>
  );
}
