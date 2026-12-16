import * as T from 'three';

// Reefed sailcloth. Cut a series of folded fans from the shoulder down;
// each return is turned up to expose the golden lining.
export function sail({ attach, box, cut }) {
  const spine = 'Spine',
    blue = 0x323259,
    midnight = 0x1d1d39,
    iris = 0x4b486d,
    saffron = 0xf59e1b,
    gold = 0xffbc38,
    shine = 0xffe49d,
    bronze = 0x945723,
    rope = 0xe1b475,
    cream = 0xf0d6af;
  function panel(joint, col, points) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(points.flat(), 3),
    );
    const ix = [];
    for (let i = 2; i < points.length; i += 2)
      ix.push(i - 2, i - 1, i, i, i - 1, i + 1);
    geo.setIndex(ix);
    geo.computeVertexNormals();
    attach(joint, geo, col);
  }
  function line(joint, col, r, pts, n = pts.length * 2) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    attach(joint, new T.TubeGeometry(path, n, r, 5, false), col);
  }
  cut(
    spine,
    0,
    [
      [0.927, 0.223, 0.176],
      [1.085, 0.211, 0.169],
      [1.276, 0.226, 0.168],
      [1.372, 0.222, 0.162],
    ],
    0xc79e75,
  );
  cut(
    spine,
    0,
    [
      [0.894, 0.225, 0.167],
      [0.945, 0.232, 0.187],
      [0.984, 0.228, 0.193],
      [1.024, 0.221, 0.184],
    ],
    midnight,
  );
  box(spine, -0.054, 0.964, 0.195, 0.064, 0.074, 0.014, gold, 0.086);
  box(spine, -0.054, 0.964, 0.204, 0.045, 0.051, 0.008, midnight, 0.086);
  // Transverse folds of the wrapped cotton underlayer.
  for (let i = 0; i < 7; i++) {
    const y = 1.002 + i * 0.047;
    const width = 0.216 + 0.009 * Math.cos(i * 1.07);
    const points = [];
    for (let j = -8; j <= 8; j++) {
      const a = j * 0.138,
        rise = y + 0.019 * Math.sin(a * 2.7 + i * 1.47);
      const z = 0.183 + 0.011 * Math.sin(i * 1.32 + a);
      points.push(
        [width * Math.sin(a), rise, z * Math.cos(a) + 0.03],
        [width * Math.sin(a), rise + 0.103, (z - 0.011) * Math.cos(a) + 0.027],
      );
    }
    panel(spine, [cream, 0xb68b63, 0xe3bc85][i % 3], points);
  }
  for (const s of [-1, 1]) {
    const arm = s < 0 ? 'L' : 'R';
    const joint = arm + 'Shoulder';
    const fan = (u, v) => {
      const t = u * Math.PI;
      const pleat = 0.011 * Math.cos(u * 16 * Math.PI);
      const width = 0.151 + 0.093 * v + pleat;
      const long = s < 0 ? 0.58 : 0.387;
      return [
        s *
          (0.092 +
            0.065 * v +
            width * Math.sin(t) -
            0.08 * (1 - v) * Math.cos(t)),
        1.517 -
          0.065 * Math.sin(t) -
          v * (long + 0.104 * Math.sin(t) + 0.074 * u),
        (0.141 + 0.067 * v + pleat * 1.48) * Math.cos(t) +
          0.017 -
          0.054 * v * u,
      ];
    };
    for (let k = 0; k < 16; k++) {
      const a = k / 16,
        b = (k + 1) / 16;
      for (let layer = 0; layer < 2; layer++) {
        const p = [];
        for (let j = 0; j < 5; j++) {
          const t = j / 4;
          const lift = layer * 0.015;
          for (const u of [a, b]) {
            const point = fan(
              u,
              t * (0.998 - 0.24 * layer - 0.133 * Math.cos(u * 4.5)),
            );
            point[0] += s * lift * Math.sin(u * Math.PI);
            point[2] += lift * Math.cos(u * Math.PI);
            p.push(point);
          }
        }
        panel(
          joint,
          layer ? (k % 2 ? blue : midnight) : k % 2 ? saffron : gold,
          p,
        );
        if (layer) {
          line(joint, k % 2 ? bronze : rope, 0.00175, [p[8], p[9]], 1);
          if (k % 4 === 0)
            line(joint, iris, 0.0021, [p[0], p[2], p[4], p[6], p[8]]);
        }
      }
    }
    // Fold a broad front flap from each side of the belt. The right lap
    // crosses the centre, then opens into the trouser silhouette.
    for (let k = 0; k < 6; k++) {
      const points = [];
      for (let j = 0; j <= 5; j++) {
        const t = j / 5;
        for (let i = k; i <= k + 1; i++) {
          const u = i / 6;
          const angle = 0.08 + u * 1.42;
          points.push([
            s * (0.015 + 0.091 * t * t + (0.198 + 0.033 * t) * Math.sin(angle)),
            0.979 -
              t * ((s > 0 ? 0.321 : 0.211) + 0.085 * u) +
              0.011 * Math.sin(u * 6 + t * 2),
            (0.197 + 0.017 * Math.sin(i * 2.51)) * Math.cos(angle) +
              0.018 +
              0.038 * t,
          ]);
        }
      }
      panel(spine, k % 2 ? blue : midnight, points);
      line(spine, bronze, 0.0025, points.slice(-2), 1);
    }
    // Tiered rear train, opening to the centre in front of the hip.
    for (let tier = 0; tier < 3; tier++) {
      const top = 1.123 - tier * 0.207;
      for (let k = 0; k < 12; k++) {
        const sailPoint = (i, t) => {
          const u = i / 12;
          const a = u * 2.67 + 0.05 * t;
          const ripple = (i % 2 ? 0.016 : -0.007) * (t + 0.48);
          const width = 0.225 + tier * 0.034 + t * 0.079 + ripple;
          return [
            s * width * Math.sin(a),
            top - t * (0.295 + 0.14 * Math.sin(a) + 0.048 * s) - 0.081 * u,
            -0.061 -
              (0.179 + 0.078 * t + 0.046 * tier + ripple) * Math.cos(a) -
              0.053 * tier * t,
          ];
        };
        const face = [];
        for (const t of [0, 0.39, 0.79, 1])
          face.push(sailPoint(k, t), sailPoint(k + 1, t));
        panel(spine, k % 2 ? midnight : blue, face);
        line(spine, k % 2 ? rope : bronze, 0.0021, [face[6], face[7]], 1);
        const inner = face
          .slice(4)
          .map(([x, y, z], i) => [
            x * 0.962,
            y - (i > 1 ? 0.064 : 0),
            z * 0.96,
          ]);
        panel(spine, k % 2 ? saffron : gold, inner);
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 0.836 + 0.018 * j;
      cut(
        arm + 'Wrist',
        s * 0.207,
        [
          [y, 0.053, 0.054],
          [y + 0.003, 0.057, 0.057],
          [y + 0.015, 0.056, 0.057],
          [y + 0.017, 0.053, 0.055],
        ],
        j === 1 ? bronze : gold,
      );
    }
  }
  // Overlapping shoulder yoke behind the hood.
  cut(
    spine,
    0,
    [
      [1.316, 0.201, 0.127, -0.044],
      [1.416, 0.254, 0.144, -0.031],
      [1.488, 0.184, 0.156, -0.018],
      [1.496, 0.134, 0.117],
    ],
    midnight,
  );
  // A bias-cut stole passes under the keeper at the left collarbone.
  for (let k = 0; k < 4; k++) {
    const points = [];
    for (let j = 0; j <= 10; j++) {
      const f = j / 10,
        x = -0.173 + 0.399 * f;
      const y = 1.565 - 0.122 * f - 0.12 * f * f - 0.036 * k;
      const z = 0.141 + 0.052 * Math.sin(f * 2.9) + 0.014 * k;
      points.push([x, y, z], [x - 0.008, y - 0.077, z + 0.011]);
    }
    panel(spine, [midnight, iris, blue, midnight][k], points);
    line(
      spine,
      k === 3 ? rope : iris,
      0.0023,
      points.filter((_, j) => j % 2),
    );
  }
  // Braided mooring line, brass eye and two loose tassels.
  function braid(points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const n = Math.ceil(path.getLength() * 72),
      frames = path.computeFrenetFrames(n, false);
    for (let k = 0; k < 2; k++) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const a = k * Math.PI + i * 1.82;
        const p = path
          .getPointAt(i / n)
          .addScaledVector(frames.normals[i], 0.0051 * Math.sin(a))
          .addScaledVector(frames.binormals[i], 0.0051 * Math.cos(a));
        pts.push(p.toArray());
      }
      line('LShoulder', k ? rope : 0xb88754, 0.0075, pts, n);
    }
  }
  // Folded storm flap over the main rear seam.
  for (let k = 0; k < 10; k++) {
    const strip = [];
    for (let j = 0; j <= 4; j++) {
      for (let i = k; i < k + 2; i++) {
        const a = (i - 5) * 0.27,
          t = j / 4;
        strip.push([
          (0.203 + t * 0.085) * Math.sin(a),
          1.466 - 0.048 * Math.abs(a) - t * (0.364 + 0.152 * Math.cos(a)),
          -0.052 -
            (0.142 + t * 0.047 + 0.014 * Math.sin(i * 2.8)) * Math.cos(a),
        ]);
      }
    }
    panel(spine, k % 2 ? midnight : blue, strip);
    line(spine, bronze, 0.003, strip.slice(-2), 1);
  }
  const eye = [-0.144, 1.45, 0.209];
  attach(
    'LShoulder',
    new T.TorusGeometry(0.047, 0.009, 6, 24).translate(...eye),
    gold,
  );
  braid([
    eye,
    [-0.246, 1.486, 0.146],
    [-0.337, 1.403, 0.124],
    [-0.302, 1.351, 0.157],
    [-0.226, 1.409, 0.188],
    eye,
  ]);
  braid([
    eye,
    [-0.285, 1.38, 0.185],
    [-0.34, 1.16, 0.156],
    [-0.31, 1.127, 0.184],
    [-0.197, 1.302, 0.219],
    eye,
  ]);
  for (const [x, y, z] of [
    [-0.37, 1.016, 0.164],
    [-0.202, 0.959, 0.22],
  ]) {
    braid([eye, [x * 0.76, 1.35, 0.223], [x * 0.95, 1.123, 0.201], [x, y, z]]);
    for (let k = 0; k < 7; k++)
      line('LShoulder', k % 2 ? rope : shine, 0.0044, [
        [x, y, z],
        [x + 0.005 * (k - 3), y - 0.046, z + 0.008 * Math.sin(k)],
        [
          x + 0.009 * (k - 3),
          y - 0.096 + 0.006 * Math.cos(k),
          z + 0.016 * Math.sin(k),
        ],
      ]);
    cut(
      'LShoulder',
      x,
      [
        [y - 0.012, 0.016, 0.016, z],
        [y + 0.008, 0.014, 0.014, z],
      ],
      gold,
    );
  }
  box(spine, -0.029, 1.377, 0.239, 0.077, 0.059, 0.013, gold, -0.48);
  box(spine, -0.029, 1.377, 0.247, 0.053, 0.039, 0.006, bronze, -0.48);
  box(spine, -0.029, 1.377, 0.251, 0.04, 0.027, 0.005, shine, -0.48);
}
