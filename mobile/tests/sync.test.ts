// @ts-nocheck
import { stamp, applyRemote, toDoc, ensureMeta, SyncState, CloudDoc } from '../src/sync';
import { defaultSettings, emptyDay } from '../src/data';
let fails = 0; const ok = (n: string, c: boolean) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) fails++; };
const base = (): SyncState => ({ habits: [], tasks: [], goals: [], journal: [], days: {}, settings: { ...defaultSettings } });
const h = (id: string, name: string) => ({ id, name, days: [1] });

// A: stamping
let a = base(); let ma = {};
let n = { ...a, habits: [h('h1', 'Walk')] };
let r = stamp(a, n, ma, 100); ok('new item stamped', r.meta['habits/h1'].u === 100 && r.dirty[0] === 'habits/h1');
a = n; ma = r.meta;
n = { ...a, habits: [{ ...a.habits[0], name: 'Walk 2' }] };
r = stamp(a, n, ma, 200); ok('edit restamped', r.meta['habits/h1'].u === 200);
a = n; ma = r.meta; n = { ...a, habits: [] };
r = stamp(a, n, ma, 300); ok('delete leaves tombstone', r.meta['habits/h1'].x === true && r.meta['habits/h1'].u === 300);
r = stamp(a, a, ma, 400); ok('no change, no stamp', r.dirty.length === 0);

// B: two devices converge, delete propagates (the old resurrection bug)
let A = { ...base(), habits: [h('h1', 'Walk')] }; let mA = stamp(base(), A, {}, 100).meta;
const cloud: Record<string, CloudDoc> = {};
const push = (S: SyncState, M: any, keys: string[]) => keys.forEach((k) => { const d = toDoc(S, M, k); if (d) cloud[k] = d; });
push(A, mA, ['habits/h1']);
let B = base(); let mB = {} as any;
let res = applyRemote(B, mB, Object.values(cloud)); B = res.state; mB = res.meta;
ok('B receives habit', B.habits.length === 1 && B.habits[0].name === 'Walk');
// B deletes it
const B2 = { ...B, habits: [] }; const sB = stamp(B, B2, mB, 200); B = B2; mB = sB.meta; push(B, mB, sB.dirty);
res = applyRemote(A, mA, Object.values(cloud)); A = res.state; mA = res.meta;
ok('delete reaches A and stays deleted', A.habits.length === 0 && mA['habits/h1'].x === true);
res = applyRemote(A, mA, Object.values(cloud));
ok('re-merge is stable (no resurrection, nothing to upload)', res.state.habits.length === 0 && res.dirty.length === 0 && !res.changed);

// C: conflict, newer wins
let X = { ...base(), tasks: [{ id: 't', title: 'old', date: '2026-12-11', done: false }] }; let mX = stamp(base(), X, {}, 100).meta;
const cd: CloudDoc[] = [{ c: 'tasks', id: 't', u: 500, d: { id: 't', title: 'newer', date: '2026-12-11', done: true } }];
res = applyRemote(X, mX, cd); ok('newer remote wins', res.state.tasks[0].title === 'newer' && res.dirty.length === 0);
const cd2: CloudDoc[] = [{ c: 'tasks', id: 't', u: 50, d: { id: 't', title: 'stale', date: '2026-12-11', done: false } }];
res = applyRemote(X, mX, cd2); ok('older remote loses and local re-uploads', res.state.tasks[0].title === 'old' && res.dirty.includes('tasks/t'));

// D: pre-sync local data gets uploaded on first sign-in; union with remote
let L = { ...base(), habits: [h('local', 'Mine')], days: { '2026-12-10': { ...emptyDay, mood: 3 } } };
const em = ensureMeta(L, {}, 900); ok('legacy items stamped', em.dirty.length >= 2 && em.meta['days/2026-12-10'].u === 900);
res = applyRemote(L, em.meta, [{ c: 'habits', id: 'cloud', u: 10, d: h('cloud', 'Theirs') }]);
ok('union of local + cloud', res.state.habits.length === 2 && res.dirty.includes('habits/local'));

// E: settings sync only chosen fields
let S1 = base(); res = applyRemote(S1, {}, [{ c: 'settings', id: 'main', u: 5, d: { name: 'Shail', morning: '7:30 AM' } }]);
ok('settings merge keeps device flags', res.state.settings.name === 'Shail' && res.state.settings.morning === '7:30 AM' && res.state.settings.onboarded === false);
const d = toDoc({ ...base(), settings: { ...defaultSettings, plus: true, onboarded: true, name: 'Z' } }, { 'settings/main': { u: 1 } }, 'settings/main');
ok('plus/onboarded not uploaded', !!d && !('plus' in (d.d as object)) && !('onboarded' in (d.d as object)) && (d.d as any).name === 'Z');
console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
