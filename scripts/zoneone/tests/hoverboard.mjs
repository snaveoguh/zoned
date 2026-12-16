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
const { Player } = await import('../../../public/zoneone/js/player.js');
const { drive } =
  await import('../../../public/zoneone/js/features/bicycle/drive.js');
test('Kilima hoverboard deploys outdoors, stops at a hut, and stows without leaving the valley', () => {
  const p = {
    enabled: true,
    grounded: true,
    pos: new T.Vector3(5, 59.96, -15),
    vel: new T.Vector3(),
    yaw: 0,
    keys: { KeyW: true },
    _blocked: Player.prototype._blocked,
    col: [new T.Box3(new T.Vector3(2, 59, -24), new T.Vector3(8, 63, -23))],
  };
  const state = { outback: { active: true, fall: 0 } };
  const b = drive({ player: p, state, run: { active: true } });
  assert.ok(b.mount());
  for (let j = 0; j < 13; j++) b.tick(0.05);
  assert.equal(b.progress, 1);
  for (let j = 0; j < 130; j++) b.tick(0.05);
  assert.ok(Math.abs(p.pos.z + 22.74) < 0.001);
  assert.equal(p.pos.y, 59.96);
  assert.ok(b.speed < 0.01);
  b.direction = -1;
  for (let j = 0; j < 13; j++) b.tick(0.05);
  assert.ok(!p.bicycle);
  p.pos.set(5, 60, 5);
  assert.equal(b.mount(), false);
  p.pos.set(5, 62.75, -15);
  assert.equal(b.mount(), false);
  p.pos.set(5, 59.96, -15);
  state.outback.fall = 1;
  assert.equal(b.mount(), false);
});
test('B reaches the board handler in Kilima and tells indoor players how to deploy', async () => {
  const { getSystem } = await import('../../../public/zoneone/js/systems.js');
  await import('../../../public/zoneone/js/features/bicycle.js');
  const p = {
    enabled: true,
    grounded: true,
    pos: new T.Vector3(5, 60, 4),
    vel: new T.Vector3(),
    yaw: 0,
    keys: {},
    mode: 'fp',
  };
  const messages = [];
  const ctx = {
    player: p,
    scene: new T.Scene(),
    layers: { DYNAMIC: 1 },
    patchMaterial: (m) => m,
    state: { outback: { active: true } },
    run: { active: true },
    events: { on: () => () => {} },
    hud: { toast: (s) => messages.push(s) },
  };
  const board = getSystem('bicycle');
  board.init(ctx);
  const press = () => board.onKey(ctx, { code: 'KeyB' });
  assert.ok(press());
  assert.match(messages[0], /outside/);
  p.pos.set(5, 59.96, -15);
  assert.ok(press());
  assert.ok(p.bicycle);
  assert.equal(ctx.state.bicycle.stage, 'deploying');
  assert.match(messages[1], /HOVERBOARD/);
  board.dispose(ctx);
});
