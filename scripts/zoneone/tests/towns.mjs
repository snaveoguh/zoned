import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stops,
  briefs,
  advance,
} from '../../../public/zoneone/js/features/towns/stops.js';
import { parcel } from '../../../public/zoneone/js/features/wilds/plan.js';
test('Rail stations have open parcels and independent single-pay shifts', () => {
  const shift = stops.map(() => 0);
  const kinds = new Set();
  for (const { id, x, z } of stops) {
    const tile = parcel(x, z);
    kinds.add(tile.kind);
    assert.equal(tile.plots.length, 0);
    assert.ok(!tile.forest && !tile.village);
    assert.deepEqual(
      Array.from({ length: 5 }, () => advance(shift, id)),
      [0, 0, 0, briefs[id].fee, 0],
    );
  }
  assert.equal(kinds.size, 3);
});
