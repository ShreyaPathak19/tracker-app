/** Local calendar day as YYYY-MM-DD. Never use toISOString here: it shifts the day in IST. */
export function dayKey(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(key: string, amount: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return dayKey(date);
}

/** Monday to Sunday of the week that holds `key`. */
export function weekOf(key: string): string[] {
  const mondayOffset = (fromKey(key).getDay() + 6) % 7;
  const monday = addDays(key, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Every day of the month that is `offset` months from the one holding `key`. */
export function monthOf(key: string, offset = 0): string[] {
  const date = fromKey(key);
  const first = new Date(date.getFullYear(), date.getMonth() + offset, 1);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return Array.from({ length }, (_, i) => dayKey(new Date(first.getFullYear(), first.getMonth(), i + 1)));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Dec 06" */
export function shortDate(key: string): string {
  const date = fromKey(key);
  return `${MONTHS[date.getMonth()]} ${String(date.getDate()).padStart(2, '0')}`;
}

/** "Sun · Dec 06" */
export function longDate(key: string): string {
  return `${DAYS[fromKey(key).getDay()]} · ${shortDate(key)}`;
}

/** "Dec 1–6" or "Nov 30 – Dec 6" */
export function rangeLabel(start: string, end: string): string {
  const a = fromKey(start);
  const b = fromKey(end);
  if (a.getMonth() === b.getMonth()) {
    const month = MONTHS[a.getMonth()];
    return a.getDate() === b.getDate() ? `${month} ${a.getDate()}` : `${month} ${a.getDate()}–${b.getDate()}`;
  }
  return `${MONTHS[a.getMonth()]} ${a.getDate()} – ${MONTHS[b.getMonth()]} ${b.getDate()}`;
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

/** "6:15 PM" */
export function clockTime(date: Date): string {
  const hour = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * Whole months from today to an exam typed as free text, e.g. "Feb 2027" or "May 2027".
 * Null when the text has no month and year we can read.
 */
export function monthsUntil(exam: string, today: string = dayKey()): number | null {
  const match = exam.toLowerCase().match(/([a-z]{3})[a-z]*\.?\s*'?(\d{4}|\d{2})/);
  if (!match) return null;
  const month = MONTHS.findIndex((name) => name.toLowerCase() === match[1]);
  if (month < 0) return null;
  const year = match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2]);
  const now = fromKey(today);
  return (year - now.getFullYear()) * 12 + (month - now.getMonth());
}

/** "December 2026" */
export function monthLabel(key: string): string {
  const date = fromKey(key);
  return `${date.toLocaleString('en', { month: 'long' })} ${date.getFullYear()}`;
}
