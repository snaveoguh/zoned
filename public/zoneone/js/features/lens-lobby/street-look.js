import * as T from 'three';

// Tailored directly in the worker's rest pose. Mirrored seams, darts and
// pleats are baked into the same weighted draw as the rest of each coat.
export function streetLook(i, { attach, oval, box, cut }, portrait = false) {
  const skull = 'Skull',
    chest = 'Spine',
    ink = 0x161523,
    black = 0x22232c;
  const female = i === 0 || i === 2;
  const face = [0xa45d41, 0x995137, 0xab5a39, 0x83422f][i];
  const cloth = [0x2b2857, 0xf4e4c8, 0x33323d, 0x1c1a24][i];
  const trim = [0xffcb28, 0xff3617, 0xf76332, 0xc4ff21][i];
  const hair = [0x141135, 0xb68e60, 0xd61d22, 0x1e1822][i];
  function patch(bone, c, ...points) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
    const ix = [];
    for (let j = 2; j < points.length; j++) ix.push(0, j - 1, j);
    g.setIndex(ix);
    g.computeVertexNormals();
    attach(bone, g, c);
  }
  function cord(bone, c, r, ...pts) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    attach(bone, new T.TubeGeometry(path, 10, r, 5, false), c);
  }
  const jaw = female ? 0.046 : 0.074;
  cut(
    skull,
    0,
    [
      [1.438, 0.052, 0.052],
      [1.602, 0.05, 0.048],
    ],
    face,
  );
  if (!portrait) drawFeatures();
  function drawFeatures() {
    cut(
      skull,
      0,
      [
        [1.558, 0.015, 0.027, 0.058],
        [1.574, jaw, 0.062, 0.034],
        [1.617, jaw + 0.011, 0.095, 0.013],
        [1.661, 0.087, 0.103, 0.009],
        [1.69, 0.084, 0.096, 0.008],
        [1.735, 0.089, 0.108, 0.002],
        [1.785, 0.077, 0.081],
        [1.812, 0.022, 0.036],
      ],
      face,
    );
    // Profile wedge with darker underside.
    patch(
      skull,
      face,
      [0, 1.706, 0.106],
      [-0.016, 1.641, 0.112],
      [0, 1.647, 0.139],
      [0.016, 1.641, 0.112],
    );
    patch(
      skull,
      0x733a33,
      [-0.016, 1.641, 0.112],
      [0, 1.647, 0.139],
      [0.016, 1.641, 0.112],
      [0, 1.636, 0.111],
    );
    // Quiet smile, broad grin, an asymmetric smirk and a stern set mouth.
    const smile = [0.005, 0.012, 0.007, -0.002][i],
      width = [0.025, 0.035, 0.027, 0.025][i];
    const left = [-width, 1.605 + smile * (i === 2 ? -0.35 : 0.63), 0.104];
    const right = [width, 1.605 + smile, 0.104];
    patch(
      skull,
      female ? 0x992438 : 0x652634,
      left,
      [-0.006, 1.61, 0.113],
      [0.001, 1.608, 0.114],
      [0.008, 1.61, 0.113],
      right,
      [0, 1.595, 0.11],
    );
    patch(
      skull,
      female ? 0xdd5350 : 0x8f4640,
      left,
      [0, 1.604, 0.114],
      right,
      [0.008, 1.596, 0.112],
      [-0.006, 1.596, 0.112],
    );
    cord(skull, ink, 0.00165, left, [0, 1.604, 0.115], right);
    if (i === 1) {
      patch(
        skull,
        ink,
        left,
        [-0.016, 1.607, 0.115],
        [0.015, 1.61, 0.116],
        right,
        [0.011, 1.597, 0.114],
        [-0.014, 1.596, 0.114],
      );
      patch(
        skull,
        0xffecd5,
        [-0.026, 1.61, 0.115],
        [-0.011, 1.607, 0.119],
        [0.014, 1.61, 0.12],
        [0.029, 1.616, 0.114],
        [0.013, 1.603, 0.12],
        [-0.01, 1.601, 0.119],
      );
    } else
      patch(
        skull,
        0xff9880,
        [-0.006, 1.599, 0.114],
        [0.008, 1.6, 0.114],
        [0.002, 1.597, 0.115],
      );
    patch(
      skull,
      0xf9ac77,
      [-0.004, 1.65, 0.137],
      [0.002, 1.654, 0.136],
      [0.005, 1.65, 0.136],
    );
  }
  oval(skull, 0, 1.753, -0.016, 0.099, 0.077, portrait ? 0.133 : 0.114, hair);
  for (const s of [-1, 1]) {
    const x = s * 0.036;
    oval(skull, 0.085 * s, 1.653, 0, 0.016, 0.03, 0.019, face);
    attach(
      skull,
      new T.TorusGeometry(0.014, 0.0026, 5, 14).translate(
        s * 0.091,
        1.621,
        0.011,
      ),
      trim,
    );
    if (portrait) continue;
    // Arched lash and lower waterline bound a curved eye surface. Project
    // every inlay onto that same surface, including during the blink.
    const blink = 'Blink';
    const gold = [0xf9ab28, 0x863115, 0x43d5db, 0xc3ed3a][i];
    const slant = [0.004, 0.001, 0.006, 0.004][i];
    const open =
      [0.0128, 0.009, 0.011, 0.0083][i] * (i === 2 && s > 0 ? 0.87 : 1);
    const upper = (u) => 1.68 + slant * u + open * (1 - 0.88 * u * u);
    const lower = (u) => 1.68 + slant * u - open * (0.89 - 0.91 * u * u);
    const eye = (u, y, l = 0) => [
      x + s * u * 0.024,
      y,
      0.106 - 0.014 * u - 0.006 * u * u + l,
    ];
    function strip(tint, lo, hi, layer, a = -1, b = 1) {
      const geo = new T.BufferGeometry(),
        v = [],
        tri = [];
      for (let j = 0; j <= 14; j++) {
        const u = a + ((b - a) * j) / 14;
        v.push(...eye(u, lo(u), layer), ...eye(u, hi(u), layer));
        const k = 2 * j;
        if (j) tri.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
      geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
      geo.setIndex(tri);
      geo.computeVertexNormals();
      attach(
        layer >= 0.0008 && layer <= 0.002 && tint !== 0x461c2a ? 'Iris' : blink,
        geo,
        tint,
      );
    }
    strip(0xffe6ce, lower, upper, 0);
    strip(0xab7b73, (u) => upper(u) * 0.79 + lower(u) * 0.21, upper, 0.00035);
    const offset = [-0.06, 0.03, -0.14, 0.06][i] * s - 0.05;
    function iris(color, w, h, l, dy = 0) {
      const arc = (u) =>
        Math.sqrt(Math.max(0, 1 - ((u - offset) / w) ** 2)) * h;
      strip(
        color,
        (u) => Math.max(lower(u), 1.68 + dy - arc(u)),
        (u) => Math.min(upper(u), 1.68 + dy + arc(u)),
        l,
        offset - w,
        offset + w,
      );
    }
    iris(0x160d1e, 0.475, open * 1.11, 0.0008);
    iris(gold, 0.391, open * 0.82, 0.0014, -open * 0.04);
    iris(ink, 0.276, open * 0.81, 0.002, open * 0.17);
    const shine = new T.Color(2.8, 2.5, 2.2);
    const spark = eye(offset - 0.155 * s, 1.684, 0.0031);
    oval('Iris', ...spark, 0.00265, 0.0028, 0.0019, shine);
    oval(
      blink,
      ...eye(offset + 0.17 * s, 1.676, 0.0032),
      0.001,
      0.001,
      0.001,
      shine,
    );
    strip(
      0x170d20,
      upper,
      (u) => upper(u) + (0.0014 + 0.0024 * (u + 1)),
      0.0033,
    );
    strip(0x461c2a, (u) => lower(u) - 0.0016, lower, 0.0013, -0.32, 1);
    patch(
      blink,
      ink,
      eye(0.49, upper(0.49), 0.0035),
      eye(0.9, upper(0.9) + 0.006, 0.0035),
      [s * 0.073, 1.699, 0.073],
      eye(1, lower(1), 0.0035),
    );
    if (female)
      patch(
        blink,
        ink,
        eye(0.78, upper(0.78) + 0.003, 0.0035),
        [s * 0.061, 1.701, 0.086],
        eye(0.92, upper(0.92), 0.0035),
      );
    const brow =
      1.703 +
      [0.003, 0.007, -0.003, -0.004][i] +
      s * [0.004, 0.005, -0.003, 0.001][i];
    patch(
      skull,
      ink,
      [s * 0.011, brow - 0.003, 0.111],
      [s * 0.015, brow + 0.005, 0.112],
      [s * 0.048, brow + 0.012, 0.099],
      [s * 0.068, brow + 0.005, 0.076],
      [s * 0.046, brow + 0.007, 0.101],
    );
    if (female) {
      patch(
        skull,
        0xa94336,
        [s * 0.023, 1.66, 0.107],
        [s * 0.057, 1.666, 0.09],
        [s * 0.048, 1.657, 0.098],
      );
      for (let n = 0; n < 3; n++) {
        const x0 = 0.034 + n * 0.006;
        const z0 = 0.104 - n * 0.003;
        patch(
          skull,
          0xf28f62,
          [s * x0, 1.658, z0],
          [s * (x0 + 0.002), 1.663, z0],
          [s * (x0 + 0.003), 1.663, z0],
        );
      }
    }
    if (i === 0) {
      // Brass marks echo the chevrons around the hood.
      patch(
        skull,
        trim,
        [s * 0.038, 1.658, 0.105],
        [s * 0.054, 1.662, 0.092],
        [s * 0.044, 1.641, 0.104],
      );
    }
    if (i === 2 && s === 1)
      oval(skull, 0.047, 1.646, 0.094, 0.0025, 0.0024, 0.002, ink);
    if (i === 3) {
      patch(
        skull,
        ink,
        [s * 0.052, 1.663, 0.095],
        [s * 0.059, 1.666, 0.09],
        [s * 0.047, 1.642, 0.103],
      );
      box(skull, 0.066 * s, 1.737, 0.085, 0.043, 0.005, 0.013, ink, -s * 0.43);
    }
    if (i === 1) {
      patch(
        skull,
        0xff8c5d,
        [s * 0.027, 1.702, 0.128],
        [s * 0.045, 1.702, 0.119],
        [s * 0.026, 1.675, 0.129],
      );

      patch(
        skull,
        trim,
        [s * 0.003, 1.704, 0.129],
        [s * 0.09, 1.709, 0.079],
        [s * 0.074, 1.671, 0.098],
        [s * 0.027, 1.66, 0.126],
        [s * 0.009, 1.667, 0.13],
      );
      patch(
        skull,
        0x79182d,
        [s * 0.012, 1.698, 0.132],
        [s * 0.082, 1.704, 0.089],
        [s * 0.063, 1.67, 0.11],
        [s * 0.023, 1.665, 0.129],
      );
      box(skull, 0, 1.697, 0.131, 0.029, 0.01, 0.01, trim);
      cord(
        skull,
        trim,
        0.004,
        [s * 0.08, 1.704, 0.087],
        [s * 0.091, 1.69, 0.036],
        [s * 0.089, 1.67, 0],
      );
    }
  }
  // Tapered locs, swept toward the prevailing wind.
  if (i === 0) {
    for (let n = -6; n <= 6; n++) {
      const x = n * 0.014;
      patch(
        skull,
        hair,
        [x - 0.021, 1.753, 0.097],
        [x + 0.023, 1.758, 0.099],
        [x - 0.018, 1.714 + 0.009 * Math.sin(n), 0.127 - Math.abs(x) * 0.25],
      );
    }
  } else
    for (let j = 0; j < 28; j++) {
      const angle = j * 2.4,
        a = Math.cos(angle),
        d = Math.sin(angle),
        x = 0.076 * a,
        z = 0.082 * d;
      const y = 1.764 + 0.044 * Math.sin(j * 4.2);
      const locks =
        i === 1
          ? [
              [x * 0.36, 1.789, z * 0.28],
              [x, 1.825 + 0.023 * d, z],
              [1.56 * x - 0.018, 1.791 + 0.032 * a, z * 1.35],
            ]
          : i === 2
            ? [
                [x * 0.32 + 0.03, 1.79, z * 0.4],
                [x - 0.05, y + 0.066, z],
                [1.23 * x - 0.127, y - 0.005, z * 1.36],
                [1.47 * x - 0.127, y - 0.119 + 0.058 * a, z * 1.52],
              ]
            : [
                [x * 0.63, 1.781, z * 0.57],
                [x + 0.047, y + 0.046, z],
                [0.137 + x, 1.714 + 0.127 * d, z - 0.052],
                [0.27 + 2.1 * x, 1.542 + 0.194 * d, z - 0.132],
                [0.31 + 2.2 * x, 1.496 + 0.243 * d, z - 0.144],
              ];
      const curve = new T.CatmullRomCurve3(
        locks.map((v) => new T.Vector3(...v)),
      );
      const g = new T.TubeGeometry(
        curve,
        16,
        i === 3 ? 0.008 : 0.012,
        5,
        false,
      );
      const pos = g.attributes.position,
        paint = [];
      for (let v = 0; v < pos.count; v++) {
        const t = Math.floor(v / 6) / 16;
        const center = curve.getPointAt(t);
        const thickness =
          (1 - 0.9 * Math.pow(t, 6)) * (1 + 0.095 * Math.sin(j + t * 56));
        const vtx = new T.Vector3()
          .fromBufferAttribute(pos, v)
          .sub(center)
          .multiplyScalar(thickness)
          .add(center);
        pos.setXYZ(v, vtx.x, vtx.y, vtx.z);
        const dye =
          i === 1
            ? j % 2
              ? 0xf4d9a3
              : 0xcc9d63
            : i === 2
              ? j % 2
                ? 0xff4421
                : 0x9a151c
              : t > 0.63
                ? trim
                : ink;
        const c = new T.Color(
          j % 4 === 0 && t === 0.625 ? 0xffc347 : dye,
        ).multiplyScalar((v % 12 < 6 ? 0.73 : 1) / [1.5, 1, 1.95, 1.28][i]);
        paint.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(paint, 3));
      attach(skull, g);
    }
  if (!i) {
    // Faceted storm hood with folded yellow facing.
    const arch = [
      [-0.149, 1.459],
      [-0.139, 1.663],
      [-0.127, 1.776],
      [-0.082, 1.831],
      [0.019, 1.878],
      [0.115, 1.823],
      [0.134, 1.744],
      [0.118, 1.613],
      [0.146, 1.453],
    ];
    for (let j = 1; j < arch.length; j++) {
      const a = arch[j - 1],
        b = arch[j];
      const inner = ([x, y]) => [x * 0.8, 1.663 + (y - 1.663) * 0.84, 0.121];
      patch(skull, trim, [...a, 0.143], [...b, 0.143], inner(b), inner(a));
      patch(
        skull,
        cloth,
        [...a, 0.143],
        [...b, 0.143],
        [b[0] * 1.14, b[1], -0.105],
        [a[0] * 1.14, a[1], -0.105],
      );
      patch(
        skull,
        cloth,
        [a[0] * 1.14, a[1], -0.105],
        [b[0] * 1.14, b[1], -0.105],
        [0, 1.64, -0.19],
      );
    }
  }
  if (i === 0) {
    patch(
      skull,
      ink,
      [-0.14, 1.46, -0.069],
      [-0.116, 1.77, -0.068],
      [0.121, 1.77, -0.068],
      [0.137, 1.46, -0.069],
    );
  }
  if (i === 2)
    cut(
      chest,
      0,
      [
        [1.457, 0.102, 0.086],
        [1.529, 0.083, 0.081],
        [1.534, 0.072, 0.07],
      ],
      ink,
    );
  if (i === 1)
    cut(
      chest,
      0,
      [
        [1.459, 0.098, 0.091],
        [1.515, 0.081, 0.084],
        [1.526, 0.051, 0.055],
      ],
      ink,
    );

  cut(
    chest,
    0,
    [
      [0.78, 0.136, 0.104],
      [1.28, 0.136, 0.106],
      [1.445, 0.176, 0.111],
      [1.495, 0.058, 0.062],
    ],
    black,
  );
  if (i === 3)
    cut(
      chest,
      0,
      [
        [1.367, 0.167, 0.149],
        [1.479, 0.14, 0.137],
        [1.615, 0.108, 0.128],
        [1.618, 0.094, 0.105],
      ],
      black,
    );
  for (const s of [-1, 1]) {
    const k = s > 0 ? 'R' : 'L';
    if (i === 2)
      box(chest, s * 0.086, 1.254, 0.153, 0.042, 0.423, 0.023, ink, 0.146 * s);
    if (i === 3)
      cord(
        chest,
        trim,
        0.004,
        [s * 0.08, 1.52, 0.128],
        [s * 0.067, 1.34, 0.198],
        [s * 0.114, 1.22, 0.196],
        [s * 0.153, 1.057 + 0.047 * s, 0.188],
      );
    cut(
      k + 'Wrist',
      s * 0.207,
      [
        [0.817, 0.045, 0.049],
        [0.826, 0.046, 0.049],
        [0.855, 0.048, 0.046],
        [0.884, 0.043, 0.048],
      ],
      ink,
    );
    cut(
      k + 'Wrist',
      s * 0.207,
      [
        [0.821, 0.047, 0.05],
        [0.832, 0.048, 0.05],
      ],
      trim,
    );
  }
}
