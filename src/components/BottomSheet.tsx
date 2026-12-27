import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/**
 * A drawer that slides up from the bottom. Closes with the × button, Escape,
 * or a tap on the dimmed area above it. Render it only while it should be open.
 * Mark the field that should get the cursor with `data-autofocus` (React's autoFocus is lost when the dialog opens).
 */
export function BottomSheet({ title, emoji, onClose, tall, children }: {
  title: string;
  emoji?: string;
  onClose: () => void;
  /** Opens at least 60% of the screen high, for sheets with little in them. */
  tall?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // showModal focuses the first button (the ×); a field marked data-autofocus should get the cursor instead.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // The panel fills the dialog, so a click that lands on the dialog itself is on the backdrop.
      onClick={(event) => event.target === ref.current && ref.current.close()}
      aria-labelledby={titleId}
      className="mt-auto mb-0 mx-auto w-full max-w-[430px] max-h-[88dvh] p-0 rounded-t-[28px] border-t border-x border-outline-variant bg-surface-container-low text-on-surface backdrop:bg-black/60 motion-safe:animate-[sheet-up_280ms_cubic-bezier(0.2,0.9,0.3,1)]"
    >
      <div className={`px-page pt-gutter-sm pb-[calc(24px+env(safe-area-inset-bottom))] flex flex-col gap-gutter-lg ${tall ? 'min-h-[60dvh]' : ''}`}>
        <span aria-hidden className="self-center w-10 h-1.5 rounded-full bg-surface-container-highest" />
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 id={titleId} className="font-display text-headline flex items-center gap-gutter-sm">
            {emoji && <span aria-hidden>{emoji}</span>}
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => ref.current?.close()}
            className="shrink-0 size-9 rounded-full flex items-center justify-center bg-surface-container-high text-on-surface-variant hover:text-on-surface"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
