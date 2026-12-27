import { useState } from 'react';
import { Link } from 'react-router';
import { BottomSheet } from '../../components/BottomSheet';
import { Icon } from '../../components/Icon';
import { BrandHeader, Main } from '../../components/Layout';
import { DoneButton, Gauge, card, primaryButton } from '../../components/ui';
import { monthsUntil } from '../../lib/dates';
import { addCourse, toggleStudy } from '../../store/actions';
import { percent, studied, studyStreak, subjectProgress } from '../../store/selectors';
import { update, useAppState } from '../../store/store';
import { CourseForm } from './CourseForm';
import { courseCard, courseLook, examLabel } from './labels';

/** Study home: the list of courses. Tapping one opens its subjects. */
export function StudyOverview() {
  const state = useAppState();
  const [addingCourse, setAddingCourse] = useState(false);
  const studiedToday = studied(state);
  const streak = studyStreak(state);

  const saveNewCourse = (courseName: string, parts: string[], exam: string) => {
    update((s) => addCourse(s, courseName, parts, exam));
    setAddingCourse(false);
  };

  return (
    <>
      <BrandHeader />
      <Main className="!gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <h1 className="font-display text-headline uppercase">My courses</h1>
          <button type="button" onClick={() => setAddingCourse(true)} className={`${primaryButton} shrink-0 px-gutter-md py-gutter-xs`}>
            <Icon name="add" size={16} />
            Add course
          </button>
        </div>

        {/* The only place a study day gets ticked. */}
        <div className={`${card} px-gutter-md py-gutter-sm flex items-center gap-gutter-sm`}>
          <span aria-hidden className={`text-2xl leading-none ${streak > 0 ? 'motion-safe:animate-[flicker_1.6s_ease-in-out_infinite]' : 'grayscale opacity-60'}`}>🔥</span>
          <p className="flex-1 min-w-0 text-small">
            <span className="font-semibold">{streak > 0 ? `${streak}-day streak` : 'No streak yet'}</span>
            <span className="text-on-surface-variant"> · {studiedToday ? 'today counted' : 'studied today?'}</span>
          </p>
          <DoneButton done={studiedToday} what="Study" onToggle={() => update((s) => toggleStudy(s))} label="Tick" className="shrink-0 px-gutter-md py-gutter-xs" />
        </div>

        <div className="flex flex-col gap-gutter-md">
          {state.courses.length === 0 && (
            <button
              type="button"
              onClick={() => setAddingCourse(true)}
              className="rounded-lg border border-dashed border-outline-variant p-gutter-xl flex flex-col items-center gap-gutter-xs text-on-surface-variant hover:border-primary"
            >
              <span aria-hidden className="text-4xl leading-none">🎓</span>
              <span className="text-title text-on-surface">No courses yet</span>
              <span className="text-small">Tap to add your first one.</span>
            </button>
          )}

          {state.courses.map((course, index) => {
            const look = courseLook(index);
            const subjects = state.subjects.filter((subject) => subject.courseId === course.id);
            const totals = subjects.map(subjectProgress).reduce((sum, p) => ({ done: sum.done + p.done, total: sum.total + p.total }), { done: 0, total: 0 });
            const done = percent(totals.done, totals.total);
            const detail = [
              `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`,
              totals.total > 0 && `${totals.done}/${totals.total} chapters`,
            ].filter(Boolean).join(' · ');
            return (
              <Link
                key={course.id}
                to={`/study/course/${course.id}`}
                className={`${courseCard} ${look.card} p-gutter-lg flex flex-col gap-gutter-lg active:scale-[0.98] transition-transform`}
              >
                <div className="flex items-center gap-gutter-md">
                  <span aria-hidden className={`size-12 shrink-0 rounded-md flex items-center justify-center text-2xl leading-none ${look.tile}`}>🎓</span>
                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <h2 className="font-display text-headline leading-none uppercase tracking-wide break-words">{course.name}</h2>
                    <p className="text-small text-on-surface-variant">{detail}</p>
                  </div>
                  <Gauge value={done} size={62} stroke={9} color={look.ring}>
                    <span className="font-mono text-tag font-semibold">{done}%</span>
                  </Gauge>
                </div>

                {(course.sections.length > 0 || course.exam) && (
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    {course.sections.map((section) => (
                      <span key={section} className="px-gutter-sm py-0.5 rounded-full border border-outline-variant bg-surface-container-lowest/60 text-small text-on-surface-variant">
                        {section}
                      </span>
                    ))}
                    {course.exam && (
                      <span className={`ml-auto inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full text-small font-semibold ${look.chip}`}>
                        <span aria-hidden>⏳</span>
                        {examLabel(course.exam, monthsUntil(course.exam))}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>

        {addingCourse && (
          <BottomSheet title="New course" emoji="🎓" onClose={() => setAddingCourse(false)}>
            <CourseForm plain onSave={saveNewCourse} onCancel={() => setAddingCourse(false)} />
          </BottomSheet>
        )}
      </Main>
    </>
  );
}
