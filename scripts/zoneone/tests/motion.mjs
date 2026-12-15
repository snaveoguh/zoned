import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cycle,
  gait,
} from '../../../public/zoneone/js/features/player/gait.js';
const player = () => ({
  pos: { x: 0, z: 0 },
  yaw: -Math.PI,
  crouch: 0,
  grounded: true,
});
test('walk stance moves the boot against travel, lift is continuous on toe off', () => {
  for (const run of [0, 0.4, 1]) {
    const a = Math.PI * (0.5 - 0.18 * run);
    const [x, lift] = cycle(a / 2, run);
    assert.ok(Math.abs(x + 0.5) < 1e-6);
    assert.equal(lift, 0);
    assert.ok(Math.abs(cycle(a + 1e-5, run)[0] + 1) < 1e-6);
    assert.equal(cycle(Math.PI, run)[1], 1);
  }
});
test('wall contact settles stride, camera wrap takes the shortest path and teleports reset the pose', () => {
  const p = player(),
    g = gait(),
    dt = 1 / 60;
  const pose = g.advance(p, dt);
  for (let i = 0; i < 60; i++) {
    p.pos.x += 1.6 * dt;
    g.advance(p, dt);
  }
  assert.ok(pose.lateral > 0.98 && pose.turn > 0.5 && pose.move > 0.99);
  const phase = pose.phase;
  p.yaw += Math.PI * 2;
  for (let i = 0; i < 60; i++) g.advance(p, dt);
  assert.ok(pose.move < 0.001 && Math.abs(phase - pose.phase) < 0.001);
  p.pos.x += 2;
  g.advance(p, dt);
  assert.equal(pose.phase, 0);
});
test('jump bends the knees and landing compresses then recovers', () => {
  const p = player(),
    g = gait();
  p.grounded = false;
  const pose = g.advance(p, 0.05);
  for (let i = 0; i < 8; i++) g.advance(p, 0.05);
  assert.ok(pose.air > 0.98);
  p.grounded = true;
  g.advance(p, 0.05);
  assert.ok(pose.compression > 0.06);
  for (let i = 0; i < 20; i++) g.advance(p, 0.05);
  assert.ok(pose.compression < 0.001);
});

test('full sprint settles near 194 steps per minute at multiple frame rates', () => {
  for (const hz of [20, 60, 144]) {
    const p = player(),
      g = gait();
    let last = 0,
      steps = 0;
    for (let i = 0; i < 4 * hz; i++) {
      p.pos.z += 4.4 / hz;
      const { phase } = g.advance(p, 1 / hz);
      if (i >= hz)
        steps += ((phase - last + 2 * Math.PI) % (2 * Math.PI)) / Math.PI;
      last = phase;
    }
    assert.ok(Math.abs(steps * 20 - 194) < 1);
  }
});
