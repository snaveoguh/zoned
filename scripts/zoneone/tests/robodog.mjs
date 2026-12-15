import test from 'node:test';
import assert from 'node:assert/strict';
import { patrol, foot, bend, LINK, SCALE, CYCLE } from '../../../public/zoneone/js/features/robodog/gait.js';

test('servo feet plant and stay within reach clear of the landing', () => {
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const start = side === end ? CYCLE / 2 : 0;
      assert.deepEqual(foot(start, side, end), foot(start + 0.1, side, end));
      for (let t = 0; t < 15; t += 0.01) {
        const p = patrol(t),
          a = foot(t, side, end),
          c = Math.cos(p.yaw),
          h = Math.sin(p.yaw);
        // Include the outer toes and heels. Testing the ankle alone misses
        // a planted foot overhanging the opening after the scale change.
        for (const sideOffset of [-0.08, 0.08])
          for (const along of [-0.08, 0.19]) {
            const x = a.x + SCALE * (sideOffset * c + along * h);
            const z = a.z + SCALE * (along * c - sideOffset * h);
            assert.ok(x > 0 && x < 13 && z > 0 && z < 9);
            assert.ok(x > 4.5, "keep Maya and the roof exit clear");
            assert.ok(x < 2.4 || x > 3.9 || z < 5.9 || z > 7.3);
          }
        const d = Math.hypot(
          p.x + side * 0.245 * SCALE * c + end * 0.32 * SCALE * h - a.x,
          0.64 * SCALE + 0.09 - a.y,
          p.z + end * 0.32 * SCALE * c - side * 0.245 * SCALE * h - a.z,
        );
        assert.ok(Math.abs(Math.hypot(d / 2, bend(d)) - LINK) < 1e-6);
      }
    }
});
