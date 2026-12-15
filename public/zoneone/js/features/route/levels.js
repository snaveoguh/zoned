// Piecewise grades shared by the road mesh, actors and vehicle suspension.
// Every intersection has a level apron. Only the outer pavements have risers.
export function profile(blocks, gates, park, end) {
  const hills = [];
  function ridge(a, b, height, stairs) {
    const span = b - a;
    const knots = [0, 0.1, 0.36, 0.46, 0.54, 0.64, 0.9, 1].map((u, i) => [
      a + span * u,
      height * [0, 0.11, 0.89, 1, 1, 0.89, 0.11, 0][i],
    ]);
    hills.push({ a, b, height, stairs, knots });
  }
  blocks.forEach((base, i) => {
    ridge(base + 26.25, base + 43.75, [1.44, 0.95, 1.25][i % 3], true);
    ridge(base + 48.25, base + 67.75, [0.88, 1.52, 1.19, 1.36][i % 4], true);
  });
  const flat = [
    [0, 18],
    ...blocks.map((s) => [s + 18, s + 77]),
    ...gates.map((s) => [s - 27, s + 42]),
    [108, 135],
    park,
    [end - 40, end],
  ].sort((a, b) => a[0] - b[0]);
  let from = 0;
  for (const [a, b] of flat) {
    if (a - from > 32)
      ridge(from, a, Math.min(2.94, (a - from) * 0.064), false);
    from = Math.max(from, b);
  }
  hills.sort((a, b) => a.a - b.a);
  const sections = [];
  for (const hill of hills)
    for (let i = Math.floor(hill.a / 8); i <= hill.b / 8; i++)
      (sections[i] ??= []).push(hill);
  function height(s, x = 0) {
    const band = sections[Math.floor(s / 8)];
    if (!band) return 0;
    const h = band.find((r) => s > r.a && s < r.b);
    if (!h) return 0;
    const lane = Math.abs(x);
    if (lane > 4.01) {
      if (!h.stairs || lane < 25.98 || lane > 30.02) return 0;
      const n = Math.round(h.height / 0.15);
      const run = (h.b - h.a) * 0.36;
      const u = Math.min(s - h.a, h.b - s) / run;
      const step = Math.min(n, Math.floor(u * n + 1e-8) + 1);
      return (
        Math.round(
          h.height * (lane >= 28.85 - 1e-8 ? step / n : Math.min(1, u)) * 1e6,
        ) / 1e6
      );
    }
    for (let i = 1; i < h.knots.length; i++) {
      const [b, y] = h.knots[i];
      if (s <= b) {
        const [a, z] = h.knots[i - 1];
        return Math.round((z + ((y - z) * (s - a)) / (b - a)) * 1e6) / 1e6;
      }
    }
    return 0;
  }
  return { hills, height };
}
