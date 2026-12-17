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
const { coupe } =
  await import('../../../public/zoneone/js/features/motors/coupe.js');
test('courier fits the side bay, rests on the deck and batches all rigid parts', () => {
  const geometry = coupe();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const triangles = geometry.index.count / 3;

  assert.ok(max.x < 0.96 && min.x > -0.96);
  assert.ok(min.y >= 0 && min.y < 0.01 && max.y > 1.18);
  assert.ok(max.z < 1.94 && min.z > -1.94);
  assert.ok(triangles < 20000);
  const channels = new Set(geometry.attributes.finish.array);
  assert.deepEqual([...channels].sort(), [0, 1, 2, 3, 4]);
  for (const attr of Object.values(geometry.attributes))
    assert.ok(attr.array.every(Number.isFinite));
  const { axle, position } = geometry.attributes;
  const wheels = new Set();
  for (let i = 0; i < axle.count; i++) {
    const z = axle.getX(i);
    if (!z) continue;
    const x = position.getX(i),
      y = position.getY(i);
    assert.ok(Math.hypot(y - 0.318, position.getZ(i) - z) < 0.319);
    wheels.add(Math.sign(x) + ':' + Math.sign(z));
  }
  assert.equal(wheels.size, 4);
  geometry.dispose();
});

test('parked, traffic and reused drive materials centre all four tyres', async () => {
  const T = await import('three');
  const { point } = await import('../../../public/zoneone/js/features/route/path.js');
  const { getSystem } = await import('../../../public/zoneone/js/systems.js');
  await import('../../../public/zoneone/js/features/motors.js');
  const motors = getSystem('motors');
  const ctx = {
    scene: new T.Scene(),
    layers: { EXTERIOR: 2 },
    player: { pos: point(24, 27) },
    state: { route: {} },
  };
  motors.init(ctx);
  try {
    motors.update(ctx, 0.02, 0);
    function atRest(mesh) {
      const travel = mesh.material.uniforms.travel.value.toArray();
      assert.deepEqual(travel, [0, 0, 0, 0], mesh.name);
    }
    for (let i = 0; i < 3; i++) {
      atRest(motors.vehicle(i));
      const driven = motors.createCar(i);
      atRest(driven);
      driven.material.uniforms.travel.value.set(-0.07, 0.1, 0.04, -0.1);
      atRest(motors.vehicle(i));
      atRest(motors.createCar(i));
    }
    const traffic = motors.trafficCar();
    atRest(traffic);
    traffic.material.dispose();
  } finally {
    motors.dispose();
  }
});
