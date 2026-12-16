import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hunt } from '../../../public/zoneone/js/features/sharks/hunt.js';

for (const hz of [20, 60, 144]) {
  test('shark passes hit once each at ' + hz + ' Hz', () => {
    const h = hunt();
    const p = {x: 0, z: 0};
    let hits = 0;
    for (let i = 0; i < 22 * hz; i++) {
      if (h.step(1 / hz, p, 0)) hits++;
      if (i < 5 * hz) assert.equal(hits, 0);
    }
    assert.equal(hits, 3);
    h.reset();
    assert.equal(h.state.phase, 'clear');
    assert.equal(h.state.passes, 0);
    assert.equal(h.step(.05, p, 0), false);
  });
}
test('swimmer can evade by sidestepping after warning', () => {
  const h = hunt();
  const p = {x: 10, z: 11};
  for (let i = 0; i < 420; i++) {
    if (h.state.phase === 'rush') p.x += 1.4 / 60;
    assert.equal(h.step(1 / 60, p, 0), false);
  }
  assert.equal(h.state.phase, 'dive');
});
