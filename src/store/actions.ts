/* Pure state changes: (state, ...) -> new state. */
import { addDays, dayKey, weekOf } from '../lib/dates';
import { freshState } from './seed';
import { goals, isGymDay, planForWeek, studied, studyStreak, todayTaskCount, workedOut } from './selectors';
import type { AppState, Chapter, Delivery, Goals, Note, Subject, Task } from './types';

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- Tasks ---------- */

export function addTask(state: AppState, title: string): AppState {
  const clean = title.trim();
  if (!clean) return state;
  const task: Task = { id: newId(), title: clean, tag: 'NEW', doneOn: null };
  return { ...state, tasks: [task, ...state.tasks] };
}

export function toggleTask(state: AppState, id: string, today = dayKey()): AppState {
  return {
    ...state,
    tasks: state.tasks.map((task) => (task.id === id ? { ...task, doneOn: task.doneOn ? null : today } : task)),
  };
}

/* ---------- Notes reaching the home screen ---------- */

function deliver(state: AppState, matches: (note: Note) => boolean, at: number): AppState {
  if (!state.notes.some(matches)) return state;
  return { ...state, notes: state.notes.map((note) => (matches(note) ? { ...note, deliveredAt: at } : note)) };
}

const deliveredOn = (note: Note, day: string) =>
  note.deliveredAt !== null && dayKey(new Date(note.deliveredAt)) === day;

/** Delivers a milestone note once a day at most. */
function fire(state: AppState, delivery: Delivery, now: Date): AppState {
  const today = dayKey(now);
  return deliver(state, (note) => note.delivery === delivery && !deliveredOn(note, today), now.getTime());
}

/** Delivers time-based notes that are due. Runs while the app is open. */
export function deliverDueNotes(state: AppState, now = new Date()): AppState {
  const today = dayKey(now);
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return deliver(
    state,
    (note) => {
      if (!note.time || (note.fromDay && today < note.fromDay)) return false;
      if (note.delivery === 'once') return note.deliveredAt === null && (today > (note.fromDay ?? today) || time >= note.time);
      if (note.delivery !== 'daily' && note.delivery !== 'gymDays') return false;
      if (note.delivery === 'gymDays' && !isGymDay(state, today)) return false;
      return time >= note.time && !deliveredOn(note, today);
    },
    now.getTime(),
  );
}

export function addNote(state: AppState, note: Omit<Note, 'id' | 'deliveredAt'>, now = new Date()): AppState {
  const text = note.text.trim();
  if (!text) return state;
  const added: Note = { ...note, text, id: newId(), deliveredAt: note.delivery === 'now' ? now.getTime() : null };
  return { ...state, notes: [added, ...state.notes] };
}

export function removeNote(state: AppState, id: string): AppState {
  return { ...state, notes: state.notes.filter((note) => note.id !== id) };
}

/* ---------- Study ---------- */

export function toggleStudy(state: AppState, now = new Date()): AppState {
  const today = dayKey(now);
  if (studied(state, today)) return { ...state, studyDays: state.studyDays.filter((day) => day !== today), takenBack: (state.takenBack ?? 0) + 1 };
  let next = fire({ ...state, studyDays: [...state.studyDays, today] }, 'study', now);
  if (studyStreak(next, today) >= 21) next = fire(next, 'streak', now);
  return next;
}

function updateChapter(state: AppState, subjectId: string, number: number, change: (c: Chapter) => Chapter): AppState {
  return {
    ...state,
    subjects: state.subjects.map((subject) =>
      subject.id === subjectId
        ? { ...subject, chapters: subject.chapters.map((c) => (c.number === number ? change(c) : c)) }
        : subject,
    ),
  };
}

export function toggleChapter(state: AppState, subjectId: string, number: number, today = dayKey()): AppState {
  const chapter = state.subjects.find((s) => s.id === subjectId)?.chapters.find((c) => c.number === number);
  if (!chapter) return state;
  const next = updateChapter(state, subjectId, number, (c) => ({ ...c, done: !c.done }));
  const count = Math.max(0, (state.chapterLog[today] ?? 0) + (chapter.done ? -1 : 1));
  return { ...next, chapterLog: { ...state.chapterLog, [today]: count } };
}

const courseFields = (name: string, parts: string[], exam: string) => ({
  name: name.trim(),
  sections: [...new Set(parts.map((part) => part.trim()).filter(Boolean))],
  exam: exam.trim() || undefined,
});

/** Adds a course and switches to it. */
export function addCourse(state: AppState, name: string, parts: string[] = [], exam = ''): AppState {
  if (!name.trim()) return state;
  const course = { id: newId(), ...courseFields(name, parts, exam) };
  return { ...state, courses: [...state.courses, course], activeCourse: course.id };
}

/**
 * Edits a course. Subjects follow their part by name, so removing a middle part doesn't
 * shift the later ones; a renamed part keeps its place. Subjects of a removed part move to the first one.
 */
export function editCourse(state: AppState, id: string, name: string, parts: string[], exam: string): AppState {
  if (!name.trim()) return state;
  const fields = courseFields(name, parts, exam);
  const before = state.courses.find((course) => course.id === id)?.sections ?? [];
  const placeOf = (part: number) => {
    const named = fields.sections.indexOf(before[part - 1]);
    if (named >= 0) return named + 1;
    // Same slot under a new name that wasn't one of the old parts: a rename.
    const slot = fields.sections[part - 1];
    return slot !== undefined && !before.includes(slot) ? part : 1;
  };
  return {
    ...state,
    courses: state.courses.map((course) => (course.id === id ? { ...course, ...fields } : course)),
    subjects: state.subjects.map((s) => (s.courseId === id ? { ...s, part: placeOf(s.part) } : s)),
  };
}

export const selectCourse = (state: AppState, id: string): AppState => ({ ...state, activeCourse: id });

/** Removes a course with its subjects. The last course stays. */
export function removeCourse(state: AppState, id: string): AppState {
  if (state.courses.length < 2) return state;
  const courses = state.courses.filter((course) => course.id !== id);
  return {
    ...state,
    courses,
    activeCourse: state.activeCourse === id ? courses[0].id : state.activeCourse,
    subjects: state.subjects.filter((subject) => subject.courseId !== id),
  };
}

export function addSubject(state: AppState, name: string, part = 1): AppState {
  const clean = name.trim();
  if (!clean) return state;
  const subject: Subject = {
    id: newId(),
    courseId: state.activeCourse,
    part,
    name: clean,
    chapters: [],
  };
  return { ...state, subjects: [subject, ...state.subjects] };
}

export function addChapter(state: AppState, subjectId: string, name: string): AppState {
  const clean = name.trim();
  if (!clean) return state;
  return {
    ...state,
    subjects: state.subjects.map((subject) => {
      if (subject.id !== subjectId) return subject;
      const number = Math.max(0, ...subject.chapters.map((c) => c.number)) + 1;
      return { ...subject, chapters: [...subject.chapters, { number, name: clean, done: false }] };
    }),
  };
}

/* ---------- Gym ---------- */

/** Plans a weekday; an empty name or "Rest" clears it. */
export function setDayPlan(state: AppState, weekday: number, name: string, scope: 'every' | 'week' = 'every', day = dayKey(), today = dayKey()): AppState {
  const clean = name.trim();
  const change = (plan: Record<number, string>) => {
    const next = { ...plan };
    if (!clean || clean.toLowerCase() === 'rest') delete next[weekday];
    else next[weekday] = clean;
    return next;
  };
  const week = weekOf(day)[0];
  const thisWeek = weekOf(today)[0];
  // Weeks already gone are dropped.
  const weeks = Object.fromEntries(Object.entries(state.gymWeeks ?? {}).filter(([monday]) => monday >= thisWeek));
  if (scope === 'week') return { ...state, gymWeeks: { ...weeks, [week]: change(planForWeek(state, day)) } };
  // "Every week" starts with the week being edited, so earlier ones keep what they had.
  for (let monday = thisWeek; monday < week; monday = addDays(monday, 7)) weeks[monday] ??= planForWeek(state, monday);
  for (const monday of Object.keys(weeks)) if (monday >= week) weeks[monday] = change(weeks[monday]);
  return { ...state, gymPlan: change(state.gymPlan ?? {}), gymWeeks: weeks };
}

/** Saves goal changes; blank values keep what was there. */
export function saveGoals(state: AppState, changes: Partial<Goals>): AppState {
  const filled = Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
  return { ...state, goals: { ...goals(state), ...filled } };
}

/** Picks which weekdays are gym days, keeping the names already planned. */
export function setGymDays(state: AppState, weekdays: number[]): AppState {
  if (!weekdays.length) return state;
  // Chosen for every week, so one-off weeks no longer apply.
  return { ...state, gymPlan: Object.fromEntries(weekdays.map((day) => [day, state.gymPlan?.[day] ?? 'Workout'])), gymWeeks: {} };
}

/** Counts today's gym session once. */
function markGym(state: AppState, now: Date): AppState {
  const today = dayKey(now);
  if (workedOut(state, today)) return state;
  return fire(
    { ...state, workoutDays: [...state.workoutDays, today], workoutTotal: state.workoutTotal + 1 },
    'workout',
    now,
  );
}

/** The tick for today's gym session; ticking again undoes it. */
export function toggleGym(state: AppState, now = new Date()): AppState {
  const today = dayKey(now);
  if (!workedOut(state, today)) return markGym(state, now);
  return {
    ...state,
    workoutDays: state.workoutDays.filter((day) => day !== today),
    workoutTotal: Math.max(0, state.workoutTotal - 1),
    takenBack: (state.takenBack ?? 0) + 1,
  };
}

export function logWeight(state: AppState, kg: number, today = dayKey()): AppState {
  if (!Number.isFinite(kg) || kg < 20 || kg > 300) return state;
  const others = state.weights.filter((entry) => entry.day !== today);
  return { ...state, weights: [...others, { day: today, kg: Math.round(kg * 10) / 10 }] };
}

/** Remembers a "Not yet" so Your Space can show it. */
export function noteSkip(state: AppState, what: 'Study' | 'Gym', at = Date.now()): AppState {
  return {
    ...state,
    skips: [{ what, at }, ...(state.skips ?? [])].slice(0, 20),
    notYetCount: (state.notYetCount ?? state.skips?.length ?? 0) + 1,
  };
}

/* ---------- Edit and delete ---------- */

const mapSubject = (state: AppState, id: string, change: (s: Subject) => Subject): AppState => ({
  ...state,
  subjects: state.subjects.map((subject) => (subject.id === id ? change(subject) : subject)),
});

export function renameTask(state: AppState, id: string, title: string): AppState {
  const clean = title.trim();
  return clean ? { ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, title: clean } : t)) } : state;
}

export const removeTask = (state: AppState, id: string): AppState => ({ ...state, tasks: state.tasks.filter((t) => t.id !== id) });

export function renameSubject(state: AppState, id: string, name: string): AppState {
  const clean = name.trim();
  return clean ? mapSubject(state, id, (s) => ({ ...s, name: clean })) : state;
}

export const removeSubject = (state: AppState, id: string): AppState => ({ ...state, subjects: state.subjects.filter((s) => s.id !== id) });

export function renameChapter(state: AppState, id: string, number: number, name: string): AppState {
  const clean = name.trim();
  return clean ? updateChapter(state, id, number, (c) => ({ ...c, name: clean })) : state;
}

/** The chapters left behind are renumbered 1, 2, 3… */
export const removeChapter = (state: AppState, id: string, number: number): AppState =>
  mapSubject(state, id, (s) => ({ ...s, chapters: s.chapters.filter((c) => c.number !== number).map((c, i) => ({ ...c, number: i + 1 })) }));

export function editNote(state: AppState, id: string, text: string): AppState {
  const clean = text.trim();
  return clean ? { ...state, notes: state.notes.map((n) => (n.id === id ? { ...n, text: clean } : n)) } : state;
}

/* ---------- Your Space lock, welcome, starting again ---------- */

export const setPin = (state: AppState, spacePin: string): AppState => ({ ...state, spacePin });

/** A forgotten PIN also drops unsent notes, so resetting it can't be used to read them. */
export const forgetPin = (state: AppState): AppState => ({
  ...state,
  spacePin: undefined,
  notes: state.notes.filter((note) => note.deliveredAt !== null),
});

export const dismissWelcome = (state: AppState): AppState => ({ ...state, welcomed: true });

/** Clears his study, gym and task records. Her notes, the PIN and the theme stay. */
export const startAgain = (state: AppState): AppState => ({
  ...freshState(),
  theme: state.theme,
  spacePin: state.spacePin,
  notes: state.notes,
  welcomed: true,
});

/* ---------- Settings ---------- */

export const toggleTheme = (state: AppState): AppState => ({
  ...state,
  theme: state.theme === 'dark' ? 'light' : 'dark',
});

export const toggleAlert = (state: AppState, group: 'profileAlerts' | 'spaceAlerts', name: string): AppState => ({
  ...state,
  [group]: { ...state[group], [name]: !state[group][name] },
});

/* ---------- New day ---------- */

/** Files yesterday's task score and drops tasks finished before today. */
export function rollOver(state: AppState, today = dayKey()): AppState {
  const old = state.tasks.filter((task) => task.doneOn !== null && task.doneOn < today);
  if (!old.length) return state;
  const taskHistory = { ...state.taskHistory };
  for (const day of new Set(old.map((task) => task.doneOn as string))) {
    if (!taskHistory[day]) taskHistory[day] = todayTaskCount(state, day);
  }
  return { ...state, taskHistory, tasks: state.tasks.filter((task) => !old.includes(task)) };
}
