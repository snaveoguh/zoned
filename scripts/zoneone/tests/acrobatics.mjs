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
const { Builder, FLOOR_Y } =
  await import('../../../public/zoneone/js/build.js');
const { Player } = await import('../../../public/zoneone/js/player.js');
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
await import('../../../public/zoneone/js/features/parkour.js');
globalThis.addEventListener = () => {};
function rig() {
  const O = new T.Vector3(0, FLOOR_Y, 0),
    builder = new Builder({}, O, []);
  builder.addColliderLocal(0, -0.3, 0, 13, 0, 9);
  const p = new Player(new T.Scene(), new T.PerspectiveCamera(), builder);
  p.pos.set(3.5, FLOOR_Y, 4);
  p.enabled = p.grounded = true;
  p.yaw = -Math.PI / 2;
  const sys = getSystem('parkour');
  const ctx = {
    player: p,
    builder,
    O,
    events: { on: () => () => {} },
    state: {},
    run: { active: true },
    hud: { toast() {} },
  };
  sys.init(ctx);
  return {
    ctx,
    p,
    builder,
    state: ctx.state.parkour,
    go: () => sys.onKey(ctx, { code: 'KeyZ' }),
  };
}
test('directional dash, flips and supported wall moves leave a stable, unscaled landing', () => {
  for (const [move, key] of [
    ['dash', ''],
    ['handspring', 'KeyW'],
    ['sideflip', 'KeyD'],
    ['backflip', 'KeyS'],
    ['wallrun', 'KeyW'],
    ['wallrise', 'KeyW'],
  ]) {
    for (const hz of [20, 60, 144]) {
      const { p, builder, state, go } = rig();
      if (move === 'wallrun') builder.addColliderLocal(2, 0, 4.6, 10, 3, 4.7);
      if (move === 'wallrise') builder.addColliderLocal(4.2, 0, 2, 4.3, 3, 6);
      if (key) p.keys[key] = p.keys.ShiftLeft = true;
      go();
      assert.equal(state.move, move);
      let slow = 1;
      for (let i = 0; i < 2 * hz && state.move; i++) {
        p.update(1 / hz);
        slow = Math.min(slow, state.timeScale);
      }
      assert.ok(slow < 0.95 && slow >= 0.76);
      assert.equal(state.timeScale, 1);
      assert.equal(state.move, '');
      assert.ok(p.grounded && Math.abs(p.pos.y - FLOOR_Y) < 1e-6);
      if (move === 'wallrise') assert.ok(p.pos.x < 3.4);
      if (move === 'wallrun') assert.ok(p.pos.x > 8);
    }
  }
});
test('reject unsupported landings, low ceilings and crossing thin colliders', () => {
  for (const obstruction of ['edge', 'ceiling', 'wall']) {
    const { p, builder, state, go } = rig();
    if (obstruction === 'edge') p.pos.x = 12;
    if (obstruction === 'ceiling') {
      builder.addColliderLocal(3, 1.97, 3, 7, 2.1, 6);
      p.keys.KeyW = p.keys.ShiftLeft = true;
    }
    if (obstruction === 'wall') builder.addColliderLocal(4.7, 0, 2, 4.7, 2, 6);
    go();
    assert.equal(state.move, '', obstruction);
  }
});
test('market walls support a run while the open centre permits a handspring', async () => {
  const { point, buildPath } =
    await import('../../../public/zoneone/js/features/route/path.js');
  for (const [s, x, move] of [
    [46, 0, 'handspring'],
    [30, 3.35, 'wallrun'],
  ]) {
    const { ctx, p, builder, state, go } = rig();
    ctx.state.route = { paid: 0 };
    const road = buildPath(
      { builder, player: p, patchMaterial: (m) => m, layers: { EXTERIOR: 2 } },
      new T.Group(),
    );
    const axis = point(1).sub(point(0));
    p.yaw = Math.atan2(-axis.x, -axis.z);
    p.pos.copy(point(s, x));
    p.keys.ShiftLeft = p.keys.KeyW = true;
    go();
    assert.equal(state.move, move);
    road.dispose();
  }
});
