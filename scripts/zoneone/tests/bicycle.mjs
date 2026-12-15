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
const { drive } =
  await import('../../../public/zoneone/js/features/bicycle/drive.js');
const { point, coords, gates } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { bicycleModel } =
  await import('../../../public/zoneone/js/features/bicycle/model.js');
function sample() {
  const axis = point(1).sub(point(0));
  const player = {
    pos: point(32),
    yaw: Math.atan2(-axis.x, -axis.z),
    enabled: true,
    grounded: true,
    vel: new T.Vector3(),
    keys: { KeyW: true },
  };
  const ctx = { player, run: { active: true }, state: { route: { paid: 0 } } };
  const b = drive(ctx);
  return { p: player, b, ctx };
}
test('bike accelerates, coasts and stops without drifting or bypassing closed gates', () => {
  const { p, b, ctx } = sample();
  assert.ok(b.mount());
  for (let i = 0; i < 140; i++) b.tick(0.05);
  assert.ok(Math.abs(b.speed - 7.4) < 0.01);
  assert.ok(Math.abs(coords(p.pos).lateral) < 0.001);
  p.keys.KeyW = false;
  b.tick(0.05);
  assert.ok(b.speed < 7.4 && b.speed > 7);
  p.keys.KeyS = true;
  for (let i = 0; i < 20; i++) b.tick(0.05);
  assert.equal(p.speed, 0);
  p.keys.KeyS = false;
  p.keys.KeyW = p.keys.ShiftLeft = true;
  for (let i = 0; i < 1450; i++) b.tick(0.05);
  assert.ok(Math.abs(coords(p.pos).s - (gates[0] - 1.18)) < 0.001);
  assert.equal(b.speed, 0);
  ctx.state.route.paid = 1;
  for (let i = 0; i < 120; i++) b.tick(0.05);
  assert.ok(coords(p.pos).s > gates[0] + 30 && b.speed > 10.9);
  b.dismount();
  assert.ok(!p.bicycle && p.vel.length() === 0);
});
test('bike stays on the central lanes, is unavailable in shops and cannot mount in the air', () => {
  const { p, b } = sample();
  p.grounded = false;
  assert.ok(!b.mount());
  p.grounded = true;
  p.pos.copy(point(115, -5));
  assert.ok(!b.mount());
  p.pos.copy(point(115));
  assert.ok(b.mount());
  p.keys.KeyA = true;
  for (let i = 0; i < 400; i++) {
    b.tick(0.05);
    assert.ok(Math.abs(coords(p.pos).lateral) <= 2.881);
  }
  const ctx = {
    scene: new T.Scene(),
    layers: { DYNAMIC: 1 },
    patchMaterial: (m) => m,
  };
  const model = bicycleModel(ctx);
  model.draw(b, p);
  model.root.updateMatrixWorld();
  model.root.traverse((o) =>
    assert.ok(o.matrixWorld.elements.every(Number.isFinite)),
  );
  model.dispose();
  assert.equal(ctx.scene.children.length, 0);
});

test('ankle and wrist targets follow a complete crank revolution on the shipped skeleton', async () => {
  const { readFileSync } = await import('node:fs');
  const { rider } =
    await import('../../../public/zoneone/js/features/bicycle/pose.js');
  const bytes = readFileSync(
    new URL(
      '../../../public/zoneone/assets/player/worker.glb',
      import.meta.url,
    ),
  );
  const nodes = JSON.parse(
    bytes.subarray(20, 20 + bytes.readUInt32LE(12)),
  ).nodes;
  const model = new T.Group(),
    parts = {};
  for (const n of nodes) {
    const object = (parts[n.name] = new T.Object3D());
    if (n.translation) object.position.fromArray(n.translation);
    model.add(object);
  }
  for (const n of nodes)
    for (const i of n.children || []) parts[n.name].add(parts[nodes[i].name]);
  const { p, b } = sample();
  p.pitch = 0;
  b.mount();
  b.speed = 7.4;
  const local = (name) =>
    model.worldToLocal(parts[name].getWorldPosition(new T.Vector3()));
  let ankleError = 0,
    wristError = 0;
  for (let i = 0; i < 96; i++) {
    b.phase = (2 * Math.PI * i) / 96;
    b.steer = 0.14 * Math.sin(b.phase);
    rider(parts, model, b, p);
    for (const key of ['L', 'R']) {
      const d = key === 'L' ? -1 : 1;
      const target = new T.Vector3(
        0.136 * d,
        0.394 + 0.164 * d * Math.cos(b.phase),
        -0.052 + 0.164 * d * Math.sin(b.phase),
      );
      ankleError = Math.max(
        ankleError,
        target.distanceTo(local(key + 'Ankle')),
      );
      target
        .set(0.273 * d, 1.105, -0.114)
        .applyAxisAngle(new T.Vector3(0, 1, 0), b.steer);
      target.z += 0.535;
      wristError = Math.max(
        wristError,
        target.distanceTo(local(key + 'Wrist')),
      );
    }
  }
  assert.ok(
    ankleError < 0.026 && wristError < 0.025,
    JSON.stringify({ ankleError, wristError }),
  );
});
