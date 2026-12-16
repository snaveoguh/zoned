import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closure } from '../../../public/zoneone/js/features/waking.js';
import { getSystem } from '../../../public/zoneone/js/systems.js';
test('three blinks in the wake sequence, clear after control returns', () => {
  let closed = false,
    peaks = 0;
  for (let i = 0; i < 700; i++) {
    const a = closure(i / 100);
    assert.ok(a >= 0 && a <= 1);
    if (a > 0.97 && !closed) peaks++;
    closed = a > 0.97;
    if (i >= 500) assert.equal(a, 0);
  }
  assert.equal(peaks, 3);
});
test('walk reveal respects manual view choice and skipped, resumed and reduced motion runs', () => {
  const mode = {};
  globalThis.document = {
    createElement: () => ({ style: {}, appendChild() {}, remove() {} }),
    getElementById: () => mode,
  };
  const listeners = {};
  const player = { mode: 'fp', enabled: true, grounded: true, speed: 1.6 };
  let count = 0;
  const ctx = {
    player,
    state: { awake: true },
    params: new URLSearchParams(),
    run: { active: true },
    events: {
      on: (key, fn) => {
        listeners[key] = fn;
        return () => {};
      },
    },
    hud: { addPanel: (el) => el, toast: () => count++ },
  };
  const sys = getSystem('waking');
  sys.init(ctx);
  function walk() {
    for (let i = 0; i < 20; i++) sys.update(ctx, 0.05);
  }
  for (const [params, manual, resume, reduced] of [
    ['wake=0'],
    ['tour=halo'],
    ['', true],
    ['', false, true],
    ['', false, false, true],
  ]) {
    ctx.params.delete('wake');
    ctx.params.delete('tour');
    for (const [key, value] of new URLSearchParams(params))
      ctx.params.set(key, value);
    player.reducePan = reduced;
    listeners['run:started']();
    if (manual) sys.onKey(ctx, { code: 'KeyV' });
    if (resume) listeners['run:resumed']();
    walk();
    assert.equal(player.mode, 'fp');
  }
  player.reducePan = false;
  listeners['run:started']();
  player.speed = 0;
  walk();
  assert.equal(count, 0);
  player.speed = 1.6;
  walk();
  assert.equal(player.mode, 'tp');
  player.mode = 'fp';
  walk();
  assert.equal(count, 1);
  sys.dispose();
});
