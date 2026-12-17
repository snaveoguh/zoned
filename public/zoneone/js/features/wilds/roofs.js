import { size } from './plan.js';
import { Box3, Vector3 } from 'three';

// Mirror the solid volumes in catalog/buildings.buildPlot. Each wing has
// its own top, so a landing on a setback still leaves a wall to climb.
export function roofBoxes(tiles, origin, x, z, surfaces = []) {
  const boxes = [];
  function solid(x, z, width, depth, bottom, top) {
    const b = new Box3(
      new Vector3(x - width / 2, origin.y + bottom, z - depth / 2),
      new Vector3(x + width / 2, origin.y + top, z + depth / 2),
    );
    b.mantle = true;
    boxes.push(b);
  }
  for (const tile of tiles.values()) {
    if (!tile.near) continue;
    const offset = tile.group.position;
    tile.plots.forEach((plot, i) => {
      const x = origin.x + offset.x + plot.x;
      const z = origin.z + offset.z + plot.z;
      const { w, d, h } = plot;
      const lip = Math.min(3.92, h * 0.68);
      solid(x, z, w, d, 0, lip);
      for (const [a, b, u, v, r] of tile.buildings[i].parts) {
        solid(
          x + a * w,
          z + b * d,
          w * u,
          d * v,
          lip,
          lip + r * (h - lip) + 0.105,
        );
      }
    });
  }
  for (const [a, b, w, d, lo, hi] of surfaces) {
    const dx = (11 - x) * size + a;
    const dz = (-2 - z) * size + b;
    if (
      Math.abs(dx - size / 2) <= size * 1.5 + w / 2 &&
      Math.abs(dz - size / 2) <= size * 1.5 + d / 2
    )
      solid(origin.x + dx, origin.z + dz, w, d, lo, hi);
  }
  return boxes;
}

// Match the motor's step and foot radius. Never pull a pedestrian up from
// street level simply because they pass under a projecting higher floor.
export function rooftopGround(boxes, p, from, floor) {
  for (const { min, max } of boxes) {
    if (max.y <= floor || max.y > from + 0.34) continue;
    if (
      p.x < min.x - 0.156 ||
      p.x > max.x + 0.156 ||
      p.z < min.z - 0.156 ||
      p.z > max.z + 0.156
    )
      continue;
    floor = max.y;
  }
  return floor;
}
