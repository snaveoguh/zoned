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
const { people } =
  await import('../../../public/zoneone/js/features/route/people.js');
const { point, gates } =
  await import('../../../public/zoneone/js/features/route/path.js');
function build() {
  const axis = point(1).sub(point(0));
  const player = {
    enabled: true,
    pos: point(7, 0.61),
    yaw: Math.atan2(-axis.x, -axis.z),
  };
  const root = new T.Group(),
    state = { zone: 5 },
    messages = [],
    events = [],
    ends = [];
  const run = {
    active: true,
    dying: null,
    ending(cause) {
      this.dying = cause;
    },
    end(cause) {
      ends.push(cause);
      this.active = false;
    },
  };
  const group = people(
    {
      player,
      state,
      patchMaterial: (m) => m,
      layers: { EXTERIOR: 2 },
      events: { emit: (name, data) => events.push([name, data]) },
      sound: { burst() {} },
      hud: { toast: (t) => messages.push(t) },
      run,
    },
    root,
  );
  function advance(t) {
    for (let i = 0; i < Math.round(t * 30); i++) group.update(1 / 30, i / 30);
  }
  return { player, root, state, run, messages, ends, events, group, advance };
}
test('resident dialogue never costs stars, contact requires a facing target and cannot repeat immediately', () => {
  const { player, state, messages, group, advance } = build();
  assert.match(group.prompt(), /RESIDENT/);
  assert.ok(group.interact());
  assert.match(messages[0], /credits/i);
  assert.equal(state.wanted, 0);
  player.yaw += Math.PI;
  assert.equal(group.attack(), false);
  assert.equal(group.prompt(), null);
  player.yaw -= Math.PI;
  assert.ok(group.attack());
  assert.equal(state.wanted, 1);
  assert.equal(state.heat, 0.2);
  assert.equal(group.attack(), false);
  advance(2);
  assert.equal(group.prompt(), null);
  advance(12.5);
  assert.equal(state.wanted, 0);
  assert.equal(state.heat, 0);
});
test('repeated sentry contact triggers one arrest, fresh run clears heat', () => {
  const { player, group, advance, state, run, ends } = build();
  player.pos.copy(point(gates[0] - 8, -1.6));
  assert.match(group.prompt(), /SENTRY/);
  assert.ok(group.interact());
  for (const count of [2, 4, 5]) {
    assert.ok(group.attack());
    assert.equal(state.wanted, count);
    advance(0.7);
  }
  assert.equal(run.dying, 'arrest');
  advance(3);
  assert.deepEqual(ends, ['arrest']);
  group.reset();
  assert.equal(state.wanted, 0);
  assert.equal(state.heat, 0);
});
test('instanced citizens stay finite within allocated buffers across the whole route', () => {
  const { player, group, root } = build();
  for (let i = 0; i < 3150; i += 4) {
    player.pos.copy(point(i));
    group.update(0.04, i);
    for (const b of root.children) {
      assert.ok(b.count <= b.instanceMatrix.count);
      assert.ok(b.instanceMatrix.array.every(Number.isFinite));
    }
  }
  player.pos.y -= 58;
  assert.equal(group.attack(), false);
  group.dispose();
  assert.equal(root.children.length, 0);
});
test('conversation publishes a stable speaker ID and optional transcript', () => {
  const { player, state, messages, events, group } = build();
  state.voices = { 0: 'I’ll save your place.' };
  group.interact();
  assert.deepEqual(events[0], ['route:talk', { id: 0, guard: false, position: point(9, 0.61) }]);
  assert.equal(messages[0], state.voices[0]);
  player.pos.copy(point(gates[0] - 8, -1.6));
  group.interact();
  assert.deepEqual(events[1], ['route:talk', { id: 87, guard: true, position: point(gates[0] - 6, -1.6) }]);
  assert.match(messages[1], /Toll/);
});
