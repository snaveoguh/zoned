import * as T from 'three';

// Each pose has the same rings and winding. Skin the result to the actual
// wrist after blending so the hands work in mirrors and both cameras.
function sculpt(skeleton, curl) {
  const xyz = [],
    colors = [],
    joints = [],
    weights = [],
    index = [];
  const ink = 0x100e20,
    leather = 0xad623e,
    light = 0xc27a4b,
    skin = 0xaf6340,
    edge = 0xd98e59,
    tape = 0xffe8c8;
  const color = new T.Color(),
    count = 12;
  for (const s of [-1, 1]) {
    const bone = (key) =>
      skeleton.bones.findIndex((b) => b.name === (s < 0 ? 'L' : 'R') + key);
    const wrist = bone('Wrist'),
      arm = bone('Elbow');
    // Local axes run across the palm, down from the wrist, toward the thumb.
    function tube(rows) {
      const start = xyz.length / 3;
      rows.forEach(
        ([x, d, z, rx, rz, tint, bend = 0, tilt = 0, joint = wrist], i) => {
          for (let j = 0; j < count; j++) {
            const a = (j * Math.PI * 2) / count,
              u = rx * Math.cos(a),
              v = rz * Math.sin(a);
            const y = Math.sin(bend) * u;
            xyz.push(
              s * (0.207 + x + u * Math.cos(bend)),
              0.857 - d - y * Math.cos(tilt) + v * Math.sin(tilt),
              z + v * Math.cos(tilt) + y * Math.sin(tilt),
            );
            // Narrow black seam along the fingers, with the light on the nail side.
            color.setHex(tint === skin && (j === 3 || j === 9) ? 0x4b2130 : tint);
            const shade = j === 0 || j === 1 ? 1.19 : j > 3 && j < 9 ? 0.64 : 1;
            colors.push(color.r * shade, color.g * shade, color.b * shade);
            joints.push(joint, 0, 0, 0);
            weights.push(1, 0, 0, 0);
            if (!i) continue;
            const a0 = start + (i - 1) * count + j,
              b = start + (i - 1) * count + ((j + 1) % count);
            if (s > 0) index.push(a0, b, a0 + count, b, b + count, a0 + count);
            else index.push(a0, a0 + count, b, b, a0 + count, b + count);
          }
        },
      );
    }
    tube([
      [0, -0.318, 0, 0.03, 0.03, skin, 0, 0, arm],
      [0, -0.27, 0, 0.041, 0.044, skin, 0, 0, arm],
      [0, -0.19, 0, 0.038, 0.04, skin, 0, 0, arm],
      [-0.004, -0.07, 0, 0.026, 0.03, skin, 0, 0, arm],
      [0, -0.027, 0, 0.026, 0.032, skin, 0, 0, arm],
      [0, -0.025, 0, 0.031, 0.034, ink, 0, 0, arm],
      [0, -0.022, 0, 0.031, 0.034, tape, 0, 0, arm],
      [0, 0, 0, 0.031, 0.035, tape],
      [0, 0.003, 0, 0.036, 0.039, tape],
      [0, 0.012, 0, 0.035, 0.04, tape],
      [0, 0.014, 0, 0.034, 0.041, ink],
      [0, 0.019, 0, 0.03, 0.04, leather],
      [0, 0.046, 0, 0.032, 0.051, leather],
      [0.001, 0.052, 0, 0.031, 0.052, light],
      [0.001, 0.054, 0, 0.031, 0.052, leather],
      [0.001, 0.057, 0, 0.031, 0.052, leather],
      [0.002, 0.085, 0, 0.027, 0.053, leather],
      [0.001, 0.097, 0, 0.019, 0.05, ink],
      [-0.003, 0.101, 0, 0.002, 0.044, ink],
    ]);
    for (let digit = 0; digit < 4; digit++) {
      const len = [0.089, 0.098, 0.091, 0.073][digit],
        width = [0.014, 0.014, 0.013, 0.0118][digit];
      let d = [0.088, 0.092, 0.088, 0.081][digit],
        x = 0,
        z = 0.038 - 0.025 * digit;
      const fan = (1 - curl) * (0.14 - digit * 0.107);
      const rows = [];
      let previous = 0;
      for (const [t, r, paint] of [
        [0, 1.08, leather],
        [0.18, 1.06, skin],
        [0.21, 1.05, ink],
        [0.24, 0.9, skin],
        [0.25, 0.91, digit === 0 || digit === 2 ? tape : skin],
        [0.43, 0.92, digit === 0 || digit === 2 ? tape : skin],
        [0.455, 0.94, skin],
        [0.47, 0.95, 0x803f3b],
        [0.486, 0.93, skin],
        [0.51, 0.85, skin],
        [0.72, 0.8, skin],
        [0.74, 0.79, 0xa44e42],
        [0.76, 0.78, skin],
        [0.89, 0.76, skin],
        [0.96, 0.61, edge],
        [1, 0, skin],
      ]) {
        const bend =
          (0.045 + digit * 0.022) * (1 - curl) +
          curl * (t < 0.47 ? 1.32 : t < 0.76 ? 2.96 : 4.12);
        const step = (t - previous) * len;
        x -= step * Math.sin(bend);
        d += step * Math.cos(bend) * Math.cos(fan);
        z += step * Math.cos(bend) * Math.sin(fan);
        rows.push([x, d, z, r * width, r * width * 0.91, paint, bend, fan]);
        previous = t;
      }
      tube(rows);
    }
    // The thumb opposes the fingers and folds over the index on impact.
    const thumb = [];
    for (const [t, r, c] of [
      [0, 0.021, leather],
      [0.27, 0.021, leather],
      [0.38, 0.019, ink],
      [0.41, 0.016, skin],
      [0.68, 0.016, skin],
      [0.91, 0.014, skin],
      [0.98, 0.009, edge],
      [1, 0, skin],
    ]) {
      thumb.push([
        -0.015 - t * (0.031 + 0.016 * curl),
        0.027 + t * (0.079 - 0.037 * curl),
        0.031 + t * (0.056 - 0.084 * curl),
        r,
        r,
        c,
        0.39 + 0.36 * curl,
        0.63 - 1.28 * curl,
      ]);
    }
    tube(thumb);
  }
  const g = new T.BufferGeometry();
  for (const [name, array, n] of [
    ['position', xyz, 3],
    ['color', colors, 3],
    ['skinWeight', weights, 4],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(array, n));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function drawHands(mesh) {
  const shapes = [0, 0.38, 1].map((t) => sculpt(mesh.skeleton, t));
  const [g] = shapes;
  for (const name of ['position', 'normal'])
    g.morphAttributes[name] = shapes.slice(1).map((m) => m.attributes[name]);
  mesh.geometry.dispose();
  mesh.geometry = g;
  mesh.updateMorphTargets();
  let flex = 0.18;
  return (target, dt) => {
    flex = T.MathUtils.damp(flex, target, target > 0.7 ? 32 : 17, dt);
    const w = mesh.morphTargetInfluences;
    w[1] = Math.max(0, (flex - 0.38) / 0.62);
    w[0] = Math.min(flex / 0.38, 1 - w[1]);
  };
}
