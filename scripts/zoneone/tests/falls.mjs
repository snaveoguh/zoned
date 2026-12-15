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
const { makeEvents, makeRun, makeSave } =
  await import('../../../public/zoneone/js/ctx.js');
const { WATER_Y } = await import('../../../public/zoneone/js/exterior.js');
function fixture() {
  const builder = new Builder({}, O, real.colliders.slice());
  const player = new Player(new T.Scene(), new T.PerspectiveCamera(), builder);
  player.enabled = player.grounded = true;
  const events = makeEvents(),
    state = { zone: 5, awake: true };
  const run = makeRun({
    events,
    state,
    save: makeSave('test', false),
    rand: () => 1,
    now: () => 0,
  });
  const ctx = { player, builder, O, state, events, run };
  movement.init(ctx);
  const ends = [];
  events.on('run:ended', (e) => ends.push(e.cause));
  run._start();
  return {
    p: player,
    run,
    ends,
    builder,
    step(dt) {
      player.update(dt);
      movement.update?.(ctx, dt, run.time);
      run._tick(dt);
    },
  };
}
for (const fps of [20, 60, 144])
  test('roof jump falls until impact and ends once at ' + fps + ' Hz', () => {
    for (const [x, z, yaw] of [
      [1.1, 4, Math.PI / 2],
      [11.9, 4, -Math.PI / 2],
      [2.8, 1.1, 0],
      [7, 7.9, Math.PI],
    ])
      for (const surface of [WATER_Y, 3])
        for (const sprint of [false, true]) {
          const { p, run, ends, builder, step } = fixture();
          if (surface === 3) builder.addColliderLocal(-30, -58, -30, 40, -57, 40);
          p.pos.set(x, FLOOR_Y + 2.75, z);
          p.yaw = yaw;
          p.keys.KeyW = p.keys.Space = true;
          p.keys.ShiftLeft = sprint;
          let passed = false;
          for (let i = 0; i < 6 * fps; i++) {
            step(1 / fps);
            if (p.pos.y < 45 && p.pos.y > 40) {
              passed = true;
              assert.equal(run.over, false);
            }
            assert.ok(p.pos.y < 66, 'no warp into the sky');
            if (run.over) assert.equal(p.pos.y, surface);
          }
          assert.ok(passed, 'actual free fall');
          assert.deepEqual(ends, ['fall']);
          assert.equal(run.records.ends.fall, 1);
          run._start();
          p.pos.set(3.15, FLOOR_Y, 6.6);
          p.keys = {};
          p.vel.set(0, 0, 0);
          for (let i = 0; i < fps; i++) step(1 / fps);
          assert.ok(run.active && p.grounded && p.pos.y === FLOOR_Y);
          assert.equal(movement.onInteract(), true);
          movement.dispose();
        }
  });
test('a walk to the parapet does not fall, nor does dropping through the opening end a run', () => {
  const { p, step, run } = fixture();
  p.pos.set(1.1, FLOOR_Y + 2.75, 4);
  p.yaw = Math.PI / 2;
  p.keys.KeyW = true;
  for (let i = 0; i < 90; i++) step(1 / 60);
  assert.ok(p.pos.x >= 0.259);
  p.pos.set(3.15, FLOOR_Y + 2.75, 6.6);
  p.keys = {};
  p.vel.set(0, 0, 0);
  p.grounded = false;
  for (let i = 0; i < 90; i++) step(1 / 60);
  assert.ok(run.active && p.grounded && p.pos.y === FLOOR_Y);
  movement.dispose();
});

test('steering into the tower during a fall cannot enter the shell or warp to y=100', () => {
  const { p, step, ends } = fixture();
  p.pos.set(-0.7, FLOOR_Y + 2.5, 4);
  p.grounded = false;
  p.vel.y = -3;
  p.yaw = -Math.PI / 2;
  p.keys.KeyW = true;
  for (let i = 0; i < 360; i++) {
    step(1 / 60);
    assert.ok(p.pos.x <= -0.559 && p.pos.y <= FLOOR_Y + 2.5);
  }
  assert.deepEqual(ends, ['fall']);
  movement.dispose();
});
