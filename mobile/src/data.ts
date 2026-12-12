export type Habit = { id: string; name: string; days: number[]; time?: string; minutes?: number };

// Starter habits, shown until onboarding lets people pick their own.
export const starterHabits: Habit[] = [
  { id: 'h1', name: 'Morning walk', days: [0, 1, 2, 3, 4, 5, 6], time: '7:45 AM', minutes: 20 },
  { id: 'h2', name: 'Glass of water on waking', days: [0, 1, 2, 3, 4, 5, 6], time: '8:00 AM' },
  { id: 'h3', name: 'Stretch & breathe', days: [0, 1, 2, 3, 4, 5, 6], minutes: 5 },
  { id: 'h4', name: 'Read 10 pages', days: [0, 1, 2, 3, 4, 5, 6], time: '9:00 PM' },
];

export type DayState = {
  done: string[]; // habit ids completed
  mood?: number; // 0-4
  gratitude: string;
  water: number; // ml
  bigThing: string;
  bigDone: boolean;
};

export const emptyDay: DayState = { done: [], gratitude: '', water: 0, bigThing: '', bigDone: false };
export const WATER_GOAL = 2000;
