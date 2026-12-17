import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFleet,
  traffic,
  constrain,
} from '../../../public/zoneone/js/features/night/traffic.js';

test('Night Swim traffic passes the four kerbside cars in both directions without overlapping', () => {
  const fleet = createFleet();
  const parked = structuredClone(fleet.slice(0, 4));
  assert.equal(fleet.length, 8);
  assert.ok(Math.sin(fleet[0].yaw) > 0.99);
  for (let i = 0; i < 1500; i++) {
    traffic(fleet, null, null, 0.05);
    for (const car of fleet.slice(4)) {
      assert.ok(car.speed > 0);
      assert.equal(constrain(car, fleet, true, false), false);
      assert.ok(Number.isFinite(car.spin));
    }
  }
  for (const car of fleet.slice(4)) assert.ok(car.spin > 500);
  assert.deepEqual(fleet.slice(0, 4), parked);
});

test('Pedestrian crossing stops the lane and moving cars stay claimed after exit', () => {
  const fleet = createFleet();
  const lead = fleet[4];
  traffic(fleet, null, { x: 20, z: -1 }, 6);
  assert.equal(lead.speed, 0);
  assert.ok(lead.braking && lead.x > 23 && lead.x < 24);
  traffic(fleet, null, null, 1);
  assert.ok(lead.x < 23 && lead.speed > 0);
  traffic(fleet, lead, null, 1);
  assert.equal(lead.auto, false);
  lead.speed = 0;
  const pose = { ...lead };
  traffic(fleet, null, null, 22);
  assert.deepEqual(lead, pose);
});

test('Driver impacts stop the car and open streets can supply both boundaries', () => {
  const [parked] = createFleet();
  const player = { x: 5.7, z: 2.7, yaw: Math.PI / 2, speed: 14 };
  assert.ok(constrain(player, [player, parked], true, true));
  assert.ok(player.x < 5.45);
  assert.equal(player.speed, 0);
  const away = { x: 160, z: 20, yaw: 0, speed: 1 };
  assert.equal(constrain(away, [], true, true), false);
  assert.ok(constrain(away, [], true));
  assert.equal(away.x, 160);
  assert.ok(away.z < 2.03);
  assert.ok(constrain(away, []));
  assert.ok(away.x < 138);
});
