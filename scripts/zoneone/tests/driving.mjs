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

for (const hz of [20, 60, 144]) {
  test(
    'a handbrake tap breaks traction and opposite lock catches it at ' +
      hz +
      'Hz',
    () => {
      const c = { ...initial(), speed: 16 };
      function hold(turn, brake, duration) {
        for (let i = 0; i < Math.round(hz * duration); i++)
          advance(c, { turn, gas: 1, brake }, 1 / hz, straight);
      }
      hold(1, true, 0.2);
      hold(1, false, 0.45);
      assert.ok(c.slip > 0.32 && c.slip < 0.45 && c.speed > 14);
      hold(-1, false, 0.25);
      hold(0, false, 0.45);
      assert.ok(Math.abs(c.slip) < 0.01 && c.speed > 20);
    },
  );
}
test('releasing the wheel retains world heading as the highway bends', () => {
  const c = { ...initial(), speed: 13, yaw: 0.18 };
  const frame = (s) => ({ yaw: s * 0.005 });
  const heading = c.yaw + frame(c.s).yaw;
  advance(c, { highway: true, turn: 0, gas: 1 }, 1, straight, frame);
  assert.ok(Math.abs(c.yaw + frame(c.s).yaw - heading) < 1e-8 && c.x > 1);
});
