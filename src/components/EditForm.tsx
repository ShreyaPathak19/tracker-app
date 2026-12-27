import { useState, type FormEvent } from 'react';
import { ConfirmModal } from './ConfirmModal';
import { CancelButton, field, primaryButton } from './ui';

/** Rename or delete one thing (task, chapter, subject, note). */
export function EditForm({
  value,
  label,
  deleteQuestion,
  onSave,
  onDelete,
  onCancel,
}: {
  value: string;
  label: string;
  deleteQuestion: string;
  onSave: (text: string) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(value);
  const [asking, setAsking] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSave(text);
    onCancel();
  };

  return (
    <form onSubmit={submit} className="w-full flex flex-col gap-gutter-sm py-gutter-sm">
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label={label} className={field} />
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="mr-auto py-gutter-xs text-small text-on-surface-variant underline hover:text-primary"
        >
          Delete
        </button>
        <CancelButton onClick={onCancel} />
        <button type="submit" className={`${primaryButton} px-gutter-lg py-gutter-sm`}>
          Save
        </button>
      </div>
      {asking && (
        <ConfirmModal
          question={deleteQuestion}
          confirmLabel="Delete"
          onConfirm={() => {
            onDelete();
            onCancel();
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </form>
  );
}
