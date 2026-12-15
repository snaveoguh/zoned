import test from 'node:test';
import assert from 'node:assert/strict';
import { advance } from '../../../public/zoneone/js/features/driving/drive.js';
const straight = (s, x) => ({ s, x });
const initial = () => ({
  s: 9,
  x: 0,
  speed: 0,
  roll: 0,
  steer: 0,
  yaw: 0,
  slip: 0,
});
for (const hz of [20, 60, 144])
  test('driving, braking, reversing and a closed gate at ' + hz + 'Hz', () => {
    const c = initial();
    function drive(gas, seconds, brake = false, turn = 0, limit = straight) {
      for (let i = 0; i < hz * seconds; i++)
        advance(c, { gas, turn, brake, sprint: true }, 1 / hz, limit);
    }
    drive(1, 2);
    assert.ok(c.s > 30 && c.s < 32 && c.roll > 0);
    drive(0, 2, true);
    assert.equal(c.speed, 0);
    const stop = c.s;
    drive(-1, 1, false, 1);
    assert.ok(c.s < stop && c.yaw < 0);
    Object.assign(c, initial());
    drive(1, 4, false, 0, (s, x) => ({ s: Math.min(31, s), x }));
    assert.equal(c.s, 31);
  });
