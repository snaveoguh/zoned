import test from 'node:test';
import assert from 'node:assert/strict';
import { stagger } from '../../../public/zoneone/js/features/robodog/stagger.js';
import { chain } from '../../../public/zoneone/js/features/player/combo.js';

test('Rook recovers from a single contact, holds the impact, and rejects stray follow-ups', () => {
  const s = stagger();
  assert.equal(s.strike(3), false);
  s.strike(1, 'left');
  assert.equal(s.advance(0.042).kick, -0.55);
  assert.equal(s.advance(0.8).beat, 0);
  assert.equal(s.strike(2), false);
});

test('Rook breaks away on the third combo contact and reassembles on a fresh run', () => {
  for (const fps of [20, 60, 144]) {
    const s = stagger();
    const combo = chain(s.strike);
    combo.press();
    combo.press();
    for (let i = 0; i < 3 * fps; i++) {
      if (i === Math.round(0.5 * fps)) combo.press('right');
      combo.advance(1 / fps);
      s.advance(1 / fps);
    }
    assert.ok(s.pose.broken);
    assert.ok(Math.abs(s.pose.down - 1) < 1e-4);
    assert.equal(s.strike(1), false);
    s.reset();
    assert.equal(s.pose.down, 0);
    assert.equal(s.strike(1), true);
  }
});
