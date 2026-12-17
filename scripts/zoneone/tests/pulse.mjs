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
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
const { makeEvents, makeRun } =
  await import('../../../public/zoneone/js/ctx.js');
await import('../../../public/zoneone/js/features/pulse.js');
const pulse = getSystem('pulse');
globalThis.document = { createElement: () => ({ style: {}, remove() {} }) };
function fixture(guard = true, blocked = false) {
  const actor = { active: true, guard, pos: new T.Vector3(0, 0, -5), stun: 0 };
  const camera = new T.PerspectiveCamera(60, 16 / 9);
  camera.position.y = 1.6;
  const state = {
    awake: true,
    fight: { maxHealth: 100, health: 100 },
    route: { hostiles: [actor] },
  };
  const events = makeEvents();
  const run = makeRun({ events, state, save: new Map() });
  const ctx = {
    state,
    run,
    events,
    camera,
    player: { pos: new T.Vector3(), enabled: true, mode: 'fp', crouch: 0 },
    builder: { rayDist: (a, b, d) => (blocked ? Math.min(1, d) : d) },
    hud: { addPanel: (e) => e, toast() {} },
    sound: { burst() {} },
    layers: { DYNAMIC: 1 },
    scene: new T.Scene(),
  };
  pulse.init(ctx);
  run._start();
  return {
    ctx,
    actor,
    state,
    run,
    press: (code = 'KeyX') => pulse.onKey(ctx, { code }),
    step(seconds, hz = 60) {
      for (let i = 0; i < Math.round(seconds * hz); i++)
        pulse.update(ctx, 1 / hz, i / hz);
    },
    close() {
      pulse.dispose();
      assert.equal(ctx.scene.children.length, 0);
    },
  };
}
test('tag interrupts a charging robot and shows a bodycam dial', () => {
  const f = fixture();
  f.step(0.2);
  assert.equal(f.state.pulse.warning, true);
  assert.ok(f.press());
  f.step(0.1);
  assert.equal(f.ctx.scene.getObjectByName('Pulse dial').visible, true);
  assert.equal(f.actor.stun, 0);
  f.press();
  f.step(0.2);
  assert.equal(f.actor.stun, 5);
  assert.equal(f.state.pulse.sent, 1);
  assert.equal(f.state.pulse.warning, false);
  f.step(3);
  assert.equal(f.state.fight.health, 100);
  f.close();
});
test('only an engaged character is tagged and only a robot returns a wave', () => {
  const f = fixture(false);
  f.step(5);
  assert.equal(f.state.fight.health, 100);
  f.actor.active = false;
  f.press();
  f.step(1);
  assert.equal(f.actor.stun, 0);
  f.actor.active = true;
  f.ctx.player.mode = 'tp';
  assert.ok(f.press('Pad6'));
  f.step(0.4);
  assert.equal(f.actor.stun, 5);
  assert.equal(f.ctx.scene.getObjectByName('Pulse dial').visible, false);
  f.close();
});
test('wall stops tags in both directions', () => {
  const f = fixture(true, true);
  f.press();
  f.step(4);
  assert.equal(f.actor.stun, 0);
  assert.equal(f.state.fight.health, 100);
  f.close();
});
test('return wave does not follow a moving player', () => {
  const f = fixture();
  f.step(0.4);
  f.ctx.player.pos.x += 2;
  f.step(2);
  assert.equal(f.state.fight.health, 100);
  f.close();
});
for (const hz of [20, 60, 144])
  test(
    'four pulses end the run and wake restores health at ' + hz + ' Hz',
    () => {
      const f = fixture();
      f.step(2, hz);
      assert.equal(f.state.fight.health, 75);
      f.step(10.5, hz);
      assert.equal(f.state.fight.health, 0);
      assert.equal(f.run.last.cause, 'captured');
      f.run._start();
      assert.equal(f.state.fight.health, 100);
      assert.deepEqual(f.state.pulse, { sent: 0, tags: 0, warning: false });
      f.close();
    },
  );

test('health survives the one-time resume', async () => {
  const f = fixture();
  f.step(2);
  assert.ok(f.run._snapshot());
  f.state.fight.health = 100;
  assert.ok(f.run._resume());
  await f.run._restore();
  assert.equal(f.state.fight.health, 75);
  f.close();
});

test('no pulses while another system has the controls', () => {
  const f = fixture();
  f.ctx.player.enabled = false;
  assert.equal(f.press(), false);
  f.step(5);
  assert.equal(f.state.fight.health, 100);
  assert.equal(f.state.pulse.warning, false);
  f.close();
});

test('timed guard or a mid-dash evade cancels one incoming pulse', () => {
  for (const guard of [0, 0.25]) {
    const f = fixture();
    f.step(1.6);
    f.state.route.combo = { guard, riposte: 0 };
    if (!guard) f.state.parkour = { move: 'dash', phase: 0.51 };
    f.step(0.3);
    assert.equal(f.state.fight.health, 100);
    assert.ok(f.state.route.combo.riposte > 0);
    f.close();
  }
});
