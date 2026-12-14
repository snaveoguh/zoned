// Conservative visibility from inside flat 21C. A portal is rejected only if
// outside one clip plane, or fully behind a single uninterrupted wall panel.
// The corners bound the whole projection because both polygons are convex.
export function portalVisible(eye, portal, planes, walls) {
  const { min, max } = portal;
  for (const plane of planes) {
    const n = plane.normal;
    if (
      plane.constant +
        n.x * (n.x > 0 ? max.x : min.x) +
        n.y * (n.y > 0 ? max.y : min.y) +
        n.z * (n.z > 0 ? max.z : min.z) <
      0
    )
      return false;
  }
  for (const wall of walls) {
    const { axis, across, c, lo, hi, bottom, top } = wall;
    const distance = c - eye[axis];
    if (Math.abs(distance) < 0.06) continue;
    let blocked = true;
    for (const corner of portal.corners) {
      const t = distance / (corner[axis] - eye[axis]);
      if (!(t > 0 && t < 1)) {
        blocked = false;
        break;
      }
      const a = eye[across] + t * (corner[across] - eye[across]);
      const h = eye.y + t * (corner.y - eye.y);
      if (a <= lo || a >= hi || h <= bottom || h >= top) {
        blocked = false;
        break;
      }
    }
    if (blocked) return false;
  }
  return true;
}

export function aperture(x, y, z, X, Y, Z) {
  const corners = [];
  for (const i of [x, X])
    for (const j of [y, Y])
      for (const k of [z, Z]) corners.push({ x: i, y: j, z: k });
  return { min: { x, y, z }, max: { x: X, y: Y, z: Z }, corners };
}
