import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chain,
  defend,
  comboPose,
} from '../../../public/zoneone/js/features/player/combo.js';
test('one input buffered per beat and one event per contact across frame rates', () => {
  for (const hz of [20, 60, 144]) {
    const hits = [];
    const q = chain((i) => hits.push(i));
    q.press();
    assert.deepEqual(hits, [1]);
    for (let i = 0; i < hz; i++) {
      q.press();
      q.press();
      q.advance(1 / hz);
    }
    q.advance(0.6);
    assert.deepEqual(hits, [1, 2, 3]);
    assert.equal(q.state.beat, 0);
    q.press();
    q.press();
    q.reset();
    q.advance(1);
    assert.deepEqual(hits, [1, 2, 3, 1]);
  }
});

test('combo overlay leaves movement untouched at both ends and during traversal', () => {
  const parts = Object.fromEntries(
    'Pelvis Spine Skull LShoulder RShoulder LElbow RElbow LWrist RWrist RHip RKnee RAnkle'
      .split(' ')
      .map((k) => [k, { position: { y: 1 }, rotation: { x: 0, y: 0, z: 0 } }]),
  );
  const combo = { beat: 3, phase: 0 };
  const ctx = {
    player: { grounded: true },
    state: { route: { combo }, parkour: {} },
  };
  const pose = () => comboPose(parts, { visible: true }, ctx);
  const initial = structuredClone(parts);
  pose();
  combo.phase = 1;
  pose();
  ctx.state.parkour.move = 'vault';
  combo.phase = 0.44;
  pose();
  assert.deepEqual(parts, initial);
  ctx.state.parkour.move = '';
  pose();
  assert.ok(parts.RHip.rotation.x < -1.6);
});

test('direction is buffered once and the guard has recovery frames', () => {
  const motions = [];
  const q = chain((i, style) => motions.push([i, style]));
  const ctx = {
    state: { route: { combo: q.state } },
    player: {},
    hud: { toast() {} },
    sound: { burst() {} },
  };
  assert.ok(q.guard());
  assert.equal(defend(ctx), false);
  q.advance(0.12);
  assert.ok(defend(ctx));
  assert.equal(defend(ctx), false);
  q.press('rise');
  q.press('left');
  q.press('right');
  q.advance(0.9);
  assert.deepEqual(motions, [
    [1, 'reversal'],
    [2, 'left'],
  ]);
  assert.ok(q.guard());
  q.advance(0.4);
  assert.equal(defend(ctx), false);
  assert.equal(q.guard(), false);
  q.reset();
  ctx.state.parkour = { move: 'dash', phase: 0.33 };
  assert.ok(defend(ctx));
  q.advance(0.7);
  q.press('rise');
  assert.deepEqual(motions.at(-1), [1, 'rise']);
});

test('first person brings both arms into guard before relaxing', () => {
  const parts = Object.fromEntries(
    'Pelvis Spine Skull LShoulder RShoulder LElbow RElbow LWrist RWrist'
      .split(' ')
      .map((k) => [k, { position: { y: 1 }, rotation: { x: 0, y: 0, z: 0 } }]),
  );
  const q = chain(() => false);
  q.guard();
  q.advance(0.2);
  const ctx = {
    player: { grounded: true, mode: 'fp' },
    state: { route: { combo: q.state } },
  };
  comboPose(parts, { visible: true }, ctx);
  assert.ok(parts.LWrist.rotation.y > 1 && parts.RWrist.rotation.y < -1);
  assert.ok(parts.LShoulder.rotation.x < -1 && parts.RShoulder.rotation.x < -1);
  q.advance(0.3);
  assert.equal(q.state.guard, 0);
});
