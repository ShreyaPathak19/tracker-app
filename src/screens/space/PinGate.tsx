/* A four-digit PIN in front of Your Space. It keeps a curious person out on a shared
   phone; it is not real security until accounts exist on a backend. */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { SpaceTabs } from '../../components/Layout';
import { Icon } from '../../components/Icon';
import { BackHeader } from '../../components/Layout';
import { ConfirmModal } from '../../components/ConfirmModal';
import { field } from '../../components/ui';
import { useFocus } from '../../lib/focus';
import { forgetPin, setPin } from '../../store/actions';
import { PARTNER, USER } from '../../store/config';
import { update, useAppState } from '../../store/store';

export function PinGate() {
  const { spacePin } = useAppState();
  const focus = useFocus();
  const timing = !!focus && !focus.pausedLeft && focus.endsAt > Date.now();
  // Held here, so leaving Your Space locks it again.
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setValue] = useState('');
  const [error, setError] = useState('');
  const [resetting, setResetting] = useState(false);

  if (unlocked) return <SpaceTabs />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin)) return setError('Use 4 numbers.');
    if (!spacePin) update((s) => setPin(s, pin));
    else if (pin !== spacePin) {
      setValue('');
      return setError('Wrong PIN. This space is private 😉');
    }
    setUnlocked(true);
  };

  const forgot = () => {
    update(forgetPin);
    setValue('');
    setError('');
  };

  return (
    <>
      <BackHeader to="/" label={`${USER.first}'s App`} />
      <main className="flex-1 flex flex-col items-center gap-gutter-lg px-page pt-16 text-center">
        <span className="size-14 rounded-full bg-love-container text-love flex items-center justify-center">
          <Icon name="lock" size={28} />
        </span>
        <h1 className="font-display text-headline">{PARTNER}'s Space</h1>
        <p className="text-body text-on-surface-variant">
          {spacePin ? 'Enter your PIN to open it.' : `${PARTNER}, choose a 4-number PIN so ${USER.first} can't peek.`}
        </p>
        <form onSubmit={submit} className="w-full max-w-56 flex flex-col gap-gutter-sm">
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              setValue(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            aria-label="4-number PIN"
            className={`${field} text-center tracking-[0.5em]`}
          />
          <button type="submit" className="py-gutter-md rounded-full bg-love text-on-love text-label">
            {spacePin ? 'Open' : 'Save PIN'}
          </button>
          <p role="alert" className="text-small text-love empty:hidden">
            {error}
          </p>
        </form>
        {spacePin && !timing && (
          <button type="button" onClick={() => setResetting(true)} className="text-small text-on-surface-variant underline">
            Forgot PIN?
          </button>
        )}
        {resetting && (
          <ConfirmModal
            question="Reset the PIN? Notes that have not been sent yet will be deleted, so surprises stay secret."
            confirmLabel="Reset"
            onConfirm={forgot}
            onClose={() => setResetting(false)}
          />
        )}
        <Link to="/" className="text-small text-on-surface-variant underline">
          Cancel
        </Link>
      </main>
    </>
  );
}
