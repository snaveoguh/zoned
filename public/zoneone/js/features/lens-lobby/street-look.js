import * as T from 'three';

// Tailored directly in the worker's rest pose. Mirrored seams, darts and
// pleats are baked into the same weighted draw as the rest of each coat.
export function streetLook(i, { attach, oval, box, cut }) {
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
  const smile = [0.003, 0.006, -0.002, -0.004][i];
  patch(
    skull,
    female ? 0xb33237 : 0x703830,
    [-0.024, 1.605, 0.101],
    [0.008, 1.61, 0.11],
    [0.025, 1.605 + smile, 0.101],
    [0.002, 1.596, 0.107],
  );
  cord(
    skull,
    ink,
    0.0018,
    [-0.023, 1.605, 0.103],
    [0, 1.605, 0.111],
    [0.023, 1.605 + smile, 0.103],
  );
  oval(skull, 0, 1.753, -0.016, 0.099, 0.077, 0.114, hair);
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
    oval(
      skull,
      x,
      1.68,
      0.097,
      0.022,
      0.009,
      0.007,
      0xebe2ca,
      s * (female ? 0.23 : 0.06),
    );
    oval(skull, x - 0.002, 1.68, 0.102, 0.007, 0.008, 0.004, ink);
    oval(skull, x - 0.004, 1.683, 0.106, 0.0016, 0.0016, 0.001, 0xffe7cf);
    patch(
      skull,
      ink,
      [s * 0.012, 1.682, 0.108],
      [s * 0.037, 1.688, 0.107],
      [s * 0.067, 1.696, 0.079],
      [s * 0.049, 1.684, 0.099],
    );
    patch(
      skull,
      ink,
      [0.013 * s, 1.699, 0.107],
      [0.016 * s, 1.708, 0.109],
      [s * 0.051, 1.716, 0.094],
      [s * 0.07, 1.705, 0.073],
      [s * 0.047, 1.708, 0.101],
    );
    if (female) {
      patch(
        skull,
        ink,
        [s * 0.053, 1.686, 0.092],
        [s * 0.067, 1.696, 0.083],
        [s * 0.071, 1.701, 0.08],
      );
      patch(
        skull,
        0x8a373b,
        [s * 0.029, 1.669, 0.106],
        [s * 0.052, 1.671, 0.092],
        [s * 0.046, 1.667, 0.097],
      );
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
      oval(skull, 0.047, 1.646, 0.1, 0.0025, 0.0024, 0.002, ink);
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
  const hem = i === 3 ? 0.55 : i === 1 ? 1.044 : 0.887;
  cut(
    chest,
    0,
    [
      [0.78, 0.17, 0.12],
      [1.28, 0.16, 0.127],
      [1.445, 0.176, 0.111],
      [1.495, 0.058, 0.062],
    ],
    black,
  );
  cut(
    chest,
    0,
    [
      [hem, 0.21, 0.164],
      [hem + 0.04, 0.22, 0.161],
      [1.16, 0.186, 0.135],
      [1.335, 0.219, 0.15],
      [1.444, 0.232, 0.14],
      [1.487, 0.115, 0.109],
      [1.505, 0.07, 0.074],
    ],
    cloth,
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
  if (i === 1)
    box(chest, 0, 1.279, 0.152, 0.014, 0.405, 0.013, i === 1 ? ink : trim);
  for (const s of [-1, 1]) {
    const k = s > 0 ? 'R' : 'L';
    if (i === 1)
      box(
        chest,
        s * 0.128,
        1.285,
        0.14,
        0.102,
        0.118,
        0.032,
        0xddcfb9,
        0.24 * s,
      );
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
    const w = i === 1 ? 0.108 : 0.088;
    if (i !== 2)
      cut(
        k + 'Shoulder',
        s * 0.216,
        [
          [1.091, w * 0.68, w * 0.69],
          [1.158, w, w],
          [1.328, w * 1.16, w * 1.22],
          [1.424, w * 1.12, w],
          [1.481, 0.044, 0.06],
          [1.49, 0.004, 0.005],
        ],
        cloth,
      );
    cut(
      k + 'Elbow',
      s * 0.207,
      [
        [0.837, 0.041, 0.048],
        [0.869, 0.049, 0.05],
        [0.904, w * 0.85, w],
        [1.03, w, w],
        [1.146, w * 0.89, w * 0.94],
        [1.18, 0.036, 0.04],
      ],
      cloth,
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
    if (i !== 2 && i !== 0)
      box(
        k + 'Shoulder',
        s * (i === 1 ? 0.336 : 0.316),
        1.295,
        0,
        0.035,
        0.114,
        0.105,
        trim,
        s * 0.12,
      );
  }
}
