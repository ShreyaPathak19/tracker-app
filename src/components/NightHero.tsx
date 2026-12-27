import type { ReactNode } from 'react';

/** The "after hours" banner at the top of Home and Study: a violet night scene in light mode, a flat GitHub-style panel in dark. */
export function NightHero({ art, children }: { art: ReactNode; children: ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-b-[28px] bg-linear-to-b from-[#1e1338] via-[#160f2b] to-[#0f1220] dark:from-surface-container-low dark:via-surface-container-low dark:to-surface text-white px-page pt-gutter-lg pb-20 flex flex-col gap-gutter-lg border-b border-white/5 dark:border-outline-variant">
      {/* Soft moonlight glow, top right. */}
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-violet-500/20 blur-3xl dark:hidden" />
      {art}
      {children}
    </section>
  );
}
