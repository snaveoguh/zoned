import test from 'node:test';
import assert from 'node:assert/strict';
import { carryPath } from '../../../public/zoneone/js/features/maya/lift.js';
test('Maya clears the slab before moving west and returns along the same curve', () => {
  const arc = carryPath(
    [
      { x: 5, z: 4 },
      { x: 4, z: 6 },
      { x: 3, z: 6.6 },
    ],
    { x: 1.49, z: 6.12 },
    2.75,
  );
  for (const hz of [20, 60, 144]) {
    let prev = arc.sample(0);
    for (let i = 1; i < hz * arc.duration; i++) {
      const pt = arc.sample(i / hz);
      if (pt.x < 2.9) assert.ok(pt.y >= 2.75);
      assert.ok(
        Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z) < 6 / hz,
      );
      prev = pt;
    }
  }
  const end = arc.sample(arc.duration);
  assert.ok(Math.abs(end.y - 2.75) < 0.001 && end.x < 2);
});
