export type Habit = { kind?:"build"|"break"; target?:number; unit?:string; area?: import("./planning").Area; paused?:boolean; color?:string; id: string; name: string; days: number[]; time?: string; minutes?: number };
export type Task = { repeat?:"Daily"|"Weekly"|"Monthly"|"Yearly"; seriesId?:string; reminderMinutes?:number; time?:string; area?: import("./planning").Area; minutes?: number; priority?: "High"|"Medium"|"Low"; notes?: string; subtasks?: {title:string;done:boolean}[]; id: string; title: string; date: string; done: boolean; goalId?: string };
export type Goal = { area?:import("./planning").Area; why?:string; milestones?:{title:string;done:boolean}[]; id: string; title: string; target: number; current: number; priority?: 'High' | 'Medium' | 'Low'; due?: string; habitId?: string };
export type Journal = { id: string; date: string; title: string; body: string };
export type Settings = {
  name: string;
  priorities?: string[];
  areaTargets?:Partial<Record<import("./planning").Area,number>>;
  reminders?: Partial<typeof reminderDefaults>;
  onboarded: boolean;
  morning: string;
  evening: string;
  habitReminders: boolean;
  calendar: boolean;
  plus: boolean;
};
export type DayState = {
  slots?:Record<string,number>;
  skipped?:string[];
  amounts?:Record<string,number>;
  resetDone?:boolean;
  energy?:number;
  done: string[]; // habit ids completed
  mood?: number; // 0-4
  gratitude: string;
  water: number; // ml
  bigThing: string;
  bigDone: boolean;
};

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS = [1, 2, 3, 4, 5];
export const emptyDay: DayState = { done: [], gratitude: '', water: 0, bigThing: '', bigDone: false };
export const WATER_GOAL = 2000;
export const defaultSettings: Settings = {
  name: '',
  onboarded: false,
  morning: '8:30 AM',
  evening: '8:30 PM',
  habitReminders: false,
  calendar: true,
  plus: false,
};
export const MORNING_OPTIONS = ['7:30 AM', '8:30 AM', '9:30 AM'];
export const EVENING_OPTIONS = ['7:30 PM', '8:30 PM', '9:30 PM'];

// Suggestions offered in onboarding (step 2).
export const suggestedHabits: Habit[] = [
  { id: 's1', name: 'Morning walk', days: WEEKDAYS, time: '7:45 AM', minutes: 20 },
  { id: 's2', name: 'Read 10 pages', days: ALL_DAYS, time: '9:00 PM' },
  { id: 's3', name: 'Stretch & breathe', days: [1, 3, 5], minutes: 5 },
  { id: 's4', name: 'Glass of water on waking', days: ALL_DAYS, time: '8:00 AM' },
  { id: 's6', name: 'Phone-free family time', days: ALL_DAYS, minutes: 15 },
  { id: 's7', name: 'One focused work block', days: WEEKDAYS, minutes: 25 },
  { id: 's8', name: 'A quiet minute', days: ALL_DAYS, minutes: 1 },
  { id: 's5', name: 'Screen-free wind down', days: ALL_DAYS, time: '10:00 PM' },
];

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const daysLabel = (days: number[]) => {
  if (days.length === 7) return 'Daily';
  if (days.length === 5 && WEEKDAYS.every((d) => days.includes(d))) return 'Mon–Fri';
  const n = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return [...days].sort().map((d) => n[d]).join(', ');
};

// Parse "8:30 AM" -> {h:8,m:30}
export const parseTime = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t.trim());
  if (!m) return null;
  let h = parseInt(m[1], 10) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return { h, m: parseInt(m[2], 10) };
};

export const keyToDate = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const reminderDefaults = {
  paused: false, morningOn: true, eveningOn: true, weekends: true,
  weekendMorning: '9:30 AM', weekendEvening: '8:30 PM',
  quietStart: '10:00 PM', quietEnd: '7:00 AM', tasks: true, taskTime: '9:00 AM',
  hydration: false, waterTime: '2:00 PM', weekly: false, weeklyTime: '6:00 PM',
};
