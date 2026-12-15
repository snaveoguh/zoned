// Original short-wheelbase electric delivery coupe. Local +Z is the nose.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function coupe() {
  const parts = [];
  let wheel = 0;
  const rubber = 0x14161b,
    trim = 0x292932,
    alloy = 0xc8bdae,
    glass = 0x10212b;
  const lamp = [7, 8, 9],
    red = [7, 0.04, 0.015],
    yellow = [5, 0.86, 0.04];
  const white = 0xffffff;
  function add(g, c, finish = 0) {
    if (!g.index) throw Error('Indexed part required');
    g.deleteAttribute('uv');
    const count = g.attributes.position.count,
      col = new Float32Array(count * 3),
      surface = new Float32Array(count);
    const rgb = Array.isArray(c) ? c : new T.Color(c).toArray();
    for (let i = 0; i < count; i++) col.set(rgb, i * 3);
    surface.fill(Array.isArray(c) ? 4 : finish);
    g.setAttribute('tone', new T.BufferAttribute(col, 3));
    g.setAttribute('finish', new T.BufferAttribute(surface, 1));
    g.setAttribute(
      'axle',
      new T.BufferAttribute(new Float32Array(count).fill(wheel), 1),
    );
    parts.push(g);
  }
  function box(x, y, z, w, h, d, c, f, rx = 0, ry = 0, rz = 0) {
    add(
      new T.BoxGeometry(w, h, d)
        .rotateX(rx)
        .rotateY(ry)
        .rotateZ(rz)
        .translate(x, y, z),
      c,
      f,
    );
  }
  function line(a, b, r, c, f) {
    const dir = new T.Vector3().subVectors(b, a);
    add(
      new T.CylinderGeometry(r, r, dir.length(), 6)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            dir.normalize(),
          ),
        )
        .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2),
      c,
      f,
    );
  }
  function strip(rows, c, f) {
    const points = [],
      indices = [],
      n = rows[0].length;
    for (const row of rows)
      for (const p of row) {
        const i = points.length;
        if (i >= n && i % n)
          indices.push(i - n - 1, i - 1, i, i - n - 1, i, i - n);
        points.push(p);
      }
    const g = new T.BufferGeometry().setFromPoints(points);
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g, c, f);
  }
  const v = (x, y, z) => new T.Vector3(x, y, z);
  // Variable sections follow the shoulder and cut actual arches out of both wings.
  const shell = [
    [-1.88, 0.705, 0.675],
    [-1.845, 0.77, 0.74],
    [-1.76, 0.806, 0.797],
    [-1.56, 0.821, 0.829],
    [-0.78, 0.81, 0.841],
    [0.1, 0.781, 0.788],
    [0.8, 0.748, 0.771],
    [1.54, 0.693, 0.816],
    [1.75, 0.638, 0.786],
    [1.84, 0.585, 0.724],
    [1.88, 0.53, 0.665],
  ];
  const stations = shell.map((r) => r[0]);
  for (const z of [-1.17, 1.18])
    for (let i = 0; i <= 18; i++)
      stations.push(z + 0.361 * Math.cos((i * Math.PI) / 18));
  function section(z) {
    const i = Math.max(
        1,
        shell.findIndex((r) => r[0] >= z),
      ),
      [a, b, c] = shell[i - 1],
      [d, e, g] = shell[i];
    const t = (z - a) / (d - a);
    return [b + (e - b) * t, c + (g - c) * t];
  }
  strip(
    stations
      .sort((a, b) => a - b)
      .map((z) => {
        const [y, w] = section(z),
          delta = Math.min(Math.abs(z - 1.18), Math.abs(z + 1.17));
        const low =
          delta <= 0.36101
            ? 0.308 + Math.sqrt(Math.max(0, 0.361 ** 2 - delta ** 2))
            : 0.19;
        const half = (sign) => [
          v(sign * w * 0.73, y - 0.012, z),
          v(sign * w * 0.923, y - 0.022, z),
          v(sign * w * 0.986, y - 0.056, z),
          v(sign * w, Math.max(low + 0.003, y - 0.114), z),
          v(sign * (w - 0.006), low + (y - low) * 0.58, z),
          v(sign * (w - 0.043), low + (y - low) * 0.26, z),
          v(sign * (w - 0.032), low + (y - low) * 0.16, z),
          v(sign * (w - 0.025), low, z),
        ];
        return [...half(-1).reverse(), v(0, y, z), ...half(1)];
      }),
    white,
    1,
  );
  box(0, 0.28, 0, 1.22, 0.29, 3.56, rubber);
  // Curved glasshouse. Opaque pillars interrupt the glazing between doors.
  const canopy = [
    [-1.57, 0.822, 0.711],
    [-1.22, 0.961, 0.697],
    [-0.84, 1.15, 0.628],
    [-0.681, 1.182, 0.612],
    [-0.5, 1.201, 0.609],
    [-0.082, 1.185, 0.592],
    [0.056, 1.158, 0.597],
    [0.39, 0.995, 0.631],
    [0.949, 0.734, 0.706],
  ];
  const rows = canopy.map(([z, y, w]) => {
    const [base, width] = section(z);
    const half = (d) => [
      v(d * w * 0.89, y - 0.018, z),
      v(d * w, y - 0.054, z),
      v(d * (width - 0.073), base - 0.028, z),
    ];
    return [...half(-1).reverse(), v(0, y, z), ...half(1)];
  });
  strip(rows, glass, 2);
  strip(
    rows
      .slice(2, 7)
      .map((r) => r.slice(1, 6).map((p) => p.clone().add(v(0, 0.012, 0)))),
    white,
    1,
  );
  for (const d of [-1, 1]) {
    const edge = d < 0 ? 0 : 6;
    for (let i = 1; i < rows.length; i++) {
      for (const k of [edge, edge - d])
        line(
          rows[i - 1][k],
          rows[i][k],
          k === edge ? 0.013 : 0.023,
          k === edge ? alloy : white,
          k === edge ? 3 : 1,
        );
    }
    for (const i of [1, 4, 7])
      line(rows[i][edge], rows[i][edge - d], i === 4 ? 0.034 : 0.027, trim, 3);
    box(0.794 * d, 0.166, 0, 0.07, 0.13, 1.55, trim, 3);
    box(0.829 * d, 0.147, 0, 0.01, 0.009, 1.54, [1.55, 0.17, 0.017]);
    // Split rear aerofoil, extraction vanes and intake blades.
    box(0.741 * d, 0.892, -1.697, 0.026, 0.117, 0.245, trim, 3, -0.12);
    box(0.686 * d, 0.641, -1.812, 0.122, 0.031, 0.062, red);
    for (let j = 0; j < 5; j++) {
      box(
        d * (0.233 + 0.088 * j),
        0.149,
        -1.796,
        0.016,
        0.117,
        0.199,
        trim,
        3,
        0.18,
      );
      box(
        d * 0.61,
        0.843 + 0.026 * j,
        -1.423 + 0.071 * j,
        0.117,
        0.014,
        0.048,
        trim,
        3,
        -0.18,
      );
    }
    for (let j = 0; j < 4; j++) {
      box(
        d * 0.517,
        0.725 - 0.016 * j,
        1.39 + j * 0.087,
        0.214,
        0.022,
        0.046,
        trim,
        3,
        0.105,
        0.15 * d,
      );
    }
    box(d * 0.648, 0.172, 1.799, 0.293, 0.04, 0.238, trim, 3);
    box(d * 0.668, 0.18, 1.921, 0.239, 0.013, 0.012, white, 1);
    box(0.82 * d, 0.665, -0.39, 0.036, 0.032, 0.158, alloy, 3);
    box(0.802 * d, 0.423, -0.551, 0.021, 0.449, 0.012, rubber, 0, 0.18);
    box(0.778 * d, 0.418, 0.603, 0.014, 0.415, 0.013, rubber, 0, -0.176);
    box(0.788 * d, 0.832, 0.5, 0.159, 0.029, 0.048, trim, 3);
    add(
      new T.SphereGeometry(1, 12, 8)
        .scale(0.098, 0.049, 0.069)
        .translate(0.852 * d, 0.868, 0.501),
      trim,
      3,
    );
    box(0.865 * d, 0.86, 0.443, 0.131, 0.053, 0.012, alloy, 3);
    for (const z of [-1.17, 1.18]) {
      wheel = z;
      const axle = (x, r, w, color, f) =>
        add(
          new T.CylinderGeometry(r, r, w, 32)
            .rotateZ(Math.PI / 2)
            .translate(d * x, 0.318, z),
          color,
          f,
        );
      axle(0.715, 0.314, 0.19, rubber);
      axle(0.811, 0.228, 0.01, trim, 3);
      axle(0.82, 0.161, 0.008, 0x4c4749, 3);
      for (const [r, t, x, c, f] of [
        [0.288, 0.029, 0.785, rubber, 0],
        [0.219, 0.012, 0.818, alloy, 3],
        [0.246, 0.003, 0.811, trim, 0],
      ]) {
        add(
          new T.TorusGeometry(r, t, 6, 36)
            .rotateY(Math.PI / 2)
            .translate(x * d, 0.318, z),
          c,
          f,
        );
      }
      for (let j = 0; j < 10; j++) {
        const a = (Math.PI * j) / 5;
        box(
          0.83 * d,
          0.318 + 0.132 * Math.cos(a),
          z + 0.132 * Math.sin(a),
          0.018,
          0.167,
          0.025,
          alloy,
          3,
          a + 0.21,
        );
      }
      axle(0.839, 0.068, 0.017, trim, 3);
      axle(0.849, 0.034, 0.011, 0xe8a646, 3);
      wheel = 0;
      for (let i = 0; i < 18; i++) {
        const arch = (a) =>
          v(
            d * (section(z + 0.365 * Math.cos(a))[1] - 0.008),
            0.308 + 0.365 * Math.sin(a),
            z + 0.365 * Math.cos(a),
          );
        line(
          arch((i * Math.PI) / 18),
          arch(((i + 1) * Math.PI) / 18),
          0.019,
          trim,
          3,
        );
      }
    }
  }
  for (const d of [-1, 1]) {
    const front = d > 0;
    box(0, 0.36, 1.832 * d, 1.43, 0.355, 0.099, trim, 3);
    box(0, 0.179, 1.803 * d, 1.525, 0.067, 0.166, rubber);
    box(0, 0.348, 1.887 * d, 1.318, 0.196, 0.022, rubber);
    for (let i = -2; i <= 2; i++)
      box(0, 0.341 + 0.035 * i, 1.901 * d, 1.238, 0.009, 0.01, trim, 3);
    box(0, 0.37, 1.912 * d, 0.331, 0.101, 0.014, 0xcda551, 0);
    for (let i = -3; i <= 3; i++)
      box(
        0.037 * i,
        0.37,
        1.921 * d,
        0.014,
        0.042 + 0.021 * Math.cos(i * 5),
        0.004,
        rubber,
      );
    if (!front) {
      box(0, 0.58, -1.858, 1.399, 0.229, 0.059, trim, 3);
      box(0, 0.634, -1.894, 1.33, 0.017, 0.017, red);
      box(0, 0.88, -1.666, 1.52, 0.036, 0.188, trim, 3);
    }
    for (const k of [-1, 1]) {
      if (!front) box(0.467 * k, 0.821, -1.647, 0.023, 0.123, 0.102, rubber);
      for (let i = 0; i < 5; i++)
        box(
          (0.39 + i * 0.067) * k,
          front ? 0.488 : 0.565,
          d * 1.899,
          0.06,
          front ? 0.044 : 0.052,
          0.013,
          front ? lamp : red,
        );
      box(0.707 * k, 0.415, d * 1.888, 0.026, 0.083, 0.021, yellow);
      box(k * 0.715, 0.267, d * 1.812, 0.071, 0.155, 0.139, white, 1);
      box(
        0.751 * k,
        0.473,
        1.729 * d,
        0.034,
        0.031,
        0.151,
        front ? yellow : red,
      );
    }
  }
  return mergeGeometries(parts);
}
