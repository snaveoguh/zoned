import { parcel, size } from '../wilds/plan.js';
import { forestTrunks } from '../catalog/buildings.js';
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

// Fleet coordinates stay relative to Night Swim even when the world rebases.
// Only the current parcel can overlap the car (plots are inset at least 4 m).
const blocks = new Map();
export function streetBounds(car) {
  const i = Math.floor(car.x / size),
    j = Math.floor(car.z / size);
  const key = i + ',' + j;
  let boxes = blocks.get(key);
  if (!boxes) {
    const cell = parcel(i + 11, j - 2);
    const plots = cell.forest ? forestTrunks(i + 11, j - 2) : cell.plots;
    boxes = plots.map((b) => ({ ...b, x: b.x + i * size, z: b.z + j * size }));
    if (cell.village)
      boxes.push({ x: 18 + i * size, z: 18 + j * size, w: 9, d: 9 });
    if (blocks.size >= 32) blocks.delete(blocks.keys().next().value);
    blocks.set(key, boxes);
  }
  const s = Math.sin(car.yaw),
    c = Math.cos(car.yaw);
  const w = 2.28 * Math.abs(s) + 1.04 * Math.abs(c);
  const d = 2.28 * Math.abs(c) + 1.04 * Math.abs(s);
  const stop = (axis, shift, normal) => {
    car[axis] += shift;
    if (normal * car.speed * shift < 0) {
      car.speed *= Math.max(0, 1 - 1.06 * normal * normal);
      car.slip *= 0.5;
    }
  };
  if (car.x > -w && car.x < 108 + w && Math.abs(car.z) < 10 + d) {
    const inner = Math.abs(car.z) + d - 4.35;
    const outer = 10 + d - Math.abs(car.z);
    const edge = Math.min(inner, outer);
    if (edge > 0) {
      const end = Math.min(car.x + w, 108 + w - car.x);
      if (end < edge) stop('x', car.x < 54 ? -end : end, s);
      else stop('z', (inner < outer ? -1 : 1) * Math.sign(car.z) * edge, c);
    }
  }
  for (const box of boxes) {
    const dx = car.x - box.x,
      dz = car.z - box.z;
    const a = box.w / 2 + w - Math.abs(dx),
      b = box.d / 2 + d - Math.abs(dz);
    if (a <= 0 || b <= 0) continue;
    if (a < b) stop('x', Math.sign(dx || 1) * a, s);
    else stop('z', Math.sign(dz || 1) * b, c);
  }
}
