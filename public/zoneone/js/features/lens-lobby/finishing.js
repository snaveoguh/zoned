import * as T from 'three';
import { sail } from './sail.js';
import { kiln } from './kiln.js';
export function finishing(i, tools) {
  const { attach, box, cut } = tools;
  if (i === 0) sail(tools);
  if (i === 2) kiln(tools);
  const base = [0xe1bf98, 0x3c3440, 0xb04428, 0x302d37][i],
    ink = 0x241e2b,
    accent = [0xfbbd32, 0xf86b20, 0xe7c7a6, 0xd4fd30][i];
  function line(b, c, r, ...pts) {
    attach(
      b,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        8,
        r,
        5,
        false,
      ),
      c,
    );
  }
  // Pattern sections follow gravity. Peaks pinch where fabric catches a joint.
  // Each descending ridge has a separate dark return and a wider lit face.
  const chest = 'Spine',
    dye = [0x353453, 0xead8b8, 0x342932, 0x292636][i];
  function panel(b, c, ...p) {
    if (p.length === 3) return tools.triangle(b, c, ...p);
    const g = new T.BufferGeometry(),
      ix = [];
    g.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3));
    for (let j = 2; j < p.length; j++) ix.push(0, j - 1, j);
    g.setIndex(ix);
    g.computeVertexNormals();
    attach(b, g, c);
  }
  function drape(b, c, s, pattern) {
    let above;
    const paint = new T.Color(c);
    for (const [
      j,
      [y, w, d, ox, lean = 0, twist = 0, oz = 0],
    ] of pattern.entries()) {
      const ring = [];
      for (let a = 0; a < 20; a++) {
        const t = (a * Math.PI) / 10 + twist;
        const ridge = [1, 0.87, 0.99, 1, 0.91, 1.06, 0.98, 0.85, 1, 0.94][
          a % 10
        ];
        const dx = Math.sin(t),
          dz = Math.cos(t);
        ring.push([
          s * (ox + w * dx * ridge),
          y +
            lean * (dx * 0.73 + dz * 0.4) +
            0.008 * Math.sin(a * 2.4 + j * 1.1),
          oz + d * dz * ridge,
        ]);
      }
      if (above)
        for (let a = 0; a < 20; a++) {
          const f = (a + 1) % 20;
          const v = [1, 0.76, 0.98, 1.04, 0.91, 0.96, 0.95, 0.79, 1.09, 0.94][
            a % 10
          ];
          const color = paint.clone().multiplyScalar(v);
          panel(b, color, above[a], above[f], ring[f]);
          panel(
            b,
            color.clone().multiplyScalar(j % 2 ? 0.82 : 1.06),
            above[a],
            ring[f],
            ring[a],
          );
        }
      above = ring;
    }
  }
  drape(chest, dye, 1, [
    [1.503, 0.071, 0.076, 0],
    [1.446, 0.217, 0.136, 0, 0.012],
    [1.325, 0.193, 0.15, 0, 0, 0.12],
    [1.135, 0.148, 0.128, 0, -0.018, -0.12],
    [1.086, i === 1 ? 0.212 : 0.161, 0.148, 0, 0.018, 0.26],
    [i === 1 ? 1.016 : 0.872, 0.158, 0.127, 0, 0.013],
  ]);
  if (i === 1) {
    cut(
      chest,
      0,
      [
        [1.009, 0.162, 0.133],
        [1.053, 0.17, 0.141],
      ],
      ink,
    );
    box(chest, 0.071, 1.244, 0.159, 0.088, 0.123, 0.01, ink, -0.16);
    box(chest, 0.072, 1.254, 0.167, 0.072, 0.079, 0.008, 0xc5a882, -0.16);
    for (let j = 0; j < 3; j++)
      box(
        chest,
        0.073,
        1.23 + 0.012 * j,
        0.172,
        0.049,
        0.005,
        0.006,
        ink,
        -0.16,
      );
    line(
      chest,
      ink,
      0.009,
      [-0.08, 1.48, 0.097],
      [-0.01, 1.34, 0.176],
      [0.071, 1.286, 0.175],
      [0.11, 1.46, 0.096],
    );
  }
  for (const s of [-1, 1]) {
    const k = s > 0 ? 'R' : 'L';
    if (i !== 2)
      drape(k + 'Shoulder', dye, s, [
        [1.472, 0.022, 0.037, 0.18],
        [1.429, 0.09, 0.094, 0.209, 0.018],
        [1.22, 0.072, 0.093, 0.21, -0.026, 0.18],
        [1.163, 0.091, 0.096, 0.207, 0.032, -0.13],
        [1.105, 0.056, 0.065, 0.207],
      ]);
    if (i !== 2)
      drape(k + 'Elbow', dye, s, [
        [1.185, 0.061, 0.064, 0.207],
        [1.081, 0.071, 0.068, 0.218, -0.026, 0.19],
        [0.974, 0.087, 0.086, 0.216, 0.021, 0.01],
        [0.923, 0.081, 0.082, 0.221, -0.031, -0.31],
        [0.889, 0.066, 0.079, 0.208, 0.014, 0.16],
        [0.853, 0.039, 0.04, 0.207],
      ]);
    if (i === 1 || i === 3) {
      const gold = 0xe2aa53;
      panel(
        chest,
        ink,
        [s * 0.003, 1.03, 0.158],
        [s * 0.008, 1.44, 0.164],
        [s * 0.09, 1.499, 0.103],
        [s * 0.03, 1.21, 0.145],
      );
      panel(
        chest,
        i === 3 ? 0x3c3442 : accent,
        [s * 0.014, 1.31, 0.168],
        [s * 0.09, 1.549, 0.075],
        [s * (i === 3 ? 0.278 : 0.164), 1.472, 0.103],
        [s * 0.103, 1.437, 0.163],
      );
      if (i === 1) {
        panel(
          chest,
          accent,
          [s * 0.137, 1.446, 0.124],
          [s * 0.173, 1.438, 0.105],
          [s * 0.105, 1.03, 0.144],
          [s * 0.074, 1.029, 0.148],
        );
        box(
          chest,
          s * 0.118,
          1.284,
          0.161,
          0.058,
          0.046,
          0.014,
          ink,
          -s * 0.13,
        );
        box(
          chest,
          s * 0.118,
          1.284,
          0.173,
          0.037,
          0.025,
          0.009,
          gold,
          -s * 0.13,
        );
        line(
          chest,
          accent,
          0.009,
          [s * 0.171, 1.432, 0.08],
          [s * 0.193, 1.178, 0.1],
          [s * 0.138, 1.092, 0.113],
          [s * 0.149, 0.926, 0.14],
        );
        panel(
          'Pelvis',
          accent,
          [s * 0.108, 0.993, 0.128],
          [s * 0.15, 0.987, 0.109],
          [s * 0.203, 0.648, 0.169],
          [s * 0.172, 0.667, 0.174],
        );
      } else {
        for (let a = 0; a < 6; a++) {
          const y = 1.451 - 0.066 * a;
          box(chest, s * 0.052, y, 0.167, 0.015, 0.016, 0.008, gold);
          line(
            chest,
            accent,
            0.0036,
            [s * 0.059, y, 0.168],
            [s * 0.014, y - 0.023, 0.174],
            [-s * 0.054, y - 0.061, 0.167],
          );
        }
        for (let j = 0; j < 9; j++) {
          const arc = (t) => [s * Math.sin(t), Math.cos(t)];
          const flap = (n, h, r) => {
            const [a, b] = arc(0.46 + n * 0.322);
            return [a * r, h, b * r * 0.72];
          };
          const length = 0.25 + 0.055 * Math.sin(j * 1.42 + s);
          panel(
            k + 'Hip',
            j % 2 ? 0x272433 : 0x1e1d29,
            flap(j, 0.985, 0.181),
            flap(j + 1, 0.985, 0.181),
            flap(j + 1, length, 0.359),
            flap(j, length - 0.055, 0.347),
          );
          if (j === 1 || j === 6)
            line(
              k + 'Hip',
              accent,
              0.003,
              flap(j, 0.945, 0.188),
              flap(j, 0.656, 0.277),
              flap(j, length - 0.041, 0.365),
            );
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    const k = s > 0 ? 'R' : 'L',
      x = 0.104 * s,
      thigh = k + 'Hip',
      shin = k + 'Knee',
      shoe = k + 'Ankle';
    drape(thigh, base, s, [
      [0.979, 0.068, 0.092, 0.084],
      [0.824, 0.102, 0.12, 0.096, 0.014],
      [0.602, 0.103, 0.114, 0.111, -0.038, 0.22],
      [0.501, 0.109, 0.107, 0.113, 0.034, 0.1],
      [0.429, 0.087, 0.093, 0.107, -0.022, -0.11],
    ]);
    drape(shin, base, s, [
      [0.531, 0.083, 0.095, 0.107],
      [0.458, 0.096, 0.101, 0.109, -0.022, 0.13],
      [0.344, 0.114, 0.107, 0.116, 0.022, 0.32],
      [0.231, 0.126, 0.124, 0.118, -0.036, 0.16],
      [0.203, 0.109, 0.118, 0.104, 0.024, -0.29],
      [0.159, 0.137, 0.134, 0.114, -0.017, 0.17],
      [0.102, 0.096, 0.105, 0.101],
    ]);
    box(thigh, s * 0.183, 0.671, 0.081, 0.093, 0.168, 0.146, base, 0.103 * s);
    box(thigh, s * 0.183, 0.736, 0.089, 0.102, 0.044, 0.155, ink, 0.103 * s);
    box(thigh, s * 0.183, 0.707, 0.168, 0.024, 0.093, 0.008, accent);
    cut(
      shoe,
      x,
      [
        [0.005, 0.095, 0.18, 0.061],
        [0.034, 0.099, 0.183, 0.058],
        [0.05, 0.094, 0.18, 0.057],
        [0.082, 0.089, 0.163, 0.048],
        [0.126, 0.081, 0.114, 0.01],
        [0.177, 0.073, 0.081],
      ],
      ink,
    );
    cut(
      shoe,
      x,
      [
        [0.025, 0.1, 0.184, 0.058],
        [0.049, 0.098, 0.185, 0.058],
        [0.06, 0.093, 0.178, 0.058],
      ],
      0xdec9af,
    );
    for (let n = 0; n < 3; n++)
      box(
        shoe,
        x,
        0.104 + n * 0.011,
        0.155 - n * 0.018,
        0.112,
        0.012,
        0.02,
        n === 1 ? accent : 0xf7e3c6,
        s * 0.08,
      );
    line(
      shoe,
      accent,
      0.008,
      [x + s * 0.09, 0.064, -0.025],
      [x + s * 0.084, 0.091, 0.099],
      [x + s * 0.053, 0.06, 0.184],
    );
  }
}
