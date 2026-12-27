import { BackHeader, Main } from '../../components/Layout';
import { PageIntro, Tag } from '../../components/ui';
import { useRole } from '../../lib/focus';
import { supabase } from '../../lib/supabase';
import { USER } from '../../store/config';
import { NoteForm } from './NoteForm';

export function Studio() {
  const role = useRole();
  return (
    <>
      <BackHeader to="/space" label="Your Space" aside={<Tag className="text-love">Message studio</Tag>} />
      <Main>
        <PageIntro title="Write a Note" text={`Craft your own message, add emojis, and pick when ${USER.first} sees it.`} />
        {supabase && role === 'owner' ? (
          <p className="text-body text-on-surface-variant">This phone is signed in as {USER.first}. Sign in with your own account to write notes.</p>
        ) : (
          <NoteForm submitLabel="Save & Schedule" rows={4} />
        )}
      </Main>
    </>
  );
}
