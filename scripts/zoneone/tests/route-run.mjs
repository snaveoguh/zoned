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
const { point, coords, gates, length, buildPath } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { economy } =
  await import('../../../public/zoneone/js/features/route/economy.js');
test('continuous rooftop sprint to Lens and back, no position jumps or missing support', () => {
  const { p, state, step, builder } = fixture(),
    root = new T.Group();
  const road = buildPath(
    { builder, player: p, patchMaterial: (m) => m, layers: { EXTERIOR: 2 } },
    root,
  );
  const money = economy(gates);
  state.money = 0;
  p.pos.copy(point(-1.1));
  const axis = point(1).sub(point(0));
  p.yaw = Math.atan2(-axis.x, -axis.z);
  p.keys.KeyW = p.keys.ShiftLeft = true;
  try {
    for (const back of [false, true]) {
      let reached = false;
      for (let i = 0; i < 8500; i++) {
        const prev = p.pos.clone();
        p.routeSprint = coords(p.pos).s > 15 ? 9 : 0;
        step(0.05);
        road.update();
        assert.ok(p.pos.distanceTo(prev) < 0.46);
        assert.ok(Math.abs(p.pos.y - 62.75) < 0.01, JSON.stringify(p.pos));
        const { s, lateral } = coords(p.pos);
        if (!back) {
          for (const c of money.caches)
            if (Math.hypot(c.s - s, c.lane - lateral) < 2.35)
              money.take(c, state);
          const i = money.paid;
          if (s > gates[i] - 1 && money.pay(i, state)) road.setGate(i, true);
        }
        if (back ? s < -0.9 : s >= length - 0.5) {
          reached = true;
          break;
        }
      }
      assert.ok(
        reached,
        JSON.stringify({ back, pos: p.pos, paid: money.paid }),
      );
      p.yaw += Math.PI;
    }
    assert.equal(money.paid, 4);
  } finally {
    road.dispose();
    movement.dispose();
  }
});

test('every causeway actor has subtitled speech, including alert reactions', async () => {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const { population } =
    await import('../../../public/zoneone/js/features/route/people.js');
  const voices = new URL(
    '../../../public/zoneone/assets/voices/',
    import.meta.url,
  );
  const lines = JSON.parse(readFileSync(new URL('lines.json', voices)));
  const expected = population().flatMap((actor, i) => {
    const id = (actor.guard ? 'g' : 'c') + i;
    return [id, 'a' + id];
  });
  for (let i = 1; i <= 5; i++) expected.push('j' + i, 'd' + i);
  expected.push('v5', 'v4', 'v3', 'v2', 'v1');
  assert.deepEqual(Object.keys(lines).sort(), expected.sort());
  const hashes = new Set();
  for (const id of expected) {
    assert.ok(lines[id]?.trim(), id);
    const bytes = readFileSync(new URL(id + '.mp3', voices));
    assert.ok(bytes.length > 3000, id);
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(hashes.size, expected.length);
});
