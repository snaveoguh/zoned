import test from 'node:test';
import assert from 'node:assert/strict';
import { suspension } from '../../../public/zoneone/js/features/driving/suspension.js';
import { advance } from '../../../public/zoneone/js/features/driving/drive.js';

for (const hz of [20, 60, 144]) {
  test('suspension drops, rebounds, and settles at ' + hz + ' Hz', () => {
    const car = { s: 0, x: 0, speed: 0, yaw: 0 },
      body = suspension();
    const q = body.update(car, 0, 0, () => 3);
    for (let j = 0; j < hz / 5; j++) body.update(car, 0, 1 / hz, () => 2);
    assert.ok(q.airborne && q.vy < -1.89 && q.y > 2.65 && q.y < 2.84);
    assert.ok(q.wheels.every((x) => x === -0.105));
    let low = 2,
      high = 2;
    for (let j = 0; j < hz * 2; j++) {
      body.update(car, 0, 1 / hz, () => 2);
      low = Math.min(low, q.y);
      if (low < 1.95) high = Math.max(high, q.y);
    }
    assert.ok(low < 1.95 && high > 2.005 && !q.airborne);
    assert.ok(Math.abs(q.y - 2) < 0.001);
    body.reset();
    body.update(car, 0, 0, () => 121);
    assert.equal(q.y, 121);
    assert.equal(q.vy, 0);
  });
  test(
    'load shifts under acceleration, cornering and braking at ' + hz + ' Hz',
    () => {
      const car = { s: 0, x: 0, speed: 10, yaw: 0 },
        body = suspension();
      const flat = () => 0;
      const q = body.update(car, 0, 0, flat);
      for (let j = 1; j <= hz / 2; j++) {
        car.speed += 10 / hz;
        body.update(car, (0.5 * j) / hz, 1 / hz, flat);
      }
      assert.ok(q.pitch < -0.01 && q.bank > 0.015);
      assert.ok(q.wheels[0] > q.wheels[2]);
      for (let j = 1; j <= hz / 2; j++) {
        car.speed -= 15 / hz;
        body.update(car, 0.25, 1 / hz, flat);
      }
      assert.ok(q.pitch > 0.01);
    },
  );
}
test('a coasting car gains speed on steep descents and loses it climbing', () => {
  function drive(grade) {
    const car = {
      grade,
      s: 0,
      x: 0,
      roll: 0,
      steer: 0,
      speed: 10,
      slip: 0,
      yaw: 0,
    };
    advance(car, { gas: 0, turn: 0 }, 0.05, (s, x) => ({ s, x }));
    return car.speed;
  }
  assert.ok(drive(-0.24) > 10 && drive(0) < 10 && drive(0.24) < drive(0));
});

for (const hz of [20, 60, 144]) {
  test('kerb loads the wheels, rebounds once and settles at ' + hz + ' Hz', () => {
    const car = { s: 0, x: 0, speed: 12, yaw: 0 };
    const body = suspension();
    const q = body.update(car, 0, 0, () => 0);
    const kerb = () => 0.075;
    let peak = 0;
    for (let i = 0; i < hz * 2; i++) {
      body.update(car, 0, 1 / hz, kerb);
      peak = Math.max(peak, q.y);
      for (const wheel of q.wheels)
        assert.ok(Math.abs(q.y + wheel - kerb()) < 0.0001);
    }
    assert.ok(peak > 0.087 && peak < 0.098);
    assert.ok(Math.abs(q.y - kerb()) < 0.0001);
    // A sudden tall lip bottoms the springs without a frame below ground.
    body.update(car, 0, 1 / hz, () => 0.24);
    assert.ok(q.y + q.wheels[0] >= 0.23999 && q.vy < 3);
  });
}

test('body rotation alone does not throw load to the outside of a drift', () => {
  const car = { s: 0, x: 0, speed: 18, yaw: 0, slip: 0 };
  const body = suspension();
  const flat = () => 0;
  const q = body.update(car, 0, 0, flat);
  for (let i = 0; i < 30; i++) {
    car.yaw = car.slip = i / 60;
    body.update(car, car.yaw, 1 / 60, flat);
  }
  assert.ok(Math.abs(q.bank) < 0.0001);
  for (let i = 0; i < 24; i++) {
    car.slip -= 0.01;
    body.update(car, car.yaw, 1 / 60, flat);
  }
  assert.ok(q.bank > 0.055 && q.wheels[0] > q.wheels[1]);
});
