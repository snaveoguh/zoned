// Stable, order-independent parcels. Any approach generates the same block.
export const size = 36;
export function noise(x, z, k = 0) {
  let n =
    Math.imul(x, 374761393) ^
    Math.imul(z, 668265263) ^
    Math.imul(k + 47, 1597334677);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function parcel(x, z) {
  const r = (i) => noise(x, z, i);
  // Nearest wandering district centre creates irregular neighbourhoods.
  let kind = 0,
    best = Infinity;
  for (let a = Math.floor(x / 4) - 1; a <= Math.floor(x / 4) + 1; a++)
    for (let b = Math.floor(z / 4) - 1; b <= Math.floor(z / 4) + 1; b++) {
      const d =
        (x - 4 * a - 3 * noise(a, b, 20)) ** 2 +
        (z - 4 * b - 3 * noise(a, b, 21)) ** 2;
      if (d < best) {
        kind = (((a + 2 * b) % 5) + 5) % 5;
        best = d;
      }
    }
  const village = x % 8 === 0 && (z + 4) % 8 === 0;
  const forest =
    !village &&
    Math.abs(x - Math.round(x / 8) * 8) <= 1 &&
    Math.abs(z + 4 - Math.round((z + 4) / 8) * 8) <= 1;
  if (forest || village) kind = 2;
  const open = village || forest || r(0) < 0.24 || (x === 0 && z === -1);
  const plots = [];
  if (!open) {
    const split = r(1) < 0.54,
      rot = r(2) < 0.5;
    for (let i = 0; i < (split ? 2 : 1); i++) {
      const a = split ? (i ? 7 : -7) : r(4) * 4 - 2,
        b = r(5 + i) * 6 - 3;
      const w = split ? 6 + r(7 + i) * 5 : 13 + r(7) * 10,
        d = 10 + r(9 + i) * 12;
      plots.push({
        x: 18 + (rot ? b : a),
        z: 18 + (rot ? a : b),
        w: rot ? d : w,
        d: rot ? w : d,
        h: 5 + Math.pow(r(12 + i), 2) * [61, 16, 24, 44, 84][kind],
      });
    }
  }
  return { kind, plots, village, forest, seed: r(16) };
}
export function collide(pos, plots) {
  for (const b of plots) {
    const dx = pos.x - b.x,
      dz = pos.z - b.z,
      ox = b.w / 2 + 0.36 - Math.abs(dx),
      oz = b.d / 2 + 0.36 - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) pos.x += ox * Math.sign(dx || 1);
    else pos.z += oz * Math.sign(dz || 1);
  }
}
