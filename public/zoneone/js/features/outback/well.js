// Sal's tide well. Append last to the settlement's instance lists. The
// windlass winds .108 m of line per radian and reverses as the bucket lifts.
import * as T from 'three';

export function well(add) {
  const clay = 0xb76635,
    soot = 0x2d2221,
    rope = 0xe4bc78,
    zinc = 0x377974,
    copper = 0xd48845;
  const part = (shape, c, x, y, z, ...args) =>
    add(shape, c, x, y, z - 125, ...args);
  const box = (...a) => part(0, ...a);
  const round = (c, x, y, z, d, h, k = 0, tilt = 0) =>
    part(1, c, x, y, z, d, h, d, k, 0, tilt);
  const quarter = Math.PI / 2;
  const stone = [0xb18761, 0xc29671, 0xe7c798, 0xad7856, 0xcfae87];
  // Staggered voussoirs and a coping course with the occasional glazed tile.
  round(0x242328, 0, 0.28, 0, 1.52, 0.56);
  round(0x246677, 0, 0.565, 0, 1.34, 0.026);
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 16; i++) {
      const a = ((i + j * 0.5) * Math.PI) / 8;
      const cap = j === 3;
      box(
        cap && i % 4 === 1 ? zinc : stone[(i * 3 + j) % 5],
        0.747 * Math.sin(a),
        0.103 + j * 0.2,
        0.747 * Math.cos(a),
        cap ? 0.302 : 0.294,
        0.194,
        cap ? 0.273 : 0.212,
        1,
        a,
      );
    }
  }
  // Hard wood uprights with a notched lintel, brass straps and a canvas pennant.
  for (const s of [-1, 1]) {
    const x = 0.82 * s;
    box(0x603321, x, 1.31, 0, 0.144, 2.62, 0.159, 2);
    for (const y of [0.93, 1.82, 2.39]) {
      box(soot, x, y, 0, 0.166, 0.092, 0.183);
      part(4, copper, x, y, 0.096, 0.043, 0.043, 0.02);
    }
    box(0x845033, 0.6 * s, 2.29, 0, 0.076, 0.595, 0.11, 2, 0, 0.79 * s);
    round(copper, 0.94 * s, 1.82, 0, 0.185, 0.091, 2, quarter);
    round(soot, 0.29 * s, 1.82, 0, 0.282, 0.047, 0, quarter);
    for (let j = 0; j < 5; j++)
      round(j % 2 ? rope : clay, x, 1.097 + 0.023 * j, 0, 0.218, 0.024);
  }
  box(0x77412a, 0, 2.54, 0, 2.24, 0.158, 0.178, 2);
  for (let j = -2; j <= 2; j++)
    part(
      2,
      j % 2 ? zinc : clay,
      j * 0.364,
      2.365,
      0.135,
      0.326,
      0.318 - 0.033 * j,
      1,
      3,
    );
  round(soot, 0, 1.82, 0, 0.134, 2.14, 2, quarter);
  for (let j = -10; j <= 10; j++)
    round(j % 2 ? rope : 0xb98348, j * 0.025, 1.82, 0, 0.22, 0.026, 0, quarter);
  // Copper-lined stock trough and catch pipe.
  box(soot, 0, 0.162, 1.14, 1.35, 0.319, 0.44, 2);
  box(0x439491, 0, 0.328, 1.14, 1.3, 0.022, 0.395);
  for (const s of [-1, 1]) {
    box(copper, 0, 0.34, 1.14 + s * 0.213, 1.395, 0.056, 0.043, 2);
    box(clay, s * 0.668, 0.34, 1.14, 0.053, 0.06, 0.44, 2);
    box(copper, s * 0.51, 0.172, 1.14, 0.055, 0.328, 0.46, 2);
  }
  box(zinc, 0, 0.558, 0.889, 0.097, 0.089, 0.37, 2);
  round(0x85cfda, 0, 0.439, 1.045, 0.024, 0.214);
  for (let i = 0; i < 6; i++)
    box(
      0x98d8c5,
      0.104 * Math.sin(3 * i),
      0.343,
      1.04 + 0.038 * i,
      0.054,
      0.005,
      0.012,
    );
  for (let i = 0; i < 12; i++) {
    const x = (i % 2 ? 1 : -1) * (0.79 + 0.29 * Math.sin(i * 0.28)),
      z = 0.44 + 0.31 * Math.sin(i * 2.67),
      h = 0.19 + (0.16 * (i % 4)) / 3;
    round(0x54612b, x, h / 2, z, 0.019, h);
    part(
      4,
      i % 2 ? 0x617c48 : 0x96a552,
      x + 0.049,
      h * 0.57,
      z,
      0.177,
      0.051,
      0.06,
      0,
      i,
      0.59,
    );
    part(4, i % 3 ? 0xff9830 : 0xf9e1bd, x, h, z, 0.094, 0.08, 0.085);
  }
  // Last two boxes are the crankshaft arm and turning handle. Last five
  // cylinders are the rope, bucket shell, two bands and dark inner opening.
  box(copper, 1.077, 1.666, 0, 0.055, 0.368, 0.059, 2);
  box(soot, 1.192, 1.512, 0, 0.222, 0.056, 0.063, 2);
  round(rope, 0, 1.416, 0.108, 0.026, 0.808);
  round(zinc, 0, 0.865, 0.108, 0.34, 0.298, 2);
  for (const y of [0.741, 0.977]) round(copper, 0, y, 0.108, 0.348, 0.028);
  round(soot, 0, 1.015, 0.108, 0.306, 0.01);
  const pivot = new T.Matrix4(),
    m = new T.Matrix4();
  return (meshes, batches, t) => {
    const rise = 0.24 * (1 - Math.cos(t * 1.16));
    pivot
      .makeRotationX(-rise / 0.108)
      .setPosition(0, 1.82, -125)
      .multiply(m.makeTranslation(0, -1.82, 125));
    for (const [shape, count] of [
      [0, 2],
      [1, 5],
    ]) {
      const mesh = meshes[shape],
        data = batches[shape],
        start = data.length - count;
      if (shape === 1) mesh.instanceMatrix.clearUpdateRanges();
      for (let j = start; j < data.length; j++) {
        const original = data[j].matrix;
        if (!shape) m.multiplyMatrices(pivot, original);
        else {
          m.copy(original);
          if (j === start) {
            m.elements[5] -= rise;
            m.elements[13] += rise * 0.5;
          } else m.elements[13] += rise;
        }
        mesh.setMatrixAt(j, m);
      }
      mesh.instanceMatrix.addUpdateRange(start * 16, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
