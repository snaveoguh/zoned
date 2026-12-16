import * as T from 'three';

// Rounded rectangle through the four open streets around the market blocks.
// Project the chassis onto the nearest straight or quarter-circle.
export function project(x, z) {
  const a = x - 54,
    b = z + 18;
  let dx = Math.sign(a) * Math.max(0, Math.abs(a) - 78);
  let dz = Math.sign(b) * Math.max(0, Math.abs(b) - 10);
  const len = Math.hypot(dx, dz);
  if (!len) {
    if (Math.abs(a) - 78 > Math.abs(b) - 10) dx = Math.sign(a) || 1;
    else dz = Math.sign(b) || 1;
  } else {
    dx /= len;
    dz /= len;
  }
  return {
    nx: dx,
    nz: dz,
    offset: len ? len - 8 : Math.max(Math.abs(a) - 78, Math.abs(b) - 10) - 8,
  };
}

export function contain(car) {
  const { nx, nz, offset } = project(car.x, car.z);
  const normal = nx * Math.sin(car.yaw) + nz * Math.cos(car.yaw);
  const reach =
    2.28 * Math.abs(normal) +
    1.04 * Math.abs(nx * Math.cos(car.yaw) - nz * Math.sin(car.yaw));
  const over = Math.abs(offset) + reach - 4.23;
  if (over <= 0) return;
  const side = Math.sign(offset);
  car.x -= nx * over * side;
  car.z -= nz * over * side;
  if (normal * car.speed * side > 0) {
    // Glancing contact scrubs speed and guides the nose along the edge.
    car.speed *= Math.max(0, 1 - normal * normal);
    const cross = nx * Math.cos(car.yaw) - nz * Math.sin(car.yaw);
    car.yaw -= normal * Math.sign(cross) * Math.min(0.14, over * 0.9);
    car.slip *= 0.7;
  }
}

export function circuit(ctx, root) {
  const stripe = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    1000,
  );
  stripe.layers.set(ctx.layers.EXTERIOR);
  stripe.count = 0;
  const stamp = new T.Object3D();
  const cyan = new T.Color(0.035, 1.45, 1.85),
    amber = new T.Color(2.2, 0.43, 0.04),
    steel = new T.Color(0.04, 0.053, 0.08);
  function add(x, z, angle, bend) {
    for (const side of [-1, 1]) {
      const xx = x + side * Math.sin(angle) * 4.16,
        zz = z + side * Math.cos(angle) * 4.16;
      for (const high of bend ? [0, 1, 2] : [0]) {
        stamp.position.set(xx, [0.021, 0.38, 0.68][high], zz);
        stamp.rotation.y = angle;
        stamp.scale.set(
          high === 1 ? 0.09 : high === 2 ? 0.38 : 1.4,
          high === 1 ? 0.72 : 0.044,
          high === 2 ? 0.18 : 0.115,
        );
        stamp.updateMatrix();
        stripe.setMatrixAt(stripe.count, stamp.matrix);
        stripe.setColorAt(
          stripe.count++,
          high === 1 ? steel : bend ? amber : cyan,
        );
      }
    }
  }
  for (let x = -24; x <= 132; x += 3) {
    add(x, -36, Math.PI, false);
    if (x < 0 || x > 108) add(x, 0, 0, false);
  }
  for (const s of [-1, 1]) {
    for (let z = -10; z >= -26; z -= 2)
      add(54 + s * 86, z, (s * Math.PI) / 2, false);
    for (const k of [-1, 1])
      for (let j = 1; j <= 9; j++) {
        const t = (Math.PI * j) / 20,
          angle = s * (k === 1 ? t : Math.PI - t);
        add(
          54 + s * 78 + 8 * Math.sin(angle),
          -18 + k * 10 + 8 * Math.cos(angle),
          angle,
          true,
        );
      }
  }
  root.add(stripe);
  return () => {
    stripe.removeFromParent();
    stripe.geometry.dispose();
    stripe.material.dispose();
    stripe.dispose();
  };
}
