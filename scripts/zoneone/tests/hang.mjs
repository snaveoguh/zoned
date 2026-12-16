import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
const three = new URL(
  '../../../public/zoneone/vendor/three.module.min.js',
  import.meta.url,
).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(
      `export function resolve(id,ctx,next){return next(id==='three'?'${three}':id,ctx)}`,
    ),
);
const { Vector3 } = await import('three');
const { ascent } =
  await import('../../../public/zoneone/js/features/wilds/climb.js');
const { grappleEdge } =
  await import('../../../public/zoneone/js/features/hang.js');
function setup() {
  const walk = () => false;
  const player = {
    pos: new Vector3(10, 62.75, 8.59),
    vel: new Vector3(),
    traverse: walk,
    keys: {},
    enabled: true,
    grounded: true,
    pitch: 0.18,
    yaw: 0.85,
  };
  const ctx = {
    state: {},
    run: { active: true },
    O: new Vector3(0, 60, 0),
    hud: { toast() {} },
    events: { on: () => () => {} },
    player,
  };
  const h = grappleEdge(ctx);
  function tick(n) {
    for (let i = 0; i < n; i++) player.traverse(0.016);
  }
  return { p: player, ctx, h, walk, tick, tap: (code) => h.key({ code }) };
}
test('Holloway south parapet: climb over, grip, shimmy, mantle and drop', () => {
  const { p, ctx, h, walk, tick, tap } = setup();
  p.pos.set(0.6, 62.75, 6);
  assert.equal(tap('KeyC'), false);
  assert.equal(p.traverse, walk);
  p.pos.set(10, 62.75, 8.59);
  assert.ok(tap('KeyC'));
  tick(50);
  assert.equal(ctx.state.hang.stage, 'hang');
  assert.ok(Math.abs(p.pos.y - 61.79) < 0.001);
  assert.ok(p.pos.z > 9.6);
  p.keys.KeyD = true;
  tick(240);
  assert.ok(p.pos.x < 12.5);
  assert.ok(tap('Space'));
  tick(54);
  assert.ok(Math.abs(p.pos.y - 62.75) < 0.001);
  assert.ok(p.pos.z < 8.7);
  assert.equal(p.traverse, walk);
  assert.equal(ctx.state.hang.active, false);
  assert.ok(tap('KeyC'));
  tick(50);
  assert.ok(tap('KeyS'));
  assert.equal(p.grounded, false);
  assert.ok(p.vel.y < 0);
  h.dispose();
  assert.equal(p.traverse, walk);
});
test('Fold climb hands off to the ledge and restores a roof or the street motor', () => {
  const { p, ctx, h, walk, tick, tap } = setup();
  const w = (ctx.state.wilds = {
    inside: true,
    base: new Vector3(0, 3, 0),
    parcel: {
      plots: [{ x: 18, z: 18, w: 14, d: 14, h: 12 }],
      buildings: [{ parts: [[0, 0, 0.8, 0.8, 1]], name: 'wing' }],
    },
  });
  const climb = ascent(ctx, w);
  climb.reset();
  p.pos.set(18, 3, 25.5);
  p.keys.KeyW = true;
  assert.ok(climb.toggle());
  tick(126);
  assert.ok(tap('KeyC'));
  tick(43);
  assert.equal(ctx.state.hang.stage, 'hang');
  assert.equal(w.climbing, false);
  assert.ok(tap('KeyW'));
  tick(54);
  assert.equal(p.traverse, walk);
  assert.ok(p.grounded);
  assert.ok(Math.abs(p.pos.y - w.deck - 3) < 0.001);
  assert.ok(tap('KeyC'));
  tick(43);
  assert.ok(tap('KeyS'));
  assert.equal(w.deck, 0);
  assert.equal(p.traverse, walk);
  h.dispose();
});
