import { ride } from './ride.js';
import * as T from 'three';
import { road } from './road.js';
import { facades } from './facades.js';
import { cars } from './cars.js';
import { air } from './air.js';
import { neon } from './neon.js';
import { mirror } from './mirror.js';
import { shops, bays, names } from './shops.js';
import { buildingAt } from '../catalog/buildings.js';
import { collide, parcel } from '../wilds/plan.js';

// Night Swim runs along the seam of six existing Fold parcels.
// Keep the original shop ledger when replacing a street-facing door.
const entrances = bays.map(({ x, side }, i) => {
  const cx = 11 + Math.floor(x / 36),
    cz = side < 0 ? -3 : -2;
  const { plots, kind } = parcel(cx, cz);
  const match = plots.findIndex(
    (p) => Math.abs(p.x + 36 * (cx - 11) - x) < 0.15,
  );
  const index = match < 0 ? i + 2 : match;
  return {
    x,
    z: side * 5.78,
    side: -side,
    key: [cx, cz, index].join(','),
    spec: { ...buildingAt(cx, cz, index, kind), name: names[i] },
  };
});
export function nightBlock(ctx, parent) {
  const root = new T.Group(),
    city = new T.Group();
  root.name = 'Night Swim · Salt Quay';
  parent.add(root);
  root.add(city);
  const reflection = mirror(ctx, city);
  const street = ride(ctx, root);
  ctx.state.quayRide = street;
  const parked = cars(ctx, city, street.fleet);
  const surfaces = [];
  const parts = [
    parked,
    facades(ctx, city, surfaces),
    shops(ctx, city),
    neon(ctx, city),
    road(ctx, root, reflection),
    air(ctx, root),
  ];
  const obstacles = [];
  for (const side of [-1, 1])
    for (const [x, w] of [
      [17, 34],
      [54, 32],
      [91, 34],
    ])
      obstacles.push({ x, z: side * 6.8, w, d: 2.25 });
  for (const { x, z, w, d } of obstacles) surfaces.push([x, z, w, d, 0, 4.5]);
  const pos = new T.Vector3(),
    offset = new T.Vector3();
  const local = () =>
    pos.copy(ctx.player.pos).sub(parent.position).sub(root.position);
  const bloom = ctx.post.final.u.bloomK,
    base = bloom.value;
  function reset() {
    bloom.value = base;
    ctx.post.quay = 0;
    ctx.post.nightStock = 0;
  }
  return {
    surfaces,
    hasCarNearby(x, z) {
      return (
        street.driver ||
        street.fleet.some(
          (car) =>
            !car.auto &&
            Math.abs(car.x - (x - 11) * 36) < 100 &&
            Math.abs(car.z - (z + 2) * 36) < 100,
        )
      );
    },
    place(x, z, dt) {
      root.position.set((11 - x) * 36, 0, (-2 - z) * 36);
      const p = local();
      street.step(dt);
      if (p.y < 2 && !ctx.player.vehicle && !street.driver) {
        offset.copy(p);
        collide(p, obstacles);
        offset.sub(p);
        ctx.player.pos.sub(offset);
        ctx.camera.position.sub(offset);
      }
    },
    near() {
      const p = local();
      if (Math.abs(p.y) > 0.45) return null;
      return entrances.find(
        (e) =>
          Math.abs(e.x - p.x) < 1.07 &&
          (p.z - e.z) * e.side >= 0 &&
          (p.z - e.z) * e.side < 1.72,
      );
    },
    update(time) {
      const p = local(),
        distance = Math.hypot(
          Math.max(0, -p.x, p.x - 108),
          Math.max(0, Math.abs(p.z) - 5),
          Math.max(0, p.y - 6),
        );
      const influence = 1 - T.MathUtils.smoothstep(distance, 0, 11);
      // Keep the stock across the parallel street, feather before tile unload.
      ctx.post.nightStock = 1 - T.MathUtils.smoothstep(48, 68, distance);
      ctx.post.quay = influence;
      bloom.value = base + 0.015 * influence;
      for (const part of parts) part.update(time);
      if (distance < 18 && ctx.post.reflections !== false) reflection.draw();
    },
    reset() {
      street.reset();
      reset();
    },
    dispose() {
      street.dispose();
      delete ctx.state.quayRide;
      reset();
      for (const part of parts) part.dispose();
      reflection.dispose();
      root.removeFromParent();
    },
  };
}
