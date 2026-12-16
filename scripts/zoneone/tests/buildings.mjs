import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  buildings,
  buildPlot,
  buildingAt,
  forestTrunks,
} from '../../../public/zoneone/js/features/catalog/buildings.js';
import { parcel } from '../../../public/zoneone/js/features/wilds/plan.js';

test('each building kit yields a distinct, finite set of meshes even without tint', () => {
  const seen = new Set();
  for (const spec of buildings) {
    const digest = createHash('sha256');
    buildPlot(
      spec,
      { x: 18, z: 18, w: 11, h: 37, d: 16 },
      [0.2, 0.4, 0.3],
      true,
      (shape, x, y, z, w, h, d, c) => {
        assert.ok([x, y, z, w, h, d, ...c].every(Number.isFinite));
        assert.ok(w > 0 && h > 0 && d > 0);
        digest.update(JSON.stringify([shape, x, y, z, w, h, d]));
      },
    );
    seen.add(digest.digest('hex'));
  }
  assert.equal(seen.size, 500);
});
test('all kits are reachable, grove leaves a clear perimeter and centre', () => {
  const ids = new Set();
  for (let x = -56; x <= 56; x++)
    for (let z = -56; z <= 56; z++) {
      const { plots, kind, forest } = parcel(x, z);
      plots.forEach((p, i) => ids.add(buildingAt(x, z, i, kind).id));
      if (forest)
        for (const t of forestTrunks(x, z)) {
          assert.ok(Math.min(t.x, t.z, 36 - t.x, 36 - t.z) - t.w / 2 >= 4);
          assert.ok(Math.hypot(t.x - 18, t.z - 18) - t.w / 2 > 6);
        }
    }
  assert.equal(ids.size, 500);
});
