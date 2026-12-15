// The access lift spans the full width of the last plate.
export function available(remaining, lateral, height, paid) {
  return (
    paid === 4 &&
    remaining >= 0 &&
    remaining < 3.1 &&
    Math.abs(lateral) < 4 &&
    Math.abs(height) < 0.65
  );
}
export function station(x, z) {
  if (Math.abs(x) < 2.35 && z > 9.1) return 'exit';
  if (Math.hypot(x, z + 4) < 2.55) return 'archive';
  return null;
}
