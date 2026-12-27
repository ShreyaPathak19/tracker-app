/** A qualification or field he studies: CMA, CA, anything. */
export interface Course {
  id: string;
  name: string;
  /** Tabs such as "Part 1" / "Group 2"; empty when the course isn't split. */
  sections: string[];
  /** Free text, e.g. "Feb 2027". */
  exam?: string;
}

export interface Task {
  id: string;
  title: string;
  tag: 'STUDY' | 'CMA' | 'HABIT' | 'NEW';
  /** Day it was ticked, or null while open. */
  doneOn: string | null;
}

export interface Chapter {
  number: number;
  name: string;
  done: boolean;
}

export interface Subject {
  id: string;
  courseId: string;
  /** 1-based position in the course's sections. */
  part: number;
  name: string;
  chapters: Chapter[];
}

export interface WeightEntry {
  day: string;
  kg: number;
}

export type Delivery = 'now' | 'once' | 'daily' | 'gymDays' | 'workout' | 'study' | 'streak';

export interface Note {
  id: string;
  text: string;
  delivery: Delivery;
  /** "HH:MM" for time-based notes. */
  time?: string;
  /** First day a time-based note may arrive. */
  fromDay?: string;
  /** Epoch ms of the last time it reached the home screen. */
  deliveredAt: number | null;
  /** Saved online; unset for notes that exist only on this phone. */
  remote?: boolean;
}

export interface DayCount {
  done: number;
  total: number;
}

/** What he sets under Profile → Goals & schedule. Times are "HH:MM". */
export interface Goals {
  studyFrom: string;
  studyTo: string;
  gymTime: string;
  habit: string;
}

export interface AppState {
  version: 1;
  theme: 'dark' | 'light';
  tasks: Task[];
  /** Task completion of past days. */
  taskHistory: Record<string, DayCount>;
  courses: Course[];
  activeCourse: string;
  subjects: Subject[];
  /** Days he ticked study as done. */
  studyDays: string[];
  /** Times he answered "Not yet", newest first. Shown in Your Space. */
  skips?: { what: 'Study' | 'Gym'; at: number }[];
  /** All-time "Not yet" answers (the list above only keeps the latest 20). */
  notYetCount?: number;
  /** All-time ticks he removed after saying "Yes, I really did". */
  takenBack?: number;
  /** Chapters ticked off per day. */
  chapterLog: Record<string, number>;
  workoutDays: string[];
  /** His own plan: weekday (Sunday is 0) to workout name. Missing days are rest. */
  gymPlan?: Record<number, string>;
  /** Weeks that differ from that plan, keyed by their Monday. */
  gymWeeks?: Record<string, Record<number, string>>;
  goals?: Goals;
  /** PIN for Your Space; unset until she chooses one. */
  spacePin?: string;
  /** Set once the welcome card has been closed. */
  welcomed?: boolean;
  workoutTotal: number;
  weights: WeightEntry[];
  notes: Note[];
  profileAlerts: Record<string, boolean>;
  spaceAlerts: Record<string, boolean>;
}
