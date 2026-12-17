import { Color } from 'three';

// The Sunken Sun. Grouped with the salt sheds so the lamps, carved panels
// and small props don't introduce any extra materials or draw calls.
export function tavern(add) {
  const beam = 0x492423,
    ebony = 0x211723,
    brass = 0xd88839,
    ochre = 0xebaf52,
    wine = 0x923025,
    jade = 0x0d5358,
    tile = 0x248381,
    paper = 0xffdfad,
    flame = new Color(5, 1.73, 0.34),
    wick = new Color(6, 3.16, 0.95);
  const plank = (c, x, y, z, w, h, d, k = 2, yaw = 0, tilt = 0, pitch = 0) =>
    add(0, c, x, y, z, w, h, d, k, yaw, tilt, pitch);
  const round = (c, x, y, z, w, h, pitch = 0) =>
    add(1, c, x, y, z, w, h, w, 0, 0, 0, pitch);
  const ball = (c, x, y, z, w, h = w) => add(4, c, x, y, z, w, h, w);
  const half = Math.PI / 2;
  const lamp = (x, y, z, top, d) => {
    round(ebony, x, (top + y) / 2, z, 0.014, top - y);
    ball(flame, x, y, z, d, d * 1.23);
    for (const s of [-1, 1]) {
      round(brass, x, y + s * 0.47 * d, z, d * 0.73, d * 0.11);
      round(beam, x, y + s * 0.57 * d, z, d * 0.42, d * 0.11);
    }
    round(ochre, x, y, z, d * 1.04, 0.016);
    ball(wick, x, y - d * 0.65, z, 0.055, 0.086);
  };
  // Mortared back wall, breeze screens and raised teak floor.
  plank(0x9d412a, 9, 1.6, -26.78, 4.34, 3.2, 0.24, 1);
  for (let i = 0; i < 21; i++)
    plank(
      [beam, 0x59372f, 0x64382a, 0x673c2f][i % 4],
      9,
      0.018,
      -26.53 + i * 0.25,
      4.25,
      0.041,
      0.245,
    );
  for (const s of [-1, 1]) {
    const x = 9 + s * 2.05;
    for (const z of [-26.53, -24, -21.55]) {
      round(beam, x, 1.46, z, 0.15, 2.92);
      round(ebony, x, 0.16, z, 0.26, 0.28);
      for (const h of [0.3, 2.25, 2.57]) round(brass, x, h, z, 0.18, 0.075);
    }
    plank(beam, x, 2.74, -24, 0.17, 0.14, 5.82);
    plank(jade, x, 0.57, -25.29, 0.14, 1.12, 2.38, 1);
    plank(brass, x, 1.69, -25.29, 2.44, 1.22, 0.072, 5, half);
    plank(beam, x, 1.1, -25.29, 0.22, 0.106, 2.56);
    plank(wine, x, 2.48, -25.29, 2.44, 0.31, 0.08, 6, half);
    // Quartered sailcloth stretched up to a central ridge, patterned facing.
    for (let j = 0; j < 7; j++) {
      const z = -26.52 + 0.84 * j;
      plank(
        [wine, 0xb64b26, 0xb64b26, jade, 0xb64b26, wine, 0x832a27][j],
        9 + s * 1.09,
        3.08,
        z,
        2.32,
        0.036,
        0.846,
        j === 3 ? 6 : 0,
        0,
        -s * 0.32,
      );
      if (j % 2 === 0)
        plank(beam, 9 + s * 1.09, 3.01, z, 2.32, 0.067, 0.06, 2, 0, -s * 0.32);
    }
    plank(wine, 9 + s * 1.09, 2.78, -21.08, 2.29, 0.44, 0.055, 6, 0, -s * 0.32);
    add(2, s < 0 ? jade : wine, x, 2.25, -21.49, 0.48, 1.07, 1, 3, -s * 0.51);
  }
  round(beam, 9, 3.42, -24, 0.119, 5.92, half);

  // Last light reflected in a round brass mirror over the bottle recess.
  plank(ebony, 9, 1.38, -26.6, 3.87, 2.67, 0.09);
  for (let j = 0; j < 29; j++) {
    const a = j * 0.217,
      r = j % 2 ? 0.56 : 0.512;
    plank(
      j % 2 ? brass : ochre,
      9 + Math.sin(a) * r,
      1.98 + Math.cos(a) * r,
      -26.52,
      0.033,
      j % 2 ? 0.34 : 0.21,
      0.041,
      0,
      0,
      -a,
    );
  }
  for (const [d, z, c] of [
    [0.884, -26.46, brass],
    [0.803, -26.428, flame],
    [0.738, -26.395, jade],
    [0.513, -26.369, 0xed6e33],
  ])
    round(c, 9, 1.98, z, d, 0.045, half);
  for (let j = 0; j < 4; j++)
    plank(
      j % 2 ? ochre : jade,
      9,
      1.858 - 0.066 * j,
      -26.33,
      0.64 - 0.068 * j,
      0.049,
      0.028,
      0,
    );

  function bottle(x, y, z, id) {
    const diameter = 0.079 + 0.011 * (id % 4),
      height = 0.14 + 0.022 * (id % 5);
    const glass = [0x176955, 0xa84d23, 0x353766, 0x598161, 0x9e3022][id % 5];
    round(glass, x, y + height / 2, z, diameter, height);
    ball(glass, x, y + height, z, diameter, 0.081);
    round(glass, x, y + height + 0.043, z, 0.036, 0.102);
    round(id % 2 ? paper : brass, x, y + height + 0.098, z, 0.045, 0.019);
    round(
      [paper, ochre, wine][id % 3],
      x,
      y + height * 0.48,
      z,
      diameter * 1.021,
      height * 0.37,
    );
  }
  for (const s of [-1, 1]) {
    const x = 9 + s * 1.33;
    for (const h of [0.94, 1.41, 1.88, 2.35]) {
      plank(beam, x, h, -26.36, 1.11, 0.058, 0.39);
      plank(flame, x, h - 0.036, -26.24, 1.01, 0.012, 0.024, 0);
    }
    for (const side of [-1, 1])
      plank(beam, x + 0.54 * side, 1.63, -26.35, 0.064, 1.54, 0.36);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 6; i++) {
        const id = 19 + 7 * j + i + 5 * s;
        if (id % 7 === 0 || id % 13 === 0) continue;
        bottle(
          x - 0.424 + i * 0.163 + 0.017 * Math.sin(id),
          0.97 + 0.47 * j,
          -26.31 + 0.044 * Math.cos(id),
          id,
        );
      }
    }
  }
  plank(beam, 9, 0.45, -26.36, 3.87, 0.9, 0.57);
  plank(wine, 9, 0.52, -26.05, 3.79, 0.53, 0.031, 6);

  // Counter, hammered kick plate, brass foot rail and stitched leather seats.
  plank(jade, 9, 0.5, -24, 3.86, 0.94, 0.56, 1);
  plank(beam, 9, 0.995, -24, 4, 0.11, 0.75);
  plank(brass, 9, 0.94, -23.64, 4, 0.05, 0.04, 0);
  plank(wine, 9, 0.648, -23.697, 3.83, 0.362, 0.047, 6);
  for (let i = 0; i < 17; i++)
    plank(tile, 7.16 + 0.23 * i, 0.314, -23.692, 0.179, 0.27, 0.039, 0);
  plank(brass, 9, 0.21, -23.539, 3.85, 0.047, 0.044, 0);
  for (const s of [-1, 1]) {
    const x = 9 + 1.45 * s;
    plank(brass, x, 0.21, -23.64, 0.05, 0.048, 0.24, 0);
    round(ebony, x, 0.065, -23.2, 0.422, 0.067);
    round(beam, x, 0.379, -23.2, 0.093, 0.587);
    round(brass, x, 0.235, -23.2, 0.314, 0.029);
    round(brass, x, 0.644, -23.2, 0.42, 0.054);
    round(wine, x, 0.704, -23.2, 0.427, 0.072);
    lamp(x, 2.27, -24.19, 2.94, 0.37);
  }
  bottle(7.16, 1.05, -24.12, 9);
  bottle(7.31, 1.05, -24.08, 5);
  round(brass, 10.71, 1.065, -24.07, 0.366, 0.034);
  for (let j = 0; j < 6; j++)
    ball(
      j % 2 ? ochre : 0xb7cb33,
      10.71 + 0.103 * Math.cos(j * 1.05),
      1.119,
      -24.07 + 0.103 * Math.sin(j * 1.05),
      0.094,
    );
  // Festoon cable follows its own catenary under the open gable.
  for (let j = -5; j <= 5; j++) {
    const x = 9 + j * 0.37,
      y = 2.52 + 0.009 * j * j;
    plank(ebony, x, y, -21.31, 0.38, 0.014, 0.014, 0, 0, 0.048 * j);
    if (j % 2) lamp(x, y - 0.137, -21.31, y, 0.125);
    else ball(wick, x, y - 0.046, -21.31, 0.049, 0.08);
  }
}
