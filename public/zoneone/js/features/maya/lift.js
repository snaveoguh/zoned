import { ease } from '../parkour/path.js';

// Follow the route on the floor before either end of the lift. Keep the
// paws above the slab until the whole body has passed the broken edge.
export function carryPath(points, high, height) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] +
        Math.hypot(
          points[i].x - points[i - 1].x,
          points[i].z - points[i - 1].z,
        ),
    );
  const total = lengths.at(-1);
  const approach = Math.max(0.55, total / 2.45);
  return {
    duration: approach + 1.85,
    sample(seconds) {
      if (seconds < approach) {
        const d = (total * Math.max(0, seconds)) / approach;
        let i = 1;
        while (i < lengths.length - 1 && lengths[i] < d) i++;
        const a = points[i - 1],
          b = points[i];
        const u =
          (d - lengths[i - 1]) / Math.max(0.00001, lengths[i] - lengths[i - 1]);
        return {
          x: a.x + (b.x - a.x) * u,
          z: a.z + (b.z - a.z) * u,
          y: 0,
          lift: 0,
          walking: total > 0.12,
        };
      }
      const lift = Math.min(1, (seconds - approach) / 1.85);
      const low = points.at(-1);
      const out = ease((lift - 0.66) / 0.34);
      return {
        x: low.x + (high.x - low.x) * out,
        z: low.z + (high.z - low.z) * out,
        y:
          height * ease((lift - 0.1) / 0.61) +
          0.21 * Math.sin(Math.PI * ease((lift - 0.46) / 0.54)),
        lift,
        walking: false,
      };
    },
  };
}
