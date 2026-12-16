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
const { idleOrbit } =
  await import('../../../public/zoneone/js/features/outlook/idle.js');
function rig() {
  const player = {
    pos: new T.Vector3(1, 62.75, 4),
    pitch: 0,
    yaw: 0,
    grounded: true,
    speed: 0,
    crouch: 0,
    mode: 'tp',
    enabled: true,
    viewPan: 1,
    keys: {},
    rayDist: (_p, _d, max) => max,
  };
  const camera = new T.PerspectiveCamera(),
    info = {};
  const state = { awake: true };
  const shot = idleOrbit(
    { player, state, camera, run: { active: true } },
    info,
  );
  const base = new T.Vector3(0.42, 1.69, 2.4);
  function tick(time) {
    for (let i = 0; i < Math.round(time * 60); i++) {
      camera.position.copy(player.pos).add(base);
      camera.quaternion.identity();
      shot.update(1 / 60);
    }
    return camera.position.clone().sub(player.pos);
  }
  return { tick, info, base, player, state, camera };
}
test('idle sweep reveals the face, holds a sightline and returns to the shoulder', () => {
  const r = rig();
  assert.ok(r.tick(5).distanceTo(r.base) < 1e-6);
  assert.ok(r.tick(15).z < -2 && r.info.orbit);
  const look = r.camera.getWorldDirection(new T.Vector3());
  assert.ok(look.z > 0.9);
  assert.ok(r.tick(15).distanceTo(r.base) < 1e-6 && !r.info.orbit);
});
test('idle camera respects colliders, input, other camera modes and reduced motion', () => {
  const r = rig();
  r.player.rayDist = () => 1.7;
  assert.ok(
    r
      .tick(13)
      .sub(new T.Vector3(0, 1.03, 0))
      .length() <= 1.461,
  );
  r.player.yaw += 0.02;
  assert.ok(r.tick(1).distanceTo(r.base) < 1e-6 && !r.info.orbit);
  for (const condition of [
    { speed: 1 },
    { mode: 'fp' },
    { viewPan: 0.2 },
    { reducePan: true },
    { vehicle: {} },
    { bicycle: {} },
    { grounded: false },
  ]) {
    const shot = rig();
    Object.assign(shot.player, condition);
    assert.ok(shot.tick(13).distanceTo(shot.base) < 1e-6 && !shot.info.orbit);
  }
});
