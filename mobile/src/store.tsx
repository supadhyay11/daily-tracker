import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useStored, dayKey } from "./storage";
import {
  DayState,
  Goal,
  Habit,
  Journal,
  Settings,
  Task,
  defaultSettings,
  emptyDay,
} from "./data";
import { ThemePref } from "./theme";
import { paywallEnabled } from "./features";
import {
  CloudDoc,
  Meta,
  SyncState,
  applyRemote,
  ensureMeta,
  stamp,
} from "./sync";

type Setter<T> = (v: T | ((p: T) => T)) => void;

export type SyncApi = {
  live: () => SyncState;
  meta: () => Meta;
  takeDirty: () => string[];
  requeue: (key: string) => void;
  adoptLocal: () => void;
  applyCloud: (docs: CloudDoc[]) => void;
  tick: number;
};

export type Store = {
  ready: boolean;
  theme: ThemePref;
  setTheme: Setter<ThemePref>;
  settings: Settings;
  setSettings: Setter<Settings>;
  /** True when Plus features are unlocked (purchased, or the paywall is not active in this build). */
  plus: boolean;
  habits: Habit[];
  setHabits: Setter<Habit[]>;
  tasks: Task[];
  setTasks: Setter<Task[]>;
  goals: Goal[];
  setGoals: Setter<Goal[]>;
  journal: Journal[];
  setJournal: Setter<Journal[]>;
  days: Record<string, DayState>;
  setDays: Setter<Record<string, DayState>>;
  today: DayState;
  setToday: (f: (d: DayState) => DayState) => void;
  todayKey: string;
  deleteAll: () => Promise<void>;
  exportData: () => string;
  sync: SyncApi;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
};

const KEYS = [
  "activityEnabled",
  "theme",
  "settings",
  "habits",
  "tasks",
  "goals",
  "journal",
  "days",
  "meta",
];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme, r0] = useStored<ThemePref>("theme", "light");
  const [rawSettings, setSettingsRaw, r1] = useStored<Settings>(
    "settings",
    defaultSettings,
  );
  const settings = useMemo(
    () => ({ ...defaultSettings, ...rawSettings }),
    [rawSettings],
  );
  const [habits, setHabitsRaw, r2] = useStored<Habit[]>("habits", []);
  const [tasks, setTasksRaw, r3] = useStored<Task[]>("tasks", []);
  const [goals, setGoalsRaw, r4] = useStored<Goal[]>("goals", []);
  const [journal, setJournalRaw, r5] = useStored<Journal[]>("journal", []);
  const [days, setDaysRaw, r6] = useStored<Record<string, DayState>>(
    "days",
    {},
  );
  const [meta, setMetaRaw, r7] = useStored<Meta>("meta", {});
  const ready = r0 && r1 && r2 && r3 && r4 && r5 && r6 && r7;
  const [todayKey, setTodayKey] = useState(() => dayKey());
  useEffect(() => {
    const refresh = () => setTodayKey(dayKey());
    const timer = setInterval(refresh, 30000);
    const sub = AppState.addEventListener("change", refresh);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  const today = days[todayKey] ?? emptyDay;

  // Latest values, readable synchronously (several setters can run in one tick).
  const live = useRef<SyncState>({
    habits,
    tasks,
    goals,
    journal,
    days,
    settings,
  });
  const metaRef = useRef<Meta>(meta);
  const dirty = useRef<Set<string>>(new Set());
  const [tick, setTick] = useState(0);
  if (ready) {
    live.current = { habits, tasks, goals, journal, days, settings };
    metaRef.current = meta;
  }

  const markDirty = useCallback((keys: string[]) => {
    keys.forEach((k) => dirty.current.add(k));
    if (keys.length) setTick((t) => t + 1);
  }, []);

  const change = useCallback(
    <K extends keyof SyncState>(
      k: K,
      raw: Setter<SyncState[K]>,
    ): Setter<SyncState[K]> =>
      (v) => {
        const prev = live.current;
        const nextVal =
          typeof v === "function"
            ? (v as (p: SyncState[K]) => SyncState[K])(prev[k])
            : v;
        const next = { ...prev, [k]: nextVal } as SyncState;
        live.current = next;
        raw(nextVal);
        const r = stamp(prev, next, metaRef.current, Date.now());
        metaRef.current = r.meta;
        setMetaRaw(r.meta);
        markDirty(r.dirty);
      },
    [markDirty, setMetaRaw],
  );

  const setHabits = useMemo(
    () => change("habits", setHabitsRaw as Setter<Habit[]>),
    [change, setHabitsRaw],
  );
  const setTasks = useMemo(
    () => change("tasks", setTasksRaw as Setter<Task[]>),
    [change, setTasksRaw],
  );
  const setGoals = useMemo(
    () => change("goals", setGoalsRaw as Setter<Goal[]>),
    [change, setGoalsRaw],
  );
  const setJournal = useMemo(
    () => change("journal", setJournalRaw as Setter<Journal[]>),
    [change, setJournalRaw],
  );
  const setDays = useMemo(
    () => change("days", setDaysRaw as Setter<Record<string, DayState>>),
    [change, setDaysRaw],
  );
  const setSettings = useMemo(
    () => change("settings", setSettingsRaw as Setter<Settings>),
    [change, setSettingsRaw],
  );

  const sync: SyncApi = {
    live: () => live.current,
    meta: () => metaRef.current,
    takeDirty: () => {
      const k = [...dirty.current];
      dirty.current.clear();
      return k;
    },
    requeue: (k) => {
      dirty.current.add(k);
    },
    adoptLocal: () => {
      const r = ensureMeta(live.current, metaRef.current, Date.now());
      metaRef.current = r.meta;
      setMetaRaw(r.meta);
      markDirty(r.dirty);
    },
    applyCloud: (docs) => {
      const r = applyRemote(live.current, metaRef.current, docs);
      metaRef.current = r.meta;
      setMetaRaw(r.meta);
      if (r.changed) {
        live.current = r.state;
        setHabitsRaw(r.state.habits);
        setTasksRaw(r.state.tasks);
        setGoalsRaw(r.state.goals);
        setJournalRaw(r.state.journal);
        setDaysRaw(r.state.days);
        setSettingsRaw(r.state.settings);
      }
      markDirty(r.dirty);
    },
    tick,
  };

  const value: Store = {
    ready,
    theme,
    setTheme,
    settings,
    setSettings,
    plus: settings.plus || !paywallEnabled,
    habits,
    setHabits,
    tasks,
    setTasks,
    goals,
    setGoals,
    journal,
    setJournal,
    days,
    setDays,
    today,
    todayKey,
    setToday: (f) =>
      setDays((all) => ({ ...all, [todayKey]: f(all[todayKey] ?? emptyDay) })),
    deleteAll: async () => {
      await Promise.all(KEYS.map((k) => AsyncStorage.removeItem("antly:" + k)));
      dirty.current.clear();
      metaRef.current = {};
      live.current = {
        habits: [],
        tasks: [],
        goals: [],
        journal: [],
        days: {},
        settings: { ...defaultSettings },
      };
      setMetaRaw({});
      setHabitsRaw([]);
      setTasksRaw([]);
      setGoalsRaw([]);
      setJournalRaw([]);
      setDaysRaw({});
      setSettingsRaw({ ...defaultSettings });
    },
    exportData: () =>
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          settings,
          habits,
          tasks,
          goals,
          journal,
          days,
        },
        null,
        2,
      ),
    sync,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
