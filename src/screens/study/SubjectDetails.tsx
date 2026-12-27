import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { BottomSheet } from '../../components/BottomSheet';
import { EditForm } from '../../components/EditForm';
import { FocusSheet } from '../../components/FocusTimer';
import { Icon } from '../../components/Icon';
import { BackHeader, Main } from '../../components/Layout';
import { Segments, Tag, field, primaryButton, quietButton, rows } from '../../components/ui';
import { addChapter, removeChapter, removeSubject, renameChapter, renameSubject, toggleChapter } from '../../store/actions';
import { activeChapter, courseLabel, subjectProgress } from '../../store/selectors';
import { update, useAppState } from '../../store/store';
import type { Chapter } from '../../store/types';

const label = (chapter: Chapter) => `Ch ${String(chapter.number).padStart(2, '0')} · ${chapter.name}`;

export function SubjectDetails() {
  const { subjectId } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  // A chapter number, or 'subject' for the heading.
  const [editing, setEditing] = useState<number | 'subject' | null>(null);
  // What the focus timer is being set for.
  const [focusOn, setFocusOn] = useState<string | null>(null);
  const subject = state.subjects.find((s) => s.id === subjectId);
  if (!subject) return <Navigate to="/study" replace />;

  const progress = subjectProgress(subject);
  const next = activeChapter(subject);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    update((s) => addChapter(s, subject.id, name));
    setName('');
    setAdding(false);
  };

  return (
    <>
      <BackHeader
        to={`/study/course/${subject.courseId}${subject.part > 1 ? `?part=${subject.part}` : ''}`}
        label={state.courses.find((c) => c.id === subject.courseId)?.name ?? 'Study'}
      />
      <Main>
        <section className="flex flex-col gap-gutter-md border-b border-outline-variant pb-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-1.5 h-5 bg-primary -skew-x-[16deg]" />
            <Tag className="text-primary">{courseLabel(state, subject)} · Subject</Tag>
          </div>
          {editing === 'subject' ? (
            <EditForm
              value={subject.name}
              label="Subject name"
              deleteQuestion={`Delete ${subject.name} and all its chapters?`}
              onSave={(text) => update((s) => renameSubject(s, subject.id, text))}
              onDelete={() => {
                navigate(`/study/course/${subject.courseId}`, { replace: true });
                update((s) => removeSubject(s, subject.id));
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div className="flex items-start justify-between gap-gutter-md">
              <h1 className="font-display text-hero uppercase break-words min-w-0">{subject.name}</h1>
              <button type="button" aria-label="Edit subject" onClick={() => setEditing('subject')} className="shrink-0 py-gutter-xs text-small text-primary">
                Edit
              </button>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="font-mono text-small text-on-surface-variant">
              {progress.done} / {progress.total} CHAPTERS COMPLETE
            </span>
            <span className="font-mono text-reading text-primary">{progress.percent}%</span>
          </div>
          {progress.total > 0 && <Segments count={progress.total} filled={progress.done} className="h-1.5" />}
          <button type="button" onClick={() => setFocusOn(subject.name)} className={`${quietButton} w-full py-gutter-sm`}>
            <Icon name="clock" size={16} />
            Start focus timer
          </button>
        </section>
        {focusOn && <FocusSheet label={focusOn} onClose={() => setFocusOn(null)} />}

        <section className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <Tag>All chapters</Tag>
            <button type="button" aria-expanded={adding} onClick={() => setAdding(true)} className="inline-flex items-center gap-gutter-xs py-gutter-xs text-primary text-small">
              <Icon name="add" size={14} />
              Add Chapter
            </button>
          </div>
          {adding && (
            <BottomSheet
              title="New chapter"
              emoji="📖"
              onClose={() => {
                setName('');
                setAdding(false);
              }}
            >
              <form onSubmit={submit} className="flex flex-col gap-gutter-md">
                <p className="text-small text-on-surface-variant">
                  Adding to <b className="text-on-surface">{subject.name}</b> as chapter {Math.max(0, ...subject.chapters.map((c) => c.number)) + 1}.
                </p>
                <input data-autofocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Chapter name" aria-label="Chapter name" className={field} />
                <button type="submit" disabled={!name.trim()} className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}>
                  Add chapter
                </button>
              </form>
            </BottomSheet>
          )}
          {subject.chapters.length === 0 && <p className="text-body text-on-surface-variant">No chapters yet. Add your first one.</p>}
          <div className={rows}>
            {subject.chapters.map((chapter) =>
              editing === chapter.number ? (
                <EditForm
                  key={chapter.number}
                  value={chapter.name}
                  label="Chapter name"
                  deleteQuestion={`Delete "${chapter.name}"?`}
                  onSave={(text) => update((s) => renameChapter(s, subject.id, chapter.number, text))}
                  onDelete={() => update((s) => removeChapter(s, subject.id, chapter.number))}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <div key={chapter.number} className="flex items-center gap-gutter-md">
                  <button
                    type="button"
                    aria-pressed={chapter.done}
                    onClick={() => update((s) => toggleChapter(s, subject.id, chapter.number))}
                    className="flex-1 min-w-0 py-gutter-md flex items-center justify-between gap-gutter-md text-left"
                  >
                    <span className="flex flex-col min-w-0">
                      <span className={`text-title break-words ${chapter.done ? 'text-on-surface-variant' : ''}`}>{label(chapter)}</span>
                      <span className={`font-mono text-small ${chapter.done ? 'text-success' : 'text-on-surface-variant'}`}>
                        {chapter.done ? 'COMPLETED' : 'TAP TO MARK COMPLETE'}
                      </span>
                    </span>
                    {chapter.done ? <Icon name="circleDone" className="text-success" /> : chapter.number === next?.number && <Tag>Next</Tag>}
                  </button>
                  <button type="button" aria-label={`Focus timer for ${chapter.name}`} onClick={() => setFocusOn(`${subject.name} · ${label(chapter)}`)} className="shrink-0 py-gutter-sm text-primary">
                    <Icon name="clock" size={18} />
                  </button>
                  <button type="button" aria-label={`Edit ${chapter.name}`} onClick={() => setEditing(chapter.number)} className="shrink-0 py-gutter-sm text-small text-primary">
                    Edit
                  </button>
                </div>
              ),
            )}
          </div>
        </section>
      </Main>
    </>
  );
}
