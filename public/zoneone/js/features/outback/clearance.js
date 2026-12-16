// Bake the access road once in metre coordinates. The half-diagonal of a
// valley triangle plus half the sample spacing is under 6 m, so 12 m of
// flat verge guarantees a clear span even where the cut bends sharply.
import { gate, join, position } from './viaduct.js';
import { east, extent } from './east.js';
import { coords } from '../route/path.js';

const route = [];
for (let s = gate; s < join; s += 5) route.push(position(s));
route.push(position(join));
for (let s = 0; s < extent; s += 5) route.push(east(s));
route.push(east(extent));

export function accessDistance(x, z) {
  let sq = Infinity;
  for (let i = 0; i < route.length; i++) {
    const dx = x - route[i].x;
    if (dx * dx >= sq) continue;
    const dz = z - route[i].z;
    sq = Math.min(sq, dx * dx + dz * dz);
  }
  return Math.sqrt(sq);
}

export function passDistance(x, z) {
  const crossing = coords({ x, z });
  // The streets and buildings on the west crossing reach 32 m out.
  const shoulder = crossing.s > 0 ? Math.abs(crossing.lateral) - 23 : Infinity;
  return Math.min(shoulder, z < -190 ? accessDistance(x, z) : Infinity);
}
