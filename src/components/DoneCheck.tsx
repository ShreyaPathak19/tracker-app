/* "Did you really do it?" — asked every time he marks study or gym as done. */
import { useEffect, useRef, useState } from 'react';
import { noteSkip } from '../store/actions';
import { PARTNER } from '../store/config';
import { update } from '../store/store';
import { primaryButton, quietButton } from './ui';

export type Activity = 'Study' | 'Gym';

type Message = [emoji: string, title: string, text: string];

const MESSAGES: Record<Activity, Message[]> = {
  Study: [
    ['👀', `${PARTNER} is watching you`, 'Have you really done it?'],
    ['📚', 'Pakka padh liya?', `Opening the book doesn't count. ${PARTNER} knows.`],
    ['🧐', 'Quick honesty check', 'Real studying, or just highlighting things in pretty colours?'],
    ['💌', `${PARTNER} believes you`, "Don't make her regret it. Is it done?"],
    ['🤓', 'Future topper, is that true?', 'Could you explain one thing you learnt today?'],
  ],
  Gym: [
    ['👀', `${PARTNER} is watching you`, 'Have you really done it?'],
    ['💪', 'Did those muscles work?', `Walking past the gym doesn't count. ${PARTNER} knows.`],
    ['🧐', 'Quick honesty check', 'Real sets, or just mirror selfies?'],
    ['🏋️', 'Pakka gym gaye the?', `${PARTNER} may ask for proof.`],
    ['😏', 'Leg day included?', 'Tell the truth, was it really a workout?'],
  ],
};

/* Shown after "Not yet". */
const CAUGHT: Message[] = [
  ['😠', 'Noted!', `I'm going to tell ${PARTNER} about this.`],
  ['😤', 'Excuse me?!', `This is going straight into ${PARTNER}'s report.`],
  ['😡', 'Caught you!', `${PARTNER} will hear about this. Every detail.`],
  ['🤨', 'Not yet? Really?', `Okay. I'm writing it down for ${PARTNER}.`],
  ['👿', 'Bahana time over', `${PARTNER} ko sab pata chalega.`],
  ['😒', 'Very disappointing', `${PARTNER} was so proud of you. Was.`],
];

const lastShown = new Map<Message[], number>();

function pick(list: Message[]): Message {
  // Never the same line twice in a row.
  let index = Math.floor(Math.random() * (list.length - 1));
  const last = lastShown.get(list) ?? list.length - 1;
  if (index >= last) index += 1;
  lastShown.set(list, index);
  return list[index];
}

export function DoneCheck({ what, onYes, onClose }: { what: Activity; onYes: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [question] = useState(() => pick(MESSAGES[what]));
  const [scolding] = useState(() => pick(CAUGHT));
  const [caught, setCaught] = useState(false);
  const [emoji, title, text] = caught ? scolding : question;

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="done-check-title"
      aria-describedby="done-check-text"
      className="m-auto w-[min(340px,calc(100%-40px))] rounded-xl border border-love/40 bg-surface-container-low text-on-surface p-gutter-xl backdrop:bg-black/70"
    >
      <div className="flex flex-col items-center gap-gutter-md text-center">
        <span aria-hidden="true" className="text-[48px] leading-none">{emoji}</span>
        <h2 id="done-check-title" className="font-display text-headline">{title}</h2>
        <p id="done-check-text" className="text-body text-on-surface-variant">{text}</p>
        {caught ? (
          <button key="sorry" type="button" autoFocus onClick={onClose} className={`${primaryButton} w-full py-gutter-md mt-gutter-sm`}>
            Okay okay, I'll do it 🥺
          </button>
        ) : (
          <>
            <button type="button" onClick={() => { onYes(); onClose(); }} className={`${primaryButton} w-full py-gutter-md mt-gutter-sm`}>
              Yes, I really did
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => {
                update((state) => noteSkip(state, what));
                setCaught(true);
              }}
              className={`${quietButton} w-full py-gutter-md`}
            >
              Not yet 🙈
            </button>
            {/* For a mistaken tap: closes without recording anything. */}
            <button type="button" onClick={onClose} className="py-gutter-xs text-small text-on-surface-variant underline hover:text-on-surface">
              Cancel
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
