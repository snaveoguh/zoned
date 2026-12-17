import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../../public/zoneone/vendor/three.module.min.js';
import { swimRig } from '../../../public/zoneone/js/features/player/swim.js';
import { gait } from '../../../public/zoneone/js/features/player/gait.js';

// Use actual bind offsets from the player GLB, including its wrist placement.
import { readFileSync } from 'node:fs';
function rig() {
  const bytes = readFileSync(
    new URL(
      '../../../public/zoneone/assets/player/worker.glb',
      import.meta.url,
    ),
  );
  const { nodes } = JSON.parse(
    bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)),
  );
  const joints = {},
    objects = nodes.map((node) => {
      const o = (joints[node.name] = new T.Object3D());
      if (node.translation) o.position.fromArray(node.translation);
      return o;
    });
  nodes.forEach((node, i) =>
    node.children?.forEach((c) => objects[i].add(objects[c])),
  );
  return joints;
}

test('Front crawl reaches above and below water, alternating hands without a wrap jump', () => {
  const parts = rig(),
    swim = swimRig(T);
  const pose = { water: 1, crawl: 1, strokePhase: 0, bank: 0 };
  const hand = new T.Vector3(),
    previous = new T.Vector3();
  for (const fp of [false, true]) {
    let lo = 1,
      hi = 0,
      front = 0,
      maxStep = 0,
      visible = 0;
    for (let i = 0; i <= 180; i++) {
      pose.strokePhase = (i * Math.PI) / 90;
      swim(parts, pose, fp, 0);
      parts.LWrist.getWorldPosition(hand);
      lo = Math.min(lo, hand.y);
      hi = Math.max(hi, hand.y);
      front = Math.max(front, hand.z);
      if (i) maxStep = Math.max(maxStep, previous.distanceTo(hand));
      const halfView = (hand.z - 0.08) * Math.tan((37 * Math.PI) / 180);
      if (
        Math.abs(hand.y - 1.3) < halfView &&
        Math.abs(hand.x) < (halfView * 16) / 9 &&
        hand.y > 1.06
      )
        visible++;
      previous.copy(hand);
      if (!i)
        assert.ok(
          hand.z > parts.RWrist.getWorldPosition(new T.Vector3()).z + 0.55,
        );
    }
    if (fp)
      assert.ok(
        visible >= 40,
        'Wrist should clear the water inside the level 74° bodycam frustum',
      );
    assert.ok(maxStep < 0.072);
    assert.ok(lo < 0.85 && hi > 1.12);
    assert.ok(front > (fp ? 0.61 : 0.45));
  }
});

test('Float keeps the head above the flood, then releases cleanly on restart', () => {
  const parts = rig(),
    swim = swimRig(T),
    travel = gait();
  const p = {
    grounded: false,
    pos: { x: 0, z: 0 },
    vel: { y: 0 },
    yaw: 0,
    crouch: 0,
  };
  for (const hz of [20, 60]) {
    travel.reset();
    for (let i = 0; i < 2 * hz; i++) travel.advance(p, 1 / hz, true);
    const pose = travel.advance(p, 1 / hz, true);
    assert.ok(pose.water > 0.999 && pose.air === 0 && pose.crawl === 0);
    swim(parts, pose, false, 0);
    assert.ok(parts.Skull.getWorldPosition(new T.Vector3()).y > 1.06);
    for (let i = 0; i < hz; i++) {
      p.pos.z -= 1.4 / hz;
      travel.advance(p, 1 / hz, true);
    }
    assert.ok(pose.crawl > 0.99);
    travel.reset();
    assert.equal(pose.water, 0);
  }
});
test('Moving turns bank in either direction, feet prepare on descent and landing reacts to fall speed', () => {
  for (const hz of [20, 60]) {
    const dt = 1 / hz;
    const p = {
      grounded: true,
      pos: { x: 0, z: 0 },
      vel: { y: 0 },
      yaw: 0,
      crouch: 0,
    };
    const travel = gait(),
      pose = travel.advance(p, dt);
    for (const side of [1, -1]) {
      for (let i = 0; i < hz; i++) {
        p.yaw += side * 2 * dt;
        p.pos.x -= Math.sin(p.yaw) * dt * 3;
        p.pos.z -= Math.cos(p.yaw) * dt * 3;
        travel.advance(p, dt);
      }
      assert.ok(side * pose.bank > 0.3);
    }
    function jump(speed) {
      p.grounded = false;
      p.vel.y = 3;
      for (let i = 0; i < hz * 0.23; i++) travel.advance(p, dt);
      assert.ok(pose.lift > 0.8);
      p.vel.y = -speed;
      for (let i = 0; i < hz * 0.4; i++) travel.advance(p, dt);
      assert.ok(pose.lift < 0);
      p.vel.y = 0;
      p.grounded = true;
      return travel.advance(p, dt).compression;
    }
    const low = jump(1);
    assert.ok(jump(5) > low * 1.8);
  }
});

test('Bodycam hides the spine by discarding cloth fragments, preserving the separate hand surface', () => {
  const src = readFileSync(
    new URL('../../../public/zoneone/js/features/player.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(src, /gl_Position\s*=/);
  assert.match(src, /hideChest.value = Number\(fp\)/);
  assert.match(src, /runnerTorso > .01[\s\S]*?discard;/);
  assert.match(src, /o.name === 'Canvas' \? cloth : skin/);
  const fs = T.ShaderLib.standard.fragmentShader;
  assert.match(fs, /varying vec3 vViewPosition/);
  assert.match(fs, /#include <clipping_planes_fragment>/);
  const bytes = readFileSync(
    new URL(
      '../../../public/zoneone/assets/player/worker.glb',
      import.meta.url,
    ),
  );
  const gltf = JSON.parse(
    bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)),
  );
  assert.equal(gltf.nodes[gltf.skins[0].joints[1]].name, 'Spine');
});

test('A moving ferry carries idle feet and returns control without a false stride', () => {
  const travel = gait();
  const p = { grounded: true, pos: { x: 0, z: 0 }, yaw: 0, crouch: 0 };
  for (let i = 0; i < 30; i++) {
    p.pos.z += 0.2;
    travel.advance(p, 0.05);
  }
  assert.ok(travel.advance(p, 0).run > 0.5);
  travel.feet[0].planted = true;
  for (let i = 0; i < 560; i++) {
    p.pos.z += 0.32;
    p.yaw += 0.01;
    const pose = travel.advance(p, 0.05, false, true);
    assert.equal(pose.run + pose.move + pose.pivot + pose.phase, 0);
    assert.equal(travel.feet[0].planted, false);
  }
  p.pos.z = 0;
  assert.equal(travel.advance(p, 0.05).move, 0);
  p.pos.x += 0.12;
  assert.ok(travel.advance(p, 0.05).move > 0.1);
});
