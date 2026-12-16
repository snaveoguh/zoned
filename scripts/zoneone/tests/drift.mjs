import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gait,
  stroll,
} from '../../../public/zoneone/js/features/player/gait.js';

test('forward walk settles at 126 steps/minute independently of render rate', () => {
  for (const hz of [20, 60, 144]) {
    const rig = gait();
    const p = { pos: { x: 0, z: 0 }, grounded: true, crouch: 0, yaw: -Math.PI };
    rig.advance(p, 1 / hz);
    let last = 0,
      angle = 0;
    for (let i = 0; i < 3 * hz; i++) {
      p.pos.z += 1.6 / hz;
      const { phase } = rig.advance(p, 1 / hz);
      angle += (phase - last + 2 * Math.PI) % (2 * Math.PI);
      last = phase;
    }
    assert.ok(Math.abs((angle / Math.PI) * 20 - 126.32) < 0.05);
  }
});
test('shoulders settle asymmetrically and the walk layer fades cleanly', () => {
  const a = stroll(0, 1),
    b = stroll(Math.PI, 1),
    c = stroll(2 * Math.PI, 1);
  assert.ok(a.shoulder > 0 && b.shoulder < 0 && a.shoulder > -b.shoulder);
  for (const k of Object.keys(a)) {
    assert.ok(Math.abs(a[k] - c[k]) < 1e-8);
    assert.ok(Math.abs(stroll(2.1, 0)[k]) === 0);
  }
});

import { drape } from '../../../public/zoneone/js/features/player/drape.js';
test('wind moves the free hem while the belt and hands stay fixed', () => {
  const updated = new Map();
  const position = {
    count: 3,
    getY: (i) => [0.42, 1, 0.4][i],
    getX: () => 0.16,
    getZ: () => -0.17,
    setXYZ: (i, ...xyz) => updated.set(i, xyz),
  };
  const skirt = drape({
    geometry: {
      attributes: { position, skinIndex: { getX: (i) => (i === 2 ? 0 : 1) } },
    },
    skeleton: { bones: [{ name: 'Wrist' }, { name: 'Spine' }] },
  });
  for (let i = 0; i < 60; i++) skirt.update(i / 60, 1 / 60, 0, 0, 0);
  const rest = updated.get(0);
  assert.notEqual(rest[2], -0.17);
  for (let i = 0; i < 45; i++) skirt.update(1 + i / 60, 1 / 60, 4.4, 0, 0);
  assert.ok(updated.get(0)[2] < rest[2] - 0.06);
  assert.deepEqual([...updated.keys()], [0]);
});
