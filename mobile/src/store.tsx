import React, { createContext, useContext, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStored, dayKey } from './storage';
import {
  DayState, Goal, Habit, Journal, Settings, Task, defaultSettings, emptyDay,
} from './data';
import { ThemePref } from './theme';

type Setter<T> = (v: T | ((p: T) => T)) => void;

export type Store = {
  ready: boolean;
  theme: ThemePref; setTheme: Setter<ThemePref>;
  settings: Settings; setSettings: Setter<Settings>;
  habits: Habit[]; setHabits: Setter<Habit[]>;
  tasks: Task[]; setTasks: Setter<Task[]>;
  goals: Goal[]; setGoals: Setter<Goal[]>;
  journal: Journal[]; setJournal: Setter<Journal[]>;
  days: Record<string, DayState>; setDays: Setter<Record<string, DayState>>;
  today: DayState;
  setToday: (f: (d: DayState) => DayState) => void;
  todayKey: string;
  deleteAll: () => Promise<void>;
  exportData: () => string;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
};

const KEYS = ['theme', 'settings', 'habits', 'tasks', 'goals', 'journal', 'days'];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme, r0] = useStored<ThemePref>('theme', 'auto');
  const [rawSettings, setSettings, r1] = useStored<Settings>('settings', defaultSettings);
  const settings = useMemo(() => ({ ...defaultSettings, ...rawSettings }), [rawSettings]);
  const [habits, setHabits, r2] = useStored<Habit[]>('habits', []);
  const [tasks, setTasks, r3] = useStored<Task[]>('tasks', []);
  const [goals, setGoals, r4] = useStored<Goal[]>('goals', []);
  const [journal, setJournal, r5] = useStored<Journal[]>('journal', []);
  const [days, setDays, r6] = useStored<Record<string, DayState>>('days', {});
  const ready = r0 && r1 && r2 && r3 && r4 && r5 && r6;
  const todayKey = dayKey();
  const today = days[todayKey] ?? emptyDay;

  const value = useMemo<Store>(
    () => ({
      ready, theme, setTheme, settings, setSettings, habits, setHabits, tasks, setTasks,
      goals, setGoals, journal, setJournal, days, setDays, today, todayKey,
      setToday: (f) => setDays((all) => ({ ...all, [todayKey]: f(all[todayKey] ?? emptyDay) })),
      deleteAll: async () => {
        await Promise.all(KEYS.map((k) => AsyncStorage.removeItem('antly:' + k)));
        setHabits([]); setTasks([]); setGoals([]); setJournal([]); setDays({});
        setSettings({ ...defaultSettings });
      },
      exportData: () =>
        JSON.stringify({ exportedAt: new Date().toISOString(), settings, habits, tasks, goals, journal, days }, null, 2),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, theme, settings, habits, tasks, goals, journal, days, todayKey],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
