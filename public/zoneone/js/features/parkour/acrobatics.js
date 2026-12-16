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
export function wallDistance(p, origin, dx, dz, blocked) {
  const q = origin.clone();
  for (let i = 1; i <= 10; i++) {
    const d = i * 0.08;
    q.x = origin.x + dx * d;
    q.z = origin.z + dz * d;
    if (blocked(q, true)) return d;
    if (
      p.col.some(
        ({ min, max }) =>
          max.y >= origin.y + 2 &&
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

// Preflight every chord before moving the player. Reuse the same path at
// runtime, independent of frame rate. Failed moves leave the motor untouched.
export function plan(p, blocked) {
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
  if (k.ShiftLeft || k.ShiftRight) {
    if (side) name = 'sideflip';
    else if (forward <= 0) name = 'backflip';
    else if ((gap = wallDistance(p, p.pos, fx, fz, blocked))) name = 'wallrise';
    else {
      name = 'handspring';
      for (const sign of [-1, 1]) {
        gap = wallDistance(p, p.pos, sign * rx, sign * rz, blocked);
        if (!gap) continue;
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
  const [duration, range, height] = moves[name];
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
          0.72 * ease((t - 0.68) / 0.32));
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
  if (!route?.stunt || !parts.Face.visible || !model.visible) return;
  const t = route.phase,
    move = route.move,
    side = route.side;
  const weight = ease(t / 0.18) * ease((1 - t) / 0.19);
  const wrap = move === 'wallrise',
    spring = move === 'handspring';
  const step = move === 'dash' || move === 'wallrun';
  const running = step ? 1 : wrap ? 1 - ease((t - 0.22) / 0.18) : 0;
  const twist = 2 * pi * ease((t - (wrap ? 0.32 : 0.09)) / (wrap ? 0.6 : 0.82));
  const tuck = Math.sin(twist / 2) ** 2;
  const tilt = step
    ? move === 'wallrun'
      ? side * 0.29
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
    r.set(mix(r.x, x, weight), r.y * (1 - weight), mix(r.z, z, weight));
  }
  pose('Spine', step ? 0.29 : spring ? 0.1 : 0.52 * tuck);
  pose('Skull', step ? -0.21 : 0.35 * tuck);
  for (const l of ['L', 'R']) {
    const s = l === 'R' ? 1 : -1;
    const swing = s * Math.sin(t * (move === 'wallrun' ? 5 : 3) * pi);
    const reach = spring ? -0.24 + s * 0.44 : -1.9 * tuck - 0.22 + s * 0.22;
    const spread = spring ? 0.18 : 0.3;
    pose(
      l + 'Hip',
      mix(reach, -0.63 - 0.82 * swing, running),
      s * 0.13 * running,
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
      s * mix(spread, move === 'wallrun' && s === -side ? 1.16 : 0.35, running),
    );
    pose(l + 'Elbow', mix(spring ? -0.08 : -0.18 - 1.02 * tuck, -1, running));
    pose(l + 'Ankle', -0.14);
  }
}
