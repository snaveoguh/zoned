import { profile } from './levels.js';
import { crossings, projectBlock, buildQuarters } from './quarter.js';
import { offsetsFor } from './blocks.js';
import * as T from 'three';
import { FLOOR_Y, CEIL } from '../../build.js';
import { CITY_CENTRE } from '../../exterior.js';

// Metres along the service causeway. +lateral points back towards the south wall.
const start = new T.Vector3(-0.3, FLOOR_Y + CEIL + 0.3, 7);
const axis = CITY_CENTRE.clone().sub(start).setY(0);
const distance = axis.length();
axis.normalize();
const side = new T.Vector3(axis.z, 0, -axis.x);
export const gates = [2580, 2060, 1540, 1020].map((r) => distance - r);
export const quarters = offsetsFor(gates);
export const isQuarter = (s) =>
  quarters.some((base) => s >= base + 18 && s <= base + 76);
export const shopCentres = [94, ...gates].map((s) => s + 21);
export const depots = shopCentres.map((s) => s + 13);
export const parkStart = 1360,
  parkEnd = 1640;
export function quarterClamp(s, lateral) {
  const base = quarters.find((q) => s >= q + 18 && s <= q + 76);
  if (base === undefined) return { s, lateral };
  const r = projectBlock(s - base, lateral, width(s) - 0.31);
  return { s: base + r.s, lateral: r.lateral };
}
export const length = distance - 160;
const { hills, height } = profile(
  quarters,
  gates,
  [parkStart - 10, parkEnd + 10],
  length,
);
const joints = [
  503, 540, // opening onto the Sun Gate viaduct
  ...hills.flatMap((h) => h.knots.map((k) => k[0])),
  ...quarters.flatMap((base) =>
    crossings.flatMap((c) => [base + c - 2.25, base + c + 2.25]),
  ),
  ...[...shopCentres, ...depots].flatMap((s) => [s - 1.5, s + 1.5]),
  ...Array.from({ length: 21 }, (_, i) => parkStart + i),
  ...Array.from({ length: 21 }, (_, i) => parkEnd - i),
].sort((a, b) => a - b);
export function point(s, lateral = 0) {
  const v = start
    .clone()
    .addScaledVector(axis, s)
    .addScaledVector(side, lateral);
  v.y += height(s, lateral);
  return v;
}
export function streetY(pos) {
  const { s, lateral } = coords(pos);
  return start.y + height(s, lateral);
}
export function grade(s, x, ds, dx, span) {
  return -Math.atan2(
    height(s + ds * span, x + dx * span) - height(s - ds * span, x - dx * span),
    2 * span,
  );
}
export function coords(pos) {
  const x = pos.x - start.x,
    z = pos.z - start.z;
  return { s: x * axis.x + z * axis.z, lateral: x * side.x + z * side.z };
}
export function width(s) {
  if (s >= parkStart && s <= parkEnd)
    return 4 + 0.4 * Math.min(20, s - parkStart, parkEnd - s);
  return 1.19 + 2.81 * T.MathUtils.clamp((s - 1) / 10, 0, 1);
}

// Cover the diagonal with conservative slabs. Use shorter slabs at the
// apartment end to keep the jump into the flood clear of the landing.
function floor(builder) {
  const boxes = [];
  for (let s = -0.46; s < length;) {
    const e = Math.min(length, s + (s < 24 ? 0.5 : 9));
    const w = Math.max(width(s), width(e));
    const box = new T.Box3().setFromPoints([
      point(s, -w),
      point(s, w),
      point(e, -w),
      point(e, w),
    ]);
    box.max.y = start.y;
    box.min.y = start.y - 0.38;
    box.max.x = Math.min(box.max.x, start.x);
    boxes.push(builder.addCollider(box));
    s = e;
  }
  for (const base of quarters) {
    const slab = new T.Box3().setFromPoints([
      point(base + 21.75, -32),
      point(base + 21.75, 32),
      point(base + 72.25, -32),
      point(base + 72.25, 32),
    ]);
    slab.min.y -= 0.52;
    boxes.push(builder.addCollider(slab));
  }
  for (const centre of shopCentres) {
    const box = new T.Box3().setFromPoints([
      point(centre - 1.5, -4),
      point(centre - 1.5, -7.5),
      point(centre + 1.5, -4),
      point(centre + 1.5, -7.5),
    ]);
    box.max.y = start.y;
    box.min.y = start.y - 0.38;
    boxes.push(builder.addCollider(box));
  }
  for (const c of depots) {
    const box = new T.Box3().setFromPoints([
      point(c - 3.5, 4),
      point(c + 3.5, 4),
      point(c - 3.5, 13),
      point(c + 3.5, 13),
    ]);
    box.max.y = start.y;
    box.min.y = start.y - 0.38;
    boxes.push(builder.addCollider(box));
  }
  for (const box of boxes) box.crossing = true;
  return () => boxes.forEach((b) => builder.removeCollider(b));
}

// Protect against both a corner cut at a join and a long frame across a gate.
// This runs after the character motor. Shift the camera by the same correction.
function constrain(ctx, open) {
  const p = ctx.player;
  let onDeck = false,
    inside = null,
    room = null,
    inHall = false;
  return () => {
    if (ctx.state?.lobby?.inside) {
      onDeck = false;
      return;
    }
    const { s, lateral } = coords(p.pos);
    const depot = depots.find(
      (c) => Math.abs(c - s) <= (lateral > 6.4 ? 2.50001 : 1.20001),
    );
    const shop = shopCentres.find((c) => Math.abs(c - s) <= 1.20001);
    if (
      p.pos.y < start.y - 0.12 ||
      p.pos.x >= start.x ||
      s < -0.6 ||
      (!onDeck &&
        ((Math.abs(lateral) > width(s) + 0.35 &&
          !(isQuarter(s) && Math.abs(lateral) < 33) &&
          !(depot && lateral > 0 && lateral <= 12.6) &&
          !(shop && lateral < 0 && lateral >= -7.5)) ||
          s > length + 1))
    ) {
      room = null;
      onDeck = false;
      inside = null;
      return;
    }
    onDeck = true;
    const closed = open.indexOf(false);
    const stop = closed < 0 ? length - 0.4 : gates[closed] - 0.55;
    let along = Math.min(s, stop);
    // A returning sprint may reach a side wall in one tick. Keep the runner
    // inside that same alcove until their capsule clears its opening.
    if (lateral >= -3.69) inside = null;
    else if (!inside && shop && shop < stop) inside = shop;
    if (inside)
      along = Math.min(
        stop,
        T.MathUtils.clamp(along, inside - 1.2, inside + 1.2),
      );
    // A narrow west exit. Slide back through the opening without a one-way lip.
    if (lateral <= 3.69) {
      room = null;
      inHall = false;
    } else if (
      !room &&
      depot &&
      depot < stop &&
      (lateral > 6.4 || Math.abs(s - depot) <= 1.20001)
    ) {
      room = depot;
      inHall = lateral > 6.4;
    }
    let limit = width(along) - 0.31;
    if (room) {
      // Keep the player in the room when they push against the inner wall beside the door.
      if (lateral > 6.4) inHall = true;
      else if (Math.abs(s - room) <= 1.20001) inHall = false;
      const foyer = !inHall;
      const reach = foyer ? 1.2 : 2.5;
      along = T.MathUtils.clamp(along, room - reach, room + reach);
      limit = 11.65;
    }
    let across = T.MathUtils.clamp(
      lateral,
      room && Math.abs(along - room) > 1.20001
        ? 6.401
        : inside
          ? -7.15
          : -limit,
      limit,
    );
    if (isQuarter(along))
      ({ s: along, lateral: across } = quarterClamp(along, lateral));
    if (across === lateral && along === s) return;
    const delta = point(along, across).sub(p.pos).setY(0);
    p.pos.add(delta);
    if (ctx.camera) ctx.camera.position.add(delta);
    if ((s - along) * p.vel.dot(axis) > 0)
      p.vel.addScaledVector(axis, -p.vel.dot(axis));
    if (across !== lateral && p.vel.dot(side) * (lateral - across) > 0)
      p.vel.addScaledVector(side, -p.vel.dot(side));
    p.speed = Math.hypot(p.vel.x, p.vel.z);
  };
}

export function buildPath(ctx, root) {
  const removeFloor = floor(ctx.builder);
  ctx.player.streetY = streetY;
  const group = new T.Group();
  group.name = 'Flood causeway';
  group.position.copy(start);
  group.rotation.y = Math.atan2(axis.x, axis.z);
  root.add(group);
  const plates = [],
    iron = [],
    lights = [];
  const pose = new T.Object3D();
  function box(list, x, y, z, w, h, d, c, ry = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(0, ry, 0);
    pose.updateMatrix();
    // Shear the slab and rails together so adjacent ends meet exactly.
    const lift = height(z);
    pose.matrix.elements[13] += lift;
    if (lift && d > 0.25 && !ry) {
      pose.matrix.elements[9] += height(z + d * 0.5) - height(z - d * 0.5);
    }
    list.push([pose.matrix.clone(), c.isColor ? c : new T.Color(c)]);
  }
  const dark = 0x2f383b,
    zinc = 0x746e62,
    amber = new T.Color(1.6, 0.47, 0.093),
    ice = new T.Color(0.3, 0.9, 1.28);
  const districts = [0x48433b, 0x475053, 0x596265, 0x777d7f, 0x939e9f];
  const paint = [0x92422a, 0x9b682e, 0x286357, 0x385677, 0xb6c4c7];
  for (let s = -0.46; s < length;) {
    const e = Math.min(s < 1 ? 1 : s < 11 ? s + 0.5 : s + 16, length);
    const end = Math.min(e, joints.find((j) => j > s) ?? length);
    const mid = (s + end) * 0.5,
      d = end - s,
      w = width(mid),
      n = gates.filter((g) => g < mid).length;
    const flare = (width(end) - width(s)) / d;
    box(
      plates,
      0,
      -0.21,
      mid,
      Math.max(width(s), width(end)) * 2,
      0.42,
      d,
      districts[n],
    );
    for (const k of [-1, 1]) {
      if (k < 0 && mid > 503 && mid < 540) continue;
      if (
        quarters.some((base) =>
          crossings.some((c) => Math.abs(mid - base - c) < 2.25),
        )
      )
        continue;
      if ((k < 0 ? shopCentres : depots).some((c) => Math.abs(c - mid) < 1.5)) {
        box(iron, k * 4.02, -0.1, mid, 0.042, 0.2, d, zinc);
        continue;
      }
      const yaw = k * Math.atan(flare);
      const full = Math.hypot(d, d * flare);
      const x = k * (w - 0.07);
      box(iron, x, -0.22, mid, 0.21, 0.73, full, paint[n], yaw);
      box(iron, x, 0.63, mid, 0.073, 0.87, full, n > 2 ? 0x718187 : dark, yaw);
      box(iron, x, 1.12, mid, 0.122, 0.085, full, zinc, yaw);
      if (d > 1) {
        for (let j = 0; j < 4; j++)
          box(
            iron,
            x,
            0.57,
            s + (d * j) / 4,
            0.14,
            1.18,
            0.125,
            n > 1 ? zinc : dark,
          );
        box(
          lights,
          x - k * 0.05,
          0.91,
          mid,
          0.041,
          0.059,
          1.13,
          n > 1 ? ice : amber,
        );
      }
    }
    s = end;
  }
  if (!ctx.state?.lobby) box(iron, 0, 0.51, length, 8, 1.1, 0.16, zinc);
  for (let s = 31; s < length; s += 48) {
    const n = gates.filter((g) => g < s).length;
    // Load-bearing piers, crossheads and staggered maintenance lamps.
    box(iron, 0, -32, s, 2.8, 61.8, 2.45, districts[n]);
    box(iron, 0, -0.93, s, 7.85, 1.14, 2.9, dark);
    if (s > parkStart && s < parkEnd) continue;
    const k = s % 96 < 48 ? 1 : -1;
    if (k < 0 && s > 503 && s < 540) continue;
    if ((k < 0 ? shopCentres : depots).some((c) => Math.abs(c - s) < 2))
      continue;
    box(iron, k * 3.94, 2.07, s, 0.16, 4.17, 0.16, paint[n]);
    box(iron, k * 3.17, 4.17, s, 1.72, 0.15, 0.24, dark);
    box(lights, k * 3.1, 4.08, s, 1.32, 0.063, 0.17, n > 1 ? ice : amber);
  }
  // Outer stair streets have a parallel smooth lane for wheels.
  for (const { a, b, height: rise, stairs } of hills) {
    if (!stairs) continue;
    const run = (b - a) * 0.36,
      n = Math.round(rise / 0.15),
      tread = run / n;
    function paving(
      x,
      z,
      w,
      d,
      y,
      dy,
      material = plates,
      color = 0x686463,
      thick = 0.22,
    ) {
      pose.position.set(x, y - thick * 0.5, z);
      pose.scale.set(w, thick, d);
      pose.rotation.set(0, 0, 0);
      pose.updateMatrix();
      pose.matrix.elements[9] = dy;
      material.push([
        pose.matrix.clone(),
        color.isColor ? color : new T.Color(color),
      ]);
    }
    for (const sign of [-1, 1]) {
      paving(sign * 28, (a + b) / 2, 4, b - a - 2 * run, rise, 0);
      for (const direction of [-1, 1]) {
        const edge = direction === 1 ? a : b;
        paving(
          sign * 27.425,
          edge + (direction * run) / 2,
          2.85,
          run,
          rise / 2,
          direction * rise,
        );
        for (let i = 0; i < n; i++) {
          const top = (rise * (i + 1)) / n,
            z = edge + direction * tread * i;
          paving(
            sign * 29.425,
            z + direction * tread * 0.5,
            1.15,
            tread,
            top,
            0,
            plates,
            0x93877b,
          );
          paving(
            sign * 29.425,
            z + direction * 0.024,
            1.15,
            0.046,
            top + 0.004,
            0,
            iron,
            0xc0995a,
            0.042,
          );
        }
        for (const u of [0, 0.5, 1]) {
          const z = edge + direction * run * u;
          paving(
            sign * 30,
            z,
            0.077,
            0.08,
            rise * u + 0.94,
            0,
            iron,
            dark,
            1.04,
          );
          paving(
            sign * 30,
            z,
            0.095,
            0.093,
            rise * u + 0.85,
            0,
            lights,
            amber,
            0.078,
          );
        }
        paving(
          sign * 30,
          edge + (direction * run) / 2,
          0.084,
          run,
          rise / 2 + 0.98,
          direction * rise,
          iron,
          zinc,
          0.08,
        );
      }
      paving(
        sign * 30,
        (a + b) / 2,
        0.084,
        b - a - 2 * run,
        rise + 0.98,
        0,
        iron,
        zinc,
        0.08,
      );
    }
  }
  const shutters = [];
  for (const [i, s] of gates.entries()) {
    for (const k of [-1, 1]) {
      box(iron, k * 3.84, 3, s, 0.51, 6.1, 2.12, paint[i]);
      box(iron, k * 3.84, 1.1, s - 1.17, 0.57, 2.2, 0.43, dark);
      box(lights, k * 3.84, 3, s - 1.11, 0.14, 1.5, 0.14, amber);
    }
    box(iron, 0, 5.85, s, 8.36, 0.88, 2.32, dark);
    box(lights, 0, 5.35, s - 1.07, 6, 0.066, 0.16, ice);
    const list = [];
    box(list, 0, 2.71, s, 7.56, 5.42, 0.37, dark);
    for (let j = 0; j < 12; j++)
      box(list, 0, 0.23 + j * 0.44, s, 7.56, 0.386, 0.42, paint[i]);
    box(list, 0, 1.84, s, 7.52, 0.1, 0.45, new T.Color(2.7, 0.073, 0.018));
    shutters.push(batch(list, new T.MeshBasicMaterial(), 'Toll ' + (i + 1)));
  }

  function batch(list, material, name) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      material,
      list.length,
    );
    mesh.name = name;
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.layers.set(ctx.layers.EXTERIOR);
    group.add(mesh);
    return mesh;
  }
  const deck = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      roughness: 0.98,
      metalness: 0.07,
      map: ctx.mats?.floorConc?.map ?? null,
      normalMap: ctx.mats?.floorConc?.normalMap ?? null,
      normalScale: new T.Vector2(1.05, 1.05),
      roughnessMap: ctx.mats?.floorConc?.roughnessMap ?? null,
      envMapIntensity: 0.42,
    }),
    { boxProj: false },
  );
  const patch = deck.onBeforeCompile;
  deck.customProgramCacheKey = () => 'causeway-setts-3';
  deck.onBeforeCompile = function (sh, renderer) {
    patch.call(this, sh, renderer);
    sh.vertexShader =
      'varying vec2 road;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n road=(instanceMatrix*vec4(position,1.)).xz;',
      );
    sh.vertexShader = sh.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec2 slabUV = (instanceMatrix*vec4(position,1.)).xz*.33;
      #ifdef USE_MAP
        vMapUv = slabUV;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = slabUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = slabUV;
      #endif
    `,
    );
    sh.fragmentShader =
      'varying vec2 road;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    #ifdef USE_MAP
      diffuseColor.rgb *= 2.4;
    #endif
    float lateral=abs(road.x);
    float edge=1.19+2.81*clamp((road.y-1.)/10.,0.,1.)-lateral;
    float detail=1.-smoothstep(35.,130.,length(vViewPosition));
    float wear=fract(52.982*fract(dot(floor(road*19.),vec2(.06711,.005838))));
    float patchiness=.5+.5*sin(road.y*1.7+sin(road.x*11.))*sin(road.x*4.2+road.y*.35);
    float light=1.-.45*smoothstep(.005,.029,abs(fract(road.y*.25)-.5));
    float drain=step(.22,edge)*step(edge,.34)*step(.2,fract(road.y*6.));
    float paint=step(.425,edge)*step(edge,.515)*step(740.,road.y);
    diffuseColor.rgb*=mix(1.,(.59+light*.43)*(.68+wear*.31+patchiness*.23)*(1.-drain*.78),detail);
    // Staggered granite setts. Dark, recessed joints and wet chamfered edges.
    vec2 stoneUV=road*vec2(3.12,5.8);
    stoneUV.x+=.49*mod(floor(stoneUV.y),2.)+.08*sin(floor(stoneUV.y)*17.);
    vec2 blockId=floor(stoneUV);
    float seed=fract(52.982*fract(dot(blockId,vec2(.06711,.005838))));
    vec2 blockLocal=abs(fract(stoneUV)-.5);
    vec2 r=max(blockLocal-vec2(.39,.335),0.)*vec2(1.73,1.);
    float bevel=length(r)+.033*wear;
    float aa=min(.13,.55*fwidth(bevel)+.012);
    float crown=1.-smoothstep(.141-aa,.167+aa,bevel);
    float stoneWeight=detail*(1.-smoothstep(10.,32.,length(vViewPosition)));
    vec3 granite=mix(vec3(.54,.63,.7),vec3(1.37,1.19,1.03),seed);
    diffuseColor.rgb*=mix(vec3(1.),granite*(.19+.89*crown+.36*smoothstep(.08,.13,bevel)*crown),stoneWeight);
    float rust=(1.-smoothstep(.2,1.1,edge+patchiness*.36))*(1.-smoothstep(350.,2140.,road.y));
    diffuseColor.rgb*=mix(vec3(1.), vec3(1.4,.53,.22),rust);
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.48,.31,.09), detail*paint*step(.22,wear)*(.38+.52*patchiness));
    `,
      );
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.39+.24*seed+.18*(1.-crown),stoneWeight);`,
    );
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      vec2 cut=sign(fract(stoneUV)-.5)*r*stoneWeight*(.5+1.7*crown);
      normal=normalize(normal+mat3(viewMatrix)*vec3(.346*cut.x-.938*cut.y,0.,.938*cut.x+.346*cut.y));`,
    );
  };
  batch(plates, deck, 'Drainage slabs');
  batch(
    iron,
    ctx.patchMaterial(
      new T.MeshStandardMaterial({
        roughness: 0.79,
        metalness: 0.32,
        map: ctx.mats?.rust?.map ?? null,
      }),
      { boxProj: false },
    ),
    'Rail and service piers',
  );
  batch(lights, new T.MeshBasicMaterial(), 'Wayfinding lamps');
  const market = buildQuarters(ctx, group, quarters, gates);
  const open = gates.map(() => false);
  const correct = constrain(ctx, open);
  return {
    update() {
      correct();
      market.update(coords(ctx.player.pos).s);
    },
    setGate(i, value) {
      open[i] = !!value;
      shutters[i].visible = !open[i];
    },
    dispose() {
      market.dispose();
      delete ctx.player.streetY;
      removeFloor();
      group.removeFromParent();
      for (const m of group.children) {
        m.material.dispose();
        m.geometry.dispose();
        m.dispose();
      }
    },
  };
}
