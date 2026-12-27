import { describe, expect, it } from 'vitest';
import { addDays, dayKey, monthOf, monthsUntil, weekOf } from '../lib/dates';
import {
  addCourse,
  addNote,
  addSubject,
  editCourse,
  forgetPin,
  removeChapter,
  setPin,
  startAgain,
  removeCourse,
  deliverDueNotes,
  rollOver,
  saveGoals,
  setGymDays,
  setDayPlan,
  toggleGym,
  toggleStudy,
  toggleTask,
} from './actions';
import { migrate } from './migrate';
import { freshState, seedState } from './seed';
import { bestStudyStreak, courseLabel, courseSubjects, currentSubject, dayCount, firstTrackedDay, latestNote, studyStreak, weekSummary, workoutName } from './selectors';

// Sunday 6 Dec 2026, 6:00 PM: the day shown in the design.
const now = new Date(2026, 11, 6, 18, 0);
const today = dayKey(now);
const at = (hour: number, minute = 0) => new Date(2026, 11, 6, hour, minute);

describe('dates', () => {
  it('starts the week on Monday', () => {
    expect(weekOf('2026-12-06')[0]).toBe('2026-11-30');
    expect(weekOf('2026-12-07')[0]).toBe('2026-12-07');
  });
});

describe('exam countdown', () => {
  it('reads month and year from free text', () => {
    expect(monthsUntil('Feb 2027', '2026-12-14')).toBe(2);
    expect(monthsUntil('February 2027', '2026-12-14')).toBe(2);
    expect(monthsUntil("May '27", '2026-12-14')).toBe(5);
    expect(monthsUntil('Dec 2026', '2026-12-14')).toBe(0);
    expect(monthsUntil('soon', '2026-12-14')).toBeNull();
  });
});

describe('daily history', () => {
  it('lists every day of a month, also across years', () => {
    expect(monthOf('2026-12-14')).toHaveLength(31);
    expect(monthOf('2026-12-14', 2)[0]).toBe('2027-02-01');
    expect(monthOf('2026-12-14', 2)).toHaveLength(28);
    expect(monthOf('2026-12-14', -1).at(-1)).toBe('2026-11-30');
  });

  it('counts chapters, tasks and gym per day and finds the first tracked day', () => {
    const state = {
      ...freshState(),
      chapterLog: { '2026-12-10': 3 },
      taskHistory: { '2026-12-09': { done: 2, total: 3 } },
      workoutDays: ['2026-12-11'],
      studyDays: ['2026-12-08'],
    };
    expect(dayCount(state, 'chapters', '2026-12-10', '2026-12-14')).toBe(3);
    expect(dayCount(state, 'chapters', '2026-12-11', '2026-12-14')).toBe(0);
    expect(dayCount(state, 'tasks', '2026-12-09', '2026-12-14')).toBe(2);
    expect(dayCount(state, 'gym', '2026-12-11', '2026-12-14')).toBe(1);
    expect(firstTrackedDay(state)).toBe('2026-12-08');
    expect(firstTrackedDay(freshState())).toBeNull();
  });
});

describe('sample data', () => {
  it('matches the numbers in the design', () => {
    const state = seedState(now);
    expect(studyStreak(state, today)).toBe(13);
    const week = weekSummary(state, today);
    expect(week.studyDays).toBe(6);
    expect(week.chapters).toBe(18);
    expect(week.workouts).toBe(4);
  });
});

describe('study', () => {
  it('ticks today, extends the streak and delivers the study note', () => {
    const state = toggleStudy(seedState(now), now);
    expect(studyStreak(state, today)).toBe(14);
    expect(latestNote(state)?.delivery).toBe('study');
    expect(toggleStudy(state, now).studyDays).not.toContain(today);
  });

  it('keeps the streak while today is still unticked', () => {
    expect(studyStreak(seedState(now), today)).toBe(13);
    expect(studyStreak(seedState(now), addDays(today, 1))).toBe(0);
  });

  it('turns old timer minutes into ticked days', () => {
    const { studyDays: _, ...old } = seedState(now);
    const saved = { ...old, studyMinutes: { [today]: 75, [addDays(today, -1)]: 90, [addDays(today, -2)]: 10 } };
    expect(migrate(saved as unknown as ReturnType<typeof seedState>, today).studyDays).toEqual([addDays(today, -1)]);
  });
});

describe('best streak', () => {
  it('finds the longest run of study days', () => {
    const state = { ...seedState(now), studyDays: [addDays(today, -9), addDays(today, -8), addDays(today, -7), addDays(today, -1), today] };
    expect(bestStudyStreak(state)).toBe(3);
    expect(bestStudyStreak({ ...state, studyDays: [] })).toBe(0);
  });
});

describe('courses', () => {
  it('adds another course with its own parts and subjects', () => {
    let state = addCourse(seedState(now), 'CA Final', ['Group 1', ' Group 2 ', ''], 'May 2027');
    expect(courseSubjects(state)).toEqual([]);
    state = addSubject(state, 'Audit', 2);
    expect(courseLabel(state, currentSubject(state))).toBe('CA Final Group 2');
    const removed = removeCourse(state, state.activeCourse);
    expect(removed.subjects).toHaveLength(4);
    expect(removeCourse(removed, removed.activeCourse)).toBe(removed);
  });

  it('keeps subjects reachable when parts are removed', () => {
    let state = addSubject(addCourse(seedState(now), 'CA', ['Group 1', 'Group 2']), 'Audit', 2);
    state = editCourse(state, state.activeCourse, 'CA', [''], '');
    expect(courseSubjects(state)[0].part).toBe(1);
  });

  it('keeps subjects in their part when a middle part is removed or renamed', () => {
    let state = addCourse(seedState(now), 'CA', ['Group 1', 'Group 2', 'Group 3']);
    state = addSubject(addSubject(addSubject(state, 'Law', 1), 'Tax', 2), 'Audit', 3);
    const partOf = (subjects: { name: string; part: number }[], name: string) => subjects.find((s) => s.name === name)?.part;
    const removed = courseSubjects(editCourse(state, state.activeCourse, 'CA', ['Group 1', 'Group 3'], ''));
    expect([partOf(removed, 'Law'), partOf(removed, 'Tax'), partOf(removed, 'Audit')]).toEqual([1, 1, 2]);
    const renamed = courseSubjects(editCourse(state, state.activeCourse, 'CA', ['Group 1', 'G2', 'Group 3'], ''));
    expect([partOf(renamed, 'Law'), partOf(renamed, 'Tax'), partOf(renamed, 'Audit')]).toEqual([1, 2, 3]);
  });

  it('files subjects from older saves under CMA', () => {
    const { courses: _, activeCourse: __, ...old } = seedState(now);
    const saved = { ...old, subjects: old.subjects.map(({ courseId: ___, ...subject }) => subject) };
    const state = migrate(saved as unknown as ReturnType<typeof seedState>, today);
    expect(courseSubjects(state)).toHaveLength(4);
  });
});

describe('chapters', () => {
  it('turns an old topic list into a chapter tick', () => {
    const { chapterLog, ...rest } = seedState(now);
    const topics = [{ done: true }, { done: true }];
    const saved = { ...rest, topicLog: chapterLog, subjects: [{ ...rest.subjects[0], chapters: [{ number: 1, name: 'A', done: false, topics }] }] };
    const state = migrate(saved as unknown as ReturnType<typeof seedState>, today);
    expect(state.subjects[0].chapters).toEqual([{ number: 1, name: 'A', done: true }]);
    expect(state.chapterLog).toEqual(chapterLog);
  });
});

describe('gym tick', () => {
  it('ticks and unticks today without drifting the total', () => {
    const ticked = toggleGym(seedState(now), now);
    expect(ticked.workoutDays).toContain(today);
    expect(ticked.workoutTotal).toBe(17);
    expect(latestNote(ticked)?.delivery).toBe('workout');
    expect(toggleGym(ticked, now).workoutTotal).toBe(16);
    expect(toggleGym(ticked, now).takenBack).toBe(1);
  });
});

describe('gym plan', () => {
  it('uses the days he plans as gym days', () => {
    let state = setDayPlan(setDayPlan(seedState(now), 1, 'Leg Day'), 3, ' Push Day ');
    expect(workoutName(state, '2026-12-09')).toBe('Push Day');
    expect(weekSummary(state, today).workoutTarget).toBe(2);
    state = setDayPlan(state, 1, 'Rest');
    expect(workoutName(state, '2026-12-07')).toBeUndefined();
    expect(weekSummary(state, today).workoutTarget).toBe(1);
  });
});

describe('goals', () => {
  it('saves changes, ignoring blanks', () => {
    const state = saveGoals(seedState(now), { studyFrom: '06:00', habit: '  ' });
    expect(state.goals?.studyFrom).toBe('06:00');
    expect(state.goals?.habit).toBe('Lights out before 11:30 PM');
  });

  it('keeps planned names when gym days change', () => {
    const state = setGymDays(setDayPlan(seedState(now), 1, 'Leg Day'), [1, 3]);
    expect(state.gymPlan).toEqual({ 1: 'Leg Day', 3: 'Workout' });
  });
});

describe('safety and clean start', () => {
  it('drops unsent notes when a PIN is forgotten', () => {
    const state = forgetPin(setPin(seedState(now), '1234'));
    expect(state.spacePin).toBeUndefined();
    expect(state.notes.map((n) => n.id)).toEqual(['n1']);
  });

  it('starts again empty but keeps her PIN and notes', () => {
    const state = startAgain(setPin(seedState(now), '1234'));
    expect([state.tasks, state.subjects, state.studyDays, state.workoutTotal]).toEqual([[], [], [], 0]);
    expect(state.spacePin).toBe('1234');
    expect(state.notes).toHaveLength(7);
  });

  it('renumbers chapters after one is deleted', () => {
    const state = removeChapter(seedState(now), 'cost', 1);
    expect(state.subjects[0].chapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe('notes', () => {
  it('shows a "send now" note straight away', () => {
    const state = addNote(seedState(now), { text: 'Hi', delivery: 'now' }, now);
    expect(latestNote(state)?.text).toBe('Hi');
  });

  it('delivers a timed note only once its time has come', () => {
    const early = deliverDueNotes(seedState(now), at(22, 44));
    expect(early.notes.find((n) => n.id === 'n4')?.deliveredAt).toBeNull();
    const due = deliverDueNotes(seedState(now), at(22, 45));
    expect(latestNote(due)?.id).toBe('n4');
    expect(deliverDueNotes(due, at(23, 0))).toBe(due);
  });
});

describe('a new day', () => {
  it("files yesterday's score and keeps unfinished tasks", () => {
    const state = toggleTask(seedState(now), 't2', today);
    const next = rollOver(state, addDays(today, 1));
    expect(next.tasks.map((t) => t.id)).toEqual(['t3']);
    expect(next.taskHistory[today]).toEqual({ done: 2, total: 3 });
  });
});
