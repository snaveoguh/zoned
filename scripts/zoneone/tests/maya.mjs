import test from 'node:test';
import assert from 'node:assert/strict';
import { navigation } from '../../../public/zoneone/js/features/maya/path.js';
test('Maya takes a detour around furniture', () => {
  const path = navigation(
    [{ min: { x: 2, y: 0, z: 2 }, max: { x: 3, y: 1, z: 4 } }],
    { x: 0, y: 0, z: 0 },
  );
  const route = path({ x: 1, z: 3 }, { x: 4, z: 3 });
  assert.ok(route.some((p) => p.z < 1.8 || p.z > 4.2));
  assert.ok(
    route.every((p) => p.x < 1.78 || p.x > 3.22 || p.z < 1.78 || p.z > 4.22),
  );
});
import { readFileSync } from 'node:fs';
test('all 21 clips retain hip displacement without rescaling limbs', () => {
  const data = readFileSync(
    new URL('../../../public/zoneone/assets/maya/maya.glb', import.meta.url),
  );
  const doc = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  assert.equal(doc.animations.length, 21);
  for (const clip of doc.animations) {
    const translations = clip.channels.filter(
      (c) => c.target.path === 'translation',
    );
    assert.deepEqual(
      translations.map((c) => doc.nodes[c.target.node].name),
      ['hips'],
    );
    assert.ok(!clip.channels.some((c) => c.target.path === 'scale'));
    for (const c of clip.channels.filter((c) => c.target.path === 'rotation')) {
      const a = doc.accessors[clip.samplers[c.sampler].output];
      assert.ok(a.normalized || a.componentType === 5126);
    }
  }
});
test('Maya walks across open space without cardinal grid pivots', () => {
  const path = navigation([], { x: 0, y: 60, z: 0 });
  assert.deepEqual(path({ x: 1, z: 1 }, { x: 6, z: 4 }), [{ x: 6, z: 4 }]);
});
test('Maya waits when the next room is blocked', () => {
  const path = navigation(
    [{ min: { x: 3, y: 60, z: 0 }, max: { x: 4, y: 62, z: 9 } }],
    { x: 0, y: 60, z: 0 },
  );
  assert.deepEqual(path({ x: 1, z: 1 }, { x: 6, z: 4 }), []);
});
