import { useState, type FormEvent } from 'react';
import { Icon } from '../../components/Icon';
import { CancelButton, card, field, primaryButton } from '../../components/ui';
import type { Course } from '../../store/types';

/** Adds a course, or edits one. Each part gets its own box. */
export function CourseForm({ course, onSave, onCancel, plain = false }: {
  course?: Course;
  onSave: (name: string, parts: string[], exam: string) => void;
  onCancel: () => void;
  /** Inside a drawer: no card around it, and the drawer's × replaces Cancel. */
  plain?: boolean;
}) {
  const [name, setName] = useState(course?.name ?? '');
  const [parts, setParts] = useState(course?.sections.length ? course.sections : ['']);
  const [exam, setExam] = useState(course?.exam ?? '');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) onSave(name, parts, exam);
  };

  return (
    <form onSubmit={submit} className={plain ? 'flex flex-col gap-gutter-sm' : `${card} p-gutter-md flex flex-col gap-gutter-sm`}>
      <input autoFocus data-autofocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Course name, e.g. CA Final" aria-label="Course name" className={field} />
      {parts.map((part, index) => (
        <div key={index} className="flex items-center gap-gutter-xs">
          <input
            value={part}
            onChange={(e) => setParts(parts.map((p, i) => (i === index ? e.target.value : p)))}
            placeholder={`Part ${index + 1} name (optional), e.g. Group ${index + 1}`}
            aria-label={`Part ${index + 1} name`}
            className={field}
          />
          {parts.length > 1 && (
            <button
              type="button"
              aria-label={`Remove part ${index + 1}`}
              onClick={() => setParts(parts.filter((_, i) => i !== index))}
              className="shrink-0 p-gutter-sm rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
      ))}
      <button type="button" onClick={() => setParts([...parts, ''])} className="self-start inline-flex items-center gap-gutter-xs py-gutter-xs text-small text-primary">
        <Icon name="add" size={14} />
        Add another part
      </button>
      <input value={exam} onChange={(e) => setExam(e.target.value)} placeholder="Exam month (optional), e.g. May 2027" aria-label="Exam month" className={field} />
      <div className={`flex gap-gutter-sm ${plain ? 'pt-gutter-sm' : ''}`}>
        {!plain && <CancelButton onClick={onCancel} />}
        <button type="submit" className={`${primaryButton} flex-1 ${plain ? 'py-gutter-md' : 'py-gutter-sm'}`}>
          Save course
        </button>
      </div>
    </form>
  );
}
