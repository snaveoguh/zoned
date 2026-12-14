// Geometry builder + the flat (top floor, flat 21C, Holloway Heights).
// Everything is real-scale metres. Local coords: x east, y up, z south; the
// flat's interior floor spans x 0..13, z 0..9 and sits FLOOR_Y above the water.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SCALE } from './materials.js';

export const FLOOR_Y = 60;          // 21st floor
export const CEIL = 2.45;           // UK council flat ceiling
export const FLAT = { x0: 0, x1: 13, z0: 0, z1: 9 };

function worldUV(g, scale) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = z; }
    else if (nx >= nz) { u = z * Math.sign(n.getX(i) || 1); v = y; }
    else { u = -x * Math.sign(n.getZ(i) || 1); v = y; }
    uv.setXY(i, u / scale, v / scale);
  }
  uv.needsUpdate = true;
}

export class Builder {
  // `colliders` is only passed by fork(): a fork shares its parent's collider list.
  constructor(mats, origin, colliders = []) {
    this.mats = mats; this.o = origin; this.parts = {}; this.extra = [];
    // THE collider list: world-space AABBs (THREE.Box3), in the order they were added. The player walks
    // against this very array (player.js), so it is never replaced, only added to and removed from:
    // addCollider / addColliderLocal / removeCollider. (Read-only property: assigning to it throws.)
    Object.defineProperty(this, 'colliders', { value: colliders, enumerable: true });
    this.made = [];       // the colliders THIS builder added (what dispose() takes back out)
    this.meshes = [];     // the meshes THIS builder built
    this.sealed = false;  // the level's own builder is sealed once the flat is built: features fork() it
  }

  // ---- colliders at runtime (CONTRACT.md "Colliders")
  // A world-space THREE.Box3. The box you pass IS the handle: keep it to remove it, move it by changing
  // its min / max (the player reads them every frame). Returns the box.
  addCollider(box) { this.colliders.push(box); this.made.push(box); return box; }
  // The same from flat-local metres (the coordinates box() takes). Returns the new Box3.
  addColliderLocal(x0, y0, z0, x1, y1, z1) {
    return this.addCollider(new THREE.Box3(
      new THREE.Vector3(this.o.x + x0, this.o.y + y0, this.o.z + z0),
      new THREE.Vector3(this.o.x + x1, this.o.y + y1, this.o.z + z1)));
  }
  // Take a collider back out (the Box3 that addCollider / addColliderLocal / box() returned). True if it was there.
  removeCollider(box) {
    const j = this.made.indexOf(box); if (j >= 0) this.made.splice(j, 1);
    const i = this.colliders.indexOf(box); if (i >= 0) this.colliders.splice(i, 1);
    return i >= 0;
  }
  // Nearest hit of a ray against the colliders (slab test), or `max` if nothing is nearer. `dir` is unit
  // length. A ray that starts inside a box does not hit that box. This is also the camera's and anyone's
  // line-of-sight test.
  rayDist(o, dir, max) {
    let t = max;
    for (const b of this.colliders) {
      let t0 = 0, t1 = t;
      for (const a of ['x', 'y', 'z']) {
        const inv = 1 / (dir[a] || 1e-9);
        let n = (b.min[a] - o[a]) * inv, f = (b.max[a] - o[a]) * inv;
        if (n > f) [n, f] = [f, n];
        t0 = Math.max(t0, n); t1 = Math.min(t1, f);
        if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 > 0) t = Math.min(t, t0);
    }
    return t;
  }

  // ---- a builder of your own (what features use; the level's builder is sealed)
  // Same origin, same collider list, same materials (plus `mats`: extra materials by key, yours only).
  // box() / wall() / obox() / cyl() then build(scene); dispose() takes out everything it made.
  fork(mats) {
    return new Builder(mats ? Object.assign(Object.create(this.mats), mats) : this.mats, this.o, this.colliders);
  }
  seal() { this.sealed = true; return this; }
  dispose() {
    if (this.sealed) throw new Error('[zone one] the level builder cannot be disposed');
    for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    for (const c of this.made) { const i = this.colliders.indexOf(c); if (i >= 0) this.colliders.splice(i, 1); }
    this.meshes.length = 0; this.made.length = 0; this.parts = {};
  }

  _push(key, g) {
    if (this.sealed) throw new Error('[zone one] the level builder is sealed: build with ctx.builder.fork()');
    if (!this.mats[key]) throw new Error(`[zone one] builder: no material "${key}"`);
    (this.parts[key] ||= []).push(g);
  }
  // axis aligned box in local coords (min, max). Returns its collider (a Box3), or null if it has none.
  box(x0, y0, z0, x1, y1, z1, key, opt = {}) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    if (w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return null;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(this.o.x + x0 + w / 2, this.o.y + y0 + h / 2, this.o.z + z0 + d / 2);
    worldUV(g, opt.scale ?? SCALE[key] ?? 2);
    this._push(key, g);
    return opt.collide !== false ? this.addColliderLocal(x0, y0, z0, x1, y1, z1) : null;
  }
  // rotated box (props, debris) — no collider unless asked. Returns its collider, or null.
  obox(cx, cy, cz, w, h, d, ry, key, opt = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (opt.rx) g.rotateX(opt.rx);
    if (opt.rz) g.rotateZ(opt.rz);
    g.rotateY(ry);
    g.translate(this.o.x + cx, this.o.y + cy, this.o.z + cz);
    worldUV(g, opt.scale ?? SCALE[key] ?? 1);
    this._push(key, g);
    if (!opt.collide) return null;
    g.computeBoundingBox(); return this.addCollider(g.boundingBox.clone());
  }
  cyl(cx, cy, cz, r, h, key, opt = {}) {
    const g = new THREE.CylinderGeometry(opt.r2 ?? r, r, h, opt.seg ?? 16, 1, opt.open ?? false);
    if (opt.rx) g.rotateX(opt.rx);
    if (opt.rz) g.rotateZ(opt.rz);
    g.translate(this.o.x + cx, this.o.y + cy, this.o.z + cz);
    this._push(key, g);
  }
  // A wall along X (at z = c, thickness t) or along Z (at x = c), with rectangular openings
  // given as [a0, a1, y0, y1] in the wall's own (along, up) coords.
  wall(axis, c, t, a0, a1, y0, y1, key, openings = [], opt = {}) {
    const as = new Set([a0, a1]), ys = new Set([y0, y1]);
    for (const o of openings) { as.add(Math.max(a0, Math.min(a1, o[0]))); as.add(Math.max(a0, Math.min(a1, o[1]))); ys.add(Math.max(y0, Math.min(y1, o[2]))); ys.add(Math.max(y0, Math.min(y1, o[3]))); }
    const A = [...as].sort((p, q) => p - q), Y = [...ys].sort((p, q) => p - q);
    // merge cells column by column (keeps triangle count low)
    for (let i = 0; i < A.length - 1; i++) {
      const am = (A[i] + A[i + 1]) / 2;
      let start = null;
      for (let j = 0; j < Y.length - 1; j++) {
        const ym = (Y[j] + Y[j + 1]) / 2;
        const hole = openings.some((o) => am > o[0] && am < o[1] && ym > o[2] && ym < o[3]);
        if (!hole && start === null) start = Y[j];
        if ((hole || j === Y.length - 2) && start !== null) {
          const top = hole ? Y[j] : Y[j + 1];
          if (axis === 'x') this.box(A[i], start, c - t / 2, A[i + 1], top, c + t / 2, key, opt);
          else this.box(c - t / 2, start, A[i], c + t / 2, top, A[i + 1], key, opt);
          start = null;
        }
      }
    }
  }
  // One merged mesh per material for everything added since the last build(). Returns the new meshes.
  build(scene) {
    const meshes = [];
    for (const [key, list] of Object.entries(this.parts)) {
      const geo = mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g), false);
      const m = new THREE.Mesh(geo, this.mats[key]);
      m.castShadow = m.receiveShadow = true;
      m.name = key;
      scene.add(m); meshes.push(m);
    }
    this.parts = {};
    for (const m of meshes) this.meshes.push(m);
    return meshes;
  }
}

// ------------------------------------------------------------------ the flat
export const ROOF_HOLES = [
  [1.3, 2.3, 1.1, 2.1],   // kitchen: drips into the puddle
  [2.4, 3.9, 5.9, 7.3],   // living room
  [9.8, 11.6, 6.1, 7.7],  // bedroom
];
export const SINK = { x: 0.62, y: 0.88, z: 1.65 };
export const MATTRESS = { x: 4.6, z: 7.6 };

export function buildFlat(B) {
  const H = CEIL, T = 0.3, t = 0.11;
  const { x1: X, z1: Z } = FLAT;
  // floor slabs per room (different finishes)
  B.box(0, -0.3, 0, 4.2, 0, 3.4, 'floorTile');            // kitchen
  B.box(6, -0.3, 0, 9, 0, 3.4, 'floorTile');              // bathroom
  B.box(0, -0.3, 3.4, 6, 0, Z, 'floorWood');              // living (old boards, lino long gone)
  B.box(4.2, -0.3, 0, 6, 0, 3.4, 'floorConc');            // lobby
  B.box(6, -0.3, 3.4, X, 0, 4.8, 'floorConc');            // hall
  B.box(6, -0.3, 4.8, X, 0, Z, 'floorConc');              // bedroom 1
  B.box(9, -0.3, 0, X, 0, 3.4, 'floorWood');              // bedroom 2
  // ceiling slab with holes, roof above
  B.wall('y', 0, 0, 0, 0, 0, 0, 'ceiling'); // no-op keeps API tidy
  ceilingWithHoles(B, H, ROOF_HOLES);
  // external walls (inside face paint, outside a facade skin)
  const W = [
    // west x=0: kitchen window, two living windows
    ['z', -T / 2, [[0.8, 2.6, 1.0, 2.15], [3.9, 6.15, 0.35, 2.2], [6.55, 8.7, 0.35, 2.2]], 'wallPaper'],
    // east x=X
    ['z', X + T / 2, [[1.0, 2.5, 0.9, 2.15], [6.0, 7.8, 0.9, 2.15]], 'wallPaint'],
  ];
  for (const [ax, c, op, key] of W) {
    B.wall('z', c, T, -T, Z + T, -0.3, H + 0.3, key, op);
    B.wall('z', c + (c < 1 ? -T / 2 - 0.02 : T / 2 + 0.02), 0.04, -T - 0.04, Z + T + 0.04, -0.3, H + 0.3, 'facade', op, { collide: false });
  }
  const N = [[4.6, 5.55, 0, 2.05], [7.6, 8.4, 1.6, 2.1], [10.0, 12.0, 0.9, 2.15]];
  const S = [[0.8, 5.2, 0.9, 2.2], [7.5, 12.0, 0.9, 2.2]];
  B.wall('x', -T / 2, T, 0, X, -0.3, H + 0.3, 'wallPaint', N);
  B.wall('x', -T - 0.02, 0.04, -0.04, X + 0.04, -0.3, H + 0.3, 'facade', N, { collide: false });
  B.wall('x', Z + T / 2, T, 0, X, -0.3, H + 0.3, 'wallPaint', S);
  B.wall('x', Z + T + 0.02, 0.04, -0.04, X + 0.04, -0.3, H + 0.3, 'facade', S, { collide: false });
  // interior walls (door openings 0.85 x 2.0, two have no door any more)
  B.wall('x', 3.4, t, 0, 4.2, 0, H, 'wallPaper', [[2.6, 3.5, 0, 2.0]]);         // kitchen | living
  B.wall('z', 4.2, t, 0, 3.4, 0, H, 'wallTile', [[2.2, 3.2, 0, 2.0]]);          // kitchen | lobby
  B.wall('z', 6, t, 0, 3.4, 0, H, 'wallPaint');                                   // lobby | bathroom
  B.wall('z', 6, t, 4.8, Z, 0, H, 'wallPaper');                                   // living | bedroom
  B.wall('x', 3.4, t, 6, X, 0, H, 'wallPaint', [[7.0, 7.8, 0, 2.0], [10.5, 11.3, 0, 2.0]]); // hall north
  B.wall('x', 4.8, t, 6, X, 0, H, 'wallPaint', [[8.5, 9.35, 0, 2.0]]);           // hall south
  B.wall('z', 9, t, 0, 3.4, 0, H, 'wallTile');                                    // bathroom | bed2
  // tiled splashbacks in the kitchen
  B.box(0, 0.9, 0.0, 0.03, 1.55, 3.4, 'wallTile', { collide: false });
  // skirting
  for (const [a, b, z] of [[0, 4.2, 3.34], [6, X, 3.34], [6, X, 4.86]]) B.box(a, 0, z - 0.012, b, 0.09, z + 0.012, 'frame', { collide: false });
  windows(B, X, Z, T);
  stairwell(B, T);
}

function ceilingWithHoles(B, H, holes) {
  // slab as an x-strip decomposition around the holes
  const xs = new Set([-0.3, FLAT.x1 + 0.3]), zs = new Set([-0.3, FLAT.z1 + 0.3]);
  for (const h of holes) { xs.add(h[0]); xs.add(h[1]); zs.add(h[2]); zs.add(h[3]); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const xm = (X[i] + X[i + 1]) / 2, zm = (Z[j] + Z[j + 1]) / 2;
    if (holes.some((h) => xm > h[0] && xm < h[1] && zm > h[2] && zm < h[3])) continue;
    B.box(X[i], H, Z[j], X[i + 1], H + 0.3, Z[j + 1], 'ceiling');
  }
  // broken edges: rebar + hanging slab chunks round each hole
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const h of holes) {
    for (let k = 0; k < 14; k++) {
      const side = k % 4, f = r();
      const x = side < 2 ? h[0] + f * (h[1] - h[0]) : (side === 2 ? h[0] : h[1]);
      const z = side >= 2 ? h[2] + f * (h[3] - h[2]) : (side === 0 ? h[2] : h[3]);
      B.cyl(x, H + 0.1 - r() * 0.2, z, 0.006, 0.4 + r() * 0.5, 'rust', { rx: (r() - 0.5) * 2, rz: (r() - 0.5) * 2, seg: 5 });
      if (r() < 0.4) B.obox(x, H - 0.05, z, 0.25 + r() * 0.3, 0.08, 0.2 + r() * 0.2, r() * 6, 'ceiling', { rx: (r() - .5) * 0.8 });
    }
  }
}

function windowFrame(B, axis, c, a0, a1, y0, y1, broken) {
  const f = 0.06, d = 0.07;
  const bx = (A0, Y0, A1, Y1) => axis === 'z'
    ? B.box(c - d / 2, Y0, A0, c + d / 2, Y1, A1, 'frame', { collide: false })
    : B.box(A0, Y0, c - d / 2, A1, Y1, c + d / 2, 'frame', { collide: false });
  bx(a0, y0, a1, y0 + f); bx(a0, y1 - f, a1, y1); bx(a0, y0, a0 + f, y1); bx(a1 - f, y0, a1, y1);
  const mid = (a0 + a1) / 2;
  if (a1 - a0 > 1.2) bx(mid - f / 2, y0, mid + f / 2, y1);
  if (!broken) { const ym = y0 + (y1 - y0) * 0.72; bx(a0, ym - f / 2, a1, ym + f / 2); }
  // sill
  if (axis === 'z') B.box(c - 0.2, y0 - 0.04, a0 - 0.05, c + 0.2, y0, a1 + 0.05, 'frame', { collide: false });
  else B.box(a0 - 0.05, y0 - 0.04, c - 0.2, a1 + 0.05, y0, c + 0.2, 'frame', { collide: false });
}

export const GLASS = [];   // panes still in their frames: [axis, c, a0, a1, y0, y1]
function windows(B, X, Z) {
  windowFrame(B, 'z', 0, 0.8, 2.6, 1.0, 2.15, false);
  windowFrame(B, 'z', 0, 3.9, 6.15, 0.35, 2.2, true);
  windowFrame(B, 'z', 0, 6.55, 8.7, 0.35, 2.2, false);
  windowFrame(B, 'x', Z, 0.8, 5.2, 0.9, 2.2, true);
  windowFrame(B, 'x', Z, 7.5, 12.0, 0.9, 2.2, false);
  windowFrame(B, 'x', 0, 10.0, 12.0, 0.9, 2.15, false);
  windowFrame(B, 'x', 0, 7.6, 8.4, 1.6, 2.1, false);
  windowFrame(B, 'z', X, 1.0, 2.5, 0.9, 2.15, false);
  windowFrame(B, 'z', X, 6.0, 7.8, 0.9, 2.15, true);
  GLASS.push(['z', 0, 0.86, 1.67, 1.06, 2.09], ['z', 0, 6.61, 7.6, 1.6, 2.14], ['x', Z, 7.56, 9.7, 0.96, 2.14],
    ['x', 0, 10.06, 10.97, 0.96, 2.09], ['z', X, 1.06, 2.44, 0.96, 2.09], ['x', 0, 7.66, 8.34, 1.66, 2.04]);
}

function stairwell(B, T) {
  // landing behind the front door: concrete box, dark, and the door itself boarded shut
  B.box(3.6, -0.3, -3.2, 6.5, 0, -T, 'floorConc');
  B.box(3.4, -0.3, -3.4, 3.6, 2.8, -T, 'wallPlaster');
  B.box(6.5, -0.3, -3.4, 6.7, 2.8, -T, 'wallPlaster');
  B.box(3.4, -0.3, -3.6, 6.7, 2.8, -3.4, 'wallPlaster');
  B.box(3.4, 2.45, -3.6, 6.7, 2.8, -T, 'ceiling');
  // door, ajar 20 degrees, plus planks across the frame
  B.obox(4.62 + 0.42 * Math.cos(0.35), 1.02, -0.18 - 0.42 * Math.sin(0.35), 0.86, 2.02, 0.045, -0.35, 'cupboard', { collide: true });
  for (const y of [0.55, 1.2, 1.75]) B.obox(5.07, y, 0.05, 1.25, 0.14, 0.03, 0, 'cupboard', { rz: (y - 1.1) * 0.12, scale: 0.8, collide: y < 1 });
}
