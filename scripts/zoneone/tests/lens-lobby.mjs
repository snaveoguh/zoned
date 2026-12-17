import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available,
  climbStep,
  station,
} from '../../../public/zoneone/js/features/lens-lobby/limits.js';

test('Final bridge plate admits a paid walker across the full lane', () => {
  assert.ok(available(0.4, 3.69, 0.01, 4));
  assert.ok(!available(0.4, 0, 0, 3));
  assert.ok(!available(6, 0, 0, 4));
  assert.ok(!available(0.4, 0, -61, 4));
  assert.ok(!available(0.4, 4.7, 0, 4));
});
test('office exit, pay lane, open window and rooftop archive are distinct', () => {
  assert.equal(station(0, 14, 'office'), null);
  assert.equal(station(0, 15, 'office'), 'exit');
  assert.equal(station(0, 10.2, 'office'), 'gate');
  assert.equal(station(0, 10.2, 'office', true), null);
  assert.equal(station(-9, 10.2, 'office'), null);
  assert.equal(station(0, -14, 'office'), 'window');
  assert.equal(station(0, -14, 'roof'), 'down');
  assert.equal(station(0, 15, 'roof'), null);
  assert.equal(station(0.1, -2.3, 'roof'), 'archive');
  assert.equal(station(0.1, -2.3, 'office'), null);
});
test('climb requires direction changes and three Eye pulses', () => {
  for (const hz of [20, 60, 144]) {
    const info = { height: 0, eyeOff: 0 };
    climbStep(info, { KeyW: true, KeyD: true }, 0.05);
    assert.equal(info.height, 0);
    let pulses = 0;
    for (let i = 0; i < 25 * hz; i++) {
      if (info.blocked) {
        info.eyeOff = 4;
        pulses++;
      }
      if (
        climbStep(info, { KeyW: true, ['Key' + info.direction]: true }, 1 / hz)
      )
        break;
    }
    assert.equal(pulses, 3);
    assert.equal(info.height, 144);
  }
});
