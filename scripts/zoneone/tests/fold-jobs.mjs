import test from 'node:test';
import assert from 'node:assert/strict';
import { activities } from '../../../public/zoneone/js/features/wilds/activities.js';

test('Fold commissions, stolen receipts and barter survive a single resume', () => {
  let reset,
    save,
    stars = 0,
    respect = 50;
  const state = {
    money: 0,
    route: {
      report() {
        stars++;
      },
    },
    respect: {
      earn(n) {
        respect += n;
      },
    },
  };
  const work = activities({
    state,
    hud: { toast() {} },
    events: {
      on(_, cb) {
        reset = cb;
        return () => {};
      },
    },
    run: {
      persist(_, cb) {
        save = cb;
        return () => {};
      },
    },
  });
  const loom = (s) => work.interact('-12,11,0', { id: 0 }, s);
  const tea = (s) => work.interact('4,5,1', { id: 4 }, s);
  loom(0);
  loom(1);
  const midway = save.get();
  reset();
  save.set(midway);
  assert.match(work.prompt('-12,11,0', { id: 0 }, 2), /SPLICE/);
  loom(2);
  loom(1);
  loom(0);
  loom(0);
  assert.equal(state.money, 7);
  tea(2);
  tea(2);
  assert.equal(state.money, 12);
  tea(1);
  tea(1);
  tea(0);
  assert.equal(state.money, 21);
  assert.equal(stars, 1);
  assert.equal(respect, 44);
  const end = save.get();
  reset();
  assert.equal(state.foldJobs.earned, 0);
  save.set(end);
  tea(1);
  tea(2);
  loom(0);
  assert.equal(state.money, 21);
  assert.equal(state.foldJobs.earned, 21);
  assert.equal(stars, 1);
  work.dispose();
  assert.equal(state.foldJobs, undefined);
});
