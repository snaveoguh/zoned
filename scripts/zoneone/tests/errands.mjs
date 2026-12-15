import test from 'node:test';
import assert from 'node:assert/strict';
import {
  economy,
  fees,
} from '../../../public/zoneone/js/features/route/economy.js';
test('one run can cover every toll with work alone, including a resume while carrying', () => {
  const gates = [720, 1240, 1760, 2280],
    e = economy(gates),
    s = { money: 0 };
  for (let i = 0; i < 5; i++) {
    assert.equal(e.visit(i, s), 'j');
    assert.equal(e.collect(i), true);
    const saved = e.snapshot();
    e.reset();
    assert.equal(e.restore(saved, s), true);
    assert.equal(e.collect(i), false);
    assert.equal(e.visit(i, s), 'd');
    assert.equal(e.visit(i, s), 'v');
    assert.equal(s.money, fees[i]);
    if (i < 4) assert.ok(e.pay(i, s));
  }
  const saved = e.snapshot();
  e.reset();
  s.money = 0;
  assert.ok(e.restore(saved, s));
  assert.equal(s.money, 30);
  assert.equal(e.paid, 4);
  assert.equal(e.collect(0), false);
  assert.equal(e.restore({ ...saved, jobs: [6] }, s), false);
});

test('a neighbour can waive one demand, even across save and reload', () => {
  const e = economy([720, 1240, 1760, 2280]);
  const s = {money: 5, neighbours: {done: ['reel']}};
  assert.equal(e.pay(1, s), false);
  assert.equal(e.pay(0, s), true);
  assert.equal(s.money, 5);
  const save = e.snapshot();
  e.reset();
  assert.equal(e.restore(save, s, 5), true);
  assert.equal(s.money, 5);
  assert.equal(e.pay(1, s), false);
  assert.equal(e.restore({...save, favours:[0,0]}, s, 5), false);
  s.neighbours.done.push('pump');
  assert.equal(e.pay(1, s), true);
  assert.equal(s.money, 5);
});
