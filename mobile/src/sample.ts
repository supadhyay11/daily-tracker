import { DayState, Habit } from './data';
import { dayKey } from './storage';

// Developer helper: 35 days of believable data so Insights and History can be judged.
export function sampleDays(habits: Habit[]): Record<string, DayState> {
  const out: Record<string, DayState> = {};
  const walk = habits[0];
  for (let i = 1; i <= 35; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const walked = i % 3 !== 0;
    const base = walked ? 3 : 1;
    const mood = Math.max(0, Math.min(4, base + ((i * 7) % 3 === 0 ? 1 : 0) + (i % 5 === 0 ? -1 : 0)));
    out[dayKey(d)] = {
      done: habits.filter((h, idx) => (h === walk ? walked : (i + idx) % 4 !== 0)).map((h) => h.id),
      mood, gratitude: i % 4 === 0 ? 'A quiet cup of tea' : '', water: 1500 + (i % 3) * 250, bigThing: '', bigDone: false,
    };
  }
  return out;
}
