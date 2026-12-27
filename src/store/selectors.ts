/* Every number shown on screen is worked out here, so two screens can't disagree. */
import { addDays, dayKey, fromKey, weekOf } from '../lib/dates';
import { DEFAULT_GOALS, WORKOUTS_PER_LEVEL } from './config';
import type { AppState, Note, Subject } from './types';

export const percent = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

export const studied = (state: AppState, day = dayKey()) => state.studyDays.includes(day);

export function studyStreak(state: AppState, today = dayKey()): number {
  const met = (day: string) => studied(state, day);
  // Today not being finished yet must not break the streak.
  let day = met(today) ? today : addDays(today, -1);
  let count = 0;
  while (met(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** Longest run of study days ever. */
export function bestStudyStreak(state: AppState): number {
  const days = new Set(state.studyDays);
  let best = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue; // Only count from the start of each run.
    let length = 1;
    while (days.has(addDays(day, length))) length += 1;
    best = Math.max(best, length);
  }
  return best;
}

const sum = (log: Record<string, number>, days: string[]) => days.reduce((total, day) => total + (log[day] ?? 0), 0);

export function weekSummary(state: AppState, today = dayKey()) {
  const days = weekOf(today);
  const lastWeek = weekOf(addDays(today, -7));
  const tasks = days.reduce(
    (acc, day) => {
      const count = day === today ? todayTaskCount(state, today) : state.taskHistory[day];
      return count ? { done: acc.done + count.done, total: acc.total + count.total } : acc;
    },
    { done: 0, total: 0 },
  );

  return {
    days,
    studyDays: days.filter((day) => studied(state, day)).length,
    lastStudyDays: lastWeek.filter((day) => studied(state, day)).length,
    chapters: sum(state.chapterLog, days),
    lastChapters: sum(state.chapterLog, lastWeek),
    workouts: days.filter((day) => state.workoutDays.includes(day)).length,
    workoutTarget: gymWeekdays(state, today).length,
    taskPercent: percent(tasks.done, tasks.total),
  };
}

export function todayTasks(state: AppState, today = dayKey()) {
  return state.tasks.filter((task) => task.doneOn === null || task.doneOn === today);
}

export function todayTaskCount(state: AppState, today = dayKey()) {
  const tasks = todayTasks(state, today);
  return { done: tasks.filter((task) => task.doneOn).length, total: tasks.length };
}

export const goals = (state: AppState) => state.goals ?? DEFAULT_GOALS;

/** The plan for the week that holds `day`: its own if it has one, else the repeating one. */
export const planForWeek = (state: AppState, day = dayKey()): Record<number, string> =>
  state.gymWeeks?.[weekOf(day)[0]] ?? state.gymPlan ?? {};

export const gymWeekdays = (state: AppState, day = dayKey()): number[] => Object.keys(planForWeek(state, day)).map(Number);

export const isGymDay = (state: AppState, day: string) => gymWeekdays(state, day).includes(fromKey(day).getDay());

/** What he planned for that day, e.g. "Leg Day". */
export const workoutName = (state: AppState, day: string) => planForWeek(state, day)[fromKey(day).getDay()];

export const workedOut = (state: AppState, day = dayKey()) => state.workoutDays.includes(day);

/** The ring on Home: study, tasks and (on gym days) the workout, weighted equally. */
export function dailyPercent(state: AppState, today = dayKey()): number {
  const parts = [studied(state, today) ? 1 : 0];
  const tasks = todayTaskCount(state, today);
  if (tasks.total) parts.push(tasks.done / tasks.total);
  if (isGymDay(state, today) || workedOut(state, today)) parts.push(workedOut(state, today) ? 1 : 0);
  return Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

export const level = (total: number) => Math.floor(total / WORKOUTS_PER_LEVEL) + 1;

export const nextLevelAt = (total: number) => level(total) * WORKOUTS_PER_LEVEL;

export function subjectProgress(subject: Subject) {
  const done = subject.chapters.filter((chapter) => chapter.done).length;
  const total = subject.chapters.length;
  return { done, total, pending: total - done, percent: percent(done, total) };
}

export const activeCourse = (state: AppState) =>
  state.courses.find((course) => course.id === state.activeCourse) ?? state.courses[0];

export const courseSubjects = (state: AppState) =>
  state.subjects.filter((subject) => subject.courseId === activeCourse(state).id);

/** e.g. "CMA Part 1", or just the course name when it isn't split. */
export function courseLabel(state: AppState, subject?: Subject): string {
  const course = state.courses.find((c) => c.id === subject?.courseId) ?? activeCourse(state);
  return [course.name, subject && course.sections[subject.part - 1]].filter(Boolean).join(' ');
}

/** The subject Home and Study point at: the first unfinished one in the chosen course. */
export function currentSubject(state: AppState): Subject | undefined {
  const subjects = courseSubjects(state);
  return subjects.find((s) => s.id === 'cost') ?? subjects.find((s) => subjectProgress(s).pending > 0) ?? subjects[0];
}

export const activeChapter = (subject: Subject) => subject.chapters.find((chapter) => !chapter.done);

export const totalChaptersDone = (state: AppState) =>
  state.subjects.reduce((count, subject) => count + subjectProgress(subject).done, 0);

/** The newest note that has reached Pratik. */
export function latestNote(state: AppState): Note | undefined {
  return state.notes
    .filter((note) => note.deliveredAt !== null)
    .sort((a, b) => (b.deliveredAt ?? 0) - (a.deliveredAt ?? 0))[0];
}

export const isTimed = (note: Note) => ['once', 'daily', 'gymDays'].includes(note.delivery);

export const isTrigger = (note: Note) => ['workout', 'study', 'streak'].includes(note.delivery);

export const timedNotes = (state: AppState) =>
  state.notes.filter(isTimed).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));

export type Metric = 'chapters' | 'tasks' | 'gym';

/** How much of one thing got done on one day: chapters finished, tasks ticked, or 1 for a gym session. */
export function dayCount(state: AppState, metric: Metric, day: string, today = dayKey()): number {
  if (metric === 'chapters') return state.chapterLog[day] ?? 0;
  if (metric === 'gym') return state.workoutDays.includes(day) ? 1 : 0;
  return day === today ? todayTaskCount(state, today).done : (state.taskHistory[day]?.done ?? 0);
}

/** The first day anything was recorded, so history knows where to stop. Null on a fresh install. */
export function firstTrackedDay(state: AppState): string | null {
  const days = [...Object.keys(state.chapterLog), ...Object.keys(state.taskHistory), ...state.workoutDays, ...state.studyDays].sort();
  return days[0] ?? null;
}
