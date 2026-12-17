// In bind space so the same geometry follows the knees, GI and depth pass.
// Project stride and gusts onto a pair of damped cloth tails. The belt stays fixed.
export function drape(mesh) {
  const { position, skinIndex } = mesh.geometry.attributes;
  const hem = [],
    folds = [];
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const joint = mesh.skeleton.bones[skinIndex.getX(i)].name;
    if (joint.endsWith('Shoulder') && y < 1.17) {
      folds.push({
        i,
        y,
        x: position.getX(i),
        z: position.getZ(i),
        weight: Math.min(1.4, (1.17 - y) * 8),
      });
    }
    if (joint.endsWith('Elbow') || joint.endsWith('Knee')) {
      // Pin cuffs, shoulder caps, waistbands and shoe tops. Offset the
      // intermediate folds with phase lag along each continuous seam.
      const arm = joint.endsWith('Elbow');
      const distance = arm ? (y - 0.86) / 0.61 : (y - 0.104) / 0.79;
      if (distance > 0 && distance < 1)
        folds.push({
          i,
          y,
          x: position.getX(i),
          z: position.getZ(i),
          weight: Math.sin(Math.PI * distance) * (arm ? 0.63 : 1),
        });
    }
    if (y >= 0.94 || joint !== 'Spine') continue;
    const x = position.getX(i),
      z = position.getZ(i);
    const length = Math.min(1, (0.94 - y) / 0.37);
    hem.push({
      i,
      x,
      y,
      z,
      loose: length * length,
      side: Math.sign(x),
      front: z > 0,
    });
  }
  const tails = [-1, 1].map((side) => ({
    side,
    spread: 0,
    v: 0,
    lag: 0,
    speed: 0,
  }));
  function reset() {
    for (const q of tails) q.spread = q.v = q.lag = q.speed = 0;
  }
  function update(time, dt, forward, lateral, lift) {
    if (!dt) return;
    const wind =
      0.52 + 0.26 * Math.sin(1.7 * time) + 0.22 * Math.sin(3.2 * time + 0.4);
    for (const q of tails) {
      const gust = wind * (0.025 + 0.024 * Math.sin(time * 3.5 + q.side));
      const target = Math.max(
        -0.055,
        Math.min(0.245, 0.035 * forward + 0.035 * Math.abs(lift) + gust),
      );
      const drift = Math.max(
        -0.13,
        Math.min(
          0.13,
          -0.03 * lateral + wind * 0.044 * Math.cos(2.4 * time + q.side),
        ),
      );
      const steps = Math.max(1, Math.ceil(dt * 100)),
        h = dt / steps;
      for (let n = 0; n < steps; n++) {
        q.speed += ((target - q.lag) * 126 - 10 * q.speed) * h;
        q.lag += q.speed * h;
        q.v += ((drift - q.spread) * 101 - 9 * q.v) * h;
        q.spread += q.v * h;
      }
    }
    for (const { i, x, y, z, loose, side, front } of hem) {
      const q = tails[side > 0 ? 1 : 0];
      const wave =
        Math.sin(7 * time + 14 * y + 9 * x) * (0.013 + 0.09 * Math.abs(q.lag));
      const trail = front ? Math.max(0, -q.lag) + 0.012 : Math.max(0, q.lag);
      position.setXYZ(
        i,
        x + loose * (q.spread + side * (0.24 * trail + wave)),
        y + loose * (0.96 * trail * trail + wave * 0.7),
        z + loose * (front ? 1 : -1) * (trail + wave),
      );
    }
    for (const { i, x, y, z, weight } of folds) {
      const q = tails[x > 0 ? 1 : 0];
      const wave = weight * (0.005 + 0.038 * Math.abs(q.lag));
      const phase = time * 6 + y * 18 + x * 4 + z * 6;
      position.setXYZ(
        i,
        x + wave * Math.sin(phase) + weight * 0.064 * q.spread,
        y + wave * 0.66 * Math.cos(phase),
        z - weight * 0.069 * q.lag + wave * 0.65 * Math.sin(phase + 0.6),
      );
    }
    position.needsUpdate = true;
    if (folds.length) mesh.geometry.computeVertexNormals();
  }
  return { reset, update };
}
