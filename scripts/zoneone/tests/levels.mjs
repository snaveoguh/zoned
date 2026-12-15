import test from 'node:test';
import assert from 'node:assert/strict';
import { profile } from '../../../public/zoneone/js/features/route/levels.js';
import { offsetsFor } from '../../../public/zoneone/js/features/route/blocks.js';
const gates = [724, 1244, 1764, 2284],
  blocks = offsetsFor(gates);
const { height, hills } = profile(blocks, gates, [1350, 1650], 3144);
test('level crossings, raised pavements and treads that match the parallel ramp', () => {
  for (const base of blocks) {
    for (const dz of [24, 46, 70])
      for (const x of [0, 14, 28, 29.5]) assert.equal(height(base + dz, x), 0);
    assert.ok(height(base + 35) > 0);
    for (let i = 0; i <= 460; i++) {
      const s = base + 24 + i * 0.1,
        stair = height(s, 29.4),
        ramp = height(s, 28);
      assert.equal(stair, height(s, -29.4));
      assert.ok(stair >= ramp && stair - ramp < 0.18);
      assert.equal(height(s, 14), 0);
    }
  }
  assert.ok(hills.some((h) => h.height > 2.5));
  for (const gate of gates) assert.equal(height(gate), 0);
});
