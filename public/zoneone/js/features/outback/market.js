// Imani's fruit and filter stand and Nori's pigeon post. Share the village
// draw calls. Keep the selling face open toward the arriving player.
export function stalls(add) {
  const wood = 0x593629,
    brass = 0xd48937,
    blue = 0x116069,
    red = 0xb33521,
    linen = 0xffdf9e;
  for (const [x, z, post] of [
    [1.3, -23.7, false],
    [1.3, -244, true],
  ]) {
    const paint = post ? red : blue;
    const box = (c, u, h, v, w, b, d) => add(0, c, x + u, h, z + v, w, b, d);
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        box(wood, s * 1.58, 1.46, j * 0.92, 0.108, 2.92, 0.108);
        for (const h of [0.18, 2.24, 2.8])
          box(brass, s * 1.58, h, j * 0.92, 0.132, 0.09, 0.132);
      }
      box(wood, 0, 2.49, s * 0.92, 3.65, 0.12, 0.1);
      box(paint, 0, 0.46, s * 0.75, 3.24, 0.9, 0.12);
      box(wood, s * 1.55, 0.46, 0, 0.14, 0.94, 1.6);
    }
    for (let i = 0; i < 9; i++) {
      const c = i % 2 ? linen : paint,
        u = (i - 4) * 0.42;
      for (const j of [-1, 1])
        add(
          0,
          c,
          x + u,
          2.77,
          z + j * 0.645,
          0.422,
          0.05,
          1.42,
          0,
          0,
          0,
          j * 0.4,
        );
      add(2, c, x + u, 2.31, z + 1.28, 0.422, 0.38, 1, 3);
      add(4, brass, x + u, 2.08, z + 1.39, 0.06, 0.14, 0.06);
    }
    box(wood, 0, 0.91, 0, 3.4, 0.1, 1.84);
    for (let i = -5; i <= 5; i++)
      box(brass, i * 0.29, 0.46, 0.82, 0.03, 0.84, 0.02);
    for (const h of [0.08, 0.83]) box(linen, 0, h, 0.83, 3.2, 0.036, 0.02);
    add(2, post ? blue : red, x - 0.81, 0.63, z + 0.88, 0.88, 0.72, 1, 3);
    for (let i = -1; i <= 1; i++) {
      const u = i * 0.94;
      for (const j of [-1, 1]) {
        box(wood, u + j * 0.41, 1.07, 0.35, 0.046, 0.22, 0.76);
        box(brass, u, 1.02, 0.35 + j * 0.38, 0.86, 0.12, 0.046);
      }
      if (post) {
        for (let j = 0; j < 5; j++) {
          box(
            j % 2 ? linen : 0xd99b51,
            u + 0.05 * Math.sin(j * 2 + i),
            1.13 + j * 0.124,
            0.3,
            0.63,
            0.12,
            0.42,
          );
          box(red, u - 0.12, 1.13 + j * 0.124, 0.52, 0.035, 0.12, 0.024);
        }
      } else {
        for (let j = 0; j < 23; j++) {
          const n = j < 16 ? 4 : 3;
          add(
            4,
            [0xf8a319, 0xc52912, 0x94b529][i + 1],
            x + u + ((j % n) - (n - 1) * 0.5) * 0.183,
            1.12 + (j >= 16 ? 0.14 : 0) + 0.024 * Math.cos(j),
            z + 0.36 + (Math.floor((j % 16) / n) - (n - 1) * 0.5) * 0.17,
            0.207,
            0.209,
            0.201,
            0,
            j,
          );
        }
      }
    }
    for (let j = -3; j <= 3; j++) {
      const u = j * 0.36;
      if (post) {
        box(wood, u, 1.69, -0.82, 0.36, 1.39, 0.44);
        for (const y of [1.22, 1.67, 2.12]) {
          box(blue, u, y, -0.59, 0.33, 0.39, 0.04);
          box(brass, u, y, -0.56, 0.18, 0.07, 0.02);
        }
      } else {
        add(1, blue, x + u, 1.27, z - 0.59, 0.29, 0.62, 0.29, 2);
        for (const h of [1.03, 1.52])
          add(1, brass, x + u, h, z - 0.59, 0.31, 0.04, 0.31);
        add(1, wood, x + u, 1.63, z - 0.59, 0.135, 0.12, 0.135);
      }
    }
    for (const s of [-1, 1]) {
      box(wood, s * 1.35, 2.3, 0.87, 0.025, 0.55, 0.025);
      add(1, 0xffc04f, x + s * 1.35, 1.99, z + 0.87, 0.24, 0.39, 0.24);
      for (const h of [1.79, 2.18])
        add(1, wood, x + s * 1.35, h, z + 0.87, 0.29, 0.07, 0.29);
    }
  }
  // Two lines of bunting across the drying yard.
  for (const z of [-19, -28]) {
    for (const x of [-1, 11]) add(1, wood, x, 2.38, z, 0.11, 4.76, 0.11);
    for (let i = 0; i < 30; i++) {
      const f = (i + 0.5) / 30,
        x = -1 + 12 * f,
        y = 4.65 - 1.04 * Math.sin(f * Math.PI);
      add(
        0,
        wood,
        x,
        y,
        z,
        0.42,
        0.026,
        0.025,
        0,
        0,
        -0.269 * Math.cos(f * Math.PI),
      );
      if (i % 2)
        add(
          2,
          [red, blue, linen, brass][(i >> 1) % 4],
          x,
          y - 0.29,
          z,
          0.42,
          0.56,
          1,
          3,
        );
    }
  }
}
