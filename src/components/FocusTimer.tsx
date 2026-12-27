import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { carryOnFocus, clockLeft, endFocus, pauseFocus, resumeFocus, startFocus, testUnlock, useFocus, useRole, useSpaceHidden, type Focus } from '../lib/focus';
import { msLeft } from '../lib/focusAway';
import { supabase } from '../lib/supabase';
import { PARTNER, USER } from '../store/config';
import { useAppState } from '../store/store';
import { BottomSheet } from './BottomSheet';
import { Tag, card, primaryButton, quietButton } from './ui';

const CHOICES = [15, 30, 45, 60];

/** Pick how long, read what will happen, then confirm. */
export function FocusSheet({ label, onClose }: { label: string; onClose: () => void }) {
  const [minutes, setMinutes] = useState(30);
  const { spacePin } = useAppState();
  const role = useRole();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const stopper = supabase ? `, unless ${PARTNER} stops it from her phone` : spacePin ? `, unless ${PARTNER} stops it from Your Space` : '';

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      await startFocus(label, minutes);
      onClose();
    } catch (problem) {
      setError(`Couldn't start: ${(problem as Error).message}`);
      setBusy(false);
    }
  };

  return (
    <BottomSheet title="Focus timer" emoji="⏱️" onClose={onClose}>
      <p className="text-body break-words">{label}</p>
      <div role="group" aria-label="Minutes" className="grid grid-cols-4 gap-gutter-sm">
        {CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={choice === minutes}
            onClick={() => setMinutes(choice)}
            className={`${choice === minutes ? primaryButton : quietButton} py-gutter-sm`}
          >
            {choice} min
          </button>
        ))}
      </div>
      <p className="text-small text-on-surface-variant">
        The app will be locked for {minutes} minutes and you can't exit until the time is up{stopper}. Calls still
        ring. If you leave the app, the timer waits until you're back. This can't lock the rest of your phone, so turn on Do Not Disturb to silence other apps.
      </p>
      <button
        type="button"
        disabled={busy || (!!supabase && role === 'partner')}
        onClick={start}
        className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}
      >
        {busy ? 'Starting…' : 'Confirm and start'}
      </button>
      {supabase && role === 'partner' && <p className="text-small text-on-surface-variant">Only {USER.first}'s account can start a timer.</p>}
      <p role="alert" className="text-small text-love empty:hidden">
        {error}
      </p>
    </BottomSheet>
  );
}

/** Covers the whole app while the timer runs. */
export function FocusLock({ focus, hidden }: { focus: Focus; hidden: boolean }) {
  const spaceHidden = useSpaceHidden();
  const { spacePin } = useAppState();
  const [now, setNow] = useState(Date.now);
  const left = focus.left ?? 0;
  const [triedBack, setTriedBack] = useState(false);
  const seconds = Math.max(0, Math.ceil(msLeft(focus, now) / 1000));
  const finished = seconds === 0;

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    let awake: WakeLockSentinel | undefined;
    let stopped = false;
    const keepAwake = () =>
      navigator.wakeLock?.request('screen').then(
        (lock) => (stopped ? void lock.release() : void (awake = lock)),
        () => {},
      );
    const onVisibility = () => {
      if (document.hidden) return;
      setNow(Date.now());
      keepAwake();
    };
    keepAwake();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      clearInterval(timer);
      awake?.release();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [finished]);

  // Back stays on the timer and says why. Switching apps or pressing Home can't be caught.
  useEffect(() => {
    if (finished || hidden) return;
    const stay = () => window.history.pushState(window.history.state, '');
    const onBack = () => {
      stay();
      setTriedBack(true);
    };
    stay();
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [finished, hidden]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Focus timer" hidden={hidden} className="[&[hidden]]:hidden fixed inset-0 z-50 overflow-y-auto bg-surface flex flex-col items-center justify-center gap-gutter-lg px-page text-center">
      <span className="font-mono text-tag uppercase text-primary">{finished ? 'Time is up' : focus.held ? 'Timer on hold' : 'Focus mode'}</span>
      <h1 className="font-display text-headline break-words max-w-full">{focus.label}</h1>
      <span role="timer" className="font-mono text-7xl tabular-nums">{clockLeft(seconds * 1000)}</span>
      <p className="text-body text-on-surface-variant">
        {finished ? `Nice work. ${focus.minutes} minutes done.` : focus.held ? 'Tap Resume to carry on.' : 'Stay here until the timer ends. It waits while you are away.'}
      </p>
      {!finished && (triedBack || left > 0) && (
        <p role="alert" lang="hi-Latn" className="w-full max-w-[280px] rounded-lg border border-love p-gutter-md text-body text-love">
          {left > 0 ? `Tum timer chhod ke gaye the. ${PARTNER} ko dikhega.` : `Timer chhod ke gaye toh ${PARTNER} ko dikhega.`}
        </p>
      )}
      {left > 0 && <p className="text-small text-on-surface-variant">You left the app {left === 1 ? 'once' : `${left} times`}.</p>}
      {focus.held ? (
        <button type="button" onClick={carryOnFocus} className={`${primaryButton} w-full max-w-[280px] py-gutter-md`}>
          Resume
        </button>
      ) : (
        <button type="button" disabled={!finished} onClick={endFocus} className={`${primaryButton} w-full max-w-[280px] py-gutter-md disabled:opacity-40`}>
          Exit
        </button>
      )}
      {/* Only with a PIN already chosen, so nobody can make one up here to get in. */}
      {!finished && spacePin && !spaceHidden && (
        <Link to="/space" className={`${quietButton} w-full max-w-[280px] py-gutter-sm`}>
          {PARTNER}'s Space
        </Link>
      )}
      {/* For testing only: the production build drops this. */}
      {import.meta.env.DEV && !finished && (
        <button type="button" onClick={testUnlock} className="text-small text-on-surface-variant underline">
          Test unlock
        </button>
      )}
    </div>
  );
}

/** In Your Space: stop the running timer. It can be resumed from where it stopped. */
export function StopFocusCard() {
  const focus = useFocus();
  const role = useRole();
  const [now, setNow] = useState(Date.now);
  const [error, setError] = useState('');
  // Online, only her account can stop it; without an account, the PIN guards it.
  const canStop = !supabase || role === 'partner';
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  if (!focus || (!focus.pausedLeft && msLeft(focus, now) <= 0)) return null;

  return (
    <section aria-label="Focus timer" className={`${card} p-gutter-lg flex flex-col gap-gutter-sm`}>
      <Tag className="text-love">{focus.pausedLeft ? 'Timer stopped' : focus.away ? `${USER.first} has left the app` : `${USER.first} is focusing`}</Tag>
      <p className="text-title break-words">{focus.label}</p>
      <span className="font-mono text-reading">{clockLeft(focus.pausedLeft ?? msLeft(focus, now))} left</span>
      {focus.pausedLeft ? (
        <p className="text-small text-on-surface-variant">{USER.first} can resume it from the Home screen.</p>
      ) : canStop ? (
        <button
          type="button"
          onClick={() => {
            setError('');
            pauseFocus().catch((problem: Error) => setError(`Couldn't stop: ${problem.message}`));
          }}
          className="py-gutter-md rounded-full bg-love text-on-love text-label"
        >
          Stop timer
        </button>
      ) : (
        <p className="text-small text-on-surface-variant">Only {PARTNER} can stop it, from her phone.</p>
      )}
      <p role="alert" className="text-small text-love empty:hidden">
        {error}
      </p>
    </section>
  );
}

/** On Home: a timer that was stopped, waiting to be picked up again. */
export function ResumeFocusCard() {
  const focus = useFocus();
  const role = useRole();
  const [error, setError] = useState('');
  if (!focus?.pausedLeft || (supabase && role === 'partner')) return null;

  return (
    <section aria-label="Stopped focus timer" className="px-page">
      <div className={`${card} p-gutter-lg flex flex-col gap-gutter-sm`}>
        <Tag className="text-primary">Timer stopped · {clockLeft(focus.pausedLeft)} left</Tag>
        <p className="text-title break-words">{focus.label}</p>
        <p role="alert" className="text-small text-love empty:hidden">
          {error}
        </p>
        <div className="flex gap-gutter-sm">
          <button type="button" onClick={() => {
              setError('');
              resumeFocus().catch((problem: Error) => setError(`Couldn't resume: ${problem.message}`));
            }} className={`${primaryButton} flex-1 py-gutter-sm`}>
            Resume
          </button>
          <button type="button" onClick={endFocus} className={`${quietButton} px-gutter-lg py-gutter-sm`}>
            End
          </button>
        </div>
      </div>
    </section>
  );
}
