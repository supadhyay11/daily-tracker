import { Settings, Habit, DayState, Task, reminderDefaults, parseTime, WATER_GOAL } from './data';

export function quiet(settings: Settings, date: Date) {
  const r = { ...reminderDefaults, ...settings.reminders };
  const minutes = (s: string) => {
    const t = parseTime(s)!;
    return t.h * 60 + t.m;
  };
  const a = minutes(r.quietStart),
    b = minutes(r.quietEnd);
  const n = date.getHours() * 60 + date.getMinutes();
  return a < b ? n >= a && n < b : a !== b && (n >= a || n < b);
}

export type Reminder = {
  snoozedUntil?: number;
  kind: string;
  key: string;
  item: string;
  at: number;
  body: string;
};
export function plan(
  settings: Settings,
  habits: Habit[],
  tasks: Task[],
  days: Record<string, DayState>,
  now = new Date(),
) {
  const result: Reminder[] = [];
  const r = { ...reminderDefaults, ...settings.reminders };
  if (!settings.onboarded || r.paused) return result;
  for (let i = 0; i < 28 && result.length < 56; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const dow = date.getDay(),
      weekend = dow === 6 || dow === 0;
    if (weekend && !r.weekends) continue;
    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
    const day = days[key];
    const add = (kind: string, time: string, body: string, item = '') => {
      const t = parseTime(time);
      if (!t || t.m > 59) return;
      const at = new Date(date);
      at.setHours(t.h, t.m, 0, 0);
      if (at > now && !quiet(settings, at)) result.push({ kind, key, item, at: at.getTime(), body });
    };
    if (r.morningOn && !day?.bigThing.trim())
      add('morning', weekend ? r.weekendMorning : settings.morning, 'What would make today feel worthwhile?');
    if (r.eveningOn && !day?.resetDone && !(day?.mood != null && day.gratitude.trim()))
      add('evening', weekend ? r.weekendEvening : settings.evening, 'Take a minute to reflect on your day.');
    if (r.hydration && (day?.water ?? 0) < WATER_GOAL) add('water', r.waterTime, 'Time for a water break?');
    if (r.weekly && dow === 0) add('week', r.weeklyTime, 'Take a look back at your week.');
    if (r.tasks && tasks.some((t) => !t.done && t.date === key))
      add('tasks', r.taskTime, 'You have plans for today. Take a look.');
    if (r.tasks) for(const t of tasks){
      if(t.done||t.date!==key||!t.time||t.reminderMinutes==null)continue;
      const time=parseTime(t.time);if(!time)continue;
      const n=time.h*60+time.m-t.reminderMinutes;
      if(n>=0&&n<1440)add('tasks',`${Math.floor(n/60)%12||12}:${String(n%60).padStart(2,'0')} ${n<720?'AM':'PM'}`,'A planned task is coming up.',t.id);
    }
    if (settings.habitReminders)
      for (const h of habits) {
        if (!h.paused && !day?.skipped?.includes(h.id) && h.time && h.days.includes(dow) && !day?.done.includes(h.id))
          add('habit', h.time, 'Ready for a small step?', h.id);
      }
  }
  return result.sort((a, b) => a.at - b.at).slice(0, 56);
}
