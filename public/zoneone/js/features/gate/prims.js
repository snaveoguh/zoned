// THE HOLLOW GATE · geometry kit. Pure JavaScript: no three, no DOM. The game builds its meshes from it and
// the offline light baker (scripts/zoneone/gate-bake.mjs, node) reads the very same primitives, so the
// lightmap the baker writes lines up with what the game draws: both run this file.
//
// A Kit holds primitives in area-local metres (x east, y up, z south):
//   box   an oriented box (centre, half sizes, a rotation), up to six faces
//   cyl   a cylinder along its local y axis (N flat sides + two caps)
//   quad  a flat card (signs, decals, window strips): receives light, casts none
// Every face of a lit primitive gets a rectangle (a "chart") in ONE lightmap atlas. A chart's edge texels
// sit exactly ON the face's edges (texel centres, not texel borders), so bilinear filtering never reads a
// neighbouring chart and the atlas needs no padding.
//
// DETERMINISM: chart sizes and the atlas packing come from sums, products and Math.ceil of the layout's own
// numbers (never from sin / cos), so every JavaScript engine packs the same atlas. `kit.hash` is checked
// against the baked lightmap's at load: a stale bake is reported, never silently mis-lit.

export const ATLAS_W = 1024;
const EPS = 1e-6;

// local face frames of a box: axis index + sign of n, u, v (u × v = n, v is "up" on the side faces)
//            n        u        v
const FACES = [
  [[0, 1], [2, -1], [1, 1]],   // +X
  [[0, -1], [2, 1], [1, 1]],   // -X
  [[1, 1], [0, 1], [2, -1]],   // +Y (top)
  [[1, -1], [0, 1], [2, 1]],   // -Y (bottom)
  [[2, 1], [0, 1], [1, 1]],    // +Z
  [[2, -1], [0, -1], [1, 1]],  // -Z
];
export const FACE_PX = 1, FACE_NX = 2, FACE_PY = 4, FACE_NY = 8, FACE_PZ = 16, FACE_NZ = 32, FACE_ALL = 63, FACE_SIDES = 51;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
// rotation matrix (row-major 3x3, columns = the local axes in world space) from yaw (about y), then pitch
// (about the local x), then roll (about the local z). Angles in radians. yaw alone covers nearly everything.
export function rot(yaw = 0, pitch = 0, roll = 0) {
  if (!yaw && !pitch && !roll) return IDENT;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // R = Ry(yaw) * Rx(pitch) * Rz(roll)
  const a = [cr, -sr, 0, sr, cr, 0, 0, 0, 1];
  const b = [1, 0, 0, 0, cp, -sp, 0, sp, cp];
  const c = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
  return mul3(c, mul3(b, a));
}
function mul3(a, b) {
  const o = new Array(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
}
// column `i` of R (the local axis i in world space) times s
const axis = (R, i, s = 1) => [R[i] * s, R[3 + i] * s, R[6 + i] * s];

export class Kit {
  constructor() {
    this.prims = [];        // { k, mat, c, h, R, ... }
    this.lamps = [];
    this.anchors = {};
    this.solids = [];       // extra colliders: [x0, y0, z0, x1, y1, z1]
    this.lm = 3;            // lightmap texels per metre for what is added next
    this.mat = 'conc';
    this.group = 'static';
    this.charts = null; this.atlasH = 0; this.hash = 0;
    this._grid = null;
  }

  // ---- primitives ----------------------------------------------------------------------------------
  // an axis-aligned box from two corners
  box(x0, y0, z0, x1, y1, z1, mat, o) {
    return this._box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2], IDENT, mat, o);
  }
  // a box given by its centre and full sizes, turned by yaw (and pitch / roll)
  obox(cx, cy, cz, sx, sy, sz, yaw, mat, o = {}) {
    return this._box([cx, cy, cz], [sx / 2, sy / 2, sz / 2], rot(yaw, o.pitch || 0, o.roll || 0), mat, o);
  }
  _box(c, h, R, mat, o = {}) {
    const p = this._prim('box', c, h, R, mat, o);
    p.faces = o.faces ?? FACE_ALL;
    return p;
  }
  // a cylinder: centre, radius, full length, `ax` = the world axis it lies along ('x' | 'y' | 'z') or a rotation
  cyl(cx, cy, cz, r, len, ax = 'y', mat, o = {}) {
    const R = Array.isArray(ax) ? ax : ax === 'x' ? rot(0, 0, -Math.PI / 2) : ax === 'z' ? rot(0, Math.PI / 2, 0) : IDENT;
    const p = this._prim('cyl', [cx, cy, cz], [r, len / 2, r], R, mat, o);
    p.n = o.n ?? 8; p.caps = o.caps ?? 3;        // caps: bit 0 = +y end, bit 1 = -y end
    return p;
  }
  // a flat card: centre, width (along u), height (along v), facing: yaw of its normal about y (0 = +z ... see rot),
  // or o.up for a card lying flat (normal +y). Lit by the lightmap unless the material is unlit; never casts.
  quad(cx, cy, cz, w, hgt, yaw, mat, o = {}) {
    const R = o.up ? rot(yaw || 0, -Math.PI / 2, 0) : rot(yaw || 0, o.pitch || 0, 0);
    const p = this._prim('quad', [cx, cy, cz], [w / 2, hgt / 2, 0], R, mat, { ...o, cast: false, solid: false, collide: false });
    p.tex = o.tex ?? null; p.uv = o.uv ?? null; p.two = !!o.two;
    return p;
  }
  _prim(k, c, h, R, mat, o) {
    const p = {
      k, c, h, R, mat: mat || this.mat, id: this.prims.length,
      lm: o.lm ?? this.lm,               // texels per metre, or 'p' = one texel for the whole primitive
      cast: o.cast ?? true,              // blocks light in the bake
      solid: o.solid ?? (o.cast ?? true),// counts as "inside" for buried-face and buried-texel tests
      collide: o.collide ?? false,
      tint: o.tint ?? null,              // [r, g, b] multiplies the albedo (vertex colour)
      emit: o.emit ?? null,              // [r, g, b] HDR radiance (unlit materials); also lights the bake
      lampHead: !!o.lampHead,            // emissive, but its light is an explicit lamp: the gather skips it
      group: o.group ?? this.group,
      keyOnly: !!o.keyOnly,              // invisible: only shapes the key light (a gobo)
      noKey: !!o.noKey,                  // does not block the key light in the bake
      wet: o.wet ?? 1,                   // 0 = never wet (indoors by fiat)
      tag: o.tag ?? null,
    };
    this.prims.push(p);
    this._grid = null;
    return p;
  }

  lamp(o) {
    const l = {
      p: o.p, col: o.col ?? [1, 1, 1], I: o.I ?? 10,   // I: irradiance at 1 m, facing the lamp
      range: o.range ?? 0,               // 0 = worked out from I
      dir: o.dir ?? null, cone: o.cone ?? null,       // spot: unit direction, [cos inner, cos outer]
      r: o.r ?? 0.12,                    // source radius (soft shadows)
      tube: o.tube ?? null,              // [dx, dy, dz]: half vector of a strip light
      group: o.group ?? 0,               // 0 = always on, 1 = the alarm lights
      spec: o.spec ?? false,             // also a highlight on wet ground at run time
      fx: o.fx ?? null,                  // run-time dressing: 'cone' | 'glare' ...
      tag: o.tag ?? null,
    };
    if (!l.range) l.range = Math.min(90, Math.sqrt(l.I * Math.max(l.col[0], l.col[1], l.col[2]) / 0.004));
    this.lamps.push(l);
    return l;
  }
  anchor(name, x, y, z, extra) { this.anchors[name] = { x, y, z, ...extra }; return this.anchors[name]; }
  collider(x0, y0, z0, x1, y1, z1) { this.solids.push([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]); }

  // ---- geometry helpers ----------------------------------------------------------------------------
  // world AABB of a primitive: [x0, y0, z0, x1, y1, z1]
  aabb(p) {
    const { c, h, R } = p;
    const ex = Math.abs(R[0]) * h[0] + Math.abs(R[1]) * h[1] + Math.abs(R[2]) * h[2];
    const ey = Math.abs(R[3]) * h[0] + Math.abs(R[4]) * h[1] + Math.abs(R[5]) * h[2];
    const ez = Math.abs(R[6]) * h[0] + Math.abs(R[7]) * h[1] + Math.abs(R[8]) * h[2];
    return [c[0] - ex, c[1] - ey, c[2] - ez, c[0] + ex, c[1] + ey, c[2] + ez];
  }
  // is the world point inside the primitive (grown by `pad`)?
  inside(p, x, y, z, pad = 0) {
    const { c, h, R } = p;
    const dx = x - c[0], dy = y - c[1], dz = z - c[2];
    const lx = R[0] * dx + R[3] * dy + R[6] * dz, ly = R[1] * dx + R[4] * dy + R[7] * dz, lz = R[2] * dx + R[5] * dy + R[8] * dz;
    if (p.k === 'cyl') return Math.abs(ly) <= h[1] + pad && lx * lx + lz * lz <= (h[0] + pad) * (h[0] + pad);
    return Math.abs(lx) <= h[0] + pad && Math.abs(ly) <= h[1] + pad && Math.abs(lz) <= h[2] + pad;
  }
  _buildGrid() {
    const cell = 6, map = new Map();
    for (const p of this.prims) {
      if (!p.solid || p.k === 'quad') continue;
      const b = this.aabb(p);
      for (let ix = Math.floor(b[0] / cell); ix <= Math.floor(b[3] / cell); ix++)
        for (let iz = Math.floor(b[2] / cell); iz <= Math.floor(b[5] / cell); iz++) {
          const key = ix * 4096 + iz; let a = map.get(key); if (!a) map.set(key, a = []); a.push(p);
        }
    }
    this._grid = { cell, map };
  }
  // is the point inside any solid primitive other than `skip`?
  buried(x, y, z, skip = null, pad = 0) {
    if (!this._grid) this._buildGrid();
    const g = this._grid, a = g.map.get(Math.floor(x / g.cell) * 4096 + Math.floor(z / g.cell));
    if (!a) return false;
    for (let i = 0; i < a.length; i++) { const p = a[i]; if (p !== skip && this.inside(p, x, y, z, pad)) return true; }
    return false;
  }

  // The faces of a primitive: { o: face centre, u, v, n: unit world axes, hu, hv: half sizes, f: face index }.
  // (cyl: the N side facets, then the caps.)
  facesOf(p) {
    const out = [], { c, h, R } = p;
    if (p.k === 'quad') {
      out.push({ o: c, u: axis(R, 0), v: axis(R, 1), n: axis(R, 2), hu: h[0], hv: h[1], f: 0 });
      return out;
    }
    if (p.k === 'box') {
      for (let f = 0; f < 6; f++) {
        if (!(p.faces & (1 << f))) continue;
        const [[na, ns], [ua, us], [va, vs]] = FACES[f];
        const n = axis(R, na, ns);
        out.push({ o: [c[0] + n[0] * h[na], c[1] + n[1] * h[na], c[2] + n[2] * h[na]], u: axis(R, ua, us), v: axis(R, va, vs), n, hu: h[ua], hv: h[va], f });
      }
      return out;
    }
    // cylinder: flat facets (the mesh is smooth-shaded by its normals; the bake treats each facet as flat)
    const N = p.n, r = h[0], hw = r * Math.sin(Math.PI / N);
    const ax = axis(R, 1);
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      // local normal (ca, 0, sa); local u = tangent (-sa, 0, ca) x ... keep u × v = n with v = axis
      const n = [R[0] * ca + R[2] * sa, R[3] * ca + R[5] * sa, R[6] * ca + R[8] * sa];
      const u = [ax[1] * n[2] - ax[2] * n[1], ax[2] * n[0] - ax[0] * n[2], ax[0] * n[1] - ax[1] * n[0]];   // v × n
      const rr = r * Math.cos(Math.PI / N);
      out.push({ o: [c[0] + n[0] * rr, c[1] + n[1] * rr, c[2] + n[2] * rr], u, v: ax, n, hu: hw, hv: h[1], f: i, side: true });
    }
    for (let e = 0; e < 2; e++) {
      if (!(p.caps & (1 << e))) continue;
      const s = e ? -1 : 1, n = [ax[0] * s, ax[1] * s, ax[2] * s];
      out.push({ o: [c[0] + n[0] * h[1], c[1] + n[1] * h[1], c[2] + n[2] * h[1]], u: axis(R, 0), v: axis(R, 2, -s), n, hu: r, hv: r, f: N + e, cap: true });
    }
    return out;
  }

  // ---- finish: cull buried faces, give every face a chart, pack the atlas ---------------------------
  finish() {
    if (this.charts) return this;
    const charts = [];
    let sig = 2166136261 >>> 0;
    const mix = (v) => { sig = Math.imul(sig ^ (v >>> 0), 16777619) >>> 0; };
    for (const p of this.prims) {
      p.live = [];           // the faces that are drawn, each with .chart (an index into charts) or -1
      if (p.keyOnly) continue;
      const lit = !p.emit && p.mat !== 'glow' && p.mat !== 'sign' && p.mat !== 'win';
      const faces = this.facesOf(p);
      let point = -1;
      for (const F of faces) {
        if (p.k !== 'quad' && p.solid && this._faceBuried(p, F)) continue;
        F.chart = -1;
        if (lit) {
          if (p.lm === 'p' || F.cap) {
            if (point < 0) { point = charts.length; charts.push({ w: 1, h: 1, prim: p.id, f: -1 }); mix(1); mix(1); }
            F.chart = point;
          } else if (F.side) {
            // every facet of a cylinder shares one strip: w texels round, h along
            if (p._strip == null) {
              const hh = Math.max(1, Math.ceil(F.hv * 2 * p.lm - EPS) + 1);
              p._strip = charts.length; charts.push({ w: p.n, h: hh === 2 && F.hv * 2 * p.lm < 0.75 ? 1 : hh, prim: p.id, f: -2 }); mix(p.n); mix(charts[p._strip].h);
            }
            F.chart = p._strip;
          } else {
            const lw = F.hu * 2 * p.lm, lh = F.hv * 2 * p.lm;
            const w = lw < 0.75 ? 1 : Math.max(2, Math.ceil(lw - EPS) + 1), hh = lh < 0.75 ? 1 : Math.max(2, Math.ceil(lh - EPS) + 1);
            F.chart = charts.length; charts.push({ w, h: hh, prim: p.id, f: F.f }); mix(w); mix(hh);
          }
        }
        p.live.push(F);
      }
    }
    // shelf packing, tallest first (stable): deterministic for a given list of sizes
    const order = charts.map((_, i) => i).sort((a, b) => charts[b].h - charts[a].h || a - b);
    let x = 0, y = 0, rowH = 0;
    for (const i of order) {
      const ch = charts[i];
      if (ch.w > ATLAS_W) throw new Error(`gate kit: a chart is ${ch.w} texels wide (the atlas is ${ATLAS_W}): lower its lm`);
      if (x + ch.w > ATLAS_W) { x = 0; y += rowH; rowH = 0; }
      ch.x = x; ch.y = y; x += ch.w; if (ch.h > rowH) rowH = ch.h;
    }
    this.charts = charts;
    this.atlasH = Math.max(4, Math.ceil((y + rowH) / 4) * 4);
    mix(charts.length); mix(this.atlasH);
    this.hash = sig;
    return this;
  }
  _faceBuried(p, F) {
    const e = 0.02, k = 0.92;
    for (let i = 0; i < 5; i++) {
      const a = i === 0 ? 0 : (i & 1 ? k : -k), b = i === 0 ? 0 : (i > 2 ? k : -k);
      const x = F.o[0] + F.u[0] * F.hu * a + F.v[0] * F.hv * b + F.n[0] * e;
      const y = F.o[1] + F.u[1] * F.hu * a + F.v[1] * F.hv * b + F.n[1] * e;
      const z = F.o[2] + F.u[2] * F.hu * a + F.v[2] * F.hv * b + F.n[2] * e;
      if (!this.buried(x, y, z, p)) return false;
    }
    return true;
  }

  // lightmap uv (in texels) of a face's corner: a, b in {-1, +1} along u, v
  chartUV(F, a, b, i) {
    if (F.chart < 0) return [0.5, 0.5];
    const ch = this.charts[F.chart];
    if (F.side) {   // cylinder facet i of n: its two edges are texel centres i and i+1 (the last wraps to a copy of the first: see sideWrap)
      const u = ch.x + 0.5 + (a < 0 ? i : i + 1) * (ch.w - 1) / ch.w;
      const v = ch.h === 1 ? ch.y + 0.5 : ch.y + 0.5 + (b < 0 ? 0 : ch.h - 1);
      return [u, v];
    }
    if (ch.w === 1 && ch.h === 1) return [ch.x + 0.5, ch.y + 0.5];
    return [ch.w === 1 ? ch.x + 0.5 : ch.x + 0.5 + (a < 0 ? 0 : ch.w - 1), ch.h === 1 ? ch.y + 0.5 : ch.y + 0.5 + (b < 0 ? 0 : ch.h - 1)];
  }

  // ---- meshes: plain typed arrays, one bucket per (group, material) ----------------------------------
  // scale(mat) = metres per texture tile. uvOf(prim) = [u0, v0, u1, v1] for cards with a `tex`.
  meshes({ scale = () => 2, uvOf = () => [0, 0, 1, 1] } = {}) {
    this.finish();
    const buckets = new Map();
    const get = (key) => { let b = buckets.get(key); if (!b) buckets.set(key, b = { key, pos: [], nrm: [], uv: [], lm: [], col: [], idx: [], tris: 0 }); return b; };
    const AW = ATLAS_W, AH = this.atlasH;
    for (const p of this.prims) {
      if (!p.live.length) continue;
      const b = get(p.group + '|' + p.mat);
      const s = scale(p.mat);
      const col = p.emit || p.tint || null;
      const texUV = p.k === 'quad' && (p.tex != null || p.uv) ? (p.uv || uvOf(p)) : null;
      for (const F of p.live) {
        const base = b.pos.length / 3;
        if (F.cap) {   // a disc: a fan round the centre
          const l = this.chartUV(F, 0, 0, 0), N = p.n;
          const put = (x, y, z) => { b.pos.push(x, y, z); b.nrm.push(F.n[0], F.n[1], F.n[2]); b.uv.push((x * F.u[0] + y * F.u[1] + z * F.u[2]) / s, (x * F.v[0] + y * F.v[1] + z * F.v[2]) / s); b.lm.push(l[0] / AW, l[1] / AH); if (col) b.col.push(col[0], col[1], col[2]); else b.col.push(1, 1, 1); };
          put(F.o[0], F.o[1], F.o[2]);
          for (let k = 0; k < N; k++) {
            const a = k / N * Math.PI * 2, ca = Math.cos(a) * F.hu, sa = Math.sin(a) * F.hu;
            put(F.o[0] + F.u[0] * ca + F.v[0] * sa, F.o[1] + F.u[1] * ca + F.v[1] * sa, F.o[2] + F.u[2] * ca + F.v[2] * sa);
          }
          for (let k = 0; k < N; k++) b.idx.push(base, base + 1 + k, base + 1 + (k + 1) % N);
          b.tris += N;
          continue;
        }
        for (let k = 0; k < 4; k++) {
          const a = k === 0 || k === 3 ? -1 : 1, bb = k < 2 ? -1 : 1;
          const x = F.o[0] + F.u[0] * F.hu * a + F.v[0] * F.hv * bb, y = F.o[1] + F.u[1] * F.hu * a + F.v[1] * F.hv * bb, z = F.o[2] + F.u[2] * F.hu * a + F.v[2] * F.hv * bb;
          b.pos.push(x, y, z);
          if (F.side) {   // smooth normals round a cylinder
            const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2], ax = F.v, t = dx * ax[0] + dy * ax[1] + dz * ax[2];
            const nx = dx - ax[0] * t, ny = dy - ax[1] * t, nz = dz - ax[2] * t, l = Math.hypot(nx, ny, nz) || 1;
            b.nrm.push(nx / l, ny / l, nz / l);
          } else b.nrm.push(F.n[0], F.n[1], F.n[2]);
          if (texUV) b.uv.push(a < 0 ? texUV[0] : texUV[2], bb < 0 ? texUV[1] : texUV[3]);
          else if (F.side) b.uv.push((F.f + (a < 0 ? 0 : 1)) / p.n * Math.max(1, Math.round(2 * Math.PI * p.h[0] / s)), (x * F.v[0] + y * F.v[1] + z * F.v[2]) / s);
          else b.uv.push((x * F.u[0] + y * F.u[1] + z * F.u[2]) / s, (x * F.v[0] + y * F.v[1] + z * F.v[2]) / s);
          const l = this.chartUV(F, a, bb, F.f);
          b.lm.push(l[0] / AW, l[1] / AH);
          if (col) b.col.push(col[0], col[1], col[2]); else b.col.push(1, 1, 1);
        }
        b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        if (p.two) b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        b.tris += p.two ? 4 : 2;
      }
    }
    const out = [];
    for (const b of buckets.values()) {
      const [group, mat] = b.key.split('|');
      out.push({ group, mat, tris: b.tris, pos: new Float32Array(b.pos), nrm: new Float32Array(b.nrm), uv: new Float32Array(b.uv), lm: new Float32Array(b.lm), col: new Float32Array(b.col), idx: new Uint32Array(b.idx) });
    }
    return out;
  }

  // every collider, area-local: [x0, y0, z0, x1, y1, z1]
  colliders() {
    const out = this.solids.slice();
    for (const p of this.prims) if (p.collide) out.push(this.aabb(p));
    return out;
  }

  // Rain shelter: the height of the highest solid top over each cell of an n x n grid (or -1e9: open ground
  // has its own top). Used by the rain (no streaks under a roof) and tested by the node tests.
  roofMap(x0, z0, x1, z1, n) {
    const h = new Float32Array(n * n).fill(-1e9);
    const sx = (x1 - x0) / n, sz = (z1 - z0) / n;
    for (const p of this.prims) {
      if (!p.cast || p.k === 'quad' || p.keyOnly) continue;
      const b = this.aabb(p);
      const i0 = Math.max(0, Math.floor((b[0] - x0) / sx)), i1 = Math.min(n - 1, Math.floor((b[3] - x0) / sx));
      const j0 = Math.max(0, Math.floor((b[2] - z0) / sz)), j1 = Math.min(n - 1, Math.floor((b[5] - z0) / sz));
      const flat = p.R === IDENT;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * sx, z = z0 + (j + 0.5) * sz;
        if (!flat && !this._overFootprint(p, x, z)) continue;
        if (b[4] > h[j * n + i]) h[j * n + i] = b[4];
      }
    }
    return h;
  }
  // is (x, z) under/over the primitive's footprint? (exact for boxes turned about y; the AABB otherwise)
  _overFootprint(p, x, z) {
    const R = p.R;
    if (Math.abs(R[4] - 1) > 1e-6) return true;
    const dx = x - p.c[0], dz = z - p.c[2];
    const lx = R[0] * dx + R[6] * dz, lz = R[2] * dx + R[8] * dz;
    if (p.k === 'cyl') return lx * lx + lz * lz <= p.h[0] * p.h[0];
    return Math.abs(lx) <= p.h[0] && Math.abs(lz) <= p.h[2];
  }
}
