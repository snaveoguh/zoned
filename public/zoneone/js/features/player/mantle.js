import * as T from 'three';

const { sin, cos, PI, abs } = Math;
const ease = T.MathUtils.smoothstep;

// Tailor in bind space, leaving the shared worker asset intact for crowds.
// Every garment follows the same skeleton in lighting, depth and shadow passes.
function tailor(mesh) {
  const joints = mesh.skeleton.bones.map((b) => b.name);
  const xyz = [],
    colors = [],
    indices = [],
    weights = [],
    faces = [];
  function point(x, y, z, tint, light, joint, next = joint, mix = 0) {
    xyz.push(x, y, z);
    colors.push(tint.r * light, tint.g * light, tint.b * light);
    indices.push(joints.indexOf(joint), joints.indexOf(next), 0, 0);
    weights.push(1 - mix, mix, 0, 0);
  }
  function grid(rows, n, paint, closed = true) {
    const start = xyz.length / 3,
      width = closed ? n : n + 1;
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < width; i++) {
        paint(row, i / n);
        if (!row || i === n) continue;
        const a = start + (row - 1) * width + i,
          b = start + (row - 1) * width + ((i + 1) % width);
        faces.push(a, b, a + width, b, b + width, a + width);
      }
    }
  }
  function finish() {
    const g = new T.BufferGeometry();
    for (const [name, array, n] of [
      ['position', xyz, 3],
      ['color', colors, 3],
      ['skinWeight', weights, 4],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(array, n));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
    g.setIndex(faces);
    g.computeVertexNormals();
    mesh.geometry.dispose();
    mesh.geometry = g;
  }
  return { point, grid, finish };
}

function fivePanel(parts) {
  // Keep the eyes and cropped face under the lower line of the new cap.
  const g = parts.Face.geometry,
    p = g.attributes.position;
  const faces = [];
  for (let i = 0; i < g.index.count; i += 3) {
    const a = g.index.getX(i),
      b = g.index.getX(i + 1),
      c = g.index.getX(i + 2);
    if (Math.min(p.getY(a), p.getY(b), p.getY(c)) < 1.7) faces.push(a, b, c);
  }
  g.setIndex(faces);
  for (let i = 0; i < p.count; i++) {
    const t = 1 - ease(p.getY(i), 1.53, 1.64);
    p.setX(i, p.getX(i) * (1 - 0.38 * t));
    p.setZ(i, p.getZ(i) * (1 - 0.35 * t));
  }
  p.needsUpdate = true;
  const hat = parts.Face.clone(false);
  hat.name = 'Five panel';
  hat.geometry = new T.BufferGeometry();
  parts.Face.add(hat);
  const { grid, point, finish } = tailor(hat);
  const charcoal = new T.Color(0x28292a),
    edge = new T.Color(0x484842);
  const profile = [
    [1.69, 0.094, 0.12],
    [1.695, 0.101, 0.123],
    [1.702, 0.104, 0.124],
    [1.735, 0.108, 0.131],
    [1.769, 0.107, 0.132],
    [1.786, 0.098, 0.122],
    [1.803, 0.061, 0.072],
    [1.808, 0.002, 0.002],
  ];
  grid(profile.length, 60, (k, u) => {
    const [y, w, d] = profile[k],
      a = u * PI * 2;
    const seam = [0, 0.18, 0.39, 0.61, 0.82].some((s) => abs(u - s) < 0.006);
    point(
      w * sin(a),
      y + 0.004 * cos(a),
      0.014 + d * cos(a),
      seam || k === 1 ? edge : charcoal,
      k === 0 ? 0.55 : 0.85 + 0.1 * cos(5 * a),
      'Skull',
    );
  });
  grid(
    18,
    26,
    (k, v) => {
      const u = v * 2 - 1,
        t = (k <= 8 ? k : 17 - k) / 8;
      point(
        0.097 * u,
        1.706 - 0.005 * u * u - 0.009 * t - (k > 8 ? 0.008 : 0),
        -0.048 - 0.161 * t + 0.069 * u * u * t,
        k === 8 || k === 9 ? edge : charcoal,
        k === 7 ? 0.64 : 1,
        'Skull',
      );
    },
    false,
  );
  finish();
}

export function fitRunner(parts) {
  parts.Skull.position.y += 0.03;
  parts.Skull.scale.set(0.91, 0.96, 0.94);
  fivePanel(parts);
  // The old short-sleeve rig includes rigid bare forearms in Hands.
  // Keep only the wrist overlap so bent elbows stay inside the knit.
  const hands = parts.Hands.geometry;
  const { skinIndex, position } = hands.attributes;
  const keep = [];
  for (let i = 0; i < hands.index.count; i += 3) {
    const a = hands.index.getX(i),
      b = hands.index.getX(i + 1),
      c = hands.index.getX(i + 2);
    const joint = parts.Hands.skeleton.bones[skinIndex.getX(a)].name;
    if (
      !joint.endsWith('Elbow') ||
      Math.min(position.getY(a), position.getY(b), position.getY(c)) < 0.864
    )
      keep.push(a, b, c);
  }
  hands.setIndex(keep);
  const { grid, point, finish } = tailor(parts.Canvas);
  const black = new T.Color(0x24252a),
    slate = new T.Color(0x45464a),
    rubber = new T.Color(0x89877e),
    ink = new T.Color(0x19191b);
  // Cut a deep V into the back hem. The short front and both tails
  // share continuous side seams, with extra material behind each thigh.
  const body = [
    [0.879, 0.185, 0.147],
    [0.886, 0.184, 0.146],
    [0.9, 0.182, 0.144],
    [0.92, 0.181, 0.14],
    [0.944, 0.176, 0.137],
    [0.965, 0.172, 0.135],
    [0.98, 0.169, 0.134],
    [1, 0.167, 0.132],
    [1.019, 0.162, 0.13],
    [1.036, 0.166, 0.128],
    [1.07, 0.157, 0.127],
    [1.11, 0.154, 0.12],
    [1.19, 0.151, 0.119],
    [1.27, 0.16, 0.119],
    [1.35, 0.179, 0.121],
    [1.42, 0.202, 0.115],
    [1.47, 0.204, 0.099],
    [1.498, 0.157, 0.087],
    [1.515, 0.094, 0.085],
    [1.522, 0.083, 0.081],
    [1.532, 0.081, 0.078],
  ];
  grid(body.length, 56, (k, u) => {
    const [y, w, d] = body[k],
      a = u * 2 * PI;
    const rear = Math.max(0, -cos(a)),
      loose = Math.max(0, 1 - k / 8);
    const split = Math.min(1, abs(sin(a)) * 1.7);
    const drop = rear * (0.02 + 0.36 * split) * loose;
    const fold = sin(9 * a + 2 * y) + 0.47 * sin(15 * a - 8 * y);
    const r = 0.005 * fold * (1 - ease(y, 1.35, 1.5));
    point(
      (w + r) * sin(a),
      y - drop + 0.004 * sin(4 * a + k * 0.2),
      (d + r) * cos(a) - 0.21 * drop,
      black,
      k === 1 || k === 19 ? 0.57 : 0.91 + 0.14 * fold,
      'Spine',
    );
  });
  for (const s of [-1, 1]) {
    const joint = s < 0 ? 'L' : 'R';
    parts[joint + 'Shoulder'].position.x *= 0.91;
    parts[joint + 'Shoulder'].position.y += 0.01;
    const sleeve = [
      [0.845, 0.041],
      [0.854, 0.042],
      [0.879, 0.042],
      [0.888, 0.049],
      [0.903, 0.064],
      [0.922, 0.057],
      [0.953, 0.069],
      [0.983, 0.064],
      [1.026, 0.073],
      [1.089, 0.068],
      [1.115, 0.074],
      [1.144, 0.067],
      [1.169, 0.074],
      [1.207, 0.069],
      [1.31, 0.075],
      [1.399, 0.08],
      [1.446, 0.078],
      [1.469, 0.064],
      [1.484, 0.041],
      [1.489, 0.004],
    ];
    grid(sleeve.length, 24, (k, u) => {
      const [y, w] = sleeve[k],
        a = 2 * PI * u;
      const fold = sin(5 * a + 8 * y + s) + 0.5 * sin(9 * a - 13 * y);
      const radius = w + 0.004 * fold * ease(k, 2, 5) * (1 - ease(k, 16, 19));
      point(
        s * (0.188 - 0.026 * ease(y, 1.4, 1.49)) + radius * sin(a),
        y + 0.006 * sin(a * 2 + k * 0.6),
        radius * cos(a),
        black,
        k < 3 ? 0.6 : 0.95 + 0.14 * fold,
        joint + 'Elbow',
        joint + 'Shoulder',
        ease(y, 1.067, 1.207),
      );
    });
    const leg = [
      [0.104, 0.083],
      [0.115, 0.085],
      [0.135, 0.098],
      [0.15, 0.091],
      [0.17, 0.109],
      [0.193, 0.106],
      [0.222, 0.114],
      [0.24, 0.106],
      [0.306, 0.109],
      [0.38, 0.103],
      [0.43, 0.108],
      [0.468, 0.098],
      [0.495, 0.106],
      [0.53, 0.098],
      [0.567, 0.109],
      [0.62, 0.108],
      [0.72, 0.107],
      [0.795, 0.102],
      [0.859, 0.096],
      [0.92, 0.09],
      [0.97, 0.074],
    ];
    grid(leg.length, 32, (k, u) => {
      const [y, w] = leg[k],
        a = 2 * PI * u;
      const fold =
        sin(6 * a + 5 * y + s) +
        0.46 * sin(11 * a - 13 * y) +
        0.22 * sin(4 * a + k);
      const r = w + 0.008 * fold;
      point(
        (0.095 - 0.034 * ease(y, 0.735, 0.91)) * s +
          r * sin(a) * (s * sin(a) < 0 ? 0.84 + 0.39 * ease(y, 0.65, 0.87) : 1),
        y + 0.01 * sin(a * 2 + k * 0.9 + s),
        (1.13 - 0.14 * ease(y, 0.75, 0.9)) * r * cos(a) - 0.004,
        slate,
        k === 1 ? 0.49 : 0.84 + 0.17 * fold,
        joint + 'Knee',
        joint + 'Hip',
        ease(y, 0.417, 0.574),
      );
    });
    const shoe = [
      [0.002, 0.001, 0.001, 0.048],
      [0.003, 0.073, 0.139, 0.048],
      [0.014, 0.076, 0.144, 0.048],
      [0.031, 0.077, 0.143, 0.047],
      [0.037, 0.074, 0.137, 0.047],
      [0.064, 0.073, 0.134, 0.047],
      [0.078, 0.071, 0.119, 0.038],
      [0.091, 0.069, 0.097, 0.021],
      [0.123, 0.066, 0.076, 0],
      [0.158, 0.059, 0.067, 0],
    ];
    grid(shoe.length, 28, (k, u) => {
      const [y, w, d, z] = shoe[k],
        a = 2 * PI * u;
      point(
        0.1 * s + w * sin(a),
        y,
        z + d * cos(a),
        k < 4 ? rubber : ink,
        k === 4 ? 0.56 : 0.92,
        joint + 'Ankle',
      );
    });
  }
  finish();
}
