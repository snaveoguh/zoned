import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cycle,
  plant,
  solveLeg,
  armSwing,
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

test('The stance ankle holds its floor point as the hip shifts and turns, then releases', () => {
  for (const hz of [20, 60, 144]) {
    const foot = gait().feet[1];
    for (let i = 0; i <= hz; i++) {
      const t = i / hz;
      const phase = 1.2 * (t - 0.5);
      const x = 0.1 + 0.026 * Math.sin(t * Math.PI),
        z = 0.24 * t;
      const yaw = 0.16 * t;
      plant(foot, phase, 0, 1, x, z, yaw, 0, 0.12 - 0.24 * t);
      const wx = x + foot.width * Math.cos(yaw) + foot.reach * Math.sin(yaw);
      const wz = z - foot.width * Math.sin(yaw) + foot.reach * Math.cos(yaw);
      assert.ok(Math.hypot(wx - 0.1, wz - 0.12) < 1e-6);
      assert.ok(Math.abs(yaw + foot.correction) < 1e-6);
    }
    plant(foot, Math.PI, 0, 1, 0.1, 0.24, 0.16, 0.03, 0);
    assert.ok(!foot.planted);
    assert.equal(foot.correction, 0);
    assert.equal(foot.width, 0.03);
  }
});

test('Knee solve reaches a planted boot using both off-axis GLB bind offsets', () => {
  for (const [drop, x, z] of [
    [0.837, 0.015, 0],
    [0.77, -0.052, 0.32],
    [0.687, 0.072, -0.46],
    [0.43, 0.1, 0.14],
  ]) {
    const { hip, knee, roll } = solveLeg(drop, x, z);
    // Independent forward kinematics with the actual rest vectors.
    const down =
      0.43 * Math.cos(hip) +
      0.01 * Math.sin(hip) +
      0.421 * Math.cos(hip + knee) -
      0.015 * Math.sin(hip + knee);
    const forward =
      -0.43 * Math.sin(hip) +
      0.01 * Math.cos(hip) -
      0.421 * Math.sin(hip + knee) -
      0.015 * Math.cos(hip + knee);
    assert.ok(Math.abs(down * Math.cos(roll) - drop) < 1e-6);
    assert.ok(Math.abs(down * Math.sin(roll) - x) < 1e-6);
    assert.ok(Math.abs(forward - z) < 1e-6);
  }
});

test('Arms counter the legs and the elbow follows the shoulder without a phase seam', () => {
  for (const run of [0, 0.5, 1]) {
    const swing = (phase, s = 1) => armSwing(phase, s, 1, run, 1);
    const pose = swing(0.14);
    assert.ok(pose.elbow > 0);
    assert.ok(swing(Math.PI * 0.5).shoulder < -0.3);
    assert.ok(swing(Math.PI * 0.5, -1).shoulder > 0.3);
    for (const joint of ['shoulder', 'elbow', 'wrist']) {
      assert.ok(Math.abs(swing(0)[joint] - swing(2 * Math.PI)[joint]) < 1e-6);
    }
  }
});

test('A reversal braces the body, stopping and teleporting release support', () => {
  for (const hz of [20, 60, 144]) {
    const p = player(),
      g = gait(),
      dt = 1 / hz;
    let pose = g.advance(p, dt),
      peak = 0;
    for (let i = 0; i < hz; i++) {
      p.pos.z += dt * 1.6;
      g.advance(p, dt);
    }
    for (let i = 0; i < hz; i++) {
      p.pos.z -= dt * 1.6;
      peak = Math.max(peak, g.advance(p, dt).brake);
    }
    assert.ok(peak > 0.1 && pose.brake < 0.001);
    for (let i = 0; i < hz; i++) g.advance(p, dt);
    assert.ok(pose.move < 0.001);
    const foot = g.feet[0];
    plant(foot, 0, 0, 1, 0, 0, 0, 0, 0);
    assert.equal(foot.planted, true);
    p.pos.z -= 8;
    g.advance(p, dt);
    assert.equal(foot.planted, false);
    assert.equal(pose.phase, 0);
  }
});

test('Turning in place shuffles the feet but never counts as a braking sprint', () => {
  const g = gait(),
    p = player(),
    pose = g.advance(p, 1 / 60);
  for (let i = 0; i < 45; i++) {
    p.yaw += 0.065;
    g.advance(p, 1 / 60);
  }
  assert.ok(pose.pivot > 0.6 && pose.phase > 1);
  assert.equal(pose.brake, 0);
  assert.equal(pose.run, 0);
  assert.equal(pose.move, 0);
});
