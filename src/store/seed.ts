/* Sample data for the first open, dated relative to that day so it never looks stale. */
import { addDays, dayKey, fromKey, weekOf } from '../lib/dates';
import { FIRST_COURSE, GYM_WEEKDAYS, PROFILE_ALERTS, SPACE_ALERTS } from './config';
import type { AppState, Chapter, Note, Subject } from './types';

const chapter = (number: number, name: string, done: boolean): Chapter => ({ number, name, done });

function plainSubject(id: string, part: number, name: string, done: number, total: number): Subject {
  return {
    id,
    courseId: FIRST_COURSE.id,
    part,
    name,
    chapters: Array.from({ length: total }, (_, i) => chapter(i + 1, `Chapter ${i + 1}`, i < done)),
  };
}

const COST_MANAGEMENT: Subject = {
  id: 'cost',
  courseId: FIRST_COURSE.id,
  part: 1,
  name: 'Cost Management',
  chapters: [
    chapter(1, 'Measurement Concepts', true),
    chapter(2, 'Costing Systems', true),
    chapter(3, 'Overhead Costs', true),
    chapter(4, 'Variance Analysis', false),
    chapter(5, 'Supply Chain & Lean', false),
    chapter(6, 'Activity-Based Costing', true),
    chapter(7, 'Joint & By-Product Costing', true),
    chapter(8, 'Transfer Pricing', false),
    chapter(9, 'Responsibility Centres', false),
    chapter(10, 'Performance Measures', false),
  ],
};

/** What a new user gets: nothing made up. */
export function freshState(): AppState {
  return {
    version: 1,
    theme: 'dark',
    tasks: [],
    taskHistory: {},
    courses: [FIRST_COURSE],
    activeCourse: FIRST_COURSE.id,
    subjects: [],
    studyDays: [],
    chapterLog: {},
    workoutDays: [],
    workoutTotal: 0,
    weights: [],
    notes: [],
    profileAlerts: Object.fromEntries(PROFILE_ALERTS.map((name) => [name, true])),
    spaceAlerts: Object.fromEntries(SPACE_ALERTS.map((name) => [name, true])),
  };
}

/** Filled-in example used by the tests. */
export function seedState(now: Date = new Date()): AppState {
  const today = dayKey(now);

  // 13 unbroken days before today; ticking today makes it 14.
  const studyDays = Array.from({ length: 13 }, (_, i) => addDays(today, -(i + 1)));

  const chapterLog: Record<string, number> = { [today]: 2 };
  [4, 3, 3, 2, 2, 2, 3, 2, 2, 2, 2, 2, 1].forEach((count, i) => {
    chapterLog[addDays(today, -(i + 1))] = count;
  });

  const taskHistory: AppState['taskHistory'] = {};
  for (let i = 1; i <= 6; i += 1) taskHistory[addDays(today, -i)] = { done: i === 3 ? 2 : 3, total: 3 };

  const workoutDays = weekOf(today).filter((day) => day < today && GYM_WEEKDAYS.includes(fromKey(day).getDay()));

  const note = (id: string, text: string, rest: Omit<Note, 'id' | 'text'>): Note => ({ id, text, ...rest });
  const yesterdayEvening = fromKey(addDays(today, -1));
  yesterdayEvening.setHours(18, 15);

  return {
    version: 1,
    theme: 'dark',
    tasks: [
      { id: 't1', title: 'Solve 25 CMA Part 1 MCQs', tag: 'STUDY', doneOn: today },
      { id: 't2', title: 'Finish Ch 4 Variance notes', tag: 'CMA', doneOn: null },
      { id: 't3', title: 'Pack gym bag & creatine', tag: 'HABIT', doneOn: null },
    ],
    taskHistory,
    courses: [FIRST_COURSE],
    activeCourse: FIRST_COURSE.id,
    subjects: [
      COST_MANAGEMENT,
      plainSubject('planning', 1, 'Planning, Budgeting & Forecasting', 8, 12),
      plainSubject('controls', 1, 'Internal Controls', 3, 8),
      plainSubject('finance', 2, 'Corporate Finance', 2, 10),
    ],
    studyDays,
    chapterLog,
    workoutDays,
    workoutTotal: 16,
    weights: [
      { day: addDays(today, -30), kg: 75 },
      { day: addDays(today, -1), kg: 74.2 },
    ],
    notes: [
      note('n1', 'Aaj bhi give up nahi karna! 🔥 Finish that variance chapter, then hit the gym.', {
        delivery: 'now',
        deliveredAt: yesterdayEvening.getTime(),
      }),
      note('n2', 'Proud of you ❤️ Have a focused morning.', {
        delivery: 'daily',
        time: '07:30',
        fromDay: addDays(today, 1),
        deliveredAt: null,
      }),
      note('n3', "Time to train! Don't skip warm-up 💪", {
        delivery: 'gymDays',
        time: '18:15',
        fromDay: addDays(today, 1),
        deliveredAt: null,
      }),
      note('n4', 'One step closer to your dream. Sleep well!', {
        delivery: 'once',
        time: '22:45',
        fromDay: today,
        deliveredAt: null,
      }),
      note('n5', 'Gym done? Proud of my favourite person! 💪', { delivery: 'workout', deliveredAt: null }),
      note('n6', 'Study done! Future CMA right here ❤️', { delivery: 'study', deliveredAt: null }),
      note('n7', '3 weeks straight — dinner is on me tonight! ✨', { delivery: 'streak', deliveredAt: null }),
    ],
    profileAlerts: Object.fromEntries(PROFILE_ALERTS.map((name) => [name, true])),
    spaceAlerts: Object.fromEntries(SPACE_ALERTS.map((name) => [name, true])),
  };
}
