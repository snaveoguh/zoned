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
const { pursuit } =
  await import('../../../public/zoneone/js/features/wilds/pursuit.js');
function setup() {
  const scene = new T.Scene(),
    run = { active: true };
  const base = new T.Vector3(5100, 3, 5100);
  const player = { enabled: true, pos: base.clone(), yaw: -Math.PI / 2 };
  const state = {
    wilds: { inside: true, x: 11, z: -2, base },
    wanted: 0,
    route: {
      report() {
        state.wanted++;
        if (state.wanted === 5) run.dying = true;
      },
    },
  };
  const patrol = pursuit({
    scene,
    run,
    player,
    state,
    layers: { EXTERIOR: 1 },
    hud: { toast() {} },
  });
  let t = 0;
  const advance = (n) => {
    for (let i = 0; i < n; i++) patrol.update(1 / 30, (t += 1 / 30));
  };
  return { scene, state, player, patrol, advance };
}
test('Night Swim patrol approaches and escalates stationary encounters without stacking simultaneous reports', () => {
  const { scene, patrol, advance, state } = setup();
  assert.equal(scene.children.length, 0);
  patrol.alarm();
  patrol.alarm();
  advance(1);
  assert.equal(state.wanted, 1);
  const [hull, fans] = scene.children;
  assert.equal(hull.count, 1);
  assert.equal(fans.count, 2);
  const start = hull.instanceMatrix.array[12];
  advance(60);
  assert.ok(hull.instanceMatrix.array[12] < start - 5);
  advance(210);
  assert.equal(state.wanted, 2);
  assert.equal(hull.count, 2);
  advance(180);
  assert.equal(hull.count, 3);
  advance(420);
  assert.equal(state.wanted, 5);
  assert.equal(hull.count, 0);
  patrol.dispose();
  assert.equal(scene.children.length, 0);
});
test('Night Swim patrol survives origin rebases and drops behind a fleeing car', () => {
  const { scene, patrol, advance, state, player } = setup();
  player.vehicle = { night: true };
  patrol.alarm();
  advance(10);
  const hull = scene.children[0];
  const x = hull.instanceMatrix.array[12];
  state.wilds.base.x -= 396;
  player.pos.x -= 396;
  advance(1);
  assert.ok(Math.abs(hull.instanceMatrix.array[12] - x + 396) < 1);
  for (let i = 0; i < 160; i++) {
    player.pos.x += 0.8;
    advance(1);
  }
  assert.equal(hull.count, 0);
  assert.equal(state.wanted, 1);
  state.wilds.interior = {};
  patrol.alarm();
  advance(1);
  assert.equal(hull.count, 0);
  assert.equal(state.wanted, 1);
  patrol.dispose();
});
