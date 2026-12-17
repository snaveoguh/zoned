import { crosses, ease } from './path.js';

// Use the actual face normal. Project the desired run onto that face so a
// shallow approach never pushes the motor into the masonry.
export function catchWall(p, strafe, flight) {
  const fx = -Math.sin(p.yaw),
    fz = -Math.cos(p.yaw);
  let best = null,
    near = 0.98;
  for (const b of p.col) {
    if (b.max.y < p.pos.y + 1.85 || b.min.y > p.pos.y + 0.64) continue;
    for (const axis of ['x', 'z']) {
      const along = axis === 'x' ? 'z' : 'x';
      const d = axis === 'x' ? fz : fx;
      if (Math.abs(d) < 0.73 || b.max[along] - b.min[along] < 1.4) continue;
      const sign = Math.sign(d);
      const edge = sign > 0 ? b.max[along] : b.min[along];
      if (
        (edge - p.pos[along]) * sign < 0.85 ||
        p.pos[along] < b.min[along] - 0.04 ||
        p.pos[along] > b.max[along] + 0.04
      )
        continue;
      const normal = p.pos[axis] >= b.max[axis] ? 1 : -1;
      if (flight && (axis !== flight.axis || normal !== -flight.normal))
        continue;
      const face = normal === 1 ? b.max[axis] : b.min[axis];
      const dist = (p.pos[axis] - face) * normal;
      const side = Math.sign(normal * (axis === 'x' ? fz : -fx));
      if (
        dist < 0.259 ||
        dist >= near ||
        strafe * side < -0.35 ||
        (axis === 'x' ? fx : fz) * normal > 0.29
      )
        continue;
      near = dist;
      best = {
        axis,
        along,
        sign,
        normal,
        face,
        side,
        speed: Math.min(9, Math.max(6.9, p.vel[along] * sign * 1.08)),
        rise: p.grounded ? 3.45 : Math.max(flight ? 3.65 : 1.65, p.vel.y),
        time: 0,
      };
    }
  }
  return best;
}

export function rideWall(p, w, dt, blocked) {
  const { axis, along, sign, normal, face } = w;
  const n = Math.ceil(dt / 0.016);
  const q = p.pos.clone();
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    w.time += h;
    q[along] += sign * w.speed * h;
    q[axis] += (face + 0.56 * normal - q[axis]) * -Math.expm1(-18 * h);
    q.y += h * (w.rise - 2.75 * h);
    w.rise -= 5.5 * h;
    if (
      !p.col.some(
        (b) =>
          Math.abs((normal > 0 ? b.max : b.min)[axis] - face) < 0.045 &&
          b.min[along] <= q[along] &&
          b.max[along] >= q[along] &&
          b.min.y < q.y + 0.74 &&
          b.max.y > q.y + 0.54,
      ) ||
      blocked(q, false) ||
      crosses(p.col, p.pos, q, 1.75) ||
      (w.rise < 0 && q.y <= p._ground(q, p.pos.y))
    )
      return false;
    p.pos.copy(q);
  }
  p.vel[along] = sign * w.speed;
  p.vel[axis] = 0;
  p.vel.y = w.rise;
  p.speed = w.speed;
  p.stride += dt * w.speed * 2.6;
  if (!p.reducePan) {
    // Blend from the airborne bank instead of snapping level on each catch.
    const target = -w.side * 0.095 * ease(w.time / 0.14);
    p.bank += (target - p.bank) * -Math.expm1(-dt * 23);
  }
  return true;
}

// Search only the face we're reaching towards. The hang controller verifies
// hand room, the complete swing arc and final foot support before taking over.
export function reachLip(p, hang, blocked, wall, flight) {
  if (!hang?.grab) return false;
  for (const b of p.col) {
    const height = b.max.y - p.pos.y;
    if (!b.mantle || height < 1 || height > 2.04) continue;
    for (const axis of ['x', 'z']) {
      const along = axis === 'x' ? 'z' : 'x';
      if (
        p.pos[along] < b.min[along] + 0.33 ||
        p.pos[along] > b.max[along] - 0.33
      )
        continue;
      const normal = p.pos[axis] >= b.max[axis] ? 1 : -1;
      const face = (normal === 1 ? b.max : b.min)[axis];
      const distance = (p.pos[axis] - face) * normal;
      if (distance < 0.259 || distance > 0.91) continue;
      if (wall) {
        if (
          axis !== wall.axis ||
          normal !== wall.normal ||
          Math.abs(face - wall.face) > 0.05
        )
          continue;
      } else if (flight) {
        if (axis !== flight.axis || normal !== -flight.normal) continue;
      } else if (p.vel[axis] * normal > -1.25) continue;
      if (hang.grab(b, axis, normal, blocked)) return true;
    }
  }
  return false;
}
