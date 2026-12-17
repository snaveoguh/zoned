// The Fold's night market. All geometry joins the existing tile batches.
const iron = [0.034, 0.041, 0.056],
  copper = [0.28, 0.124, 0.058];
const inks = [
  [3.8, 0.063, 0.4],
  [0.04, 2.6, 3.3],
  [3, 0.71, 0.08],
  [1.5, 0.12, 3.6],
];
export function lights(add, plots, tone, seed, near, buildings) {
  const light = tone.map((c) => c * 3.2);
  const accent = inks[Math.floor(seed * 4)];
  // One pole per occupied corner. Leads travel to a matching bracket
  // on the next corner, below the low-altitude courier lane.
  const box = (...p) => add('box', ...p);
  const pole = seed > 0.5 ? 2.6 : 33.4;
  if (near) {
    for (const x of [2.6, 33.4]) {
      box(x, 2.69, pole, 0.095, 5.38, 0.095, iron);
      box(x, 5.12, pole, 0.13, 0.12, 1.06, copper);
      box(x, 3.46, pole, 0.19, 1.12, 0.19, accent);
      for (const y of [2.86, 3.28, 3.9, 4.09])
        box(x, y, pole, 0.23, 0.082, 0.23, iron);
      box(x, 0.26, pole, 0.26, 0.52, 0.26, iron);
    }
    for (let j = 0; j < 3; j++) {
      const dip = 0.52 + 0.17 * j + 0.53 * seed;
      const height = (t) => 5.16 - dip * 4 * t * (1 - t);
      const z = pole + 0.41 * (j - 1);
      for (let k = 0; k < 12; k++) {
        const y = height(k / 12),
          end = height((k + 1) / 12),
          dx = 30.8 / 12;
        const x = 2.6 + k * dx;
        box(
          x + dx * 0.5,
          (y + end) * 0.5,
          z,
          Math.hypot(dx, end - y) + 0.02,
          0.029,
          0.029,
          iron,
          0,
          0,
          Math.atan2(end - y, dx),
        );
        if (j === 0 && k % 2 === 1) {
          box(x, y - 0.19, z, 0.024, 0.4, 0.024, iron);
          add(
            'drum',
            x,
            y - 0.52,
            z,
            0.31,
            0.44,
            0.31,
            k % 4 === 1 ? accent : light,
          );
          box(x, y - 0.75, z, 0.22, 0.06, 0.22, iron);
          add('cloth', x, y - 0.97, z, 0.13, 0.4, 1, copper, 0, 0, 0, 7);
        }
      }
    }
  }
  plots.forEach(({ x, z, w, d, h }, i) => {
    const ink = i ? light : accent;
    const glyph = 20 + buildings[i].index;
    for (const s of [-1, 1]) {
      const a = x + s * (w / 2 - 0.53),
        b = z + (s * d) / 2;
      // Blade projecting over the pavement, readable down the block.
      const len = Math.min(6.4, h - 2.7);
      const mid = 3.24 + len / 2;
      box(a, mid, b + s * 0.96, 0.23, len, 1.27, iron);
      for (const face of [-1, 1]) {
        add(
          'cloth',
          a + face * 0.12,
          mid,
          b + s * 0.96,
          len - 0.15,
          1.17,
          1,
          ink,
          0,
          (face * Math.PI) / 2,
          Math.PI / 2,
          glyph,
        );
      }
      box(a, mid, b + s * 1.61, 0.09, len, 0.046, ink);
      for (const y of [3.45, mid + len / 2 - 0.14])
        box(a, y, b + s * 0.18, 0.093, 0.09, 0.51, copper);
      if (h > 11) {
        const width = Math.min(5, w * 0.43, (h - 5) * 0.48);
        const cx = x - s * w * 0.19;
        box(
          cx,
          5 + width,
          b + s * 0.39,
          width + 0.16,
          width * 2 + 0.16,
          0.25,
          iron,
        );
        add(
          'cloth',
          cx,
          5 + width,
          b + s * 0.53,
          width,
          width * 2,
          1,
          ink,
          0,
          s > 0 ? 0 : Math.PI,
          0,
          15 + i,
        );
      }
      if (!near) continue;
      // Narrow display racks fit inside the street collision margin.
      const slots = Math.min(6, Math.floor((w * 0.5 - 1.15) / 0.69));
      for (let k = 0; k < slots; k++) {
        const px = a - s * k * 0.69;
        const height = 0.57 + 0.29 * Math.sin(k * 2 + seed * 13);
        box(px, height * 0.5, b + s * 0.22, 0.66, height, 0.26, copper);
        box(px, height, b + s * 0.22, 0.68, 0.052, 0.29, iron);
        for (let l = -1; l <= 1; l++) {
          const col = [ink, light, copper][(l + k + 1) % 3].map(
            (c) => c * 0.24,
          );
          const y = 0.15 + 0.26 * Math.abs(Math.sin(k * 9 + l * 5 + seed));
          add(
            'drum',
            px + l * 0.19,
            height + y * 0.5,
            b + s * 0.22,
            0.18,
            y,
            0.18,
            col,
          );
          box(px + l * 0.19, height + y, b + s * 0.22, 0.09, 0.06, 0.09, iron);
        }
      }
    }
  });
}
