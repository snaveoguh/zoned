import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parcel,
  collide,
} from '../../../public/zoneone/js/features/wilds/plan.js';
test('stable districts in every direction, with an unobstructed way around each parcel', () => {
  const kinds = new Set();
  for (let x = -25; x <= 25; x++)
    for (let z = -25; z <= 25; z++) {
      const t = parcel(x, z);
      kinds.add(t.kind);
      assert.deepEqual(parcel(x, z), t);
      for (const b of t.plots) {
        assert.ok(
          b.x - b.w / 2 >= 1 &&
            b.z - b.d / 2 >= 1 &&
            b.x + b.w / 2 <= 35 &&
            b.z + b.d / 2 <= 35,
        );
        const p = { x: b.x, z: b.z };
        collide(p, t.plots);
        assert.ok(
          Math.abs(p.x - b.x) >= b.w / 2 || Math.abs(p.z - b.z) >= b.d / 2,
        );
      }
    }
  assert.equal(kinds.size, 5);
});
