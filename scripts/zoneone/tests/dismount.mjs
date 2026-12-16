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
import { readFileSync } from 'node:fs';
const { point, coords, streetY } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { Builder, FLOOR_Y } =
  await import('../../../public/zoneone/js/build.js');
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
const { Player } = await import('../../../public/zoneone/js/player.js');

await import('../../../public/zoneone/js/features/bicycle.js');
await import('../../../public/zoneone/js/features/parkour.js');
await import('../../../public/zoneone/js/features/player.js');

test('sprint, brake and pack at Salt Quay without leaving the ground', async (t) => {
  const handlers = {};
  globalThis.addEventListener = (name, fn) => { handlers[name] = fn; };
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const O = new T.Vector3(0, FLOOR_Y, 0);
  const builder = new Builder({}, O);
  const floor = new T.Box3().setFromPoints([
    point(21.75, -32),
    point(21.75, 32),
    point(72.25, -32),
    point(72.25, 32),
  ]);
  floor.min.y -= 0.52;
  builder.addCollider(floor);
  const p = new Player(scene, camera, builder);
  p.enabled = p.grounded = true;
  p.streetY = streetY;
  p.mode = 'tp';
  p.pos.copy(point(24, 0));
  const dir = point(24, 26).sub(p.pos);
  p.yaw = Math.atan2(-dir.x, -dir.z);
  const ctx = {
    O,
    builder,
    player: p,
    camera,
    scene,
    patchMaterial: (m) => m,
    layers: { DYNAMIC: 1 },
    run: { active: true },
    state: { route: { paid: 0 } },
    events: {
      on() {
        return () => {};
      },
    },
    hud: { toast() {} },
  };
  // Force the first download to fail, then decode the real compressed rig.
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, './assets/player/worker.glb');
    if (++attempts === 1) return new Response(null, { status: 503 });
    assert.equal(options.cache, 'reload');
    return new Response(readFileSync(
      new URL('../../../public/zoneone/' + path, import.meta.url),
    ));
  });
  const bike = getSystem('bicycle'),
    rig = getSystem('player'),
    parkour = getSystem('parkour');
  const systems = [bike, parkour, rig];
  for (const system of systems) system.init(ctx);
  assert.equal(p.body.g.visible, false);
  await ctx.state.worker.loading;
  assert.equal(attempts, 2);
  assert.equal(ctx.state.worker.ready, true);
  assert.equal(p.body.g.visible, false);
  const model = scene.getObjectByName('Worker');
  const height = (n) =>
    model.getObjectByName(n).getWorldPosition(new T.Vector3()).y - p.pos.y;
  let time = 0;
  function step() {
    const dt = 1 / 30;
    time += dt;
    p.update(dt);
    for (const system of systems) system.update(ctx, dt, time);
  }
  step();
  assert.ok(bike.onKey(ctx, { code: 'KeyB' }));
  p.keys.KeyW = p.keys.ShiftLeft = true;
  for (let i = 0; i < 200 && coords(p.pos).lateral < 24.3; i++) step();
  assert.ok(p.speed > 10);
  p.keys.KeyW = p.keys.ShiftLeft = false;
  p.keys.Space = true;
  step();
  assert.ok(bike.onKey(ctx, { code: 'KeyB' }));
  for (let i = 0; i < 54; i++) step();
  assert.equal(p.bicycle, undefined);
  assert.equal(ctx.state.bicycle.stage, 'carried');
  for (let i = 0; i < 45; i++) {
    step();
    assert.ok(
      p.grounded,
      'holding the bicycle brake must not trigger a jump after folding',
    );
    assert.equal(ctx.state.worker.action, 'idle');
    assert.ok(height('Pelvis') > 0.89);
    for (const side of ['L', 'R']) {
      assert.ok(height(side + 'Knee') > 0.43);
      assert.ok(Math.abs(height(side + 'Ankle') - 0.074) < 0.01);
    }
  }
  handlers.keydown({code:'ControlLeft'});
  handlers.keydown({code:'KeyC'});
  step();
  assert.ok(p.crouch > 0);
  handlers.blur();
  for(let i=0;i<18;i++) step();
  assert.ok(p.crouch < .01, 'focus loss releases crouch and brake');
  assert.ok(!p.keys.Space);
  step();
  p.keys.Space = true;
  step();
  assert.ok(!p.grounded, 'fresh press still jumps');
  // A control lock while pedalling bypasses the normal fold animation.
  p.keys.Space = false;
  for (let i = 0; i < 32; i++) step();
  p.yaw += Math.PI;
  assert.ok(bike.onKey(ctx, { code: 'KeyB' }));
  p.keys.KeyW = p.keys.ShiftLeft = true;
  for (let i = 0; i < 126; i++) step();
  assert.ok(p.speed > 10);
  p.enabled = false;
  step();
  assert.equal(ctx.state.bicycle.stage, 'carried');
  assert.equal(ctx.state.worker.action, 'idle');
  for (const side of ['L', 'R'])
    assert.ok(Math.abs(height(side + 'Ankle') - 0.074) < 0.01);
  for (const system of systems) system.dispose(ctx);
});
