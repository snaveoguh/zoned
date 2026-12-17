// Ruled surfaces, in metres. The nose points along +Z. Markings and
// articulation use the same parametric coordinates all the way to the tips.
export function form() {
  const positions = [], marks = [], faces = [];
  function shell(type, rows, cols, sample) {
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const u = i / rows, v = j / cols;
        const n = positions.length / 3;
        positions.push(...sample(u, v * 2 * Math.PI));
        marks.push(u, v, type);
        if (i && j) faces.push(n-cols-2, n-1, n, n-cols-2, n, n-cols-1);
      }
    }
  }
  const { sin, cos, PI } = Math;
  function lens(type, x, y, z, w, h, d) {
    shell(type, type === 1 ? 32 : 10, type === 1 ? 32 : 12, (u, a) => {
      const r = sin(u * PI);
      return [x + w * r * sin(a), y + h * r * cos(a), z + d * cos(PI * u)];
    });
  }
  lens(1, 0, 0, .32, 1.47, .72, 3.26);
  for (const side of [-1, 1]) {
    shell(2, 64, 28, (u, a) => {
      const span = sin(u * PI * .5);
      const width = .015 + 2.7 * (1 - span) ** .69;
      return [side * (.39 + span * 7.48), .24 * span + (.51 - .5 * span) * sin(a),
        .35 - span * span * 2.23 + width * cos(a)];
    });
    // Rolled cephalic horns, ventral streamers and paired luminous eyes.
    shell(3, 22, 10, (u, a) => {
      const r = .29 * (1 - u) ** .6 + .014;
      return [side * (.91 + .39 * sin(4.4*u) + r * cos(a)),
        -.13 - .51 * sin(u*PI) + r * sin(a), 2.08 + 2.7 * u];
    });
    lens(4, side * .92, -.08, 2.58, .29, .26, .34);
    lens(5, side * 1.064, -.143, 2.73, .168, .164, .192);
    lens(4, side * 1.16, -.208, 2.811, .052, .108, .084);
    shell(6, 44, 8, (u,a) => [
      side * (.62 + 1.24 * u + .16 * sin(PI * u) * cos(a)),
      -.33 - 1.03*u + .035 * sin(a), -1.1 - 7.9 * u,
    ]);
  }
  shell(7, 62, 10, (u,a) => {
    const r = .39 * (1-u)**4 + .025;
    return [r*cos(a), r*sin(a), -2.22 - u*10.5];
  });
  return { positions, marks, faces };
}
