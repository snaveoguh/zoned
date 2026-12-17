import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trace } from '../../../public/zoneone/js/features/towns/trace.js';
test('Nora needs independent proof from three towns even with two jobs in one town', () => {
  const state = { towns: { shift: [4, 3, 0] }, rebels: { stages: [3, 3, 2] } };
  assert.equal(trace({}).count, 0);
  assert.deepEqual(
    trace(state).missing.map((s) => s.name),
    ['Night Loom'],
  );
  assert.doesNotMatch(trace(state).record, /Ward 33/);
  state.towns.shift[2] = 4;
  assert.match(trace(state).record, /Ward 33/);
});
