import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('The rain outfit keeps the skinned worker within the character mesh budget', () => {
  const bytes = readFileSync(
    new URL(
      '../../../public/zoneone/assets/player/worker.glb',
      import.meta.url,
    ),
  );
  const doc = JSON.parse(
    bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)),
  );
  assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(bytes.length < 1024 * 1024);
  const surfaces = doc.meshes.flatMap((m) => m.primitives);
  assert.equal(surfaces.length, 3);
  assert.ok(
    surfaces.reduce((sum, p) => sum + doc.accessors[p.indices].count / 3, 0) <
      60000,
  );
  assert.deepEqual(
    doc.skins[0].joints.slice(0, 3).map((i) => doc.nodes[i].name),
    ['Pelvis', 'Spine', 'Skull'],
  );
});
