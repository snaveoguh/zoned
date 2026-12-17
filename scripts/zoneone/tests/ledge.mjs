import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Box3,
  Vector3 as V,
} from '../../../public/zoneone/vendor/three.module.min.js';
import { grappleEdge } from '../../../public/zoneone/js/features/hang.js';
import { crosses } from '../../../public/zoneone/js/features/parkour/path.js';

function setup(axis = 'x', normal = 1, height = 1.91) {
  const box = new Box3(new V(-3, 0, -3), new V(3, 8, 3));
  const walk = () => false;
  const p = {
    pos: new V(0, 8 - height, 0),
    vel: new V(4, 2, 5),
    col: [box],
    keys: {},
    enabled: true,
    yaw: 0,
    pitch: 0,
    traverse: walk,
    _ground(q) {
      return q.x >= -3 && q.x <= 3 && q.z >= -3 && q.z <= 3 ? 8 : 0;
    },
  };
  p.pos[axis] = normal * 3.54;
  const state = {};
  const h = grappleEdge({
    state,
    run: { active: true },
    hud: { toast() {} },
    events: { on: () => () => {} },
    player: p,
  });
  return {
    p,
    h,
    info: state.hang,
    walk,
    grab: (blocked) => state.hang.grab(box, axis, normal, blocked),
  };
}
test('all four ledge normals carry sprint over a swept rim at multiple rates', () => {
  for (const hz of [20, 60, 144])
    for (const axis of ['x', 'z'])
      for (const sign of [1, -1])
        for (const height of [1, 1.91, 2.04]) {
          const { p, info, walk, grab } = setup(axis, sign, height);
          p.keys.KeyW = p.keys.ShiftLeft = true;
          assert.ok(grab());
          let phase = 0;
          for (let i = 0; i < hz && info.active; i++) {
            const from = p.pos.clone();
            p.traverse(1 / hz);
            assert.ok(!crosses(p.col, from, p.pos, 1.75));
            assert.ok(info.pull >= phase);
            phase = info.pull;
            if (phase > 0.3 && phase < 0.5) p.keys.ShiftLeft = false;
            else p.keys.ShiftLeft = true;
          }
          assert.equal(p.traverse, walk);
          assert.equal(p.pos.y, 8);
          assert.ok(p.grounded && p.vel[axis] * sign < -4);
        }
});
test('release forward, shimmy, then climb or drop, including a buffered Space', () => {
  for (const key of ['Space', 'KeyW', 'KeyS']) {
    const { p, h, info, grab, walk } = setup();
    assert.ok(grab());
    if (key === 'Space') h.key({ code: key });
    p.traverse(0.24);
    if (key !== 'Space') {
      assert.equal(info.stage, 'hang');
      const z = p.pos.z;
      p.keys.KeyD = true;
      p.traverse(0.3);
      assert.ok(p.pos.z < z);
      h.key({ code: key });
    }
    p.traverse(1);
    assert.equal(p.traverse, walk);
    assert.equal(p.grounded, key !== 'KeyS');
    if (!p.grounded) assert.ok(p.vel.x > 0 && p.vel.y < 0);
  }
});
test('reject phantom edges, route barriers and low overheads, and stop at late blockers', () => {
  const { p, grab, walk } = setup();
  assert.equal(
    grab((q) => q.x < 3),
    false,
  );
  const ground = p._ground;
  p._ground = () => 0;
  assert.equal(grab(), false);
  p._ground = ground;
  const beam = new Box3(new V(1, 9.3, -3), new V(3, 9.6, 3));
  p.col.push(beam);
  assert.equal(grab(), false);
  p.col.pop();
  p.keys.KeyW = true;
  assert.ok(grab());
  p.traverse(0.2);
  p.col.push(beam);
  p.traverse(0.75);
  assert.equal(p.traverse, walk);
  assert.equal(p.grounded, false);
  assert.ok(p.pos.x > 3);
});
