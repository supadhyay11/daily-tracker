// Sync engine: per-item last-writer-wins with deletion markers ("tombstones").
// Pure functions, no I/O, so the rules can be unit tested.
import { DayState, Goal, Habit, Journal, Settings, Task } from './data';

export type Coll = 'habits' | 'tasks' | 'goals' | 'journal' | 'days' | 'settings';
export const COLLS: Coll[] = ['habits', 'tasks', 'goals', 'journal', 'days', 'settings'];

export type SyncState = {
  habits: Habit[];
  tasks: Task[];
  goals: Goal[];
  journal: Journal[];
  days: Record<string, DayState>;
  settings: Settings;
};
// Meta tracks when each item last changed on this device, and whether it was deleted.
export type Meta = Record<string, { u: number; x?: boolean }>;
// A cloud record: one per item.
export type CloudDoc = { c: Coll; id: string; u: number; x?: boolean; d?: unknown };

// Only these settings follow you between devices. `onboarded` and `plus` stay per device.
const SYNCED_SETTINGS = ['name', 'priorities', 'areaTargets', 'morning', 'evening', 'habitReminders', 'calendar'] as const;

export const mk = (c: Coll, id: string) => `${c}/${id}`;
export const docId = (c: Coll, id: string) => `${c}__${id}`;
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export function toMaps(s: SyncState): Record<Coll, Record<string, unknown>> {
  const by = <T extends { id: string }>(a: T[]) => Object.fromEntries(a.map((x) => [x.id, x]));
  const set: Record<string, unknown> = {};
  for (const k of SYNCED_SETTINGS) if (s.settings[k] !== undefined) set[k] = s.settings[k];
  return { habits: by(s.habits), tasks: by(s.tasks), goals: by(s.goals), journal: by(s.journal), days: s.days, settings: { main: set } };
}

/** Compare before/after and stamp what changed. Returns the new meta and the keys to upload. */
export function stamp(prev: SyncState, next: SyncState, meta: Meta, now: number) {
  const a = toMaps(prev), b = toMaps(next);
  const out: Meta = { ...meta };
  const dirty: string[] = [];
  for (const c of COLLS) {
    for (const id of Object.keys(b[c])) {
      if (JSON.stringify(a[c][id]) !== JSON.stringify(b[c][id])) { out[mk(c, id)] = { u: now }; dirty.push(mk(c, id)); }
    }
    for (const id of Object.keys(a[c])) {
      if (!(id in b[c])) { out[mk(c, id)] = { u: now, x: true }; dirty.push(mk(c, id)); }
    }
  }
  return { meta: out, dirty };
}

/** Give any pre-sync local item a timestamp so it uploads on first sign-in. */
export function ensureMeta(s: SyncState, meta: Meta, now: number) {
  const maps = toMaps(s);
  const out: Meta = { ...meta };
  const dirty: string[] = [];
  for (const c of COLLS) for (const id of Object.keys(maps[c])) {
    if (!out[mk(c, id)]) { out[mk(c, id)] = { u: now }; dirty.push(mk(c, id)); }
  }
  return { meta: out, dirty };
}

/** Build the cloud record for a key from current local state. */
export function toDoc(s: SyncState, meta: Meta, key: string): CloudDoc | null {
  const m = meta[key]; if (!m) return null;
  const [c, ...rest] = key.split('/'); const id = rest.join('/');
  if (m.x) return { c: c as Coll, id, u: m.u, x: true };
  const item = toMaps(s)[c as Coll][id];
  if (item === undefined) return null;
  return { c: c as Coll, id, u: m.u, d: clean(item) };
}

/** Merge cloud records into local state. Newer wins per item. Returns what to upload back, if anything. */
export function applyRemote(s: SyncState, meta: Meta, docs: CloudDoc[]) {
  const next: SyncState = { ...s, habits: [...s.habits], tasks: [...s.tasks], goals: [...s.goals], journal: [...s.journal], days: { ...s.days }, settings: { ...s.settings } };
  const m: Meta = { ...meta };
  let changed = false;
  const seen = new Set<string>();
  const upsert = <T extends { id: string }>(arr: T[], id: string, item: T | null) => {
    const i = arr.findIndex((x) => x.id === id);
    if (item === null) { if (i >= 0) arr.splice(i, 1); }
    else if (i >= 0) arr[i] = item; else arr.push(item);
  };
  for (const d of docs) {
    const key = mk(d.c, d.id); seen.add(key);
    const lm = m[key];
    if (lm && lm.u >= d.u) continue;
    changed = true;
    m[key] = d.x ? { u: d.u, x: true } : { u: d.u };
    const item = d.x ? null : d.d;
    if (d.c === 'days') { if (item === null) delete next.days[d.id]; else next.days[d.id] = item as DayState; }
    else if (d.c === 'settings') { if (item) for (const k of SYNCED_SETTINGS) { if (Object.prototype.hasOwnProperty.call(item, k)) Object.assign(next.settings, { [k]: (item as Partial<Settings>)[k] }); } }
    else upsert(next[d.c] as { id: string }[], d.id, item as { id: string } | null);
  }
  // Anything newer here, or unknown to the cloud, goes back up.
  const dirty: string[] = [];
  const remoteU = new Map(docs.map((d) => [mk(d.c, d.id), d.u]));
  for (const key of Object.keys(m)) {
    const ru = remoteU.get(key);
    if (ru === undefined || m[key].u > ru) dirty.push(key);
  }
  return { state: next, meta: m, changed, dirty };
}
