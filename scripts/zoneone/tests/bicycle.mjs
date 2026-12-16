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
test('hoverboard accelerates, coasts and stops without drifting or bypassing closed gates', () => {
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
test('hoverboard stays on the central lanes, is unavailable in shops and cannot mount in the air', () => {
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

test('boots stay planted as the surfer shifts weight into turns and boost', async () => {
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
  for (let i = 0; i < 36; i++) b.tick(0.05);
  b.speed = 7.4;
  const local = (name) =>
    model.worldToLocal(parts[name].getWorldPosition(new T.Vector3()));
  for (let i = 0; i < 96; i++) {
    b.stand = i < 48 ? 0 : 1;
    b.roll = 0.31 * Math.sin(i * 0.15);
    rider(parts, model, b, p);
    for (const side of ['L', 'R']) {
      const target = new T.Vector3(
        side === 'L' ? -0.008 : 0.008,
        0.079,
        side === 'L' ? 0.313 : -0.313,
      );
      assert.ok(local(side + 'Ankle').distanceTo(target) < 0.003);
    }
    assert.ok(Math.abs(parts.Pelvis.rotation.y) > 1);
  }
});

test('hoverboard deploys from the ground, banks with the rider and stows without backpack geometry', () => {
  const { p, b } = sample();
  const ctx = {
    scene: new T.Scene(),
    layers: { DYNAMIC: 1 },
    patchMaterial: (m) => m,
  };
  const m = bicycleModel(ctx);
  m.draw(b, p);
  assert.ok(!m.root.visible);
  assert.ok(b.mount());
  for (let i = 0; i < 18; i++) b.tick(0.05);
  b.roll = 0.27;
  m.draw(b, p);
  assert.ok(m.root.visible && m.root.parent === ctx.scene);
  assert.equal(m.root.rotation.z, b.roll);
  assert.ok(Math.abs(m.root.position.y - p.pos.y - b.hover) < 0.001);
  assert.ok(m.root.getObjectByName('Ion rails').material.color.r > 1);
  const pool = m.root.getObjectByName('Underlight');
  assert.ok(
    Math.abs(pool.getWorldPosition(new T.Vector3()).y - p.pos.y - 0.023) <
      0.001,
  );
  b.direction = -1;
  for (let i = 0; i < 18; i++) b.tick(0.05);
  m.draw(b, p);
  assert.ok(!m.root.visible && !p.bicycle);
  m.dispose();
});

test('Shift smoothly blends into and out of boost', () => {
  const { p, b } = sample();
  p.pos.copy(point(190));
  assert.ok(b.mount());
  for (let i = 0; i < 100; i++) b.tick(0.05);
  assert.equal(b.stand, 0);
  p.keys.ShiftLeft = true;
  b.tick(0.05);
  assert.ok(b.stand > 0 && b.stand < 0.5);
  for (let i = 0; i < 48; i++) b.tick(0.05);
  assert.ok(b.stand > 0.99 && b.speed > 10.75);
  const phase = b.phase;
  b.tick(0.05);
  const cadence = ((b.phase - phase + 2 * Math.PI) % (2 * Math.PI)) / 0.05;
  assert.ok(cadence > 10.8 && cadence <= 10.91);
  p.keys.ShiftLeft = false;
  for (let i = 0; i < 15; i++) b.tick(0.05);
  assert.ok(b.stand < 0.01);
});

test('hoverboard turns into a quarter, rides the side street and stops at its end', () => {
  const { p, b } = sample();
  for (const [street, stop] of [
    [24, 29.72],
    [46, 31.66],
  ]) {
    p.pos.copy(point(street));
    const side = point(0, 1).sub(point(0));
    p.yaw = Math.atan2(-side.x, -side.z);
    assert.ok(b.mount());
    for (let i = 0; i < 168; i++) b.tick(0.05);
    assert.ok(Math.abs(coords(p.pos).lateral - stop) < 0.001);
    assert.equal(b.speed, 0);
    b.dismount();
  }
  p.pos.copy(point(24, 28));
  const axis = point(1).sub(point(0));
  p.yaw = Math.atan2(-axis.x, -axis.z);
  assert.ok(b.mount());
  for (let i = 0; i < 220; i++) b.tick(0.05);
  assert.ok(Math.abs(coords(p.pos).s - 71.94) < 0.001);
  assert.equal(b.speed, 0);
});
