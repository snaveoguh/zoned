import test from 'node:test';
import assert from 'node:assert/strict';
import { patrol, foot, bend, LINK } from '../../../public/zoneone/js/features/robodog/gait.js';

test('servo feet plant and stay within reach around the skylight', () => {
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const start = side === end ? 0.295 : 0;
      assert.deepEqual(foot(start, side, end), foot(start + 0.1, side, end));
      for (let t = 0; t < 15; t += 0.01) {
        const p = patrol(t),
          a = foot(t, side, end),
          c = Math.cos(p.yaw),
          h = Math.sin(p.yaw);
        assert.ok(a.x < 2.3 || a.x > 4 || a.z < 5.8 || a.z > 7.4);
        const d = Math.hypot(
          p.x + side * 0.245 * c + end * 0.32 * h - a.x,
          0.655 - a.y,
          p.z + end * 0.32 * c - side * 0.245 * h - a.z,
        );
        assert.ok(Math.abs(Math.hypot(d / 2, bend(d)) - LINK) < 1e-6);
      }
    }
});
