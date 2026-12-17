import test from 'node:test';
import assert from 'node:assert/strict';
import {
  lap,
  frame,
  edge,
} from '../../../public/zoneone/js/features/driving/orbit.js';
import { advance } from '../../../public/zoneone/js/features/driving/drive.js';

test('both outer rails close at the seam and a complete boosted lap stays on the road', () => {
  for (const x of [-13.5, 0, 13.5]) {
    const a = frame(0, x),
      b = frame(lap, x);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) < 0.001);
    for (let i = 0; i < lap; i += 6) {
      const f = frame(i, x);
      assert.ok(f.y > 156 && Math.abs(f.pitch) < 0.07);
      assert.ok(Math.hypot(f.x + 3100, f.z - 1150) > 2100);
    }
  }
  const car = { s: 0, x: -2, yaw: 0, slip: 0, steer: 0, speed: 0, roll: 0 };
  for (let i = 0; i < 4300; i++) {
    advance(
      car,
      {
        highway: true,
        gas: 1,
        turn: i > 200 && i < 214 ? 1 : -3 * car.yaw - 0.015 * car.x,
        sprint: true,
      },
      0.05,
      edge,
    );
    assert.ok(Math.abs(car.x) <= 12.2);
  }
  assert.ok(car.s > lap && car.speed === 72);
});
