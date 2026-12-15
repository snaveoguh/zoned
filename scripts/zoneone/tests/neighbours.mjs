import test from 'node:test';
import assert from 'node:assert/strict';
import {
  jobs,
  districts,
  ledger,
} from '../../../public/zoneone/js/features/neighbours/jobs.js';
import { economy } from '../../../public/zoneone/js/features/route/economy.js';
const gates = [720, 1240, 1760, 2280];
districts(gates);
test('all eight jobs complete once each and total earnings survive one resume', () => {
  const book = ledger(),
    state = { money: 0 };
  assert.equal(jobs.length, 8);
  for (const j of jobs) {
    assert.ok(book.start(j));
    assert.equal(book.finish(j, state), false);
    for (const n of j.sequence ?? j.stops.map((_, i) => i)) book.use(n);
    assert.ok(book.info.ready);
    assert.deepEqual(book.info.target, j.at);
    assert.ok(book.finish(j, state));
    assert.equal(book.start(j), false);
    assert.equal(book.finish(j, state), false);
  }
  assert.equal(
    state.money,
    jobs.reduce((sum, j) => sum + j.pay, 0),
  );
  const wallet = economy(gates);
  for (let n = 0; n < 4; n++) assert.equal(wallet.pay(n, state), true);
  const restored = ledger(),
    balance = { money: 0 };
  restored.restore(book.snapshot());
  assert.equal(
    wallet.restore(wallet.snapshot(), balance, restored.info.earned),
    true,
  );
  assert.equal(balance.money, state.money);
  restored.reset();
  assert.equal(restored.info.earned, 0);
  assert.deepEqual(restored.info.done, []);
});
test('duplicate, wrong-order and expired interactions do not award credits', () => {
  const book = ledger();
  assert.ok(book.start(jobs[0]));
  book.use(1);
  assert.equal(book.use(1), null);
  assert.equal(book.info.ready, false);
  book.clear();
  book.start(jobs[2]);
  book.use(1);
  assert.match(book.use(2), /Power cut/);
  assert.deepEqual(book.info.used, []);
  assert.deepEqual(book.info.target, jobs[2].stops[1].at);
  book.clear();
  book.start(jobs[3]);
  assert.equal(book.tick(23), false);
  const restored = ledger();
  restored.restore(book.snapshot());
  assert.equal(restored.info.remaining, 1);
  assert.equal(restored.tick(1), true);
  assert.equal(restored.use(0), null);
  assert.equal(restored.info.earned, 0);
  assert.ok(restored.start(jobs[3]));
  restored.use(0);
  assert.equal(restored.tick(30), false);
  assert.ok(restored.info.ready);
});
test('rebuild side job pay from known completed IDs without forged totals or duplicates', () => {
  const book = ledger();
  book.restore({
    done: ['pump', 'pump', 'bogus'],
    active: 'pump',
    earned: 900,
  });
  assert.equal(book.info.earned, 8);
  assert.equal(book.info.active, null);
});
