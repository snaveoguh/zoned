import test from 'node:test';
import assert from 'node:assert/strict';
import { skating } from '../../../public/zoneone/js/features/skate/motor.js';
function fixture(hz = 60, slope = 0) {
  const p = { yaw: 0, grounded: true, keys: {}, vel: { x: 0, y: 0, z: 0 } },
    s = { total: 0 };
  const logs = [];
  const drive = skating(
    p,
    s,
    () => slope,
    (...event) => logs.push(event),
  );
  let y = 0;
  function ride(seconds, keys) {
    p.keys = keys;
    for (let n = 0; n < Math.round(hz * seconds); n++) {
      drive(1 / hz);
      y += p.vel.y / hz;
      if (y <= 0) {
        y = 0;
        p.grounded = true;
        p.vel.y = 0;
      }
    }
    return Math.hypot(p.vel.x, p.vel.z);
  }
  return { ride, p, s, logs };
}
test('rolling momentum, slope acceleration, carving and braking', () => {
  const { ride, p } = fixture();
  const top = ride(3, { KeyW: true, ShiftLeft: true });
  const coast = ride(0.4, { KeyD: true });
  assert.ok(top > 8 && coast < top && coast > top * 0.81 && p.yaw < 0);
  assert.equal(ride(2, { KeyS: true }), 0);
  assert.ok(fixture(60, -0.3).ride(1, {}) > 1.5);
});
test('pop release chains clean flips and a late flip loses momentum', () => {
  for (const hz of [20, 60, 144]) {
    const { ride, s, logs } = fixture(hz);
    ride(0.5, { Space: true });
    ride(1 / hz, { KeyA: true });
    ride(1, {});
    assert.deepEqual(logs[0], ['Kickflip', 280]);
    ride(0.5, { Space: true });
    ride(1 / hz, { KeyD: true, KeyS: true });
    ride(1, {});
    assert.equal(s.combo, 2);
    assert.equal(logs[1][0], 'Varial');
    const before = s.total;
    ride(0.5, { Space: true });
    ride(0.68, {});
    ride(0.5, { Space: true });
    assert.equal(s.total, before);
    assert.equal(s.combo, 0);
  }
});
