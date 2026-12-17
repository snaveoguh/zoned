import test from 'node:test';
import assert from 'node:assert/strict';
import { form } from '../../../public/zoneone/js/features/skykin/form.js';

test('moon ray surfaces share valid attributes and indices', () => {
  const {positions, marks, faces} = form();
  assert.equal(marks.length, positions.length);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(faces.every(i => Number.isInteger(i) && i >= 0 && i < positions.length/3));
  assert.ok(faces.length/3 < 16000);
  const surfaces = new Set();
  for (let i = 0; i < faces.length; i += 3) {
    const flag = j => marks[faces[i+j]*3+2];
    assert.equal(flag(0),flag(1));
    assert.equal(flag(1),flag(2));
    surfaces.add(flag(0));
  }
  assert.equal(surfaces.size,7);
});
