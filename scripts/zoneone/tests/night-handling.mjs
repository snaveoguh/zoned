import test from 'node:test';
import assert from 'node:assert/strict';
import { drive } from '../../../public/zoneone/js/features/night/handling.js';

const coupe = (speed = 0) => ({ x: 2, z: 0, yaw: Math.PI / 2, speed });
function run(car, input, seconds, fps = 60) {
  for (let frame = 0; frame < Math.round(seconds * fps); frame++)
    drive(car, input, 1 / fps);
  return car;
}
test('Throttle lifts the nose, foot braking dips it, reverse waits for a stop', () => {
  const c = run(coupe(), { gas: 1 }, 0.5);
  assert.ok(c.pitch < -0.005 && c.spin > 0 && c.x > 2);
  const stop = c.speed / 11.4;
  run(c, { brake: 1 }, stop + 0.05);
  assert.ok(c.braking && c.pitch > 0.005 && c.speed === 0);
  const atRest = c.x;
  run(c, { brake: 1 }, 0.6);
  assert.ok(c.speed < 0 && c.x < atRest && !c.braking);
  run(c, { gas: 1 }, 0.8);
  assert.ok(c.speed > 0);
});
test('Steering follows the nose, reverses with travel and softens at speed', () => {
  const slow = run(coupe(4), { steer: 1 }, 0.45);
  const fast = run(coupe(16), { steer: 1 }, 0.45);
  const reverse = run(coupe(-4), { steer: 1 }, 0.45);
  assert.ok(slow.z > 0 && slow.yaw < Math.PI / 2 && slow.steer < 0);
  assert.ok(reverse.yaw > Math.PI / 2 && reverse.spin < 0);
  assert.ok(Math.abs(slow.steer) > 2 * Math.abs(fast.steer));
  assert.ok(fast.roll < -0.01 && fast.yawRate < 0);
});
test('Wet handbrake slide sheds speed and recovers grip smoothly', () => {
  // Keep this trial on the flat return street, clear of the kerbs.
  const c = run({ ...coupe(12), x: -60 }, { steer: -1, handbrake: true }, 0.7);
  const normal = run({ ...coupe(12), x: -60 }, { steer: -1 }, 0.7);
  assert.ok(c.slip > normal.slip * 2 && c.speed < normal.speed);
  run(c, {}, 1);
  assert.ok(Math.abs(c.slip) < 0.005 && Math.abs(c.roll) < 0.01);
});
test('Shared four-corner springs react to kerbs and settle under gravity', () => {
  const c = coupe();
  drive(c, {}, 0);
  const ride = c.y;
  c.z = 3.65;
  run(c, {}, 0.2);
  assert.ok(Math.abs(c.roll) > 0.01 && c.wheels.length === 4);
  c.z = 4.9;
  run(c, {}, 1.5);
  assert.ok(c.y > ride + 0.045 && Math.abs(c.roll) < 0.005);
  assert.ok(c.wheels.every((w) => Math.abs(w) < 0.01));
});
test('24 Hz and 120 Hz use the same handling substeps', () => {
  const trial = (fps) => {
    const c = run(coupe(), { gas: 1 }, 2, fps);
    run(c, { gas: 1, steer: 0.4 }, 0.5, fps);
    return run(c, { steer: -1, handbrake: true }, 0.5, fps);
  };
  assert.deepEqual(trial(24), trial(120));
});

test('Return lanes ride flat off both ends and north of the shops', () => {
  for (const [x, z] of [
    [-10, 1],
    [120, 3],
    [52, -12],
  ]) {
    const c = { ...coupe(), x, z };
    drive(c, {}, 0);
    assert.ok(Math.abs(c.y + 0.037 + 0.004 * 1.08) < 0.0021);
  }
});

test('A short handbrake flick holds a powered drift, opposite steering catches it', () => {
  for (const steer of [-1, 1]) {
    const c = { ...coupe(9), z: -36 };
    run(c, { steer, gas: 1, handbrake: true }, 0.1);
    run(c, { steer, gas: 1 }, 0.7);
    assert.ok(c.speed > 9 && c.breakaway > 0.7);
    assert.ok(-steer * c.slip > 0.34 && Math.abs(c.slip) < 0.61);
    const oldX = c.x,
      oldZ = c.z;
    drive(c, { steer: -steer, gas: 1 }, 1 / 60);
    const momentum = Math.atan2(c.x - oldX, c.z - oldZ);
    assert.ok(-steer * (c.yaw - momentum) > 0.3);
    run(c, { steer: -steer, gas: 1 }, 0.3);
    assert.ok(Math.abs(c.slip) < 0.05 && c.breakaway < 0.05);
    run(c, { gas: 1 }, 0.6);
    assert.ok(Math.abs(c.slip) < 0.005);
  }
});

test('Straight stops and parking turns cannot trigger power slides', () => {
  const c = run(coupe(12), { gas: 1, handbrake: true }, 2);
  assert.equal(c.speed, 0);
  assert.equal(c.breakaway, 0);
  assert.equal(c.slip, 0);
  run(c, { gas: 1, steer: 1 }, 0.45);
  run(c, { gas: 1, steer: 1, handbrake: true }, 0.15);
  assert.equal(c.breakaway, 0);
});
