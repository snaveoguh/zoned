// Road coordinates. Unwrapped s allows a continuous camera across the lap seam.
export const radius = 2290,
  lap = Math.PI * 2 * radius,
  half = 13.5;
export function frame(s, x = 0) {
  const a = s / radius - 0.35,
    c = Math.cos(a),
    n = Math.sin(a);
  const r =
    radius +
    71 * Math.sin(5 * a) +
    37 * Math.sin(9 * a) +
    15 * Math.sin(31 * a);
  const dr =
    355 * Math.cos(5 * a) + 333 * Math.cos(9 * a) + 465 * Math.cos(31 * a);
  const yaw = Math.atan2(dr, r) - a;
  const y = 172 + 10 * Math.sin(7 * a) + 4 * Math.sin(15 * a);
  return {
    x: -3100 + r * c + x * Math.cos(yaw),
    z: 1150 + r * n - x * Math.sin(yaw),
    y,
    yaw,
    pitch: -Math.atan2(
      70 * Math.cos(7 * a) + 60 * Math.cos(15 * a),
      Math.hypot(r, dr),
    ),
  };
}
export function edge(s, x) {
  return { s, x: Math.min(half - 1.3, Math.max(1.3 - half, x)) };
}
