// Each section is [centre X, centre Z, width, depth, height] in fractions of
// the plot, measured from a common podium. Draw the silhouettes in plan; every
// wing has its own foundation, so the pieces meet even on the shortest lots.
import { noise } from '../wilds/plan.js';

const plans = [
  [
    'Dry dock',
    [
      [0, 0.17, 0.82, 0.61, 0.75],
      [-0.38, 0, 0.22, 0.99, 1],
      [0.38, 0, 0.22, 0.99, 0.94],
    ],
  ],
  [
    'Tide gauge',
    [
      [0, 0, 0.76, 0.87, 0.74],
      [-0.27, -0.27, 0.38, 0.39, 1],
      [0.27, 0.22, 0.46, 0.53, 0.84],
    ],
  ],
  [
    'Sail loft',
    [
      [0, 0.3, 0.94, 0.4, 0.56],
      [0, 0, 0.87, 0.31, 0.8],
      [0, -0.3, 0.77, 0.3, 1],
    ],
  ],
  [
    'Clockworks',
    [
      [0, 0, 0.48, 0.53, 1],
      [0, 0, 0.95, 0.36, 0.69],
      [0, 0, 0.32, 0.98, 0.57],
    ],
  ],
  [
    'Tidal locks',
    [
      [0.23, -0.22, 0.5, 0.5, 1],
      [-0.22, 0.21, 0.54, 0.56, 0.86],
      [0, 0, 0.71, 0.7, 0.49],
    ],
  ],
  [
    'Salt hotel',
    [
      [0, 0, 0.97, 0.86, 0.64],
      [0, 0, 0.84, 0.7, 0.83],
      [0, 0, 0.58, 0.54, 1],
    ],
  ],
  [
    'Pearl court',
    [
      [-0.31, 0, 0.36, 0.95, 0.54],
      [0.12, 0.23, 0.69, 0.51, 1],
      [0.31, -0.12, 0.34, 0.47, 0.77],
    ],
  ],
  [
    'Salt kiln',
    [
      [0, 0, 0.9, 0.96, 0.4],
      [-0.19, 0.09, 0.48, 0.55, 0.72],
      [-0.23, 0.16, 0.27, 0.3, 1],
      [0.28, 0, 0.25, 0.9, 0.55],
    ],
  ],
  [
    'Shell villa',
    [
      [0, 0, 0.86, 0.8, 0.81],
      [-0.28, -0.27, 0.43, 0.43, 1],
      [0.33, -0.2, 0.27, 0.54, 0.96],
    ],
  ],
  [
    'Pink stair',
    Array.from({ length: 5 }, (_, i) => [
      0.192 * i - 0.384,
      0,
      0.192,
      0.87,
      0.36 + 0.16 * i,
    ]),
  ],
  [
    'Rain house',
    [
      [0, 0.28, 0.95, 0.4, 0.97],
      [0, -0.2, 0.84, 0.55, 0.45],
      [0, 0.29, 0.39, 0.41, 1],
    ],
  ],
  [
    'Fern bank',
    [
      [-0.27, -0.27, 0.42, 0.43, 0.54],
      [0.23, 0.23, 0.47, 0.47, 0.58],
      [0, 0, 0.6, 0.62, 1],
    ],
  ],
  [
    'Vine atelier',
    [
      [0.24, 0, 0.44, 0.96, 0.75],
      [-0.22, 0, 0.5, 0.48, 1],
      [-0.35, 0.29, 0.27, 0.32, 0.61],
    ],
  ],
  [
    'Fig arcade',
    [
      [0, 0.1, 0.66, 0.72, 1],
      [-0.35, 0.03, 0.22, 0.9, 0.8],
      [0.35, -0.03, 0.22, 0.9, 0.63],
    ],
  ],
  [
    'Orchid bath',
    [
      [0, 0, 0.94, 0.95, 0.37],
      [0, 0, 0.65, 0.79, 0.63],
      [0, 0, 0.43, 0.66, 0.81],
      [0, 0, 0.32, 0.41, 1],
    ],
  ],
  [
    'Bell foundry',
    [
      [0, 0, 0.91, 0.97, 0.43],
      [0, -0.26, 0.69, 0.41, 0.62],
      [0.32, 0.25, 0.28, 0.29, 1],
      [-0.32, 0.25, 0.28, 0.29, 1],
    ],
  ],
  [
    'Brick condenser',
    [
      [0, 0, 0.73, 0.79, 0.52],
      [0.21, 0.14, 0.39, 0.66, 1],
      [-0.21, -0.15, 0.37, 0.63, 0.76],
    ],
  ],
  [
    'Saw mill',
    Array.from({ length: 4 }, (_, i) => [
      0,
      0.24 * i - 0.36,
      0.96 - 0.08 * i,
      0.24,
      i % 2 ? 0.73 : 1,
    ]),
  ],
  [
    'Boiler hall',
    [
      [0, 0, 0.56, 0.97, 0.91],
      [-0.36, 0, 0.2, 0.85, 0.56],
      [0.36, 0, 0.2, 0.85, 0.56],
      [0, 0.31, 0.4, 0.31, 1],
    ],
  ],
  [
    'Night press',
    [
      [0, 0, 0.96, 0.93, 0.29],
      [0.14, 0, 0.67, 0.72, 0.72],
      [0.28, 0.16, 0.37, 0.56, 1],
    ],
  ],
  [
    'Mirage gate',
    [
      [-0.31, 0, 0.33, 0.76, 1],
      [0.31, 0, 0.33, 0.76, 0.93],
      [0, 0, 0.31, 0.53, 0.42],
    ],
  ],
  [
    'Echo stacks',
    Array.from({ length: 4 }, (_, i) => [
      ((i % 2) - 0.5) * 0.47,
      (Math.floor(i / 2) - 0.5) * 0.46,
      0.43,
      0.42,
      [1, 0.61, 0.81, 0.51][i],
    ]),
  ],
  [
    'Signal split',
    [
      [-0.2, -0.07, 0.48, 0.8, 0.89],
      [0.19, 0.11, 0.39, 0.76, 1],
      [0.4, 0.21, 0.15, 0.46, 0.59],
    ],
  ],
  [
    'Archive',
    [
      [0, 0, 0.9, 0.52, 0.63],
      [0, 0, 0.73, 0.79, 0.77],
      [0, 0, 0.42, 0.95, 1],
    ],
  ],
  [
    'Radio gorge',
    [
      [0, 0.19, 0.78, 0.6, 0.46],
      [-0.26, -0.2, 0.39, 0.52, 0.83],
      [0.26, -0.2, 0.39, 0.52, 1],
    ],
  ],
];
const traders = ['weavers', 'tea', 'print', 'rail', 'garden'];
const roofs = ['observatory', 'water', 'orchard', 'antenna'];
export const buildings = plans.flatMap(([name, parts], index) =>
  traders.flatMap((trade, shop) =>
    roofs.map((roof, cap) => ({
      id: index * 20 + shop * 4 + cap,
      name,
      parts,
      index,
      trade,
      shop,
      roof,
      cap,
    })),
  ),
);
export function buildingAt(x, z, i, kind) {
  // Retain local architectural families, occasionally borrow from a neighbour.
  const district =
    noise(x, z, 90 + i) < 0.18 ? Math.floor(noise(x, z, 80 + i) * 5) : kind;
  return buildings[district * 100 + Math.floor(noise(x, z, 104 + i) * 100)];
}
const coal = [0.022, 0.029, 0.037],
  brass = [0.44, 0.212, 0.065],
  silver = [0.38, 0.42, 0.43],
  terracotta = [0.37, 0.091, 0.044],
  light = [3, 1.52, 0.46],
  leaf = [0.04, 0.22, 0.105],
  bone = [0.62, 0.51, 0.35];
const stone = [
  [0.085, 0.159, 0.192],
  [0.53, 0.275, 0.2],
  [0.155, 0.241, 0.165],
  [0.21, 0.102, 0.068],
  [0.101, 0.092, 0.171],
];
const tau = Math.PI * 2;
export function buildPlot(spec, plot, tone, near, add) {
  const { x, z, w, d, h } = plot,
    { parts, index, shop, cap } = spec;
  const c = stone[Math.floor(index / 5)].map(
    (v, i) => v * (0.8 + cap * 0.11) + tone[i] * 0.053,
  );
  const hot = tone.map((v) => v * 2.85);
  const fascia = [bone, terracotta, coal, brass, leaf][shop];
  const box = (a, y, b, W, H, D, col, ry = 0, style = 0, rx = 0, rz = 0) =>
    add('box', x + a, y, z + b, W, H, D, col, rx, ry, rz, style);
  const tx = Math.min(3.92, h * 0.68);
  box(0, tx / 2, 0, w, tx, d, coal, 0, 1);
  box(0, tx - 0.18, 0, w + 0.39, 0.3, d + 0.39, fascia);
  box(0, tx - 0.35, 0, w + 0.41, 0.037, d + 0.41, light);
  for (const [a, b, u, v, r] of parts) {
    const dy = r * (h - tx),
      top = tx + dy;
    box(a * w, tx + dy / 2, b * d, w * u, dy, d * v, c, 0, (index % 5) + 2);
    box(a * w, top, b * d, w * u + 0.15, 0.21, d * v + 0.15, coal);
    if (r > 0.78) {
      box(
        a * w,
        top - 0.17,
        b * d,
        w * u + 0.06,
        0.064,
        d * v + 0.06,
        cap === 2 ? brass : hot,
      );
      for (const s of [-1, 1]) {
        box(
          (a + s * u * 0.48) * w,
          tx + dy * 0.5,
          b * d,
          0.15,
          dy,
          d * v + 0.24,
          index % 3 === 1 ? bone : coal,
        );
      }
    }
    if (near && dy > 5) {
      const stride = 3.15 * (2 + (index % 3));
      for (let t = tx + 3.12; t < top - 0.55; t += stride) {
        box(w * a, t, d * b, w * u + 0.57, 0.17, d * v + 0.68, fascia);
        if (index % 2 === 0)
          box(
            w * a,
            t + 0.42,
            d * b,
            w * u + 0.53,
            0.049,
            d * v + 0.61,
            silver,
          );
      }
    }
  }
  const [u, v, aw, ad] = parts.find((p) => p[4] === 1);
  const a = u * w,
    b = v * d,
    size = Math.min(aw * w, ad * d, 7);
  if (cap === 0) {
    add(
      'orb',
      x + a,
      h + 0.12,
      z + b,
      size * 0.84,
      size * 0.77,
      size * 0.84,
      brass,
    );
    box(a, h + 0.23, b, size * 0.92, 0.43, size * 0.92, coal);
    box(a, h + 0.46, b, size * 0.86, 0.057, size * 0.86, light);
  } else if (cap === 1) {
    for (const s of [-1, 1]) {
      const k = a + size * 0.232 * s;
      add(
        'drum',
        x + k,
        h + 1.13,
        z + b,
        size * 0.41,
        2.27,
        size * 0.41,
        terracotta,
      );
      for (const j of [0.46, 1.79, 2.29])
        box(k, h + j, b, size * 0.44, 0.12, size * 0.44, coal);
    }
  } else if (cap === 2) {
    for (let j = 0; j < 5; j++) {
      const t = (tau * j) / 5;
      add(
        'orb',
        x + a + size * 0.31 * Math.sin(t),
        h + 0.48,
        z + b + size * 0.31 * Math.cos(t),
        size * 0.67,
        1.67 + j * 0.48,
        size * 0.61,
        leaf,
        0,
        t,
        0.31,
        9,
      );
    }
  } else {
    for (let i = -1; i < 2; i++) {
      const len = 5.8 - 2.1 * Math.abs(i);
      box(a + i * 0.45, h + len / 2, b, 0.114, len, 0.114, silver);
      box(a + i * 0.45, h + len, b, 0.15, 0.34, 0.15, hot);
    }
  }
  // Shopfronts face all four streets. Keep the walkable apron clear below
  // head height; signs, goods and planters sit against the collision boundary.
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2,
      cs = Math.cos(turn),
      sn = Math.sin(turn);
    const span = side % 2 ? d : w,
      edge = (side % 2 ? w : d) * 0.5;
    function wall(
      u,
      y,
      out,
      W,
      H,
      D,
      col,
      style = 0,
      rx = 0,
      rz = 0,
      shape = 'box',
    ) {
      add(
        shape,
        x + u * cs + (edge + out) * sn,
        y,
        z - u * sn + (edge + out) * cs,
        W,
        H,
        D,
        col,
        rx,
        turn,
        rz,
        style,
      );
    }
    const pitch = span / Math.round(span / 2.4);
    const width = [1.47, 0.85, 0.31, 0.99, 0.58][shop];
    wall(
      0,
      2.83,
      width * 0.43,
      span + 0.14,
      0.104,
      width,
      fascia,
      shop === 0 ? 8 : 0,
      shop === 0 ? 0.24 : 0,
    );
    wall(
      0,
      shop === 0 ? 2.61 : 2.74,
      width * 0.91,
      span + 0.1,
      shop === 0 ? 0.33 : 0.11,
      0.057,
      shop === 3 ? hot : fascia,
      shop === 0 ? 8 : 0,
    );
    if (!near) continue;
    for (let j = 0; j < Math.round(span / pitch); j++) {
      const u = (j + 0.5) * pitch - span * 0.5;
      wall(u - pitch * 0.47, 1.39, 0.068, 0.118, 2.78, 0.136, brass);
      wall(u, 0.23, 0.08, pitch * 0.86, 0.46, 0.17, fascia);
      switch (shop) {
        case 0:
          wall(
            u,
            2.11,
            1.29,
            pitch * 0.64,
            0.86,
            0.044,
            j % 2 ? bone : terracotta,
            7,
            0,
            0,
            'cloth',
          );
          break;
        case 1:
          wall(u, 2.46, 0.69, 0.027, 0.64, 0.028, coal);
          wall(
            u,
            2.17,
            0.69,
            0.39,
            0.46,
            0.39,
            j % 2 ? light : hot,
            0,
            0,
            0,
            'orb',
          );
          wall(u, 1.05, 0.095, pitch * 0.7, 0.073, 0.21, brass);
          break;
        case 2:
          wall(
            u,
            1.61,
            0.115,
            pitch * 0.68,
            1.86,
            0.049,
            j % 2 ? brass : bone,
            10,
            0,
            j % 2 ? 0.043 : -0.042,
          );
          break;
        case 3:
          for (let k = -1; k < 2; k++)
            wall(u + 0.32 * k, 1.56, 0.13, 0.071, 2.18, 0.17, silver);
          wall(u, 0.84, 0.184, pitch * 0.98, 0.034, 0.033, hot);
          break;
        case 4:
          wall(u, 0.62, 0.1, pitch * 0.77, 0.38, 0.29, terracotta);
          for (let k = -1; k < 2; k++)
            wall(
              u + 0.44 * k,
              0.91,
              0.135,
              0.75,
              0.62 + 0.24 * k,
              0.32,
              leaf,
              9,
              0,
              0.35 * k,
              'orb',
            );
      }
    }
    wall(
      -span * 0.27,
      3.23,
      0.29,
      Math.min(span * 0.44, 3.8),
      0.66,
      0.09,
      hot,
      20 + index,
    );
  }
}
export function forestTrunks(x, z) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3 + noise(x, z, 300) * 0.45;
    const r = 8 + noise(x, z, 301 + i) * 4;
    const w = 1.38 + noise(x, z, 311 + i) * 1.46;
    return {
      x: 18 + r * Math.sin(a),
      z: 18 + r * Math.cos(a),
      w,
      d: w,
      h: 14 + noise(x, z, 321 + i) * 19,
    };
  });
}
export function grove(x, z, near, add) {
  const bark = [0.107, 0.066, 0.038];
  forestTrunks(x, z).forEach(({ x: a, z: b, w, h }, i) => {
    const rand = (j) => noise(x, z, 511 + i * 101 + j);
    add('drum', a, h * 0.31, b, w, h * 0.62, w, bark, 0, 0, 0, 11);
    for (let j = 0; j < 7; j++) {
      const t = 2.4 * j + rand(0) * tau,
        u = Math.sin(t),
        v = Math.cos(t);
      const height = h * (0.32 + 0.047 * j);
      const len = h * (0.24 + rand(j + 7) * 0.11);
      const angle = 0.62 + rand(j + 28) * 0.54;
      const r = len * Math.sin(angle),
        rise = len * Math.cos(angle);
      add(
        'drum',
        a + u * r * 0.5,
        height + rise * 0.5,
        b + v * r * 0.5,
        w * 0.34,
        len,
        w * 0.34,
        bark,
        angle,
        t,
        0,
        11,
      );
      const col = [
        0.032 + rand(j) * 0.049,
        0.12 + rand(j + 12) * 0.16,
        0.067 + rand(j + 1) * 0.043,
      ];
      const cx = a + u * r,
        cy = height + rise,
        cz = b + v * r;
      add('orb', cx, cy, cz, 8, 6, 7, col, 0.27, t, 0.32, 9);
      if (near) {
        add(
          'drum',
          a + u * w * 0.59,
          0.34,
          b + v * w * 0.59,
          w * 0.31,
          w * 1.38,
          w * 0.31,
          bark,
          2.11,
          t,
          0,
          11,
        );
        for (let k = 0; k < 4; k++) {
          const p = t + k * 1.57;
          add(
            'orb',
            cx + Math.sin(p) * 3,
            cy + rand(44 + j * 4 + k) * 4 - 1,
            cz + Math.cos(p) * 3,
            5,
            3.3,
            4,
            col,
            0.26,
            p,
            0.25,
            9,
          );
          const vine = 1.5 + rand(61 + j * 4 + k) * 5;
          add(
            'cloth',
            cx + u * 2 + k * 0.35,
            cy - vine * 0.5 - 1,
            cz + v * 2,
            0.27,
            vine,
            1,
            col,
            0,
            p,
            0,
            12,
          );
        }
      }
    }
  });
}
