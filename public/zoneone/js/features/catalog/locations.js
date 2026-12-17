import { parcel } from '../wilds/plan.js';
import { buildingAt } from './buildings.js';

// A deterministic spiral outward from the quay ring. Store coordinates only
// when browsing the index or entering a preview, never during ordinary play.
export function locate(id) {
  for (let r = 0; r <= 56; r++)
    for (let x = -r; x <= r; x++)
      for (let z = -r; z <= r; z++) {
        if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue;
        const { kind, plots } = parcel(x, z);
        const index = plots.findIndex(
          (p, i) => buildingAt(x, z, i, kind).id === id,
        );
        if (index !== -1)
          return {
            x,
            z,
            plot: plots[index],
            rear: plots.some(
              (p) =>
                p.z < plots[index].z &&
                Math.abs(p.x - plots[index].x) < p.w / 2 + 1,
            ),
          };
      }
}
