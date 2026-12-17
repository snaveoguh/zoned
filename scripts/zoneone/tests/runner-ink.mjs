import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { register } from 'node:module';
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
export function resolve(id,ctx,next){return next(id==='three'?'${base}three.module.min.js':id,ctx)}`),
);
const T = await import('three');
const { outfit } =
  await import('../../../public/zoneone/js/features/player/print.js');
const { drape } =
  await import('../../../public/zoneone/js/features/player/drape.js');
test('Blender export binds by name and the split hem responds to speed', async () => {
  const bytes = await readFile(
    new URL(
      '../../../public/zoneone/assets/player/runner.bin',
      import.meta.url,
    ),
  );
  const names = [
    'Skull',
    'Spine',
    'Pelvis',
    ...['R', 'L'].flatMap((s) =>
      ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle'].map((j) => s + j),
    ),
  ];
  const parts = { Canvas: new T.SkinnedMesh(), Face: new T.SkinnedMesh() };
  for (const mesh of Object.values(parts))
    mesh.skeleton = { bones: names.map((name) => ({ name })) };
  outfit(
    parts,
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  );
  for (const { geometry: g } of Object.values(parts)) {
    const { position: p, skinIndex: j, skinWeight: w } = g.attributes;
    assert.ok(g.index.array.every((i) => i < p.count));
    assert.ok(j.array.every((i) => i < names.length));
    assert.ok(p.array.every(Number.isFinite));
    for (let i = 0; i < p.count; i++)
      assert.ok(Math.abs(w.getX(i) + w.getY(i) - 1) < 1e-5);
  }
  const face = parts.Face.geometry;
  face.computeBoundingBox();
  assert.ok(face.boundingBox.min.z < -0.167);
  const { position: p, skinIndex: j } = parts.Canvas.geometry.attributes;
  const cloth = drape(parts.Canvas),
    start = p.clone();
  for (let t = 1; t <= 30; t++) cloth.update(t / 60, 1 / 60, 7, 0, 0);
  const tails = new Set(),
    sleeves = new Set();
  for (let i = 0; i < p.count; i++) {
    const name = names[j.getX(i)];
    if (
      name === 'Spine' &&
      start.getY(i) < 0.83 &&
      start.getZ(i) < -0.11 &&
      start.getZ(i) - p.getZ(i) > 0.04
    )
      tails.add(Math.sign(start.getX(i)));
    if (
      name.endsWith('Shoulder') &&
      start.getY(i) < 1.115 &&
      Math.abs(p.getZ(i) - start.getZ(i)) > 0.001
    )
      sleeves.add(name);
  }
  assert.equal(tails.size, 2);
  assert.equal(sleeves.size, 2);
});
