import test from 'node:test';
import assert from 'node:assert/strict';
import {estate} from '../../../public/zoneone/js/features/city/layout.js';
test('estate leaves the deck approaches open',()=>{
 assert.deepEqual(estate(),estate());
 assert.ok(estate().length>300 && estate().every(([x,z,w,d])=>Math.hypot(x,z)-Math.hypot(w,d)/2>58));
});
