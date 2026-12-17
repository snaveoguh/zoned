import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror index.html's import map without installing another Three build.
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const T = await import('three');
const { drawHands } =
  await import('../../../public/zoneone/js/features/player/hands.js');
function hands() {
  const mesh = new T.SkinnedMesh();
  mesh.skeleton = {
    bones: ['LWrist', 'LElbow', 'RWrist', 'RElbow'].map((name) => ({ name })),
  };
  const pose = drawHands(mesh);
  return { pose, mesh };
}
test('open palm, bent fingers and closed fist stay on both wrists', () => {
  const { mesh } = hands(),
    g = mesh.geometry;
  assert.equal(g.morphAttributes.position.length, 2);
  const p = g.attributes.position;
  assert.deepEqual(
    new Set(g.attributes.skinIndex.array),
    new Set([0, 1, 2, 3]),
  );
  for (const shape of [p, ...g.morphAttributes.position]) {
    assert.equal(shape.count, p.count);
    for (let i = 0; i < p.count / 2; i++) {
      const j = i + p.count / 2;
      assert.equal(shape.getX(j), -shape.getX(i));
      assert.equal(shape.getY(j), shape.getY(i));
      assert.equal(shape.getZ(j), shape.getZ(i));
      assert.ok(Number.isFinite(shape.getY(i)));
      if (p.getY(i) > 0.85) assert.equal(shape.getY(i), p.getY(i));
    }
  }
  const low = (a) => new T.Box3().setFromBufferAttribute(a).min.y;
  assert.ok(low(g.morphAttributes.position[1]) - low(p) > 0.065);
});
test('impact and relaxation have bounded weights across frame rates', () => {
  for (const hz of [20, 60, 120]) {
    const { mesh, pose } = hands();
    const w = mesh.morphTargetInfluences;
    for (const goal of [1, 0]) {
      for (let i = 0; i < hz / 4; i++) {
        pose(goal, 1 / hz);
        assert.ok(w[0] >= 0 && w[1] >= 0 && w[0] + w[1] <= 1.00001);
      }
      assert.ok(Math.abs(w[1] - goal) < 0.01);
    }
  }
});
