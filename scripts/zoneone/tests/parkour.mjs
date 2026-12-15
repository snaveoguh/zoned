import test from 'node:test';
import assert from 'node:assert/strict';
import {
  lowVault,
  vaultPoint,
} from '../../../public/zoneone/js/features/parkour/path.js';
const box = (x, y, z, X, Y, Z) => ({
  min: { x, y, z },
  max: { x: X, y: Y, z: Z },
});
const floor = box(-3, -0.3, -3, 4, 0, 4),
  crate = box(0.58, 0, -0.45, 1.02, 0.69, 0.45),
  p = { x: 0, y: 0, z: 0 };
test('a low vault clears both edges of the crate and finishes on the floor', () => {
  const v = lowVault([floor, crate], p, 1, 0);
  assert.ok(v && v.length > 1.4);
  for (let i = 0; i <= 100; i++) {
    const [x, y] = vaultPoint(v, i / 100);
    if (x > 0.32 && x < 1.28) assert.ok(y >= 0.69);
  }
  assert.ok(Math.abs(vaultPoint(v, 1)[1]) < 0.001);
});
test('no auto vault through a ceiling, into a wall or off a sill', () => {
  for (const blockers of [
    [],
    [floor, box(1.27, 0, -0.2, 2, 2, 0.2)],
    [floor, box(0.6, 1.3, -0.2, 1, 2, 0.2)],
  ]) {
    assert.equal(lowVault([crate, ...blockers], p, 1, 0), null);
  }
});

test('a sliver of floor past an obstacle cannot support the landing stride', () => {
  const ledge = box(-2, -0.3, -1, 1.64, 0, 1);
  assert.equal(lowVault([ledge, crate], p, 1, 0), null);
});
