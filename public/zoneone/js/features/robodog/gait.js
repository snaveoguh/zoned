// Centreline loops around the living-room skylight. Forward is local +Z.
export const SCALE = 1.72,
  LINK = 0.38 * SCALE,
  CYCLE = 0.82;
export function patrol(t) {
  const a = t * 0.43;
  return {
    x: 3.15 - 2.05 * Math.cos(a),
    z: 6.49 + 1.57 * Math.sin(a),
    yaw: Math.atan2(2.05 * Math.sin(a), 1.57 * Math.cos(a)),
  };
}

// Sample the route at the midpoint of stance. Anchors remain world-fixed
// throughout stance, even when the chassis turns over the planted paw.
export function foot(t, side, end) {
  const cycle = CYCLE,
    swing = 0.38;
  const phase = t / cycle + (side === end ? 0.5 : 0);
  const u = phase - Math.floor(phase);
  const time = t - cycle * (u - (1 - swing) / 2);
  function anchor(s) {
    const { x, z, yaw } = patrol(s),
      c = Math.cos(yaw),
      h = Math.sin(yaw);
    return { x: x + side * 0.438 * c + end * 0.53 * h, z: z + end * 0.53 * c - side * 0.438 * h };
  }
  const a = anchor(time),
    b = anchor(time + cycle);
  const q = Math.max(0, (u - 1 + swing) / swing),
    k = q * q * (3 - 2 * q);
  return {
    x: a.x + k * (b.x - a.x),
    y: 0.063 * SCALE + 0.18 * Math.sin(Math.PI * q) ** 2,
    z: a.z + k * (b.z - a.z),
  };
}

// Midpoint plus the perpendicular height of the isosceles linkage.
export function bend(distance) {
  return Math.sqrt(Math.max(0, LINK * LINK - (distance * distance) / 4));
}
