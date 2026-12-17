import { crosses, ease } from './path.js';

const pi = Math.PI;
const mix = (a, b, t) => a + (b - a) * t;
const moves = {
  dash: [0.32, 2.45, 0],
  handspring: [0.83, 3.15, 0.32],
  backflip: [0.89, 1.46, 0.91],
  sideflip: [0.81, 2.27, 0.83],
  wallrun: [1.06, 4.75, 1.05],
  wallrise: [1.21, -0.91, 1.58],
};

// Both the route's projected shopfront boundaries and real vertical boxes
// can support a foot. A handrail is too low to count.
export function wallDistance(p, origin, dx, dz, blocked, steps = 10) {
  const q = origin.clone();
  for (let i = 1; i <= steps; i++) {
    const d = i * 0.08;
    q.x = origin.x + dx * d;
    q.z = origin.z + dz * d;
    if (blocked(q, true)) return d;
    if (
      p.col.some(
        ({ min, max, mantle }) =>
          max.y >= origin.y + (mantle ? 0.72 : 2) &&
          min.y <= origin.y + 0.7 &&
          q.x > min.x - 0.26 &&
          q.x < max.x + 0.26 &&
          q.z > min.z - 0.26 &&
          q.z < max.z + 0.26,
      )
    )
      return d;
  }
  return 0;
}

// Clear the lip vertically before moving the capsule inland. Check the
// landing against the same support sampler used by the walking motor.
function crest(p, fx, fz, gap, blocked, flair) {
  const start = p.pos;
  const x = start.x + fx * gap,
    z = start.z + fz * gap;
  const box = p.col.find(
    ({ mantle, min, max }) =>
      mantle === true &&
      min.y <= start.y + 0.7 &&
      max.y >= start.y + 0.72 &&
      x > min.x - 0.26 &&
      x < max.x + 0.26 &&
      z > min.z - 0.26 &&
      z < max.z + 0.26,
  );
  if (!box) return null;
  // Prefer the first terrace with space for both feet and head. If the
  // upper storey is flush with the wall, keep climbing to its own top.
  const nearby = p.col.filter(
    (b) =>
      b.max.y > start.y &&
      b.min.x < start.x + 4 &&
      b.max.x > start.x - 4 &&
      b.min.z < start.z + 4 &&
      b.max.z > start.z - 4,
  );
  for (const inset of [1.05 + flair * 0.08, 0.61, 1.54, 2.04]) {
    const landing = gap + inset;
    const end = start.clone();
    end.x += fx * landing;
    end.z += fz * landing;
    let top = box;
    for (;;) {
      const next = nearby.find(
        (b) =>
          b.mantle &&
          b.min.y <= top.max.y + 0.3 &&
          b.max.y > top.max.y &&
          end.x > b.min.x - 0.26 &&
          end.x < b.max.x + 0.26 &&
          end.z > b.min.z - 0.26 &&
          end.z < b.max.z + 0.26,
      );
      if (!next) break;
      top = next;
    }
    end.y = top.max.y;
    if (
      end.x < top.min.x + 0.28 ||
      end.x > top.max.x - 0.28 ||
      end.z < top.min.z + 0.28 ||
      end.z > top.max.z - 0.28 ||
      Math.abs(p._ground(end, end.y) - end.y) > 0.01
    )
      continue;
    const route = ascent(
      start,
      fx,
      fz,
      gap,
      landing,
      end.y - start.y,
      nearby,
      blocked,
      flair,
    );
    if (route) return route;
  }
  return null;
}

function ascent(start, fx, fz, gap, landing, height, nearby, blocked, flair) {
  const path = [start.clone()];
  const approach = Math.max(0, gap - 0.14);
  for (let i = 1; i <= 64; i++) {
    const t = i / 64,
      q = start.clone();
    const d =
      approach * ease(t / 0.24) +
      (landing - approach) * ease((t - 0.68) / 0.32);
    q.x += d * fx;
    q.z += d * fz;
    q.y += (height + 0.16) * ease(t / 0.67) - 0.16 * ease((t - 0.82) / 0.18);
    if (blocked(q, false) || crosses(nearby, path[i - 1], q, 1.75)) return null;
    path.push(q);
  }
  return {
    name: 'wallcrest',
    path,
    duration: 0.87 + 0.19 * height + 0.08 * flair,
    side: 0,
  };
}

// Preflight every chord before moving the player. Reuse the same path at
// runtime, independent of frame rate. Failed moves leave the motor untouched.
export function plan(p, blocked, mode = 'manual', flair = 0, rhythm = 0) {
  const k = p.keys,
    side = Number(!!k.KeyD) - Number(!!k.KeyA),
    forward = Number(!!k.KeyW) - Number(!!k.KeyS);
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw),
    rx = -fz,
    rz = fx;
  let name = 'dash',
    wallSide = 0,
    gap = 0;
  // A forward dash can reach the face from farther away than a stride.
  const dash = mode === 'manual' && !k.ShiftLeft && !k.ShiftRight;
  if (
    dash &&
    forward >= 0 &&
    !side &&
    (gap = wallDistance(p, p.pos, fx, fz, blocked, forward ? 32 : 10))
  ) {
    name = 'wallrise';
  } else if (!dash) {
    if (side) name = 'sideflip';
    else if (forward <= 0 && mode === 'manual') name = 'backflip';
    else if ((gap = wallDistance(p, p.pos, fx, fz, blocked))) {
      const climb = crest(p, fx, fz, gap, blocked, flair);
      if (climb) return climb;
      if (mode === 'walk' || mode === 'transfer') return null;
      name = 'wallrise';
    } else {
      if (mode === 'walk' || mode === 'transfer') return null;
      name = 'handspring';
      for (const sign of [-1, 1]) {
        gap = wallDistance(p, p.pos, sign * rx, sign * rz, blocked);
        if (!gap) continue;
        // Physical side contacts use the live motor. Keep the scripted arc for projected market boundaries.
        if (
          mode === 'run' &&
          !wallDistance({ col: [] }, p.pos, sign * rx, sign * rz, blocked)
        )
          continue;
        const end = p.pos.clone();
        end.x += fx * 3.5;
        end.z += fz * 3.5;
        if (!wallDistance(p, end, sign * rx, sign * rz, blocked)) continue;
        wallSide = sign;
        name = 'wallrun';
        break;
      }
    }
  }
  if (mode !== 'manual' && !name.startsWith('wall')) return null;
  const [seconds, travel, rise] = moves[name];
  const duration = seconds * (1 + rhythm * 0.068);
  const height = rise * (1 + flair * 0.09);
  const range =
    name === 'wallrise'
      ? -1.38 - 0.22 * rhythm
      : name === 'wallrun'
        ? travel + 0.31 * rhythm
        : travel;
  const start = p.pos,
    path = [start.clone()];
  const direction =
    name === 'backflip'
      ? -1
      : name === 'sideflip'
        ? 0
        : name === 'dash'
          ? forward || (!side ? 1 : 0)
          : 1;
  const norm = Math.hypot(direction, side);
  let floor = start.y;
  for (let i = 1; i <= 64; i++) {
    const t = i / 64,
      q = start.clone();
    const progress =
      name === 'dash' ? t * (1.65 - 0.65 * t) : mix(t, ease(t), 0.44);
    let d = (range * progress * direction) / norm,
      w = (range * progress * side) / norm;
    if (name === 'wallrise')
      d =
        Math.max(0, gap - 0.16) * ease(t / 0.27) +
        range * ease((t - 0.42) / 0.58);
    if (name === 'wallrun') {
      w =
        wallSide *
        (Math.max(0, gap - 0.18) * ease(t / 0.21) -
          (0.72 + 0.13 * flair) * ease((t - 0.68) / 0.32));
      if (i % 8 === 0 && i <= 48) {
        const test = start.clone();
        test.x += fx * d;
        test.z += fz * d;
        if (!wallDistance(p, test, wallSide * rx, wallSide * rz, blocked))
          return null;
      }
    }
    q.x += fx * d + rx * w;
    q.z += fz * d + rz * w;
    const ground = p._ground(q, floor);
    if (Math.abs(ground - floor) > 0.16 || blocked(q, false)) return null;
    floor = ground;
    q.y = floor + height * Math.sin(pi * t) ** 2;
    if (crosses(p.col, path[i - 1], q, 1.75)) return null;
    path.push(q);
  }
  return { name, path, duration, side: wallSide || side };
}

export function acrobaticPose(parts, model, route) {
  // Carry the last foot plant into the leap and open the leading knee.
  // Let the ordinary airborne pose take over before the next contact.
  if (route?.flight && parts.Face.visible && model.visible) {
    const { time, stride, yaw, phase, side } = route.flight;
    if (time >= 0.4) return;
    const blend = ease(time / 0.105) * (1 - ease((time - 0.2) / 0.2));
    const trail = 1 - ease(time / 0.19);
    acrobaticPose(parts, model, {
      move: 'wallrun',
      side,
      phase,
      wallYaw: yaw,
      wallStride: stride + time * 9,
      stunt: true,
      flair: route.flair,
      trail,
    });
    parts.Pelvis.rotation.z -= side * 0.22 * blend;
    parts.Spine.rotation.y += side * blend * 0.28;
    for (const s of [-1, 1]) {
      const l = s === 1 ? 'R' : 'L';
      const lead = s === side;
      const hip = parts[l + 'Hip'].rotation;
      hip.x = mix(hip.x, lead ? -1.34 : 0.28, blend);
      hip.z = mix(hip.z, s * (lead ? 0.28 : 0.52), blend);
      const knee = parts[l + 'Knee'].rotation;
      knee.x = mix(knee.x, lead ? 1.52 : 0.37, blend);
      const arm = parts[l + 'Shoulder'].rotation;
      arm.z = mix(arm.z, s * (lead ? 1.14 : 0.57), blend);
    }
    return;
  }
  if (!route?.stunt || !parts.Face.visible || !model.visible) return;
  const t = route.phase,
    move = route.move,
    side = route.side;
  const footSide = route.plant === -1 ? -1 : 1;
  const flair = (route.flair || 0) * Math.sin(t * pi);
  const weight =
    ease(t / (route.wallYaw != null ? 0.104 : 0.18)) *
    ease((1 - t) / 0.19) *
    (route.trail ?? 1);
  if (move === 'wallrun' && route.wallYaw != null) {
    const turn = route.wallYaw - model.rotation.y;
    model.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * weight;
  }
  if (move === 'wallrise') {
    // Present the leading sole to the wall, then open the knee as the hips
    // travel up. Counter-drive the free knee before pulling into a tuck.
    const plant = ease((t - 0.065) / 0.145);
    const launch = ease((t - 0.32) / 0.13);
    const spin = 2 * pi * ease((t - 0.36) / 0.56);
    const tuck = Math.sin(spin / 2) ** 2;
    const load = ease((t - 0.19) / 0.12) * (1 - launch);
    const pelvis = parts.Pelvis;
    pelvis.position.y = mix(pelvis.position.y, 0.87 - 0.083 * load, weight);
    pelvis.rotation.set(-spin, pelvis.rotation.y * (1 - weight), 0, 'YXZ');
    pose('Spine', -0.27 * plant * (1 - launch) + 0.59 * tuck);
    pose('Skull', -0.26 * (1 - launch) + 0.46 * tuck);
    // The ankle follows the inverse of the rising path through contact.
    const drop =
      1.58 * Math.sin(pi * Math.min(0.376, Math.max(0.21, t))) ** 2 -
      0.76 -
      0.083 * load;
    const bend = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          (drop * drop + 0.335 ** 2 - 0.43 ** 2 - 0.421 ** 2) /
            (2 * 0.43 * 0.421),
        ),
      ),
    );
    const angle =
      -Math.atan2(0.335, drop) -
      Math.atan2(0.421 * Math.sin(bend), 0.43 + 0.421 * Math.cos(bend));
    const drive = ease((t - 0.21) / 0.18);
    for (const l of ['L', 'R']) {
      const s = l === 'R' ? 1 : -1;
      const lead = s === footSide;
      const hip = lead ? mix(-0.75, angle, plant) : 0.27 - 2.02 * drive;
      const knee = lead ? mix(1.08, bend, plant) : 1.16 + 0.61 * drive;
      pose(
        l + 'Hip',
        mix(hip, -0.25 - 1.91 * tuck + 0.13 * s, launch),
        0.115 * s,
      );
      pose(l + 'Knee', mix(knee, 0.34 + 1.94 * tuck, launch));
      pose(
        l + 'Ankle',
        lead ? mix(-0.18, -pi / 2 - angle - bend, plant * (1 - launch)) : 0.08,
      );
      pose(
        l + 'Shoulder',
        mix(s * footSide * 0.98 - 0.51, -2.83 + 2.17 * tuck, drive),
        s * (0.42 - 0.19 * tuck),
      );
      pose(l + 'Elbow', -0.32 - 0.83 * tuck - 0.49 * (1 - drive));
    }
    return;
  }
  if (move === 'wallcrest' && route.slowClimb) {
    // Alternating handholds, then one bent knee over the lip. Keep a
    // three-point stance through the weight transfer to the leading foot.
    const pull = ease((t - 0.4) / 0.27);
    const crest = ease((t - 0.47) / 0.26) * ease((1 - t) / 0.22);
    parts.Pelvis.position.y = mix(
      parts.Pelvis.position.y,
      0.82 - 0.4 * crest,
      weight,
    );
    pose(
      'Spine',
      0.16 + 0.89 * crest,
      0.09 * Math.sin(6 * pi * t) * (1 - pull),
    );
    pose('Skull', -0.41 - 0.38 * crest);
    for (const l of ['L', 'R']) {
      const s = l === 'L' ? -1 : 1;
      const cycle = (6 + (route.extraSteps || 0)) * pi * t;
      const step = s * footSide * Math.sin(cycle);
      const hand = s * footSide * Math.sin(cycle + 0.58);
      pose(l + 'Shoulder', mix(-2.32 - 0.58 * hand, -1.43, pull), 0.33 * s);
      pose(
        l + 'Elbow',
        mix(-0.69 + 0.55 * hand, -0.23, pull) - 0.56 * Math.sin(pi * pull),
      );
      pose(
        l + 'Hip',
        mix(-0.99 + 0.71 * step, -1.22 - s * footSide * 0.83, pull),
        0.19 * s,
      );
      pose(
        l + 'Knee',
        mix(1.26 - 0.75 * step, 1.47 + 0.48 * s * footSide, pull),
      );
      pose(l + 'Ankle', -0.36);
    }
    return;
  }
  if (move === 'wallcrest') {
    // Two high steps, reach over the lip, then fold forward as the elbows
    // straighten and the leading foot takes the weight on the roof.
    const pull = ease((t - 0.33) / 0.35);
    const plant = ease((t - 0.2) / 0.15) * ease((0.81 - t) / 0.19);
    const fold = ease((t - 0.35) / 0.31) * ease((0.97 - t) / 0.25);
    parts.Pelvis.position.y = mix(
      parts.Pelvis.position.y,
      0.83 - 0.34 * fold,
      weight,
    );
    pose('Spine', 0.11 + 0.78 * fold);
    pose('Skull', -0.36 - 0.34 * fold);
    for (const l of ['L', 'R']) {
      const sign = l === 'L' ? -1 : 1;
      const stride = sign * Math.sin(t * pi * (4.6 + (route.extraSteps || 0)));
      pose(
        l + 'Hip',
        mix(-0.7 - stride * 0.86, -1.23 + sign * 0.73, pull),
        sign * 0.16,
      );
      pose(l + 'Knee', mix(1.32 - stride * 0.5, 1.48 - sign * 0.38, pull));
      pose(l + 'Ankle', -0.21);
      pose(
        l + 'Shoulder',
        mix(0.62 * stride - 0.18, -2.63 + pull * 1.38, plant),
        sign * 0.24,
      );
      pose(l + 'Elbow', -0.75 + plant * (0.6 - 1.14 * Math.sin(pi * pull)));
    }
    return;
  }
  const spring = move === 'handspring';
  const step = move === 'dash' || move === 'wallrun';
  const running = step ? 1 : 0;
  const twist = 2 * pi * ease((t - 0.09 + 0.033 * flair) / 0.82);
  const tuck = Math.sin(twist / 2) ** 2;
  const tilt = step
    ? move === 'wallrun'
      ? -side * (0.59 + 0.09 * flair)
      : side * 0.19
    : move === 'sideflip'
      ? side * twist
      : 0;
  const pelvis = parts.Pelvis;
  pelvis.rotation.set(
    step || move === 'sideflip'
      ? 0
      : spring || move === 'frontflip'
        ? twist
        : -twist,
    pelvis.rotation.y * (1 - weight),
    step ? tilt * weight : tilt,
    'YXZ',
  );
  pelvis.position.y = mix(
    pelvis.position.y,
    step ? 0.76 : spring ? 0.78 + 0.12 * tuck : 0.86,
    weight,
  );
  function pose(bone, x, z = 0) {
    const r = parts[bone].rotation;
    if (bone.endsWith('Shoulder')) {
      const s = bone[0] === 'R' ? 1 : -1;
      z += 0.105 * s * flair;
      x += s * 0.17 * flair;
    } else if (bone.endsWith('Elbow')) x -= 0.13 * flair;
    else if (bone === 'Spine') z += 0.062 * flair;
    else if (bone === 'Skull') z -= 0.039 * flair;
    r.set(mix(r.x, x, weight), r.y * (1 - weight), mix(r.z, z, weight));
  }
  pose('Spine', step ? 0.29 : spring ? 0.1 : 0.52 * tuck);
  pose('Skull', step ? -0.21 : 0.35 * tuck);
  for (const l of ['L', 'R']) {
    const s = l === 'R' ? 1 : -1;
    const swing =
      s * Math.sin(route.wallStride || t * (move === 'wallrun' ? 5 : 3) * pi);
    const reach = spring ? -0.24 + s * 0.44 : -1.9 * tuck - 0.22 + s * 0.22;
    const spread = spring ? 0.18 : 0.3;
    pose(
      l + 'Hip',
      mix(reach, -0.63 - 0.82 * swing, running),
      s * (move === 'wallrun' ? 0.045 : 0.13) * running,
    );
    pose(
      l + 'Knee',
      mix(spring ? 0.26 : 1.96 * tuck + 0.31, 1.16 - 0.55 * swing, running),
    );
    pose(
      l + 'Shoulder',
      mix(
        spring ? -pi + 0.09 : -2.54 + 1.8 * tuck,
        0.74 * swing - 0.16,
        running,
      ),
      s * mix(spread, move === 'wallrun' && s === side ? 1.16 : 0.35, running),
    );
    pose(l + 'Elbow', mix(spring ? -0.08 : -0.18 - 1.02 * tuck, -1, running));
    pose(l + 'Ankle', -0.14, move === 'wallrun' ? -side * 0.69 : 0);
  }
}
