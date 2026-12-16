// Local metres. The two forks reunite at the old survey stones. Return
// three coincident lanes on the common stretch so callers can retain lane IDs.
export function paths(s) {
  const t = s <= 130 ? (s - 30) / 100 : (s - 140) / 100;
  if (t <= 0 || t >= 1) return [5, 5, 5];
  const f = Math.sin(Math.PI * t) ** 2;
  const drift = s <= 130 ? 1 : -1;
  return [
    5 - f * (39 + 4 * Math.sin(10 * t)),
    5 + f * drift * (5 + 7 * Math.sin(8 * t)),
    5 + f * (42 + 5 * Math.cos(11 * t)),
  ];
}
