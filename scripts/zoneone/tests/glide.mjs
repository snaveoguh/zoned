import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  contactArc, cycle, gait, hipTravel, plant, stroll,
} from '../../../public/zoneone/js/features/player/gait.js';

test('heel release shortens contact without sliding during support', () => {
  for (const run of [0, 0.25, 0.5, 0.75, 1]) {
    const arc = contactArc(run);
    const step = 0.76 + 0.6 * run;
    const ankle = gait().feet[0];
    for (let i = -70; i <= 70; i++) {
      const phase = (i / 100) * arc * Math.PI;
      const travelled = (phase / Math.PI) * step;
      const [sweep, lift] = cycle(phase, run, arc);
      assert.equal(lift, 0);
      const reach = sweep * step * arc;
      assert.ok(Math.abs(travelled + reach) < 1e-6);
      plant(ankle, phase, run, 1, 0, travelled, 0, 0, reach, arc);
      assert.ok(ankle.planted && Math.abs(ankle.reach + travelled) < 1e-6);
    }
    plant(ankle, Math.PI * arc + 0.001, run, 1, 0, 0, 0, 0, 0, arc);
    assert.ok(!ankle.planted);
  }
});

test('vertical walk and sprint travel stays within 42 mm before leg reach correction', () => {
  for (const run of [0, 0.5, 1]) {
    const heights = Array.from({length: 361}, (_, deg) => {
      const phase = (deg / 180) * Math.PI;
      return hipTravel(phase, run) - stroll(phase, 1 - run).settle;
    });
    assert.ok(Math.max(...heights) - Math.min(...heights) < 0.042);
    assert.ok(Math.abs(heights[0] - heights[360]) < 1e-9);
  }
});
