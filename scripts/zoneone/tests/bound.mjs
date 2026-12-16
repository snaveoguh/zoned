import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  gait,
  contactArc,
  cycle,
  hipTravel,
} from '../../../public/zoneone/js/features/player/gait.js';
import {
  bound,
  recovery,
  sprintPose,
} from '../../../public/zoneone/js/features/player/sprint.js';

test('A running turn keeps the same stride timing as a straight run', () => {
  for (const hz of [20, 60, 144]) {
    const straight = gait(),
      turning = gait();
    const p = {
      pos: { x: 0, z: 0 },
      yaw: 0,
      grounded: true,
      sprinting: true,
      crouch: 0,
    };
    for (let i = 0; i < hz * 3; i++) {
      p.pos.z -= 6.6 / hz;
      const a = straight.advance(p, 1 / hz);
      const b = turning.advance(
        { ...p, yaw: i < hz * 2 ? 0 : 0.03 * Math.sin((i / hz) * 8) },
        1 / hz,
      );
      // Turning the view should not add a shuffle step at speed.
      assert.ok(Math.abs(a.phase - b.phase) < 0.05);
    }
  }
});

test('Each bound has two unsupported feet at the apex and a different catch height', () => {
  for (const step of [1.36, 1.86, 2.4]) {
    const arc = Math.min(contactArc(1), 0.355 / step);
    function sample(phase) {
      const leap = bound(phase, 1, 1, 0);
      let height = 0.925 + hipTravel(phase, 1) + leap.height;
      for (const side of [-1, 1]) {
        const t = phase + (side < 0 ? Math.PI : 0);
        const swing = recovery(t, arc, leap.strength, side);
        const [sweep, lift] = cycle(t, 1, arc);
        const reach = step * arc * sweep - 0.036 + swing.reach;
        const rise = lift * 0.151 + swing.rise;
        if (Math.abs(Math.sin(phase)) > 0.99) assert.ok(rise > 0.075);
        height = Math.min(
          height,
          0.074 + rise + Math.sqrt(0.848 ** 2 - reach ** 2 - swing.flare ** 2),
        );
      }
      return height;
    }
    const launch = sample(Math.PI * 0.5),
      catchStep = sample(Math.PI * 1.5);
    assert.ok(launch > catchStep + 0.018);
    assert.ok(catchStep > sample(0) + 0.088);
    for (const side of [-1, 1]) {
      for (let i = -99; i <= 99; i++) {
        const stance = recovery(i * 0.01 * Math.PI * arc, arc, 1, side);
        assert.deepEqual(Object.values(stance), [0, 0, 0, 0]);
      }
    }
  }
});

test('The dropped shoulder alternates sides and the head counters the lean', () => {
  const pose = (phase) => {
    const joints = {};
    for (const name of [
      'Spine',
      'Skull',
      'LShoulder',
      'RShoulder',
      'LElbow',
      'RElbow',
      'LWrist',
      'RWrist',
    ])
      joints[name] = { rotation: { x: 0, y: 0, z: 0 } };
    sprintPose(
      joints,
      { sprint: 1, move: 1, air: 0, burst: 0, phase },
      { sprintLean: 0 },
      false,
    );
    return joints;
  };
  const a = pose(0),
    b = pose(Math.PI);
  assert.ok(a.Spine.rotation.z < -0.14 && b.Spine.rotation.z > 0.05);
  assert.ok(a.Skull.rotation.z > 0 && b.Skull.rotation.z < 0);
  assert.ok(
    Math.abs(pose(Math.PI * 2).Spine.rotation.z - a.Spine.rotation.z) < 1e-6,
  );
  assert.ok(
    Math.abs(pose(Math.PI * 0.5).LShoulder.rotation.z) >
      Math.abs(pose(Math.PI * 1.5).RShoulder.rotation.z) + 0.2,
  );
});
