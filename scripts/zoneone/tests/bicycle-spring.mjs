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
const { bikeSpring } =
  await import('../../../public/zoneone/js/features/bicycle/spring.js');

test('tap and charged hops travel ballistically with one landing and no parked drift', () => {
  for (const fps of [20, 30, 60, 144]) {
    for (const charge of [false, true]) {
      const spring = bikeSpring(),
        b = {};
      spring.reset(b);
      const step = (key) => spring.tick(b, 1 / fps, 0, 0, key);
      for (let i = 0; i < (charge ? fps : 1); i++) step(true);
      assert.equal(b.lift, 0);
      if (charge) assert.ok(b.squash > 0.98);
      let peak = 0,
        land = 0,
        up = false,
        down = false,
        landings = 0;
      for (let i = 0; i < 2 * fps; i++) {
        const before = b.lift;
        step(false);
        if (before > 0 && b.lift === 0) landings++;
        peak = Math.max(b.lift, peak);
        if (!b.lift) land = Math.max(b.squash, land);
        up ||= b.nose > 0;
        down ||= b.nose < 0;
      }
      assert.ok(
        charge ? peak > 0.88 && peak < 0.91 : peak > 0.16 && peak < 0.23,
      );
      assert.ok(up && down && land > 0.15);
      assert.equal(landings, 1);
      assert.deepEqual([b.lift, b.squash, b.nose], [0, 0, 0]);
    }
  }
});

test('motor rolls over real crests, keeps its lane, brakes with Space and clears the spring when folding', () => {
  const axis = point(1).sub(point(0));
  const player = {
    pos: point(6),
    vel: new T.Vector3(),
    grounded: true,
    enabled: true,
    yaw: Math.atan2(-axis.x, -axis.z),
    keys: {},
  };
  const bike = drive({
    player,
    run: { active: true },
    state: { route: { paid: 0 } },
  });
  assert.ok(bike.mount());
  for (let i = 0; i < 70; i++) bike.tick(1 / 30);
  assert.deepEqual([bike.lift, bike.squash, bike.nose], [0, 0, 0]);
  player.keys.KeyW = player.keys.ShiftLeft = true;
  let crest = 0,
    rumble = 0;
  for (let i = 0; i < 150; i++) {
    bike.tick(1 / 30);
    const { s, lateral } = coords(player.pos);
    assert.ok(Math.abs(lateral) < 0.001 && s < gates[0]);
    if (s < 25) rumble = Math.max(bike.lift, rumble);
    if (s > 32 && s < 42) crest = Math.max(bike.lift, crest);
  }
  assert.ok(rumble > 0.005 && rumble < 0.013);
  assert.ok(crest > 0.07 && crest < 0.7);
  player.keys.Space = true;
  for (let i = 0; i < 90; i++) bike.tick(1 / 30);
  assert.ok(bike.brake && bike.speed === 0 && bike.lift === 0);
  player.keys.KeyJ = true;
  for (let i = 0; i < 30; i++) bike.tick(1 / 30);
  player.keys.KeyJ = false;
  bike.tick(1 / 30);
  assert.ok(bike.lift > 0.1);
  bike.direction = -1;
  bike.tick(1 / 30);
  assert.deepEqual([bike.lift, bike.squash, bike.nose], [0, 0, 0]);
  bike.dismount();
  assert.ok(!player.bicycle);
});

test('a flat lip over a steep descent launches once and ignores midair jump presses', () => {
  const b = {},
    spring = bikeSpring();
  spring.reset(b);
  spring.tick(b, 0.05, 0.5, 0, false);
  spring.tick(b, 0.05, 0.5, -0.1, false);
  assert.ok(b.lift > 0.08);
  spring.tick(b, 0.05, 0.5, -0.1, true);
  for (let i = 0; i < 10; i++) spring.tick(b, 0.05, 0.5, -0.1, false);
  assert.ok(b.lift < 0.013);
});
