import { dayKey } from '../lib/dates';
import { FIRST_COURSE } from './config';
import type { AppState, Chapter } from './types';

/** Older saves counted study minutes with a timer; turn them into ticked days. */
export function migrate(saved: AppState, today = dayKey()): AppState {
  return dropTopics(addCourses(renameStreakAlert(tickStudyDays(saved, today))));
}

/** Older saves only knew CMA; file their subjects under it. */
function addCourses(saved: AppState): AppState {
  if (saved.courses) return saved;
  return {
    ...saved,
    courses: [FIRST_COURSE],
    activeCourse: FIRST_COURSE.id,
    subjects: saved.subjects.map((subject) => ({ ...subject, courseId: FIRST_COURSE.id })),
  };
}

/** Chapters used to be split into topics; a fully ticked list means the chapter is done. */
function dropTopics(saved: AppState): AppState {
  const { topicLog, ...rest } = saved as AppState & { topicLog?: Record<string, number> };
  if (!topicLog) return saved;
  type Old = Chapter & { topics?: { done: boolean }[] };
  return {
    ...rest,
    chapterLog: topicLog,
    subjects: saved.subjects.map((subject) => ({
      ...subject,
      chapters: (subject.chapters as Old[]).map(({ topics = [], ...chapter }) => ({
        ...chapter,
        done: topics.length ? topics.every((topic) => topic.done) : chapter.done,
      })),
    })),
  };
}

/** Alert settings are saved under their label, which carried his old name. */
function renameStreakAlert(saved: AppState): AppState {
  const { 'Notify when Aarav hits a streak': on, ...others } = saved.spaceAlerts ?? {};
  if (on === undefined) return saved;
  return { ...saved, spaceAlerts: { ...others, 'Notify when Pratik hits a streak': on } };
}

function tickStudyDays(saved: AppState, today: string): AppState {
  const { studyMinutes, focus: _focus, ...rest } = saved as AppState & {
    studyMinutes?: Record<string, number>;
    focus?: unknown;
  };
  if (rest.studyDays) return saved;
  // Past days counted towards the streak from 60 min; today is done only at the full 2 h goal.
  const studyDays = Object.entries(studyMinutes ?? {})
    .filter(([day, minutes]) => minutes >= (day === today ? 120 : 60))
    .map(([day]) => day);
  return { ...rest, studyDays };
}
