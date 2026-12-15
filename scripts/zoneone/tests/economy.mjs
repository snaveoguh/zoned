import test from 'node:test';
import assert from 'node:assert/strict';
import {
  economy,
  tolls,
} from '../../../public/zoneone/js/features/route/economy.js';
test('each toll is affordable from the last two crates alone, no double collection or double charging', () => {
  const gates = [720, 1240, 1760, 2280],
    e = economy(gates),
    p = { money: 0 };
  for (const [i, g] of gates.entries()) {
    assert.equal(e.pay(i, p), false);
    for (const c of e.caches.filter((c) => c.s < g && c.s > g - 20)) {
      assert.ok(e.take(c, p));
      assert.equal(e.take(c, p), false);
    }
    assert.equal(p.money, tolls[i]);
    assert.ok(e.pay(i, p));
    assert.equal(e.pay(i, p), false);
    assert.equal(e.zone(g + 1), 4 - i);
    assert.equal(p.money, 0);
  }
  assert.equal(e.zone(0), 5);
  e.reset();
  assert.equal(e.paid, 0);
  assert.ok(e.caches.every((c) => !c.taken));
});
test('one resume restores fares, change and empty crates together', () => {
  const route = economy([720, 1240, 1760, 2280]),
    state = { money: 0 };
  route.caches.slice(0, 3).forEach((c) => route.take(c, state));
  route.pay(0, state);
  const snap = route.snapshot();
  route.reset();
  state.money = 0;
  assert.ok(route.restore(snap, state));
  assert.equal(state.money, 4);
  assert.equal(route.paid, 1);
  assert.equal(route.take(route.caches[2], state), false);
  assert.equal(route.restore({ ...snap, paid: 4 }, state), false);
  assert.equal(route.paid, 1);
});
