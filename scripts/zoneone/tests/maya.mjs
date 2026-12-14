import test from 'node:test';
import assert from 'node:assert/strict';
import {navigation} from '../../../public/zoneone/js/features/maya/path.js';
test('Maya takes a detour around furniture',()=>{
 const path=navigation([{min:{x:2,y:0,z:2},max:{x:3,y:1,z:4}}],{x:0,y:0,z:0});
 const route=path({x:1,z:3},{x:4,z:3});
 assert.ok(route.some(p=>p.z<1.8||p.z>4.2));
 assert.ok(route.every(p=>p.x<1.78||p.x>3.22||p.z<1.78||p.z>4.22));
});
