/* Fixed details of the plan. These move to the backend / settings screens later. */
import type { Course, Goals } from './types';

export const USER = { first: 'Pratik', full: 'Pratik' };
export const PARTNER = 'Shreya';
export const FIRST_COURSE: Course = { id: 'cma', name: 'CMA', sections: ['Part 1', 'Part 2'], exam: 'Feb 2027' };

/** Gym days in the test example. JavaScript weekdays: Sunday is 0. */
export const GYM_WEEKDAYS = [0, 1, 2, 4, 5];
export const WORKOUTS_PER_LEVEL = 5;

export const DEFAULT_GOALS: Goals = { studyFrom: '19:30', studyTo: '21:30', gymTime: '18:30', habit: 'Lights out before 11:30 PM' };

export const MEASUREMENTS = [
  { label: 'CHEST', value: '40.5"', change: '+0.5"', good: false },
  { label: 'WAIST', value: '31.0"', change: '-0.5"', good: true },
];

export const PROFILE_ALERTS = ['Morning motivation', 'Study session reminders', 'Gym reminders', 'Weekly progress report'];
export const SPACE_ALERTS = [
  'Notify when Pratik hits a streak',
  'Weekly summary digest',
  'Quiet hours (11:30 PM – 7:00 AM)',
];
