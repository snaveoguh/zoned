import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('Worker GLB contains one articulated skeleton shared across three skinned surfaces', () => {
  const model = readFileSync(
    new URL(
      '../../../public/zoneone/assets/player/worker.glb',
      import.meta.url,
    ),
  );
  const gltf = JSON.parse(
    model.toString('utf8', 20, 20 + model.readUInt32LE(12)),
  );
  assert.equal(gltf.skins.length, 1);
  assert.equal(gltf.skins[0].joints.length, 15);
  const names = gltf.nodes.map((n) => n.name);
  for (const n of ['Face', 'Canvas', 'Hands']) {
    const m = gltf.nodes[names.indexOf(n)];
    assert.equal(m.skin, 0);
    const attrs = gltf.meshes[m.mesh].primitives[0].attributes;
    for (const a of ['COLOR_0', 'WEIGHTS_0', 'JOINTS_0', 'NORMAL'])
      assert.equal(
        gltf.accessors[attrs[a]].count,
        gltf.accessors[attrs.POSITION].count,
      );
  }
  for (const s of ['L', 'R']) {
    const elbow = gltf.nodes[names.indexOf(s + 'Elbow')];
    assert.ok(elbow.children.includes(names.indexOf(s + 'Wrist')));
  }
});
