import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// Mirror index.html's import map without installing another Three build.
const base = new URL("../../../public/zoneone/vendor/", import.meta.url).href;
register(
  "data:text/javascript," +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const T = await import("three");
const { doors } =
  await import("../../../public/zoneone/js/features/wilds/doors.js");
const { parcel, collide } =
  await import("../../../public/zoneone/js/features/wilds/plan.js");
const { buildingAt } =
  await import("../../../public/zoneone/js/features/catalog/buildings.js");

test("Both street entrances lead to the same address for every Fold design", () => {
  const root = new T.Group();
  root.position.set(5100, 3, 5100);
  const player = { pos: new T.Vector3() };
  const entries = doors({ player, layers: { EXTERIOR: 1 } }, root);
  const seen = new Set();
  for (let i = -56; i <= 56; i++)
    for (let j = -56; j <= 56; j++) {
      const { plots, kind } = parcel(i, j);
      plots.forEach((plot, index) => {
        const spec = buildingAt(i, j, index, kind);
        if (seen.has(spec.id)) return;
        entries.update(i, j);
        for (const side of [-1, 1]) {
          const pos = new T.Vector3(
            plot.x,
            0,
            plot.z + side * (plot.d / 2 + 0.8),
          );
          collide(pos, plots);
          player.pos.copy(pos).add(root.position);
          const door = entries.near();
          assert.equal(door?.key, [i, j, index].join(","));
          assert.equal(door.spec.id, spec.id);
          assert.equal(door.side, side);
          player.pos.y += 2;
          assert.equal(entries.near(), null);
        }
        seen.add(spec.id);
      });
    }
  assert.equal(seen.size, 500);
  entries.dispose();
  assert.equal(root.children.length, 0);
});
