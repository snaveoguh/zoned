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
const { Builder, buildFlat, FLOOR_Y } =
  await import('../../../public/zoneone/js/build.js');
const { buildProps } = await import('../../../public/zoneone/js/props.js');
const { Player } = await import('../../../public/zoneone/js/player.js');
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
await import('../../../public/zoneone/js/features/parkour.js');

const O = new T.Vector3(0, FLOOR_Y, 0);
const real = new Builder(new Proxy({}, { get: () => true }), O);
buildFlat(real);
buildProps(real);
globalThis.addEventListener = () => {};
const movement = getSystem('parkour');
function run(flat = false) {
  const builder = new Builder({}, O, flat ? real.colliders.slice() : []);
  if (!flat) builder.addColliderLocal(0, -0.3, 0, 13, 0, 9);
  const player = new Player(new T.Scene(), new T.PerspectiveCamera(), builder);
  player.enabled = player.grounded = true;
  player.pos.set(1, FLOOR_Y, 4);
  player.yaw = -Math.PI / 2;
  const state = {};
  movement.init({ player, builder, O, state, events: { on: () => () => {} } });
  return { player, builder, state };
}
const rates = [20, 30, 60, 120, 144];
function sprint(p, fps) {
  p.keys.KeyW = p.keys.ShiftLeft = true;
  for (let i = 0; i < fps; i++) p.update(1 / fps);
}
test('the west windows keep a running jump inside at all rates', () => {
  const escapes = [];
  for (const fps of rates)
    for (const z of [4.3, 5.75, 6.96, 8.28]) {
      const { player: p } = run(true);
      p.pos.set(3.8, FLOOR_Y, z);
      p.yaw = Math.PI / 2;
      p.keys.KeyW = p.keys.ShiftLeft = true;
      for (let i = 0; i < 2 * fps; i++) {
        if (p.pos.x < 1.6) p.keys.Space = true;
        p.update(1 / fps);
        if (p.pos.x < -0.3 || p.pos.y < FLOOR_Y - 0.1) {
          escapes.push([fps, z]);
          break;
        }
      }
    }
  assert.equal(escapes.length, 0, JSON.stringify(escapes));
});
test('slide cannot skip a thin wall during a frame spike', () => {
  for (const width of [0, 0.02])
    for (const fps of rates) {
      const { player: p, builder: b } = run();
      sprint(p, fps);
      const x = p.pos.x + 0.34;
      b.addColliderLocal(x, 0, 2, x + width, 2, 6);
      p.keys.KeyC = true;
      p.update(0.36);
      assert.ok(p.pos.x <= x - 0.26 + 1e-6, `wall ${x} player ${p.pos.x}`);
    }
});
test('the same slide finishes at the same distance for all rates and spikes', () => {
  for (const fps of rates)
    for (const dt of [1 / fps, 0.36]) {
      const { player: p, state } = run();
      sprint(p, fps);
      const x = p.pos.x;
      p.keys.KeyC = true;
      p.update(dt);
      while (state.parkour.move) p.update(1 / fps);
      assert.ok(Math.abs(p.pos.x - x - 1.86) < 1e-6, `slide ${fps} ${p.pos.x - x}`);
    }
});
test('a blocker added mid-vault stops the crossing, even in a single long tick', () => {
  for (const fps of rates)
    for (const dt of [1 / fps, 0.85]) {
      const { player: p, builder: b, state } = run();
      b.addColliderLocal(1.58, 0, 3, 2.02, 0.69, 5);
      p.keys.KeyW = p.keys.Space = true;
      p.update(1 / fps);
      assert.equal(state.parkour.move, 'vault');
      b.addColliderLocal(2, 0.69, 3, 2, 2.3, 5);
      for (let i = 0; i < fps && state.parkour.move; i++) p.update(dt);
      assert.ok(p.pos.x <= 1.74 + 1e-6, `vault ${fps} ${p.pos.x}`);
    }
});
test('the living room crate, roof ascent and descent stay usable', () => {
  for (const fps of rates) {
    const { player: p, state } = run(true);
    p.pos.set(3.15, FLOOR_Y, 6.6);
    p.yaw = Math.PI / 2;
    for (const h of [2.75, 0]) {
      assert.equal(movement.onInteract(), true);
      for (let i = 0; i < fps * 2; i++) p.update(1 / fps);
      assert.ok(Math.abs(p.pos.y - FLOOR_Y - h) < 0.01);
    }
    p.pos.set(3.1, FLOOR_Y, 7.12);
    p.yaw = Math.PI;
    p.keys.KeyW = p.keys.Space = true;
    p.update(1 / fps);
    assert.equal(state.parkour.move, 'vault');
    p.keys.KeyW = p.keys.Space = false;
    while (state.parkour.move) p.update(1 / fps);
    assert.ok(p.pos.z > 8.36 && p.pos.z < 8.75);
  }
});
