import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror index.html's import map without installing another Three build.
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const T = await import('three');
const { Builder, FLOOR_Y } =
  await import('../../../public/zoneone/js/build.js');
const { Player } = await import('../../../public/zoneone/js/player.js');
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
await import('../../../public/zoneone/js/features/parkour.js');
globalThis.addEventListener = () => {};
function rig() {
  const O = new T.Vector3(0, FLOOR_Y, 0),
    builder = new Builder({}, O, []);
  builder.addColliderLocal(0, -0.3, 0, 13, 0, 9);
  const p = new Player(new T.Scene(), new T.PerspectiveCamera(), builder);
  p.pos.set(3.5, FLOOR_Y, 4);
  p.enabled = p.grounded = true;
  p.yaw = -Math.PI / 2;
  const sys = getSystem('parkour');
  const ctx = {
    player: p,
    builder,
    O,
    events: { on: () => () => {} },
    state: {},
    run: { active: true },
    hud: { toast() {} },
  };
  sys.init(ctx);
  return {
    ctx,
    p,
    builder,
    state: ctx.state.parkour,
    go: () => sys.onKey(ctx, { code: 'KeyZ' }),
  };
}
test('directional dash, flips and supported wall moves leave a stable, unscaled landing', () => {
  for (const [move, key] of [
    ['dash', ''],
    ['handspring', 'KeyW'],
    ['sideflip', 'KeyD'],
    ['backflip', 'KeyS'],
    ['wallrun', 'KeyW'],
    ['wallrise', 'KeyW'],
  ]) {
    for (const hz of [20, 60, 144]) {
      const { p, builder, state, go } = rig();
      if (move === 'wallrun') builder.addColliderLocal(2, 0, 4.6, 10, 3, 4.7);
      if (move === 'wallrise') builder.addColliderLocal(4.2, 0, 2, 4.3, 3, 6);
      if (key) p.keys[key] = p.keys.ShiftLeft = true;
      go();
      assert.equal(state.move, move);
      let slow = 1;
      for (let i = 0; i < 2 * hz && state.move; i++) {
        p.update(1 / hz);
        slow = Math.min(slow, state.timeScale);
      }
      assert.ok(slow < 0.95 && slow >= 0.76);
      assert.equal(state.timeScale, 1);
      assert.equal(state.move, '');
      assert.ok(p.grounded && Math.abs(p.pos.y - FLOOR_Y) < 1e-6);
      if (move === 'wallrise') assert.ok(p.pos.x < 3.4);
      if (move === 'wallrun') assert.ok(p.pos.x > 8);
    }
  }
});
test('reject unsupported landings, low ceilings and crossing thin colliders', () => {
  for (const obstruction of ['edge', 'ceiling', 'wall']) {
    const { p, builder, state, go } = rig();
    if (obstruction === 'edge') p.pos.x = 12;
    if (obstruction === 'ceiling') {
      builder.addColliderLocal(3, 1.97, 3, 7, 2.1, 6);
      p.keys.KeyW = p.keys.ShiftLeft = true;
    }
    if (obstruction === 'wall') builder.addColliderLocal(4.7, 0, 2, 4.7, 2, 6);
    go();
    assert.equal(state.move, '', obstruction);
  }
});
test('market walls support a run while the open centre permits a handspring', async () => {
  const { point, buildPath } =
    await import('../../../public/zoneone/js/features/route/path.js');
  for (const [s, x, move] of [
    [46, 0, 'handspring'],
    [30, 3.35, 'wallrun'],
  ]) {
    const { ctx, p, builder, state, go } = rig();
    ctx.state.route = { paid: 0 };
    const road = buildPath(
      { builder, player: p, patchMaterial: (m) => m, layers: { EXTERIOR: 2 } },
      new T.Group(),
    );
    const axis = point(1).sub(point(0));
    p.yaw = Math.atan2(-axis.x, -axis.z);
    p.pos.copy(point(s, x));
    p.keys.ShiftLeft = p.keys.KeyW = true;
    go();
    assert.equal(state.move, move);
    road.dispose();
  }
});

test('a fresh airborne jump spins once, keeps steering and the horizon, and recharges on landing', () => {
  for (const hz of [20, 60, 144]) {
    for (const reverse of [false, true]) {
      const { p, state } = rig();
      const key = reverse ? 'Pad12' : 'Space';
      p.keys[key] = true;
      p.keys[reverse ? 'KeyS' : 'KeyW'] = true;
      const step = () => p.update(1 / hz);
      for (let i = 0; i < Math.round(hz * 0.23); i++) step();
      assert.equal(state.move, '');
      p.keys[key] = false;
      step();
      const x = p.pos.x,
        yaw = p.yaw,
        pitch = p.pitch;
      p.keys[key] = true;
      step();
      assert.equal(state.move, reverse ? 'backflip' : 'frontflip');
      assert.ok(p.vel.y > 3.5);
      p.keys[key] = false;
      step();
      const v = p.vel.y;
      p.keys[key] = true;
      step();
      assert.ok(p.vel.y < v);
      let peak = p.pos.y;
      for (let i = 0; i < hz * 1.4; i++) {
        step();
        peak = Math.max(peak, p.pos.y);
      }
      assert.ok(peak > FLOOR_Y + 1);
      assert.ok(p.grounded && !state.stunt && state.move === '');
      assert.ok(reverse ? p.pos.x < x : p.pos.x > x);
      assert.equal(p.yaw, yaw);
      assert.equal(p.pitch, pitch);
    }
  }
});

test('no midair activation after stepping off a ledge or beneath a low ceiling', () => {
  for (const ceiling of [false, true]) {
    const { p, builder, state } = rig();
    if (ceiling) {
      builder.addColliderLocal(2, 2.4, 2, 6, 2.5, 7);
      p.keys.Space = true;
      p.update(0.05);
      p.keys.Space = false;
      p.update(0.05);
    } else {
      p.pos.y += 1;
      p.grounded = false;
    }
    const vy = p.vel.y;
    p.keys.Space = true;
    p.update(0.05);
    assert.ok(!state.move && p.vel.y < vy);
  }
});

test('front and back tucks rotate in opposite directions and leave bodycam upright', async () => {
  const { acrobaticPose } =
    await import('../../../public/zoneone/js/features/parkour/acrobatics.js');
  const model = new T.Group();
  for (const move of ['frontflip', 'backflip']) {
    for (const visible of [true, false]) {
      const parts = { Face: { visible } };
      for (const key of ['Pelvis', 'Spine', 'Skull'])
        parts[key] = new T.Object3D();
      for (const side of ['L', 'R'])
        for (const joint of ['Hip', 'Knee', 'Ankle', 'Shoulder', 'Elbow'])
          parts[side + joint] = new T.Object3D();
      acrobaticPose(parts, model, { stunt: true, move, phase: 0.5, side: 0 });
      const turn = visible ? (move === 'frontflip' ? Math.PI : -Math.PI) : 0;
      assert.ok(Math.abs(parts.Pelvis.rotation.x - turn) < 1e-6);
      assert.equal(parts.LKnee.rotation.x > 1.9, visible);
    }
  }
});

test('sprint toward a tagged cottage and plant both feet on the roof', () => {
  for (const hz of [30, 60, 144]) {
    const { p, builder, state, go } = rig();
    builder.addColliderLocal(4.2, 0, 2, 10, 3.1, 6).mantle = true;
    p.keys.ShiftLeft = p.keys.KeyW = true;
    go();
    assert.equal(state.move, 'wallcrest');
    for (let n = 0; n < 2 * hz && state.move; n++) p.update(1 / hz);
    assert.ok(
      p.grounded && p.pos.x > 4.2 && Math.abs(p.pos.y - FLOOR_Y - 3.1) < 0.01,
    );
  }
});

test('Shift bursts, banks and bounds across supported gaps with no jump input', () => {
  for (const hz of [20, 60, 144]) {
    for (const gap of [1, 2, 4, 7]) {
      const { p, builder } = rig();
      builder.addColliderLocal(13 + gap, -0.3, 0, 28, 0, 9);
      p.keys.ShiftLeft = p.keys.KeyW = true;
      let peak = 0,
        height = 0;
      for (let n = 0; n < hz * 2.3; n++) {
        p.update(1 / hz);
        peak = Math.max(peak, p.speed);
        height = Math.max(height, p.pos.y - FLOOR_Y);
      }
      assert.ok(peak > 7 && peak <= 9);
      if (gap === 7) {
        assert.equal(height, 0);
        assert.ok(!p.grounded);
        continue;
      }
      assert.ok(
        height > 0.2 && p.grounded && p.pos.x > 13 + gap,
        JSON.stringify({ hz, gap, height, x: p.pos.x, y: p.pos.y }),
      );
      p.keys.KeyD = true;
      p.update(1 / hz);
      assert.ok(p.sprintLean > 0);
    }
  }
});

test('Shift clears low obstacles and Space never slows a fall', () => {
  const { p, builder, state } = rig();
  builder.addColliderLocal(6, 0, 2, 6.35, 0.7, 6);
  p.keys.ShiftRight = p.keys.KeyW = true;
  let vaulted = false;
  for (let i = 0; i < 68; i++) {
    p.update(1 / 60);
    vaulted ||= state.move === 'vault';
  }
  assert.ok(vaulted && p.pos.x > 7 && p.grounded);
  p.pos.y += 8;
  p.grounded = false;
  p.keys.Space = true;
  for (let i = 0; i < 40; i++) p.update(1 / 60);
  assert.ok(p.vel.y < -6);
});

test('a low beam over the landing prevents an automatic launch', () => {
  const { p, builder } = rig();
  builder.addColliderLocal(15, -0.3, 0, 24, 0, 9);
  builder.addColliderLocal(14, 1.85, 0, 15.1, 2, 9);
  p.keys.ShiftLeft = p.keys.KeyW = true;
  for (let i = 0; i < 102; i++) {
    p.update(1 / 60);
    assert.ok(p.pos.y <= FLOOR_Y);
  }
  assert.ok(!p.grounded);
});

test('approach a cottage on foot or at speed, and dash off it with varied plants', () => {
  for (const hz of [20, 60, 144]) {
    const { p, builder, state, go } = rig();
    builder.addColliderLocal(6, 0, 2, 11, 3.1, 6).mantle = true;
    p.keys.KeyW = true;
    for (const slow of [true, false]) {
      p.keys.ShiftLeft = !slow;
      for (let n = 0; n < 2 * hz && !state.move; n++) p.update(1 / hz);
      assert.equal(state.move, 'wallcrest');
      assert.equal(state.slowClimb, slow);
      for (let n = 0; n < 3 * hz && state.move; n++) p.update(1 / hz);
      assert.ok(p.grounded && p.pos.y > FLOOR_Y + 3);
      p.pos.set(3.5, FLOOR_Y, 4);
      p.vel.set(0, 0, 0);
    }
    const styles = new Set();
    p.keys.ShiftLeft = p.keys.KeyW = false;
    for (let j = 0; j < 6; j++) {
      for (let n = 0; n < hz * 0.3; n++) p.update(1 / hz);
      p.keys.KeyW = true;
      go();
      assert.equal(state.move, 'wallrise');
      styles.add(state.flair);
      for (let n = 0; n < 2 * hz && state.move; n++) {
        p.update(1 / hz);
        assert.ok(p.pos.x < 5.75);
      }
      assert.ok(p.grounded && p.pos.x < 5);
      p.keys.KeyW = false;
      p.pos.set(3.5, FLOOR_Y, 4);
    }
    assert.equal(styles.size, 6);
  }
});

test('Shift catches either wall at a shallow angle, carries speed and kicks clear', () => {
  for (const hz of [20, 60, 144])
    for (const side of [-1, 1]) {
      const { p, builder, state } = rig();
      const z = 4 + side * 0.78;
      builder.addColliderLocal(2, 0, z - 0.04, 12, 4, z + 0.04);
      p.yaw += -side * 0.12;
      p.keys.ShiftLeft = p.keys.KeyW = true;
      for (let i = 0; i < Math.ceil(hz * 0.5); i++) p.update(1 / hz);
      assert.equal(state.move, 'wallrun');
      assert.equal(state.side, side);
      assert.ok(p.pos.y > FLOOR_Y + 0.7 && p.vel.x > 6 && !p.grounded);
      assert.ok(Math.abs(Math.abs(p.pos.z - z) - 0.6) < 0.02);
      p.keys.Space = true;
      p.update(1 / hz);
      assert.equal(state.move, '');
      assert.ok(p.vel.y > 5 && p.vel.x > 5 && p.vel.z * side < -5);
    }
});

test('an airborne run catches a wall, releases on lost contact or released input and sweeps obstacles', () => {
  for (const end of ['release', 'edge', 'barrier', 'away']) {
    const { p, builder, state } = rig();
    builder.addColliderLocal(2, 0, 4.5, end === 'edge' ? 6 : 12, 5, 4.6);
    p.keys.ShiftLeft = p.keys.KeyW = true;
    p.grounded = false;
    p.vel.set(6, -1, 0);
    p.pos.y += 0.62;
    p.update(1 / 60);
    assert.equal(state.move, 'wallrun');
    if (end === 'release') p.keys.KeyW = false;
    if (end === 'away') p.keys.KeyA = true;
    if (end === 'barrier') builder.addColliderLocal(4.8, 0, 3, 4.81, 5, 5);
    for (let i = 0; i < 45 && state.move; i++) p.update(1 / 60);
    assert.equal(state.move, '');
    assert.equal(p.grounded, false);
    if (end === 'barrier') assert.ok(p.pos.x <= 4.54);
    if (end === 'edge') assert.ok(p.pos.x <= 6 && p.pos.x > 5.8);
  }
});

test('flush three-storey fronts reach a supported top, terraces stop at the first clear roof', () => {
  for (const setback of [0, 2.5]) {
    const { p, builder, state } = rig();
    for (let i = 0; i < 3; i++)
      builder.addColliderLocal(
        4.2 + (i ? setback : 0),
        3 * i,
        2,
        11,
        3 * i + 3,
        6,
      ).mantle = true;
    p.keys.ShiftLeft = p.keys.KeyW = true;
    p.update(1 / 60);
    assert.equal(state.move, 'wallcrest');
    for (let i = 0; i < 200 && state.move; i++) p.update(1 / 60);
    p.keys.KeyW = false;
    for (let i = 0; i < 12; i++) p.update(1 / 60);
    assert.ok(p.grounded);
    assert.equal(p.pos.y, FLOOR_Y + (setback ? 3 : 9));
  }
});

test('turning into the wall transfers a live run into a climb with an optional jump away', () => {
  for (const jump of [false, true]) {
    const { p, state, builder } = rig();
    builder.addColliderLocal(2, 0, 4.7, 12, 5.4, 8).mantle = true;
    p.keys.KeyW = p.keys.ShiftLeft = true;
    for (let i = 0; i < 20; i++) p.update(1 / 60);
    assert.equal(state.move, 'wallrun');
    p.yaw = -Math.PI;
    p.update(1 / 60);
    assert.equal(state.move, 'wallcrest');
    for (let i = 0; i < 24; i++) p.update(1 / 60);
    if (jump) {
      p.keys.Space = true;
      p.update(1 / 60);
      assert.equal(state.move, '');
      assert.ok(!p.grounded && p.vel.y > 4 && p.vel.z < -4);
    } else {
      for (let i = 0; i < 180 && state.move; i++) p.update(1 / 60);
      assert.ok(p.grounded && p.pos.z > 4.7);
      assert.equal(p.pos.y, FLOOR_Y + 5.4);
    }
  }
});

const { grappleEdge } =
  await import('../../../public/zoneone/js/features/hang.js');
function alley(width = 4, top = 8.8) {
  const r = rig(),
    { p, builder, ctx } = r;
  p.pos.set(16, FLOOR_Y, 2.55);
  builder.addColliderLocal(13, -0.3, 0, 55, 0, 12);
  builder.addColliderLocal(-5, 0, -4, 45, top, 2).mantle = true;
  builder.addColliderLocal(-5, 0, 2 + width, 45, top, 8 + width).mantle = true;
  p.keys.ShiftLeft = p.keys.KeyW = true;
  grappleEdge(ctx);
  return r;
}

test('continuous sprint links both walls, catches a lip and lands running', () => {
  for (const hz of [20, 30, 60, 144])
    for (const wait of [0.12, 0.23, 0.4]) {
      const { p, state, ctx } = alley();
      const sides = [];
      let elapsed = 0,
        caught = false,
        pulled = false;
      for (let i = 0; i < 6 * hz; i++) {
        if (state.move === 'wallrun') {
          if (!elapsed) sides.push(state.side);
          elapsed += 1 / hz;
        } else elapsed = 0;
        p.keys.Space = elapsed >= wait;
        p.update(1 / hz);
        caught ||= ctx.state.hang.stage === 'catch';
        pulled ||= ctx.state.hang.stage === 'pull';
        if (caught && p.grounded) break;
      }
      assert.ok(
        sides.length >= 3 && sides.every((s, i) => !i || s !== sides[i - 1]),
        JSON.stringify({ hz, wait, sides }),
      );
      assert.ok(
        caught &&
          pulled &&
          p.grounded &&
          p.pos.y === FLOOR_Y + 8.8 &&
          p.speed > 4,
        JSON.stringify({
          hz,
          wait,
          sides,
          pos: p.pos,
          stage: ctx.state.hang.stage,
        }),
      );
    }
});

test('a slightly early kick waits for opposite contact and held space never repeats', () => {
  const { p, state } = alley(4, 24);
  for (let i = 0; i < 14; i++) p.update(1 / 60);
  p.keys.Space = true;
  p.update(1 / 60);
  p.keys.Space = false;
  for (let i = 0; i < 18; i++) p.update(1 / 60);
  assert.ok(state.flight);
  p.keys.Space = true;
  for (let i = 0; i < 14; i++) p.update(1 / 60);
  assert.equal(state.flight?.chain, 2);
  for (let i = 0; i < 30; i++) p.update(1 / 60);
  assert.equal(state.move, 'wallrun');
  assert.equal(state.flight, null);
});
