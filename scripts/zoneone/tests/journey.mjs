import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  flow,
  follow,
  landing,
  nextExit,
  span,
} from '../../../public/zoneone/js/features/driving/junctions.js';

test('Halo sectors wrap in either direction and cannot cross a closed gate', () => {
  const gates = [700, 1220, 1740, 2260];
  for (let paid = 0; paid <= 4; paid++) {
    for (let i = -24; i < 48; i++) {
      const s = i * span;
      const { index, at, open } = nextExit(s, paid);
      const street = landing(index, paid, gates, 3100);
      assert.equal(index, ((i % 6) + 6) % 6);
      assert.ok(at > s && at <= s + span);
      assert.equal(open, street !== null);
      if (open) assert.ok(street < (gates[paid] ?? 3100));
    }
  }
});
test('traffic leaves a passing lane, queues behind stopped cars and limits following speed', () => {
  const delays = new Map();
  for (let i = 0; i < 600; i++) {
    const cars = flow(0, i * 0.05, 0, -2, delays);
    assert.ok(
      cars.every((c) => c.lane !== 2 && (c.lane !== -2 || Math.abs(c.s) > 5.9)),
    );
  }
  const car = { s: 5, x: 6, speed: 72 };
  follow(car, [{ s: 9, lane: 6, speed: 33 }]);
  assert.equal(car.speed, 33);
  assert.equal(car.s, 4);
});

import { advance } from '../../../public/zoneone/js/features/driving/drive.js';
import { edge } from '../../../public/zoneone/js/features/driving/orbit.js';
test('a selected exit cannot be missed between frames at different frame rates', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.05]) {
    const car = { s: 0, x: -2, speed: 0, steer: 0, yaw: 0, slip: 0, roll: 0 };
    const selected = nextExit(0, 0);
    const delays = new Map();
    let time = 0;
    while (car.s < selected.at && time < 16) {
      advance(car, { gas: 1, turn: 0, sprint: true, highway: true }, dt, edge);
      time += dt;
      follow(car, flow(car.s, time, 0, car.x, delays));
    }
    assert.ok(car.s >= selected.at && car.s - selected.at <= 72 * dt);
    assert.ok(time > 10 && time < 13);
  }
});
