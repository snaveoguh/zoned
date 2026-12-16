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

// Keep world coordinates near the Lens to retain millimetre precision. A
// cardinal cubic spline samples the unwrapped kilometre, never the lap number.
export function seed(i) {
  let x = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function noise(s, scale, salt) {
  const i = Math.floor(s / scale);
  const f = s / scale - i;
  const a = seed(salt + i - 1),
    b = seed(salt + i),
    c = seed(salt + i + 1),
    d = seed(salt + i + 2);
  const u = 1 - f;
  return (
    (u * u * u * a +
      (4 - 6 * f * f + 3 * f * f * f) * b +
      (4 - 6 * u * u + 3 * u * u * u) * c +
      f * f * f * d) /
      6 -
    0.5
  );
}
function radiusAt(s) {
  return radius + 302 * noise(s, 370, 36) + 68 * noise(s, 141, 4143);
}
function deck(s) {
  return 184 + 48 * noise(s, 194, 719) + 10 * noise(s, 83, 231);
}
export function endlessFrame(s, x = 0) {
  const a = s / radius - 0.35;
  const r = radiusAt(s);
  const dr = (radiusAt(s + 0.25) - radiusAt(s - 0.25)) * 2;
  const yaw = Math.atan2(dr, r / radius) - a;
  return {
    x: -3100 + r * Math.cos(a) + x * Math.cos(yaw),
    z: 1150 + r * Math.sin(a) - x * Math.sin(yaw),
    y: deck(s),
    yaw,
    pitch: -Math.atan2(
      2 * (deck(s + 0.25) - deck(s - 0.25)),
      Math.hypot(r / radius, dr),
    ),
  };
}
