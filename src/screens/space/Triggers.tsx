import { BackHeader, Main } from '../../components/Layout';
import { PageIntro, Tag, rows } from '../../components/ui';
import { USER } from '../../store/config';
import { isTrigger } from '../../store/selectors';
import { useAppState } from '../../store/store';
import { NoteRow } from './NoteRow';

export function Triggers() {
  const notes = useAppState().notes.filter(isTrigger);
  return (
    <>
      <BackHeader to="/space" label="Your Space" aside={<Tag className="text-primary">Milestones</Tag>} />
      <Main>
        <PageIntro title="Milestone Messages" text={`Notes that pop up automatically when ${USER.first} hits a milestone.`} />
        {notes.length ? (
          <ul className={rows}>
            {notes.map((note) => (
              <NoteRow key={note.id} note={note} />
            ))}
          </ul>
        ) : (
          <p className="text-body text-on-surface-variant">No milestone notes yet. Write one in the Studio.</p>
        )}
      </Main>
    </>
  );
}
