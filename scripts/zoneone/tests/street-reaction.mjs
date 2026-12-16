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
const { pedestrians } =
  await import('../../../public/zoneone/js/features/wilds/pedestrians.js');
const { streetReactions } =
  await import('../../../public/zoneone/js/features/wilds/reaction.js');
function scene() {
  const incidents = [];
  const root = new T.Group();
  root.position.set(5100, 3, 5100);
  const player = { yaw: 0, enabled: true, pos: root.position.clone() };
  const state = {
    wilds: { inside: true },
    streetAlarm: (kind, profile) => incidents.push([kind, profile.id]),
  };
  const ctx = {
    player,
    state,
    run: { active: true },
    layers: { EXTERIOR: 2 },
    hud: { toast() {} },
  };
  return { root, player, state, ctx, incidents };
}
function citizen(X, Z, id) {
  return {
    X,
    Z,
    distance: X * X + Z * Z,
    profile: { name: 'N', id },
    heading: 0,
  };
}
test('Street contact selects a pedestrian ahead of the player, with recovery and witness protest', () => {
  const { ctx, root, incidents, state } = scene(),
    r = streetReactions(ctx, root);
  const behind = citizen(0, 0.6, 0),
    front = citizen(0, -1.4, 1),
    far = citizen(0, -2.6, 2);
  r.begin(0.01);
  r.visit(behind, 0.01);
  r.visit(far, 0.01);
  assert.equal(state.streetHit(), false);
  r.visit(front, 0.01);
  assert.ok(state.streetHit());
  assert.equal(state.streetHit(), false);
  assert.ok(behind.angry && far.angry);
  assert.deepEqual(incidents, [['melee', 1]]);
  r.visit(front, 0.62);
  assert.equal(front.down, 1);
  r.visit(front, 0.8);
  assert.ok(front.brace > 0.5);
  r.visit(front, 0.58);
  assert.equal(front.down, 0);
  assert.equal(front.fall, null);
  assert.ok(front.angry);
  r.dispose();
  assert.equal(state.streetHit, undefined);
});
test('Car contact detects reversing and forward travel, excluding near misses and stopped cars', () => {
  for (const speed of [-18, 18]) {
    const { ctx, root, player, state, incidents } = scene(),
      r = streetReactions(ctx, root);
    player.vehicle = { night: true };
    player.speed = 0;
    state.quayRide = { driver: { speed: 0, yaw: Math.PI / 2 } };
    r.begin(0.1);
    const bystander = citizen(0.1, -0.2, 0);
    r.visit(bystander, 0.1);
    assert.ok(Math.abs(bystander.Z) > 1.25);
    assert.equal(incidents.length, 0);
    player.speed = Math.abs(speed);
    state.quayRide.driver.speed = speed;
    const contact = citizen(-Math.sign(speed) * 3, 0.6, 1);
    r.begin(0.1);
    r.visit(contact, 0.1);
    r.visit(bystander, 0.1);
    r.finish();
    r.begin(0.1);
    r.visit(contact, 0.1);
    assert.deepEqual(incidents, [['car', 1]]);
    assert.ok(!bystander.fall && bystander.angry);
  }
});
test('Batched pedestrians recover after a fall and the angry interaction clears', () => {
  const { ctx, root, player, state } = scene(),
    crowd = pedestrians(ctx, root);
  crowd.update(11, -2, 0.01, 1);
  const matrix = new T.Matrix4(),
    coat = root.children[0];
  coat.getMatrixAt(0, matrix);
  player.pos.x += matrix.elements[12];
  player.pos.z += matrix.elements[14] + 1.1;
  crowd.update(11, -2, 0.01, 1.01);
  assert.ok(state.streetHit());
  for (let i = 1; i < 130; i++) crowd.update(11, -2, 0.02, 1.01 + i * 0.02);
  assert.match(crowd.prompt(), /APOLOGISE/);
  assert.ok(crowd.interact());
  assert.match(crowd.prompt(), /TALK/);
  crowd.dispose();
});
