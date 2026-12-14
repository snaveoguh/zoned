// Coordinates in metres. Keep a capsule clear at every sample and require a
// supported landing. A low sill over a 60 m drop is never a vault target.
export function lowVault(boxes, p, dx, dz) {
  let top = 0,
    first = 0,
    last = 0;
  const near = (b, d, r) =>
    p.x + dx * d > b.min.x - r &&
    p.x + dx * d < b.max.x + r &&
    p.z + dz * d > b.min.z - r &&
    p.z + dz * d < b.max.z + r;
  for (let i = 1; i <= 28; i++) {
    const d = i * 0.09;
    let obstacle = false,
      floor = false;
    for (const b of boxes) {
      if (!near(b, d, 0.26)) continue;
      const lo = b.min.y - p.y,
        hi = b.max.y - p.y;
      if (hi <= 0.035) {
        if (hi >= -0.04 && near(b, d, 0) && near(b, d + 0.26, 0)) floor = true;
        continue;
      }
      if (lo >= 2.33) continue;
      if (hi > 0.92) return null;
      if (hi > 0.34) {
        obstacle = true;
        top = Math.max(top, hi);
      }
    }
    if (obstacle) {
      if (!first) first = d;
      last = d;
    }
    if (!first && d > 0.62) return null;
    if (first && d - last > 0.34 && floor) return { length: d, top, first, last };
  }
  return null;
}
export function ease(x) {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
}
export function vaultPoint(v, t) {
  const rise = ease(t / 0.29),
    fall = ease((t - 0.71) / 0.29);
  return [
    v.first * 0.55 * rise +
      (v.last + 0.1 - v.first * 0.55) * ease((t - 0.29) / 0.42) +
      (v.length - v.last - 0.1) * fall,
    (v.top + 0.06) * (rise - fall) + 0.09 * Math.sin(Math.PI * t),
  ];
}

// Sweep the player's full column against each box, including zero-width panels.
// A square footprint is conservative at corners. Touching faces can slide.
export function crosses(boxes, from, to, height) {
  for (const { min, max } of boxes) {
    let enter = 0,
      leave = 1;
    for (const axis of ['x', 'z', 'y']) {
      const lo = min[axis] - (axis === 'y' ? height : 0.26) + 1e-6;
      const hi = max[axis] + (axis === 'y' ? 0 : 0.26) - 1e-6;
      const a = from[axis],
        b = to[axis];
      if ((a <= lo && b <= lo) || (a >= hi && b >= hi)) {
        leave = -1;
        break;
      }
      if (a === b) continue;
      const t0 = (lo - a) / (b - a),
        t1 = (hi - a) / (b - a);
      enter = Math.max(enter, Math.min(t0, t1));
      leave = Math.min(leave, Math.max(t0, t1));
      if (enter >= leave) break;
    }
    if (enter < leave) return true;
  }
  return false;
}
