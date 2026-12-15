import * as T from 'three';
import { point } from '../route/path.js';
import { jobs } from './jobs.js';

const colors = [
  0xb26a28, 0x35565d, 0x8f3526, 0xb7a58d, 0x534e6e, 0x588f65, 0x814242,
  0x99948e,
];
const ink = 0x202728,
  steel = 0x586161,
  brass = 0xb57a45,
  tar = 0x11171a;
const activeLamp = new T.Color(0.18, 2.3, 1.95),
  waiting = new T.Color(1.5, 0.71, 0.18),
  off = new T.Color(0.06, 0.1, 0.11);
const forward = point(1).sub(point(0));
const bearing = Math.atan2(forward.x, forward.z);
export function street(ctx, info) {
  const root = new T.Group();
  root.name = 'Ward neighbours';
  ctx.scene.add(root);
  const batches = [];
  const paint = ctx.patchMaterial(
    new T.MeshStandardMaterial({ roughness: 0.82 }),
  );
  function batch(g, m, n) {
    const mesh = new T.InstancedMesh(g, m, n);
    mesh.layers.set(ctx.layers.EXTERIOR);
    mesh.castShadow = mesh.receiveShadow = m === paint;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere();
    mesh.count = 0;
    root.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const box = batch(new T.BoxGeometry(), paint, 280);
  const soft = batch(
    new T.LatheGeometry(
      [
        [0, -0.5],
        [0.32, -0.47],
        [0.49, -0.26],
        [0.5, 0.23],
        [0.4, 0.41],
        [0.21, 0.48],
        [0, 0.5],
      ].map((v) => new T.Vector2(...v)),
      10,
    ),
    paint,
    150,
  );
  const neon = batch(new T.BoxGeometry(), new T.MeshBasicMaterial(), 60);
  const wheels = batch(new T.TorusGeometry(0.145, 0.021, 6, 18), paint, 8);
  const shade = batch(
    new T.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
    32,
  );
  const base = new T.Matrix4(),
    obj = new T.Object3D(),
    color = new T.Color();
  function at(pair, yaw) {
    base.makeRotationY(bearing + yaw);
    base.setPosition(point(...pair));
  }
  function part(b, c, x, y, z, w, h, d, rx = 0, rz = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, 0, rz);
    obj.updateMatrix();
    b.setColorAt(b.count, c.isColor ? c : color.setHex(c));
    b.setMatrixAt(b.count++, obj.matrix.premultiply(base));
  }
  function resident(j, i, time, s, l) {
    const [a, b] = j.at;
    const close = Math.hypot(a - s, b - l) < 4;
    at(j.at, close ? Math.atan2(l - b, s - a) : (-Math.sign(b) * Math.PI) / 2);
    const coat = colors[i],
      bob = 0.011 * Math.sin(time * 2 + i),
      y = 1.45 + bob;
    const lamp = info.done.includes(j.id)
      ? off
      : info.active === j.id
        ? activeLamp
        : waiting;
    part(shade, 0, 0, 0.024, 0, 0.65, 1, 0.61);
    part(soft, coat, 0, 1.17 + bob, 0, 0.558, 0.769, 0.382, 0.06);
    part(soft, coat, 0, 0.925 + bob, 0, 0.533, 0.5, 0.39);
    part(box, ink, 0, 1.081 + bob, 0.175, 0.025, 0.611, 0.03);
    part(box, ink, 0, 1.024 + bob, 0, 0.508, 0.072, 0.362);
    part(box, brass, 0, 1.026 + bob, 0.204, 0.076, 0.048, 0.02);
    part(soft, ink, 0, y, -0.02, 0.398, 0.25, 0.347);
    part(soft, i % 2 ? ink : coat, 0, y + 0.172, 0, 0.328, 0.391, 0.356);
    part(soft, tar, 0, y + 0.157, 0.084, 0.273, 0.29, 0.248);
    part(soft, steel, 0, y + 0.151, 0.176, 0.223, 0.157, 0.101);
    part(box, tar, 0, y + 0.17, 0.206, 0.216, 0.068, 0.055);
    part(box, steel, 0, y + 0.189, 0.236, 0.164, 0.009, 0.004);
    part(soft, ink, 0, y + 0.062, 0.181, 0.145, 0.124, 0.123);
    if (i % 2) {
      part(soft, coat, 0, y + 0.289, 0, 0.369, 0.19, 0.369);
      part(box, ink, 0, y + 0.25, 0.149, 0.31, 0.025, 0.19, 0.086);
    }
    for (const k of [-1, 1]) {
      const ankle = k * 0.129;
      part(soft, ink, ankle, 0.693, 0, 0.223, 0.529, 0.21, 0.05);
      part(soft, 0x3f4240, ankle, 0.311, -0.016, 0.17, 0.48, 0.189, -0.04);
      part(soft, tar, ankle, 0.094, 0.033, 0.176, 0.176, 0.324);
      part(box, tar, ankle, 0.034, 0.05, 0.149, 0.054, 0.274);
      part(
        soft,
        coat,
        k * 0.257,
        y - 0.173,
        0.012,
        0.182,
        0.439,
        0.19,
        -0.18,
        k * 0.086,
      );
      part(
        soft,
        ink,
        k * 0.26,
        y - 0.386,
        0.13,
        0.145,
        0.355,
        0.158,
        -0.84,
        -k * 0.135,
      );
      part(soft, tar, k * 0.23, y - 0.49, 0.251, 0.13, 0.151, 0.155);
      part(
        box,
        ink,
        k * 0.141,
        y - 0.135,
        0.128,
        0.059,
        0.359,
        0.059,
        0.09,
        -k * 0.14,
      );
      part(box, brass, k * 0.145, y - 0.11, 0.163, 0.057, 0.03, 0.01);
      part(box, ink, k * 0.155, y - 0.544, 0.164, 0.145, 0.144, 0.097);
    }
    part(box, steel, 0, y - 0.453, 0.259, 0.412, 0.18, 0.091, -0.31);
    part(neon, lamp, 0, y - 0.433, 0.307, 0.334, 0.048, 0.013, -0.31);
    part(neon, lamp, -0.14, y - 0.106, 0.173, 0.09, 0.027, 0.012);
    if (i === 3 || i === 7) {
      part(box, coat, 0.29, y - 0.204, -0.01, 0.139, 0.13, 0.183);
      part(box, ink, 0.29, y - 0.193, 0.087, 0.076, 0.026, 0.008);
      part(box, ink, 0.29, y - 0.193, 0.087, 0.026, 0.078, 0.008);
    }
  }
  function prop(j, item, n) {
    const current = info.active === j.id;
    const done = info.done.includes(j.id) || (current && info.used.includes(n));
    const lamp = done
      ? j.kind === 'relay'
        ? waiting
        : off
      : current
        ? activeLamp
        : off;
    at(item.at, (-Math.sign(item.at[1]) * Math.PI) / 2);
    part(shade, 0, 0, 0.021, 0, 1.01, 1, 0.91);
    if (j.kind === 'repair') {
      part(soft, steel, 0, 0.586, 0, 0.31, 1.34, 0.305);
      for (const y of [0.124, 0.654, 1.106])
        part(soft, brass, 0, y, 0, 0.387, 0.14, 0.387);
      part(soft, ink, 0, 0.894, 0.153, 0.142, 0.32, 0.144, 1.57);
      part(wheels, 0x248fb0, 0, 0.9, 0.314, 1, 1, 1);
      for (let k = 0; k < 3; k++)
        part(
          box,
          0x337486,
          0,
          0.9,
          0.314,
          0.025,
          0.291,
          0.023,
          0,
          k * 1.047 + (done ? 0.53 : 0),
        );
      part(neon, lamp, 0, 1.24, 0, 0.216, 0.056, 0.216);
    } else {
      const tall = j.kind === 'rush',
        h = tall ? 1.44 : 1.12;
      part(box, ink, 0, h / 2, 0, 0.661, h, 0.483);
      for (const side of [-1, 1]) {
        part(box, steel, 0, h / 2, 0.246 * side, 0.592, h - 0.1, 0.02);
        part(neon, lamp, 0, h - 0.131, 0.26 * side, 0.445, 0.044, 0.012);
        for (let k = 0; k < (item.bands || n + 1); k++)
          part(
            box,
            brass,
            0,
            0.36 + k * 0.095,
            0.265 * side,
            0.54,
            0.054,
            0.02,
          );
        part(box, ink, 0, h - 0.278, 0.281 * side, 0.263, 0.088, 0.063);
        if (tall)
          part(box, 0xa04f36, 0, 0.772, 0.276 * side, 0.336, 0.21, 0.02);
      }
      if (j.kind === 'relay') {
        part(box, steel, 0, 1.667, -0.161, 0.061, 1.71, 0.061);
        part(box, ink, 0, 2.48, 0.041, 0.52, 0.144, 0.516);
        part(neon, done ? waiting : off, 0, 2.4, 0.06, 0.448, 0.079, 0.48);
      }
      part(box, ink, 0, h, 0.012, 0.716, 0.083, 0.579);
      part(neon, lamp, 0, h + 0.049, 0, 0.386, 0.026, 0.061);
    }
  }
  // All poses fit a two-metre envelope around the cached placement.
  const centres = jobs.map((j) =>
    [j.at, ...j.stops.map((stop) => stop.at)].map((pair) => point(...pair)),
  );
  const bounds = new T.Box3();
  let last = -1;
  function update(time, s, l) {
    if (time >= last && time - last < 0.05) return;
    last = time;
    for (const b of batches) b.count = 0;
    bounds.makeEmpty();
    jobs.forEach((j, i) => {
      if (Math.abs(j.at[0] - s) > 89) return;
      centres[i].forEach((c) => bounds.expandByPoint(c));
      resident(j, i, time, s, l);
      j.stops.forEach((q, n) => prop(j, q, n));
    });
    bounds.expandByScalar(2.7);
    for (const b of batches)
      if (b.count) {
        bounds.getBoundingSphere(b.boundingSphere);
        b.instanceMatrix.needsUpdate = true;
        b.instanceColor.needsUpdate = true;
      }
  }
  function dispose() {
    root.removeFromParent();
    const materials = new Set();
    for (const b of batches) {
      b.geometry.dispose();
      materials.add(b.material);
      b.dispose();
    }
    materials.forEach((m) => m.dispose());
  }
  return { update, dispose };
}
