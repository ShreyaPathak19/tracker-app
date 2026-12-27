/* Sign in and out. There is no sign-up: the two accounts are made in the Supabase dashboard. */
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useCloudStatus } from '../store/cloud';
import { card, field, primaryButton, quietButton } from './ui';

/** undefined while the saved session is being read. */
function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!supabase) return;
    // Fires once straight away with the saved session, then on every sign in or out.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

export function AuthGate({ children }: { children: ReactNode }) {
  const session = useSession();
  if (!supabase || session) return children;
  if (session === undefined) return null;
  return <SignIn />;
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const result = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
    // On success this screen is replaced, so only a failure needs handling.
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[430px] flex flex-col justify-center gap-gutter-lg px-page">
      <h1 className="font-display text-hero uppercase">After Hours</h1>
      <p className="text-body text-on-surface-variant">Sign in to continue.</p>
      <form onSubmit={submit} className="flex flex-col gap-gutter-md">
        <input type="email" required autoComplete="username" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input type="password" required autoComplete="current-password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button type="submit" disabled={busy} className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p role="alert" className="text-small text-love empty:hidden">
          {error}
        </p>
      </form>
    </main>
  );
}

/** Who is signed in, with a way out. Shows nothing without an online account. */
export function AccountCard() {
  const session = useSession();
  const status = useCloudStatus();
  if (!supabase || !session) return null;

  return (
    <section className={`${card} p-gutter-lg flex items-center justify-between gap-gutter-md`}>
      <span className="flex flex-col min-w-0">
        <span className="text-small text-on-surface-variant break-all">Signed in as {session.user.email}</span>
        {status && (
          <span role="status" className={`text-small break-words ${status === 'saved' ? 'text-success' : 'text-love'}`}>
            {status === 'saved' ? 'Up to date online' : `Not saved online: ${status}`}
          </span>
        )}
      </span>
      <button type="button" onClick={() => supabase!.auth.signOut({ scope: 'local' })} className={`${quietButton} shrink-0 px-gutter-md py-gutter-sm`}>
        Sign out
      </button>
    </section>
  );
}
