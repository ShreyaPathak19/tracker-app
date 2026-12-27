/* Small pieces used on more than one screen. */
import { useState, type ReactNode } from 'react';
import { ConfirmModal } from './ConfirmModal';
import { DoneCheck, type Activity } from './DoneCheck';
import { Icon } from './Icon';
import { PARTNER } from '../store/config';

export const primaryButton =
  'inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary-strong text-on-primary text-label transition-colors duration-100 hover:bg-secondary';

export const quietButton =
  'inline-flex items-center justify-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline text-on-surface text-label transition-colors duration-100 hover:border-primary';

/** Closes an add or edit form without saving. */
export function CancelButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} className={`${quietButton} px-gutter-md py-gutter-sm shrink-0 ${className}`}>
      Cancel
    </button>
  );
}

export const field =
  'w-full min-w-0 rounded-md bg-surface-container-low border border-outline text-on-surface placeholder:text-on-surface-variant px-gutter-md py-gutter-sm focus:border-primary focus:outline-none';

export const card = 'bg-surface-container-low border border-outline-variant rounded-lg';

/** Dark mode follows GitHub: coloured washes become a flat card with a neutral border; colour stays in the accents. */
export const flatInDark = 'dark:bg-none dark:bg-surface-container-low dark:border-outline-variant';

export const rows = 'divide-y divide-outline-variant border-y border-outline-variant';

export function Tag({ children, className = 'text-on-surface-variant' }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono text-tag uppercase ${className}`}>{children}</span>;
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md">
      <h2 className="font-mono text-tag uppercase text-on-surface-variant">{children}</h2>
      {aside}
    </div>
  );
}

export function PageIntro({ title, text }: { title: string; text: string }) {
  return (
    <section className="flex flex-col gap-gutter-xs">
      <h1 className="font-display text-hero uppercase">{title}</h1>
      <p className="text-body text-on-surface-variant">{text}</p>
    </section>
  );
}

export function Bar({ value, className = 'h-1.5', fill = 'bg-primary' }: { value: number; className?: string; fill?: string }) {
  return (
    <div className={`w-full rounded-full bg-surface-container-highest overflow-hidden ${className}`}>
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Segments({ count, filled, className = 'h-2' }: { count: number; filled: number; className?: string }) {
  return (
    <div className="grid gap-gutter-xs" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`rounded-sm ${className} ${i < filled ? 'bg-primary' : 'bg-surface-container-highest'}`} />
      ))}
    </div>
  );
}

/** Tachometer arc: 70% of a circle with the gap at the bottom. */
export function Gauge({ value, size, stroke, children, color = 'var(--primary)', track = 'var(--surface-container-high)' }: {
  value: number;
  size: number;
  stroke: number;
  children: ReactNode;
  color?: string;
  track?: string;
}) {
  const radius = 50 - stroke / 2 - 4;
  const around = 2 * Math.PI * radius;
  const sweep = around * 0.7;
  const arc = (length: number, color: string) => (
    <circle
      cx="50"
      cy="50"
      r={radius}
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeDasharray={`${length} ${around}`}
    />
  );
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full rotate-[144deg]">
        {arc(sweep, track)}
        {value > 0 && arc((sweep * Math.min(100, value)) / 100, color)}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** Stands in for a profile photo until real ones are added. */
export function Initial({ name, size, love = false }: { name: string; size: number; love?: boolean }) {
  return (
    <span
      role="img"
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 font-display font-bold ${
        love ? 'border-love bg-love-container text-on-love-container' : 'border-primary bg-primary-container text-on-primary-container'
      }`}
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      {name[0]}
    </span>
  );
}

export function CheckRow({
  done,
  label,
  onToggle,
  shape = 'box',
  tag,
  className = 'py-gutter-md',
}: {
  done: boolean;
  label: string;
  onToggle: () => void;
  shape?: 'box' | 'circle';
  tag?: ReactNode;
  className?: string;
}) {
  const icon = shape === 'box' ? (done ? 'boxDone' : 'box') : done ? 'circleDone' : 'circle';
  return (
    <button type="button" aria-pressed={done} onClick={onToggle} className={`w-full flex items-center gap-gutter-md text-left ${className}`}>
      <Icon name={icon} className={done ? 'text-success' : 'text-on-surface-variant'} />
      <span className={`flex-1 text-body ${done ? 'text-on-surface-variant line-through' : 'text-on-surface'}`}>{label}</span>
      {tag}
    </button>
  );
}

/** Tick for "I did it today"; tap again to undo. */
export function DoneButton({ done, what, onToggle, className = 'px-gutter-lg py-gutter-sm shrink-0', label = 'Mark done' }: {
  done: boolean;
  what: Activity;
  onToggle: () => void;
  className?: string;
  label?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [undoing, setUndoing] = useState(false);

  return (
    <>
    <button
      type="button"
      aria-pressed={done}
      aria-label={`${what} done today`}
      // Both directions ask first, so a stray tap changes nothing.
      onClick={() => (done ? setUndoing(true) : setAsking(true))}
      className={`${done ? 'inline-flex items-center justify-center gap-gutter-xs rounded-full border border-success text-success text-label' : primaryButton} ${className}`}
    >
      <Icon name={done ? 'circleDone' : 'circle'} />
      {done ? 'Done' : label}
    </button>
    {asking && <DoneCheck what={what} onYes={onToggle} onClose={() => setAsking(false)} />}
    {undoing && (
      <ConfirmModal
        question={`Undo today's tick? ${PARTNER} will see that you took it back.`}
        confirmLabel="Undo"
        onConfirm={onToggle}
        onClose={() => setUndoing(false)}
      />
    )}
    </>
  );
}

/** Settings row with the design's round tick. */
export function ToggleRow({ label, on, onToggle, love = false, disabled = false }: { label: string; on: boolean; onToggle: () => void; love?: boolean; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={onToggle} className="w-full py-gutter-md flex items-center justify-between gap-gutter-md text-left disabled:opacity-50">
      <span className="text-body">{label}</span>
      <Icon name={on ? 'circleDone' : 'circle'} className={on ? (love ? 'text-love' : 'text-primary') : 'text-on-surface-variant'} />
    </button>
  );
}
