import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chain,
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
    'Pelvis Spine Skull LShoulder RShoulder LElbow RElbow RHip RKnee RAnkle'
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
