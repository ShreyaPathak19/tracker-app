import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { BottomSheet } from '../../components/BottomSheet';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Icon } from '../../components/Icon';
import { BackHeader, Main } from '../../components/Layout';
import { Bar, Gauge, Tag, card, field, primaryButton } from '../../components/ui';
import { monthsUntil } from '../../lib/dates';
import { addSubject, editCourse, removeCourse, selectCourse } from '../../store/actions';
import { activeChapter, percent, subjectProgress } from '../../store/selectors';
import { update, useAppState } from '../../store/store';
import { CourseForm } from './CourseForm';
import { BOOKS, courseCard, courseLook, examLabel } from './labels';

/** One course: its parts and subjects. */
export function CourseDetails() {
  const { courseId } = useParams();
  const state = useAppState();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [editingCourse, setEditingCourse] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [subjectPart, setSubjectPart] = useState(1);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const course = state.courses.find((c) => c.id === courseId);

  // The open course is the one Home points at and new subjects go into.
  useEffect(() => {
    if (courseId && state.courses.some((c) => c.id === courseId)) update((s) => (s.activeCourse === courseId ? s : selectCourse(s, courseId)));
  }, [courseId, state.courses]);

  if (!course) return <Navigate to="/study" replace />;

  const courseSubjects = state.subjects.filter((subject) => subject.courseId === course.id);
  const totals = courseSubjects.map(subjectProgress).reduce((sum, p) => ({ done: sum.done + p.done, total: sum.total + p.total }), { done: 0, total: 0 });
  const overall = percent(totals.done, totals.total);
  const look = courseLook(state.courses.findIndex((c) => c.id === course.id));
  const asked = Number(params.get('part')) || 1;
  const part = course.sections[asked - 1] ? asked : 1;
  const subjects = state.subjects.filter((subject) => subject.courseId === course.id && (!course.sections.length || subject.part === part));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const target = course.sections.length ? subjectPart : 1;
    update((s) => addSubject(selectCourse(s, course.id), name, target));
    // Show the part it went into.
    setParams(target > 1 ? { part: String(target) } : {}, { replace: true });
    setName('');
    setAdding(false);
  };

  const saveCourse = (courseName: string, parts: string[], exam: string) => {
    update((s) => editCourse(s, course.id, courseName, parts, exam));
    setParams({}, { replace: true });
    setEditingCourse(false);
  };

  const remove = () => {
    navigate('/study', { replace: true });
    update((s) => removeCourse(s, course.id));
  };

  return (
    <>
      <BackHeader to="/study" label="Courses" />
      <Main>
        <section className={`${courseCard} ${look.card} p-gutter-lg flex items-center gap-gutter-md`}>
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
            <span aria-hidden className={`size-12 rounded-md flex items-center justify-center text-2xl leading-none ${look.tile}`}>🎓</span>
            <h1 className="font-display text-display leading-none uppercase break-words">{course.name}</h1>
            <p className="text-small text-on-surface-variant">
              {courseSubjects.length} {courseSubjects.length === 1 ? 'subject' : 'subjects'}
              {totals.total > 0 && ` · ${totals.done}/${totals.total} chapters done`}
            </p>
            {course.exam && (
              <span className={`self-start inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full text-small font-semibold ${look.chip}`}>
                <span aria-hidden>⏳</span>
                {examLabel(course.exam, monthsUntil(course.exam))}
              </span>
            )}
          </div>
          <Gauge value={overall} size={92} stroke={9} color={look.ring}>
            <span className="font-display text-headline leading-none">{overall}%</span>
            <span className="font-mono text-tag text-on-surface-variant">DONE</span>
          </Gauge>
        </section>

        <section className="flex flex-col gap-gutter-lg">
          {course.sections.length > 0 && (
            <div role="tablist" aria-label={`${course.name} parts`} className="grid grid-flow-col auto-cols-fr gap-gutter-xs p-gutter-xs bg-surface-container-low border border-outline-variant rounded-md">
              {course.sections.map((section, index) => (
                <button
                  key={section}
                  type="button"
                  role="tab"
                  aria-selected={part === index + 1}
                  onClick={() => setParams(index ? { part: String(index + 1) } : {}, { replace: true })}
                  className={`py-gutter-sm rounded-sm text-label ${part === index + 1 ? 'bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {section}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <Tag>My subjects</Tag>
            <button type="button" onClick={() => {
              setSubjectPart(part);
              setAdding(true);
            }} className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border border-primary text-primary text-small hover:bg-primary-container">
              <Icon name="add" size={14} />
              Add Subject
            </button>
          </div>
          {adding && (
            <BottomSheet
              title="New subject"
              emoji="📚"
              tall
              onClose={() => {
                setName('');
                setAdding(false);
              }}
            >
              <form onSubmit={submit} className="flex flex-col gap-gutter-md">
                {course.sections.length > 0 && (
                  <div role="group" aria-label="Which part?" className="flex flex-col gap-gutter-sm">
                    <span className="font-mono text-tag uppercase text-on-surface-variant">Add to</span>
                    <div className="grid grid-flow-col auto-cols-fr gap-gutter-sm">
                      {course.sections.map((section, index) => (
                        <button
                          key={section}
                          type="button"
                          aria-pressed={subjectPart === index + 1}
                          onClick={() => setSubjectPart(index + 1)}
                          className={`py-gutter-sm rounded-md border text-label ${subjectPart === index + 1 ? 'border-primary bg-primary-container text-primary' : 'border-outline-variant text-on-surface-variant'}`}
                        >
                          {section}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <input data-autofocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject name, e.g. Cost Management" aria-label="Subject name" className={field} />
                <button type="submit" disabled={!name.trim()} className={`${primaryButton} w-full py-gutter-md disabled:opacity-50`}>
                  Add subject
                </button>
              </form>
            </BottomSheet>
          )}

          <div className="flex flex-col gap-gutter-md">
            {subjects.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubjectPart(part);
                  setAdding(true);
                }}
                className="rounded-lg border border-dashed border-outline-variant p-gutter-lg flex items-center gap-gutter-md text-left hover:border-primary"
              >
                <span aria-hidden className="text-3xl leading-none">📚</span>
                <span className="flex flex-col">
                  <span className="text-title">No subjects here yet</span>
                  <span className="text-small text-on-surface-variant">Tap to add your first one.</span>
                </span>
              </button>
            )}
            {subjects.map((subject, index) => {
              const progress = subjectProgress(subject);
              const next = activeChapter(subject);
              const finished = progress.total > 0 && progress.pending === 0;
              return (
                <Link
                  key={subject.id}
                  to={`/study/${subject.id}`}
                  className={`${card} p-gutter-md flex flex-col gap-gutter-sm active:scale-[0.98] transition-transform`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span aria-hidden className="size-11 shrink-0 rounded-md bg-surface-container-high flex items-center justify-center text-2xl leading-none">
                      {finished ? '🏆' : BOOKS[index % BOOKS.length]}
                    </span>
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <h2 className="text-title break-words">{subject.name}</h2>
                      <p className="text-small text-on-surface-variant truncate">
                        {finished
                          ? 'All chapters done 🎉'
                          : next
                            ? `Next: Ch ${String(next.number).padStart(2, '0')} · ${next.name}`
                            : 'No chapters yet. Tap to add.'}
                      </p>
                    </div>
                    <span className={`shrink-0 font-display text-headline ${progress.percent > 0 ? 'text-primary' : 'text-on-surface-variant'}`}>{progress.percent}%</span>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <Bar value={progress.percent} />
                    <span className="shrink-0 font-mono text-tag text-on-surface-variant">{progress.done}/{progress.total}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="self-center flex gap-gutter-lg">
            <button type="button" aria-expanded={editingCourse} onClick={() => setEditingCourse(!editingCourse)} className="py-gutter-xs text-small text-on-surface-variant underline hover:text-on-surface">
              Edit {course.name}
            </button>
            {state.courses.length > 1 && (
              <button type="button" onClick={() => setRemoving(true)} className="py-gutter-xs text-small text-on-surface-variant underline hover:text-on-surface">
                Remove {course.name}
              </button>
            )}
          </div>
          {removing && (
            <ConfirmModal
              question={`Remove ${course.name} and all its subjects? This can't be undone.`}
              confirmLabel="Remove"
              onConfirm={remove}
              onClose={() => setRemoving(false)}
            />
          )}
          {editingCourse && <CourseForm key={course.id} course={course} onSave={saveCourse} onCancel={() => setEditingCourse(false)} />}
        </section>
      </Main>
    </>
  );
}
