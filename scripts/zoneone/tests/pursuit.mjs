import test from 'node:test';
import assert from 'node:assert/strict';
import { pursue } from '../../../public/zoneone/js/features/route/pursuit.js';
for (const guard of [false, true])
  test(
    (guard ? 'patrol' : 'pickpocket') +
      ' breaks off at a turn, takes only once, and returns credits on stun',
    () => {
      const a = {
          s: 35,
          home: 35,
          low: 25,
          high: 45,
          street: 0,
          lane: 0,
          guard,
          contact: 0,
          loot: 0,
          stun: 0,
        },
        state = { money: 9 };
      const step = (x) => pursue(a, a.s, x, 0.05, state, () => {});
      step(0);
      assert.ok(a.active);
      step(9);
      assert.ok(!a.active);
      for (let i = 0; i < 80; i++) step(0);
      assert.equal(state.money, guard ? 6 : 7);
      a.stun = 2;
      step(0);
      step(0);
      assert.equal(state.money, 9);
    },
  );
