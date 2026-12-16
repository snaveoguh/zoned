import { defend } from '../player/combo.js';
import * as T from 'three';
import { pursue } from './pursuit.js';
import { streetY, quarters, point, coords, gates, length } from './path.js';

const { clamp } = T.MathUtils;
const coats = [0x734831, 0x636255, 0xac642a, 0x335059, 0x524744, 0x502c31];
const iron = 0x4f5d62,
  dark = 0x202529,
  soot = 0x171b1e,
  tape = 0xbda77a;
const axis = point(1, 0).sub(point(0, 0));
const bearing = Math.atan2(axis.x, axis.z);

export function population() {
  const actors = [];
  function add(home, lane, guard = false, stroll = false) {
    const i = actors.length;
    const left = gates.filter((g) => g < home).at(-1) ?? 0;
    const right = gates.find((g) => g > home) ?? length;
    actors.push({
      home,
      s: home,
      lane,
      guard,
      stroll,
      low: Math.max(home - 11, left + 1.5, home >= 25 ? 23 : 0),
      high: Math.min(home + 11, right - 1.5),
      facing: i % 2 ? 1 : -1,
      heading: i % 2 ? 0 : Math.PI,
      alarm: 0,
      talk: 0,
      recoil: 0,
      phase: i * 1.91,
      speed: 0,
      height: 0.94 + (0.13 * ((i * 47) % 19)) / 19,
      coat: coats[(i * 5) % coats.length],
      bag: i % 3 !== 1,
    });
  }
  add(9, 0.61);
  for (let s = 30, i = 1; s < length - 18; s += 29 + ((i++ * 17) % 31)) {
    if (gates.some((g) => Math.abs(g - s) < 19)) continue;
    add(s, i % 2 ? 2.3 : -2.3, false, true);
    if (i % 4 === 2) add(s + 6, -1.45);
  }
  for (const g of gates) {
    add(g - 6, -1.6, true);
    add(g - 13, 2.5);
    add(g + 8, 2.1, true);
  }
  return actors;
}

export function people(ctx, root) {
  const state = ctx.state,
    p = ctx.player;
  let actors, cooldown, quiet, deadline, focus;
  const batches = [];
  function batch(geo, mat, capacity) {
    const b = new T.InstancedMesh(geo, mat, capacity);
    b.name = 'Causeway pedestrians';
    b.layers.set(ctx.layers.EXTERIOR);
    b.instanceMatrix.setUsage(T.DynamicDrawUsage);
    b.frustumCulled = false;
    b.castShadow = b.receiveShadow = mat.isMeshStandardMaterial === true;
    b.count = 0;
    root.add(b);
    batches.push(b);
    return b;
  }
  const finish = ctx.patchMaterial(
    new T.MeshStandardMaterial({ roughness: 0.74 }),
  );
  const lathe = new T.LatheGeometry(
    [
      [0, -0.5],
      [0.38, -0.47],
      [0.5, -0.3],
      [0.48, 0.27],
      [0.38, 0.43],
      [0, 0.5],
    ].map((v) => new T.Vector2(...v)),
    8,
  );
  const soft = batch(lathe, finish, 600);
  const box = batch(new T.BoxGeometry(), finish, 640);
  const light = batch(new T.BoxGeometry(), new T.MeshBasicMaterial(), 48);
  const shadow = batch(
    new T.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.37,
      depthWrite: false,
    }),
    48,
  );
  const recoilTilt = new T.Matrix4(),
    base = new T.Matrix4(),
    obj = new T.Object3D(),
    rgb = new T.Color();
  const cold = new T.Color(0.12, 1.5, 2.4),
    hot = new T.Color(4, 0.056, 0.006);
  function part(b, col, x, y, z, w, h, d, rx = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(rx, 0, rz);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    b.setColorAt(b.count, col.isColor ? col : rgb.setHex(col));
    b.setMatrixAt(b.count++, obj.matrix.premultiply(base));
  }
  function bone(b, col, x, y, z, v, u, w) {
    part(
      b,
      col,
      x,
      (y + v) / 2,
      (z + u) / 2,
      w,
      Math.hypot(v - y, u - z) + 0.04,
      w,
      Math.atan2(u - z, v - y),
    );
  }
  function pedestrian(a, t) {
    const walk = clamp(Math.abs(a.speed), 0, 1),
      run = clamp((Math.abs(a.speed) - 1.25) / 2, 0, 1);
    const rock =
      0.014 * Math.cos(a.phase * 2) * walk + 0.008 * Math.sin(t * 2 + a.home);
    const tilt = run * 0.17 - 0.24 * a.recoil;
    const collar = 1.432 + rock,
      head = collar + 0.181,
      coat = a.coat;
    part(soft, coat, 0, 1.22 + rock, tilt * 0.39, 0.49, 0.69, 0.359, tilt);
    part(soft, coat, 0, 0.94 + rock, 0, 0.492, 0.38, 0.386);
    part(
      box,
      iron,
      0,
      1.204 + rock,
      0.168 + tilt * 0.37,
      0.014,
      0.51,
      0.014,
      tilt,
    );
    part(soft, dark, 0, collar, 0.057 + tilt * 0.52, 0.365, 0.156, 0.35);
    // Stitched weather hood, dark goggles, respirator and filter.
    const f = 0.036 + tilt * 0.58;
    part(soft, coat, 0, head, f, 0.316, 0.366, 0.355, tilt);
    part(soft, soot, 0, head - 0.027, f + 0.083, 0.256, 0.281, 0.242, tilt);
    part(box, iron, 0, head + 0.002, f + 0.196, 0.188, 0.053, 0.027);
    part(soft, dark, 0, head - 0.079, f + 0.184, 0.137, 0.121, 0.115);
    part(box, tape, 0.061, head - 0.087, f + 0.229, 0.043, 0.037, 0.025);
    if (a.bag) {
      part(
        soft,
        0x393632,
        0,
        1.26 + rock,
        -0.192 + tilt * 0.34,
        0.355,
        0.544,
        0.259,
        tilt,
      );
      part(
        box,
        dark,
        0,
        1.159 + rock,
        -0.307 + tilt * 0.29,
        0.241,
        0.17,
        0.049,
        tilt,
      );
      part(
        box,
        tape,
        0,
        1.339 + rock,
        -0.315 + tilt * 0.4,
        0.176,
        0.021,
        0.021,
        tilt,
      );
    }
    for (const side of [-1, 1]) {
      const x = 0.11 * side,
        arm = 0.247 * side;
      const fore = walk * side * Math.sin(a.phase),
        lift = Math.max(0, side * Math.cos(a.phase)) * walk;
      const foot = 0.043 + fore * (0.3 + 0.14 * run);
      const heel = 0.082 + lift * (0.146 + 0.21 * run);
      const knee = foot * 0.47 + 0.056 + lift * 0.13;
      const y = 0.502 + lift * 0.08;
      bone(soft, dark, x, 0.922 + rock, 0, y, knee, 0.212);
      bone(soft, 0x303639, x, y, knee, heel, foot - 0.042, 0.154);
      part(soft, soot, x, heel, foot, 0.174, 0.17, 0.297, lift * 0.39);
      const elbow = -0.05 - fore * 0.15 + tilt * 0.32;
      const hand = elbow + 0.141 - fore * 0.17 + 0.31 * a.recoil + 0.16 * run;
      const wrist = 0.892 + run * 0.264 + a.recoil * 0.3;
      bone(soft, coat, arm, collar, 0.01 + tilt * 0.52, 1.133, elbow, 0.172);
      bone(soft, coat, arm, 1.133, elbow, wrist, hand, 0.139);
      part(soft, soot, arm, wrist - 0.043, hand, 0.11, 0.146, 0.133);
      if (a.bag)
        part(
          box,
          dark,
          side * 0.15,
          1.31 + rock,
          0.14 + tilt * 0.46,
          0.043,
          0.339,
          0.047,
          tilt,
        );
    }
  }
  function guard(a, t) {
    const y = 0.66 + 0.02 * Math.sin(t * 2) - a.recoil * 0.13;
    part(soft, dark, 0, y, 0, 0.5, 0.44, 1.07);
    part(box, iron, 0, y + 0.15, -0.08, 0.42, 0.148, 0.72);
    part(box, 0x9d6127, 0, y + 0.225, -0.094, 0.34, 0.035, 0.18);
    part(box, soot, 0, y + 0.1, 0.496, 0.364, 0.239, 0.24);
    part(
      light,
      state.wanted || a.active ? hot : cold,
      0.08 * Math.sin(2 * t),
      y + 0.132,
      0.622,
      0.172,
      0.031,
      0.018,
    );
    for (const side of [-1, 1])
      for (const dir of [-1, 1]) {
        const x = side * 0.249,
          z = dir * 0.341;
        const foot =
          z +
          0.202 *
            side *
            dir *
            Math.sin(a.phase) *
            Math.min(1, Math.abs(a.speed));
        const toe =
          0.044 +
          Math.max(0, side * dir * Math.cos(a.phase)) *
            0.11 *
            Math.min(1, Math.abs(a.speed));
        part(soft, iron, x, y, z, 0.174, 0.239, 0.217);
        bone(box, dark, x, y, z, 0.359, z - dir * 0.19, 0.102);
        part(soft, iron, x, 0.359, z - dir * 0.19, 0.145, 0.145, 0.145);
        bone(box, iron, x, 0.359, z - dir * 0.19, toe, foot, 0.067);
        part(soft, soot, x, toe, foot, 0.104, 0.092, 0.166);
      }
  }

  function wanted(n) {
    state.wanted = clamp(n, 0, 5);
    state.heat = state.wanted / 5;
  }
  const hostiles = [];
  function reset() {
    actors = population();
    hostiles.length = 0;
    for (const [i, q] of quarters.entries()) {
      for (const guard of [true, false]) {
        if (guard && i % 2 && q < gates[2]) continue;
        const id = actors.findIndex((a) => a.guard === guard);
        const home = q + (guard ? 35 : 56),
          lane = guard ? 0 : i % 2 ? 14 : -14;
        const a = {
          ...actors[id],
          id: 'street-' + i + (guard ? '-g' : '-c'),
          voice: id,
          home,
          s: home,
          lane,
          street: lane,
          low: home - 10,
          high: home + 10,
          height: guard ? 1.33 : 1,
          coat: coats[i % coats.length],
          active: false,
          pos: point(home, lane),
          stun: 0,
          contact: 0,
          loot: 0,
          done: false,
        };
        actors.push(a);
        hostiles.push(a);
      }
    }
    focus = null;
    cooldown = quiet = deadline = 0;
    wanted(0);
    for (const b of batches) b.count = 0;
  }
  reset();
  function nearest() {
    if (!ctx.run.active || ctx.run.dying || !p.enabled || deadline > 0)
      return false;
    const { s, lateral } = coords(p.pos);
    if (
      s < 0 ||
      Math.abs(lateral) > 33 ||
      Math.abs(p.pos.y - streetY(p.pos)) > 1.2
    )
      return false;
    let target = null,
      best = 2.6;
    for (const a of actors) {
      if (Math.abs(a.s - s) > best) continue;
      const delta = point(a.s, a.lane).sub(p.pos);
      const dist = Math.hypot(delta.x, delta.z);
      if (
        dist < best &&
        -Math.sin(p.yaw) * delta.x - Math.cos(p.yaw) * delta.z > 0.53 * dist
      ) {
        target = a;
        best = dist;
      }
    }
    return target;
  }
  function prompt() {
    const a = nearest();
    return a ? (a.guard ? 'TALK · SENTRY' : 'TALK · RESIDENT') : null;
  }
  function interact() {
    const a = nearest();
    if (!a) return false;
    const gate = gates.find((g) => Math.abs(g - a.s) < 20);
    const zone = clamp(ctx.state.zone || 5, 1, 5);
    const messages = [
      [
        'Look up. That aperture watches all of us.',
        'My pass ends here. The Lens has its own rules.',
      ],
      [
        'Every window here has a camera.',
        'They wash these streets twice a day.',
      ],
      [
        'They can still hear us under the trains.',
        'You made it past the foundries?',
      ],
      [
        'The filters went quiet again last night.',
        'I can taste the river in the rain.',
      ],
      [
        'Look for salvage. You’ll need credits for the toll.',
        'I used to live three floors below the flood line.',
      ],
    ];
    let line = messages[zone - 1][a.bag ? 0 : 1];
    if (gate != null)
      line =
        a.s < gate
          ? 'Short on credits? Check the salvage back along the bridge.'
          : 'Keep moving. They count us twice at this gate.';
    if (a.guard)
      line =
        a.s < gate
          ? 'Toll due at the barrier. Have your credits ready.'
          : 'Keep the crossing clear.';
    if (state.wanted)
      line = a.guard
        ? 'Identity flagged. Stand down.'
        : 'Stay away. I don’t want any trouble.';
    a.talk = 3.7;
    const id = a.voice ?? actors.indexOf(a);
    ctx.events?.emit('route:talk', {
      id,
      guard: a.guard,
      position: point(a.s, a.lane),
    });
    const spoken = ctx.state.voices?.subtitle?.(id) ?? ctx.state.voices?.[id];
    ctx.hud.toast(typeof spoken === 'string' ? spoken : line, 3700);
    return true;
  }
  function attack(beat = 1, style = 'straight') {
    if (beat === 1) focus = null;
    if (cooldown > 0) return false;
    const target = nearest();
    // Never redirect a buffered follow-up into a bystander.
    if (beat === 1) focus = target;
    else if (target !== focus) return false;
    if (!target) return false;
    const { s } = coords(p.pos);
    cooldown = 0.24;
    quiet = 14;
    const hostile = target.active;
    const counter = hostile && (target.contact >= 0.2 || style === 'reversal');
    if (hostile) {
      // Break an attempted theft. A timed counter or finisher ends pursuit.
      target.contact = 0;
      if (counter || target.loot || beat === 3) target.stun = 3;
      else {
        target.stagger = style === 'rise' ? 0.45 : 0.32;
        target.push = Math.sign(target.s - s) || 1;
      }
    } else if (!target.stun) wanted(state.wanted + (target.guard ? 2 : 1));
    else return false;
    target.recoil = 1;
    target.arc = style === 'left' ? -1 : style === 'right' ? 1 : 0;
    target.lift = style === 'rise' || style === 'reversal';
    for (const a of actors) if (Math.abs(a.s - s) < 16) a.alarm = 4.2;
    const id = target.voice ?? actors.indexOf(target);
    ctx.events.emit('route:talk', {
      id,
      guard: target.guard,
      position: point(target.s, target.lane),
    });
    ctx.events.emit('route:shove', {
      guard: target.guard,
      stars: state.wanted,
    });
    ctx.sound.burst(154, 1, 0.137, 0.42);
    if (hostile) {
      ctx.hud.toast(counter ? 'COUNTER' : beat === 3 ? 'BREAKAWAY' : 'PURSUIT INTERRUPTED', 900);
      return true;
    }
    const report = target.guard ? 'SENTRY ALERT' : 'ASSAULT REPORTED';
    const reaction = state.voices?.subtitle?.(id);
    ctx.hud.toast(reaction ? report + ' · ' + reaction : report, 2600);
    lockdown();
    return true;
  }
  function report() {
    quiet = 14;
    wanted(state.wanted + 1);
    lockdown();
  }
  function lockdown() {
    if (state.wanted === 5 && !deadline) {
      deadline = 2;
      ctx.run.ending('arrest');
      ctx.hud.toast('LOCKDOWN · DETAINED', 1900);
    }
  }
  function tickWanted(dt) {
    if (ctx.run.active && dt > 0) {
      cooldown = Math.max(0, cooldown - dt);
      if (deadline > 0) {
        deadline = Math.max(0, deadline - dt);
        if (!deadline) ctx.run.end('arrest');
      } else if (state.wanted > 0 && (quiet -= dt) <= 0) {
        wanted(state.wanted - 1);
        quiet = 9;
      }
    }
  }
  function update(dt, time) {
    const { s, lateral } = coords(p.pos);
    tickWanted(dt);
    for (const b of batches) b.count = 0;
    for (const a of actors) {
      if (Math.abs(s - a.home) > 101) {
        if (a.pos) a.active = false;
        continue;
      }
      const prev = a.s;
      if (a.pos) {
        if (ctx.run.active && dt > 0 && a.active && !a.stun && !a.loot &&
            a.contact >= 0.2 && Math.hypot(a.s - s, a.lane - lateral) < 2.4 && defend(ctx)) {
          a.contact = 0;
          a.stagger = 0.45;
          a.push = Math.sign(a.s - s) || 1;
          a.recoil = 1;
          a.arc = a.lift = 0;
        }
        if (ctx.run.active && dt > 0 && a.stagger > 0 && !a.stun) {
          a.s = clamp(a.s + a.push * Math.min(dt, a.stagger) * 2.1, a.low, a.high);
          a.stagger = Math.max(0, a.stagger - dt);
        } else if (ctx.run.active && dt > 0)
          pursue(
            a,
            Math.abs(p.pos.y - streetY(p.pos)) < 1.75 ? s : -500,
            lateral,
            dt,
            state,
            ctx.hud.toast,
          );
        a.pos.copy(point(a.s, a.lane));
      }
      const near =
        Math.abs(p.pos.y - streetY(p.pos)) < 3 && Math.abs(lateral) < 5;
      a.recoil = Math.max(0, a.recoil - dt * 2.6);
      a.alarm = Math.max(0, a.alarm - dt);
      a.talk = Math.max(0, a.talk - dt);
      let speed = 0;
      if (a.guard && state.wanted && near) {
        speed = clamp((s - a.s + Math.sign(a.s - s) * 1.24) * 2, -3, 3);
      } else if (a.recoil > 0) speed = 0.94 * Math.sign(a.s - s);
      else if (a.alarm > 0) speed = Math.sign(a.s - s) * 3.5;
      else if (a.talk > 0) speed = 0;
      else if (a.stroll) {
        if (a.s >= a.high - 0.02) a.facing = -1;
        if (a.s <= a.low + 0.02) a.facing = 1;
        speed = a.facing * 1.16;
      } else speed = clamp(a.home - a.s, -1, 1);
      if (!a.pos) a.s = clamp(a.s + speed * dt, a.low, a.high);
      a.speed = dt > 0 ? (a.s - prev) / dt : a.speed;
      a.phase += Math.abs(a.s - prev) * (a.guard ? 7 : 4.34);
      const face =
        a.recoil > 0
          ? -Math.sign(a.s - s)
          : Math.abs(a.speed) > 0.05
            ? Math.sign(a.speed)
            : a.facing;
      const talking = a.active || (a.talk > 0 && a.alarm === 0 && near);
      const to =
        (talking
          ? Math.atan2(lateral - a.lane, s - a.s)
          : face < 0
            ? Math.PI
            : 0) - a.heading;
      a.heading +=
        Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-dt * 10));
      if (Math.abs(s - a.s) > 95) continue;
      base.makeRotationY(bearing + a.heading);
      base.scale(obj.scale.setScalar(a.height));
      if (a.stun > 0) base.scale(obj.scale.set(1, 0.42, 1));
      base.setPosition(point(a.s, a.lane));
      part(shadow, 0, 0, 0.023, 0, 0.68, 0.3, a.guard ? 1.17 : 0.53);
      if (a.recoil > 0) {
        const bounce = Math.sin(a.recoil * Math.PI);
        if (a.arc) base.multiply(recoilTilt.makeRotationZ(a.arc * bounce * 0.29));
        if (a.lift) base.elements[13] += 0.18 * bounce;
      }
      if (a.guard) guard(a, time);
      else pedestrian(a, time);
    }
    for (const b of batches)
      if (b.count) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
  }
  function dispose() {
    const mats = new Set();
    for (const b of batches) {
      b.removeFromParent();
      b.geometry.dispose();
      b.dispose();
      mats.add(b.material);
    }
    mats.forEach((m) => m.dispose());
  }
  function resume(stars) {
    wanted(Number.isInteger(stars) ? clamp(stars, 0, 4) : 0);
    quiet = 14;
  }
  return { hostiles, attack, report, tickWanted, prompt, interact, reset, resume, update, dispose };
}
