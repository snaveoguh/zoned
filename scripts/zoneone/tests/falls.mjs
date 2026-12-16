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
function fixture(exterior) {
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
  const ctx = { player, builder, O, state, events, run, exterior };
  movement.init(ctx);
  const ends = [],
    entries = [];
  events.on('water:entry', (e) => entries.push(e.speed));
  events.on('run:ended', (e) => ends.push(e.cause));
  run._start();
  return {
    p: player,
    state,
    entries,
    run,
    ends,
    builder,
    step(dt, gp) {
      player.update(dt, gp);
      movement.update?.(ctx, dt, run.time);
      run._tick(dt);
    },
  };
}
for (const fps of [20, 60, 144])
  test('water entry survives, solid impact ends once at ' + fps + ' Hz', () => {
    for (const [x, z, yaw] of [
      [1.1, 4, Math.PI / 2],
      [11.9, 4, -Math.PI / 2],
      [2.8, 1.1, 0],
      [7, 7.9, Math.PI],
    ])
      for (const surface of [WATER_Y, 3])
        for (const sprint of [false, true])
          for (const glide of [false, true]) {
            const { p, run, ends, builder, step, state, entries } = fixture();
            // A held glide carries sprinters beyond the original test platform.
            const reach = glide ? 50 : 30;
            if (surface === 3)
              builder.addColliderLocal(
                -reach,
                -58,
                -reach,
                reach + 10,
                -57,
                reach + 10,
              );
            p.pos.set(x, FLOOR_Y + 2.75, z);
            p.yaw = yaw;
            p.keys.KeyW = p.keys.Space = true;
            p.keys.ShiftLeft = sprint;
            let passed = false;
            for (let i = 0; i < 6 * fps; i++) {
              if (!glide && i >= fps * 0.12) p.keys.Space = false;
              step(1 / fps);
              if (p.pos.y < 45 && p.pos.y > 40) {
                passed = true;
                assert.equal(run.over, false);
              }
              assert.ok(p.pos.y < 66, 'no warp into the sky');
              if (run.over) assert.equal(p.pos.y, surface);
            }
            assert.ok(passed, 'actual free fall');
            if (surface === 3) {
              assert.deepEqual(ends, ['fall']);
              assert.equal(run.records.ends.fall, 1);
              assert.equal(entries.length, 0);
            } else {
              assert.ok(run.active && !run.dying && state.parkour.swimming);
              assert.ok(Math.abs(p.pos.y - 0.34) < 0.1);
              assert.ok(p.cam.position.y > WATER_Y);
              assert.deepEqual(ends, []);
              assert.equal(entries.length, 1);
              assert.ok(entries[0] > 30);
            }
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
  assert.deepEqual(ends, []);
  movement.dispose();
});
test('surface strokes, sprint, float, camera and lift exit at multiple rates', () => {
  for (const fps of [20, 60, 144])
    for (const sprint of [false, true])
      for (const glide of [false, true]) {
        const { p, run, step, entries, state } = fixture();
        p.pos.set(-2, WATER_Y, 4.5);
        p.grounded = false;
        p.vel.y = -15;
        p.mode = 'tp';
        p.pitch = 1.3;
        step(1 / fps);
        assert.ok(state.parkour.swimming);
        p.keys.KeyA = p.keys.KeyC = true;
        p.keys.ShiftLeft = sprint;
        const h = [];
        for (let i = 0; i < fps * 2; i++) {
          step(1 / fps);
          h.push(p.pos.y);
          assert.ok(p.cam.position.y >= WATER_Y + 0.12);
        }
        const d = -p.pos.x - 2;
        assert.ok(sprint ? d > 4 && d < 5 : d > 2 && d < 3);
        assert.ok(Math.max(...h) - Math.min(...h) > 0.04);
        p.keys = {};
        for (let i = 0; i < fps * 18; i++)
          step(1 / fps, { mx: -1, mz: 0, lx: 0, ly: 0, run: true });
        assert.ok(p.pos.x >= -19.501 && p.pos.x < -19.49);
        for (let i = 0; i < fps * 2; i++) step(1 / fps);
        assert.ok(p.speed < 0.01 && run.active && entries.length === 1);
        movement.exitWater();
        p.pos.set(3.15, FLOOR_Y, 6.6);
        step(1 / fps);
        assert.ok(!state.parkour.swimming && p.grounded);
        movement.dispose();
      }
});

test('the swimmer stops at transformed scenery and leaves those bounds on disposal', () => {
  const root = new T.Group(),
    mesh = new T.InstancedMesh(
      new T.BoxGeometry(3, 3, 1),
      new T.MeshBasicMaterial(),
      1,
    );
  mesh.setMatrixAt(
    0,
    new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(-6, 1.5, 4.5),
  );
  root.add(mesh);
  const { p, builder, step } = fixture({ root });
  p.pos.set(-2, WATER_Y, 4.5);
  p.grounded = false;
  p.keys.KeyA = true;
  for (let i = 0; i < 300; i++) step(1 / 60);
  assert.ok(p.swimming && Math.abs(p.pos.x + 5.24) < 0.001);
  movement.dispose();
  assert.equal(p.swimming, false);
  assert.equal(builder.colliders.length, real.colliders.length);
});
