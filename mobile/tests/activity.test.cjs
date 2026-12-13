const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const start = new Date(2026, 11, 13),
  end = new Date(2026, 11, 13, 10);
function reader(os, sdk) {
  const exports = {};
  const source = fs.readFileSync(
    __dirname + '/../src/activity.' + os + '.ts',
    'utf8',
  );
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  new Function('exports', 'require', js)(exports, () => sdk);
  return exports.readActivity;
}
test('HealthKit requests only read access, preserves missing distance and zero steps', async () => {
  let asked = 0;
  const read = reader('ios', {
    isHealthDataAvailable: () => true,
    requestAuthorization: ({ toRead, toShare }) => {
      asked++;
      assert.equal(toShare, undefined);
      assert.deepEqual(toRead, [
        'HKQuantityTypeIdentifierStepCount',
        'HKQuantityTypeIdentifierDistanceWalkingRunning',
      ]);
    },
    queryStatisticsForQuantity: async (type, stats, opts) => {
      assert.deepEqual(opts.filter.date, { startDate: start, endDate: end });
      return type.endsWith('StepCount') ? { sumQuantity: { quantity: 0 } } : {};
    },
  });
  assert.deepEqual(await read(true, start, end), {
    steps: 0,
    meters: undefined,
  });
  await read(false, start, end);
  assert.equal(asked, 1);
});
test('Health Connect respects partial access and rechecks revocation', async () => {
  const reads = [];
  const read = reader('android', {
    initialize: async () => true,
    requestPermission: async (grants) => {
      assert.deepEqual(
        grants.map((g) => g.accessType),
        ['read', 'read'],
      );
      return [grants[1]];
    },
    getGrantedPermissions: async () => [],
    aggregateRecord: async (req) => {
      reads.push(req.recordType);
      return { DISTANCE: { inMeters: 1200 } };
    },
  });
  assert.deepEqual(await read(true, start, end), {
    steps: undefined,
    meters: 1200,
  });
  assert.deepEqual(await read(false, start, end), {
    steps: undefined,
    meters: undefined,
  });
  assert.deepEqual(reads, ['Distance']);
});
test('unavailable providers never start a query', async () => {
  await assert.rejects(
    reader('ios', { isHealthDataAvailable: () => false })(true, start, end),
    /Unavailable/,
  );
  await assert.rejects(
    reader('android', { initialize: async () => false })(true, start, end),
    /Unavailable/,
  );
});
