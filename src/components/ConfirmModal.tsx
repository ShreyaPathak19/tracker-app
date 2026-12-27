import { useEffect, useId, useRef } from 'react';
import { primaryButton, quietButton } from './ui';

/** "Are you sure?" in the app's own style. Render it only while the question is open. */
export function ConfirmModal({ question, confirmLabel, onConfirm, onClose }: {
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const questionId = useId();

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      // Kept to itself, so a sheet underneath doesn't close too.
      onClose={(event) => {
        event.stopPropagation();
        onClose();
      }}
      // The card fills the dialog, so a click on the dialog itself is on the backdrop.
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === ref.current) ref.current.close();
      }}
      aria-labelledby={questionId}
      className="m-auto w-[min(320px,calc(100%-32px))] p-0 rounded-[24px] border border-outline-variant bg-surface-container-low text-on-surface backdrop:bg-black/70 motion-safe:animate-[modal-in_220ms_ease-out]"
    >
      <div className="p-gutter-xl flex flex-col gap-gutter-lg">
        <p id={questionId} className="text-title text-center break-words">{question}</p>
        <div className="grid grid-cols-2 gap-gutter-sm">
          {/* Cancel has the cursor, so a stray Enter changes nothing. */}
          <button type="button" autoFocus onClick={() => ref.current?.close()} className={`${quietButton} py-gutter-sm`}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`${primaryButton} py-gutter-sm`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
