import * as T from 'three';

// Fired clay bells, ash-splashed hide, slip brushes and a single rolled sleeve.
export function kiln({ attach, box, cut }) {
  const chest = 'Spine',
    belt = 'Pelvis';
  const hide = 0x39282a,
    edge = 0x925744,
    rust = 0xc54124,
    brass = 0xffb341,
    black = 0x211b21,
    clay = 0xffdda5,
    soot = 0x241822,
    skin = 0x995035;
  let seed = 4847;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function cord(b, c, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    attach(b, new T.TubeGeometry(path, 8, r, 5), c);
  }
  function bead(b, x, y, z, r, c) {
    attach(b, new T.SphereGeometry(r, 8, 6).translate(x, y, z), c);
  }
  function bell(b, x, y, z, r) {
    attach(
      b,
      new T.TorusGeometry(0.015, 0.003, 4, 12).translate(x, y + r + 0.009, z),
      brass,
    );
    bead(b, x, y, z, r, clay);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      bead(
        b,
        x + r * 0.58 * Math.cos(a),
        y + r * 0.58 * Math.sin(a),
        z + r * 0.79,
        0.126 * r,
        soot,
      );
    }
    bead(b, x, y, z + r, 0.16 * r, soot);
  }
  // Parametric leather pattern. Put the stitching, turned edges and spatters
  // on the same folded surface rather than floating in front of the bib.
  function panel(b, surface, c, n) {
    const pos = [],
      indices = [];
    for (let v = 0; v <= 8; v++) {
      for (let u = 0; u <= 16; u++) {
        const k = pos.length / 3;
        pos.push(...surface(u / 16, v / 8));
        if (u && v) indices.push(k - 18, k - 17, k, k - 18, k, k - 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    attach(b, g, c);
    for (const u of [0.022, 0.978])
      cord(
        b,
        edge,
        0.0019,
        ...[0, 0.25, 0.5, 0.75, 1].map((v) => surface(u, v)),
      );
    cord(
      b,
      edge,
      0.003,
      ...Array.from({ length: 9 }, (_, i) => surface(i / 8, 0)),
    );
    const dust = [],
      tri = [];
    for (let j = 0; j < n; j++) {
      const u = 0.04 + rnd() * 0.92,
        v = 0.02 + rnd() ** 2 * 0.94;
      const [x, y, z] = surface(u, v);
      const r = 0.001 + rnd() ** 5 * 0.009;
      const k = dust.length / 3;
      dust.push(
        x - r,
        y,
        z + 0.002,
        x + r * 0.74,
        y - r * 0.48,
        z + 0.002,
        x + r,
        y + r,
        z + 0.002,
        x,
        y + r * (0.8 + rnd() * 2),
        z + 0.002,
      );
      tri.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const paint = new T.BufferGeometry();
    paint.setAttribute('position', new T.Float32BufferAttribute(dust, 3));
    paint.setIndex(tri);
    paint.computeVertexNormals();
    attach(b, paint, 0xe8bc92);
  }
  panel(
    chest,
    (u, v) => {
      const t = 2 * u - 1;
      return [
        t * (0.163 - 0.044 * v),
        1.032 + 0.374 * v + 0.02 * t * t,
        0.175 - 0.046 * t * t + 0.009 * Math.sin(16 * v + 5 * t),
      ];
    },
    black,
    139,
  );
  panel(
    belt,
    (u, v) => {
      const t = 2 * u - 1;
      return [
        t * (0.19 - 0.035 * v),
        0.5 + 0.568 * v + 0.028 * t + 0.012 * Math.sin(t * 5),
        0.257 - 0.074 * v - 0.046 * t * t + 0.012 * Math.sin(14 * t + v * 3),
      ];
    },
    hide,
    218,
  );
  panel(
    belt,
    (u, v) => [
      -0.174 + 0.221 * u,
      0.766 + 0.202 * v + 0.028 * (1 - u),
      0.248 - 0.022 * v - 0.025 * (1 - u) ** 2 + 0.007 * Math.sin(11 * u),
    ],
    0x483536,
    65,
  );
  for (let i = 0; i < 4; i++) {
    const x = -0.131 + i * 0.038,
      tilt = 0.24 - i * 0.17,
      y = 1.002 + rnd() * 0.036;
    box(belt, x, y, 0.219, 0.014, 0.127, 0.013, edge, tilt);
    box(
      belt,
      x - tilt * 0.052,
      y + 0.051,
      0.22,
      0.017,
      0.029,
      0.016,
      brass,
      tilt,
    );
    box(
      belt,
      x - tilt * 0.08,
      y + 0.079,
      0.22,
      0.023,
      0.036,
      0.02,
      i % 2 ? clay : rust,
      tilt,
    );
  }
  cut(
    chest,
    0,
    [
      [1.009, 0.207, 0.184],
      [1.035, 0.217, 0.19],
      [1.05, 0.21, 0.188],
      [1.065, 0.213, 0.19],
      [1.095, 0.205, 0.183],
    ],
    hide,
  );
  for (const s of [-1, 1]) {
    const x = s * 0.21,
      b = s < 0 ? 'LElbow' : 'RElbow';
    cord(
      chest,
      edge,
      0.014,
      [s * 0.131, 1.321, 0.141],
      [s * 0.108, 1.463, 0.139],
      [s * 0.126, 1.493, 0],
      [s * 0.098, 1.388, -0.146],
      [s * 0.17, 1.073, -0.114],
    );
    attach(
      chest,
      new T.TorusGeometry(0.019, 0.004, 5, 16).translate(s * 0.11, 1.396, 0.16),
      brass,
    );
    bead(chest, s * 0.114, 1.359, 0.16, 0.007, brass);
    cord(
      chest,
      brass,
      0.003,
      [s * 0.065, 1.518, 0.06],
      [s * 0.054, 1.433, 0.163],
      [0, 1.376, 0.2],
    );
    cut(
      b,
      x,
      [
        [0.835, 0.055, 0.06],
        [0.86, 0.078, 0.08],
        [0.882, 0.052, 0.07],
        [0.93, 0.093, 0.103],
        [0.946, 0.083, 0.094],
        [1.07, 0.107, 0.111],
        [1.086, 0.111, 0.117],
        [1.093, 0.078, 0.09],
      ],
      hide,
    );
    for (const [y, w] of [
      [0.857, 0.079],
      [0.929, 0.096],
      [1.076, 0.112],
    ]) {
      cut(
        b,
        x,
        [
          [y, w, w + 0.009],
          [y + 0.007, w, w + 0.009],
        ],
        y > 1 ? edge : black,
      );
      bead(b, x, y, w + 0.009, 0.007, brass);
    }
    for (let i = 0; i < 12; i++) {
      const a = rnd() * 2 * Math.PI;
      bead(
        b,
        x + Math.sin(a) * 0.1,
        1.018 + rnd() * 0.067,
        0.109 * Math.cos(a),
        0.002 + rnd() * 0.004,
        clay,
      );
    }
  }
  bell(chest, 0, 1.326, 0.197, 0.043);
  for (const [x, y, r] of [
    [0.086, 0.787, 0.025],
    [0.149, 0.794, 0.031],
    [0.116, 0.716, 0.048],
  ]) {
    cord(
      belt,
      edge,
      0.004,
      [0.07, 1.054, 0.197],
      [x + 0.008, 0.941, 0.249],
      [x, y, 0.27],
    );
    bell(belt, x, y, 0.27, r);
  }
  cut(
    belt,
    0.116,
    [
      [0.553, 0.033, 0.033, 0.272],
      [0.56, 0.032, 0.032, 0.272],
      [0.62, 0.018, 0.018, 0.272],
      [0.634, 0.011, 0.011, 0.272],
    ],
    clay,
  );
  attach(
    belt,
    new T.TorusGeometry(0.017, 0.004, 4, 12).translate(0.116, 0.653, 0.267),
    brass,
  );
  cut(
    'LShoulder',
    -0.213,
    [
      [1.09, 0.061, 0.059],
      [1.22, 0.069, 0.077],
      [1.335, 0.083, 0.078],
      [1.398, 0.093, 0.095],
      [1.447, 0.083, 0.082],
      [1.48, 0.046, 0.05],
      [1.482, 0.002, 0.002],
    ],
    skin,
  );
  cut(
    'RShoulder',
    0.222,
    [
      [1.09, 0.065, 0.067],
      [1.168, 0.086, 0.077],
      [1.21, 0.13, 0.134],
      [1.24, 0.123, 0.118],
      [1.26, 0.099, 0.102],
      [1.326, 0.135, 0.131],
      [1.35, 0.114, 0.115],
      [1.404, 0.122, 0.107],
      [1.452, 0.095, 0.092],
      [1.492, 0.044, 0.046],
      [1.493, 0.005, 0.004],
    ],
    rust,
  );
  cord(
    'RShoulder',
    0x82271a,
    0.009,
    [0.137, 1.348, 0.079],
    [0.239, 1.34, 0.124],
    [0.35, 1.302, 0.041],
  );
  box('RShoulder', 0.233, 1.394, 0.111, 0.075, 0.028, 0.011, black, 0.13);
  box('RShoulder', 0.235, 1.395, 0.119, 0.045, 0.009, 0.005, clay, 0.13);
}
