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
const { tree } =
  await import('../../../public/zoneone/js/features/wilds/tree.js');
test('village meshes form a canopy with a clear hatch and solid ladder landing', () => {
  const settlement = tree({ layers: { EXTERIOR: 1 } });
  const { root } = settlement;
  const g = root.geometry;
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.y > 35);
  assert.ok(g.attributes.gust.array.some((v) => v > 0.5));
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  const ray = new T.Raycaster();
  ray.layers.set(1);
  ray.ray.direction.set(0, -1, 0);
  ray.far = 1;
  ray.ray.origin.set(0, 24.5, 3.65);
  assert.equal(ray.intersectObject(root).length, 0);
  ray.ray.origin.set(0, 24.5, 4.15);
  assert.ok(
    ray.intersectObject(root).some((hit) => Math.abs(hit.point.y - 24) < 1e-4),
  );
  settlement.update(0.016, 1.5);
  assert.equal(root.material.uniforms.clock.value, 1.5);
  settlement.dispose();
});
