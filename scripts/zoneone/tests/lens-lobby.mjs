import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available,
  station,
} from '../../../public/zoneone/js/features/lens-lobby/limits.js';

test('Final bridge plate admits a paid walker across the full lane', () => {
  assert.ok(available(0.4, 3.69, 0.01, 4));
  assert.ok(!available(0.4, 0, 0, 3));
  assert.ok(!available(6, 0, 0, 4));
  assert.ok(!available(0.4, 0, -61, 4));
  assert.ok(!available(0.4, 4.7, 0, 4));
});
test('Archive and lift have separate interaction areas clear of arrival', () => {
  assert.equal(station(0, 8), null);
  assert.equal(station(0, 10.2), 'exit');
  assert.equal(station(0.1, -2.3), 'archive');
  assert.equal(station(5.4, -2.3), null);
});
