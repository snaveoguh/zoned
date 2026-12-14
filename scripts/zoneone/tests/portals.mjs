import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aperture,
  portalVisible,
} from '../../../public/zoneone/js/features/city/portals.js';
const eye = { x: 4, y: 61.6, z: 6.6 };
const wall = {
  axis: 'x',
  across: 'z',
  c: 6,
  lo: 4.82,
  hi: 8.98,
  bottom: 60.02,
  top: 62.43,
};
const east = aperture(12.9, 60.85, 6, 13.1, 62.25, 7.8);
test('a full-height wall hides every ray to the bedroom window', () => {
  assert.equal(portalVisible(eye, east, [], [wall]), false);
});
test('any visible corner, an eye on the wall, or an opening in front keeps the view live', () => {
  assert.ok(portalVisible(eye, east, [], [{ ...wall, hi: 6.8 }]));
  assert.ok(portalVisible({ ...eye, x: 6 }, east, [], [wall]));
  assert.ok(portalVisible(eye, east, [], [{ ...wall, c: 14 }]));
});
test('a single frustum plane can reject the whole aperture, never a straddling one', () => {
  const plane = { normal: { x: -1, y: 0, z: 0 }, constant: 12 };
  assert.equal(portalVisible(eye, east, [plane], []), false);
  assert.ok(portalVisible(eye, east, [{ ...plane, constant: 13 }], []));
});
