// Dimensions in metres. Keep a gap along the sun bearing to the Lens.
export function estate() {
  let seed = 371;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const towers = [
    [-72, -36, 24, 32, 113],
    [-93, 102, 26, 40, 82],
    [-148, 8, 30, 24, 59],
    [-205, 138, 34, 32, 171],
    [86, 32, 28, 30, 94],
    [35, -82, 24, 21, 74],
  ];
  for (let i = -15; i <= 15; i++)
    for (let j = -15; j <= 15; j++) {
      const x = (i + rand() * 0.44) * 61,
        z = (j + rand() * 0.44) * 61,
        r = Math.hypot(x, z);
      if (
        r < 162 ||
        r > 920 ||
        rand() < 0.26 ||
        towers.some((t) => Math.hypot(x - t[0], z - t[1]) < 52)
      )
        continue;
      let h = 24 + rand() ** 2 * (105 + r * 0.23);
      if (x < 0 && Math.abs(z + x * 0.37) < r * 0.16) h *= 0.32;
      towers.push([x, z, 17 + rand() * 23, 17 + rand() * 23, h]);
    }
  return towers;
}
