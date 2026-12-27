import { Link } from 'react-router';
import { BackHeader, Main } from '../../components/Layout';
import { PageIntro, rows } from '../../components/ui';
import { timedNotes } from '../../store/selectors';
import { useAppState } from '../../store/store';
import { NoteRow } from './NoteRow';

export function Scheduled() {
  const notes = timedNotes(useAppState());
  return (
    <>
      <BackHeader to="/space" label="Your Space" aside={<Link to="/space/studio" className="font-mono text-tag text-love">+ NEW</Link>} />
      <Main>
        <PageIntro title="Scheduled & Reminders" text="Time-based notes and gentle study or gym reminders." />
        {notes.length ? (
          <ul className={rows}>
            {notes.map((note) => (
              <NoteRow key={note.id} note={note} />
            ))}
          </ul>
        ) : (
          <p className="text-body text-on-surface-variant">Nothing scheduled yet. Tap + NEW to write one.</p>
        )}
      </Main>
    </>
  );
}
