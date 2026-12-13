const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
function load(file) {
  const result = {};
  const source = fs.readFileSync(__dirname + '/../src/' + file + '.ts', 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function('exports', 'require', compiled.outputText)(result, (id) => load(id.slice(2)));
  return result;
}
const { plan, quiet } = load('reminderPlan');
const { defaultSettings, emptyDay } = load('data');
const now = new Date(2026, 11, 13, 6);
const settings = { ...defaultSettings, onboarded: true, habitReminders: true };
const habit = { name: 'Private', id: '1', time: '8:15 AM', days: [0] };
const task = { date: '2026-12-13', done: false };
function today(reminders = {}, day = emptyDay, done = false) {
  return plan({ ...settings, reminders }, [habit], [{ ...task, done }], { '2026-12-13': day }, now).filter(
    (e) => e.key === '2026-12-13',
  );
}
test('Sunday overrides, privacy and task grouping', () => {
  const events = today({ weekly: true });
  assert.deepEqual(
    events.map((e) => e.kind),
    ['habit', 'tasks', 'morning', 'week', 'evening'],
  );
  assert.equal(new Date(events[2].at).getHours(), 9);
  assert.ok(!JSON.stringify(events).includes('Private'));
});
test('completed activities drop out including zero mood', () => {
  assert.deepEqual(
    today(
      { hydration: true },
      { ...emptyDay, done: ['1'], water: 2000, mood: 0, bigThing: 'Call', gratitude: 'Thanks' },
      true,
    ),
    [],
  );
});
test('quiet hours include start and exclude end', () => {
  for (const [h, expected] of [
    [22, true],
    [0, true],
    [6, true],
    [7, false],
    [21, false],
  ])
    assert.equal(quiet(settings, new Date(2026, 11, 13, h)), expected);
  assert.deepEqual(today({ quietStart: '8:00 AM', quietEnd: '9:00 PM' }), []);
});
test('pausing, deleting data and disabling weekends suppress alerts', () => {
  assert.deepEqual(today({ weekends: false }), []);
  assert.deepEqual(plan({ ...settings, reminders: { paused: true } }, [habit], [], {}, now), []);
  assert.deepEqual(plan(defaultSettings, [habit], [], {}, now), []);
});
test('bounded queue and no past events', () => {
  const list = plan(settings, [habit], [], {}, now);
  assert.equal(list.length, 56);
  assert.ok(list.every((e, i) => e.at > now.getTime() && (!i || e.at >= list[i - 1].at)));
});
