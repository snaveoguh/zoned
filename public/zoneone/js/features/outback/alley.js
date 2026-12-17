// Twin drying houses share a four-metre service lane. The inset screens and
// painted bands read as handholds but keep the wall clear for planted feet.
export function dryingHouses(add, solid) {
  const iron = 0x26303b,
    oak = 0x884228,
    flax = 0xe8b068;
  for (const side of [-1, 1]) {
    const x = -18 + side * 5;
    const blue = side < 0;
    const accent = blue ? 0x146d7a : 0x9b3529;
    const light = blue ? 0x70fff2 : 0xffaa55;
    solid(x, -18, 6, 24, 0, 8.8);
    add(0, blue ? 0x87bcca : 0xf2a270, x, 4.39, -18, 6, 8.78, 24, 1);

    // Offset every layer in depth to avoid coplanar flashing at grazing angles.
    for (const face of [-1, 1]) {
      const panel = (c, z, y, w, h, offset, kind = 0) =>
        add(0, c, x + face * (3 + offset), y, z, 0.012, h, w, kind);
      for (const y of [2.78, 5.6, 8.44]) {
        panel(iron, -18, y, 24, 0.31, 0.007);
        panel(accent, -18, y, 23.98, 0.24, 0.016, 6);
        panel(light, -18, y + 0.11, 23.94, 0.028, 0.025, 10);
      }
      panel(iron, -18, 0.22, 24, 0.44, 0.009, 2);
      panel(flax, -18, 8.72, 24, 0.15, 0.012, 1);
      for (let i = 0; i < 8; i++) {
        const z = -7.5 - i * 3;
        panel(iron, z - 1.4, 4.4, 0.115, 8.79, 0.032, 2);
        for (let f = 0; f < 3; f++) {
          const id = i * 7 + f * 11 + (blue ? 2 : 0);
          const y = 1.51 + 2.82 * f;
          if (f === 0 && id % 3 === 0) {
            panel(iron, z, 1.18, 1.99, 2.36, 0.017);
            panel(oak, z, 1.13, 1.74, 2.26, 0.026, 8);
            panel(flax, z, 1.12, 0.048, 2.21, 0.035);
            panel(light, z, 2.39, 1.95, 0.038, 0.024, 10);
            continue;
          }
          const w = id % 4 === 0 ? 1.96 : 1.51;
          panel(iron, z, y, w + 0.18, 1.73, 0.009);
          panel(light, z, y, w, 1.54, 0.018, 11);
          panel(oak, z, y, 0.06, 1.57, 0.027);
          panel(flax, z, y - 0.83, w + 0.26, 0.078, 0.028);
          if (id % 3 !== 0) {
            const s = id % 2 ? 1 : -1;
            panel(
              id % 5 ? accent : flax,
              z + s * w * 0.35,
              y,
              w * 0.33,
              1.58,
              0.038,
              7,
            );
          } else panel(accent, z, y - 0.45, w, 0.62, 0.034, 5);
        }
      }
    }

    // Salt hoist doors and pierced shutter galleries on the gables.
    for (const end of [-1, 1]) {
      const z = -18 + end * 12;
      const front = (c, u, y, w, h, dz, k = 0) =>
        add(0, c, x + u, y, z + end * dz, w, h, 0.04, k);
      front(iron, 0, 1.2, 2.77, 2.4, 0.022);
      for (const j of [-1, 1]) {
        front(oak, j * 0.63, 1.15, 1.22, 2.3, 0.064, 8);
        front(iron, j * 2.66, 4.4, 0.17, 8.77, 0.032, 2);
        for (const y of [4.27, 7.07]) {
          front(iron, j * 1.21, y, 2.22, 1.85, 0.025);
          front(light, j * 1.21, y, 2.02, 1.68, 0.068, 11);
          front(accent, j * 1.21, y - 0.57, 2.27, 0.66, 0.139, 5);
        }
      }
      for (const y of [2.71, 5.57, 8.41]) {
        front(accent, 0, y, 6, 0.33, 0.055, 6);
        add(0, iron, x, y - 0.22, z + end * 0.18, 5.99, 0.11, 0.56, 2);
        front(light, 0, y - 0.205, 5.77, 0.034, 0.468, 10);
      }
    }
    // A painted landing border lies flush on the roof.
    add(0, accent, x, 8.785, -18, 5.78, 0.008, 23.74, 6);
    add(0, blue ? 0xb69c7d : 0xe0b890, x, 8.795, -18, 5.16, 0.009, 23.12, 1);
  }
}
