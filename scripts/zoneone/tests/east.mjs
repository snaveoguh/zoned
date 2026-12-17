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
const { fork, east, extent } =
  await import('../../../public/zoneone/js/features/outback/east.js');
const { position } =
  await import('../../../public/zoneone/js/features/outback/viaduct.js');
const { eastRoad } =
  await import('../../../public/zoneone/js/features/outback/east.js');
const { viaduct } =
  await import('../../../public/zoneone/js/features/outback/viaduct.js');
const { accessDistance } =
  await import('../../../public/zoneone/js/features/outback/clearance.js');
const T = await import('three');
test('Fold highway follows the same heading and deck at both junctions', () => {
  assert.deepEqual(east(0), position(fork));
  for (let i = 0; i <= 160; i++) {
    const p = east(extent - i);
    assert.ok(p.distanceTo(new T.Vector3(1180 - i, 3, 110)) < 1e-9);
    assert.equal(p.yaw, Math.PI / 2);
  }
  for (let s = 1; s <= extent; s++) {
    const p = east(s),
      q = east(s - 1);
    assert.ok(Math.abs(p.distanceTo(q) - 1) < 0.01);
    assert.ok(Math.abs(p.y - q.y) < 0.09);
    assert.ok(accessDistance(p.x, p.z) < 2.6);
    assert.ok(Math.cos(p.yaw - q.yaw) > 0.999);
  }
});
test('Fork has actual asphalt under both lanes of the turn', () => {
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, strokeRect() {}, fillText() {} }),
    }),
  };
  const ctx = {
    scene: new T.Scene(),
    mats: { floorConc: {} },
    layers: { EXTERIOR: 2, DYNAMIC: 1 },
  };
  const main = viaduct(ctx),
    branch = eastRoad(ctx);
  const surfaces = ctx.scene.children.map((g) => g.children[0]);
  const ray = new T.Raycaster();
  ray.layers.enable(2);
  for (let s = 0.5; s <= 38; s += 0.5)
    for (let x = -3; x <= 3; x += 0.75) {
      const p = east(s, x);
      ray.set(p.clone().add(new T.Vector3(0, 1, 0)), new T.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(surfaces)[0];
      assert.ok(
        hit && Math.abs(hit.point.y - p.y) < 0.12,
        's=' + s + ' x=' + x,
      );
    }
  branch.dispose();
  main.dispose();
  delete globalThis.document;
  assert.equal(ctx.scene.children.length, 0);
});
