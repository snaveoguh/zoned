// Dimensions in metres. Keep a gap along the sun bearing to the Lens.
export function estate() {
  let seed = 371;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const towers = [
    [-74, -30, 24, 32, 126],
    [-79, 94, 32, 47, 91],
    [-127, -6, 42, 38, 47],
    [-224, 163, 48, 56, 147],
    [86, 32, 28, 30, 94],
    [35, -82, 24, 21, 74],
    [-331, 236, 75, 71, 263],
    [-476, 54, 78, 60, 336],
    [-184, 17, 31, 54, 102],
    [-116, 142, 24, 31, 67],
    [-95, 52, 18, 27, 29],
    [-194, 104, 18, 38, 42],
    [-88, 6, 35, 18, 21],
    [-158, 70, 24, 37, 19],
    [-92, 164, 18, 37, 123],
  ];
  for (let i = -15; i <= 15; i++)
    for (let j = -15; j <= 15; j++) {
      const x = (i + rand() * 0.44) * 61,
        z = (j + rand() * 0.44) * 61,
        r = Math.hypot(x, z);
      if (
        r < 125 ||
        r > 920 ||
        rand() < 0.16 ||
        towers.some((t) => Math.hypot(x - t[0], z - t[1]) < 52)
      )
        continue;
      let h = 16 + rand() ** 2.8 * (69 + r * 0.23);
      if (x < 0 && Math.abs(z + x * 0.37) < r * 0.16) h *= 0.38;
      towers.push([x, z, 17 + rand() * 23, 17 + rand() * 23, h]);
    }
  return towers;
}
