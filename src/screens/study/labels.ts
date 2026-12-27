/** A book of a different colour for each subject. */
export const BOOKS = ['📘', '📗', '📕', '📙'];

/** "2 months to Feb 2027", "Exam this month", or the text as typed when it can't be read. */
export function examLabel(exam: string, months: number | null): string {
  if (months === null || months < 0) return /exam/i.test(exam) ? exam : `${exam} exam`;
  if (months === 0) return 'Exam this month';
  return `${months} ${months === 1 ? 'month' : 'months'} to ${exam}`;
}

/** How one course is coloured. Full class names so Tailwind keeps them. */
export interface CourseLook {
  /** White card with a soft pastel wash; a faint tint on GitHub-dark cards in dark mode. */
  card: string;
  tile: string;
  chip: string;
  ring: string;
}

/**
 * One soft colour per course, in the order courses were added. All from the same
 * purple-blue family so any two side by side look like a set.
 */
const COURSE_LOOKS: CourseLook[] = [
  {
    card: 'from-violet-100 via-white to-white border-violet-200 dark:from-violet-500/15 dark:border-violet-500/30',
    tile: 'bg-violet-100 dark:bg-violet-500/20',
    chip: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
    ring: '#8b5cf6',
  },
  {
    card: 'from-sky-100 via-white to-white border-sky-200 dark:from-sky-500/15 dark:border-sky-500/30',
    tile: 'bg-sky-100 dark:bg-sky-500/20',
    chip: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    ring: '#0ea5e9',
  },
  {
    card: 'from-fuchsia-100 via-white to-white border-fuchsia-200 dark:from-fuchsia-500/15 dark:border-fuchsia-500/30',
    tile: 'bg-fuchsia-100 dark:bg-fuchsia-500/20',
    chip: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300',
    ring: '#d946ef',
  },
  {
    card: 'from-indigo-100 via-white to-white border-indigo-200 dark:from-indigo-500/15 dark:border-indigo-500/30',
    tile: 'bg-indigo-100 dark:bg-indigo-500/20',
    chip: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    ring: '#6366f1',
  },
  {
    card: 'from-pink-100 via-white to-white border-pink-200 dark:from-pink-500/15 dark:border-pink-500/30',
    tile: 'bg-pink-100 dark:bg-pink-500/20',
    chip: 'bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300',
    ring: '#ec4899',
  },
];

/** Shared shape of a course card; add the look's `card` classes to it. */
export const courseCard =
  'relative overflow-hidden rounded-[20px] border bg-linear-to-br dark:via-surface-container-low dark:to-surface-container-low shadow-sm shadow-black/5';

export const courseLook = (index: number): CourseLook => COURSE_LOOKS[Math.max(0, index) % COURSE_LOOKS.length];
