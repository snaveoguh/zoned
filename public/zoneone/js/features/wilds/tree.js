import * as T from 'three';

// The soundings tree. Local origin at ground level. One static batch for the
// whole settlement and crown, including the billow weights of individual leaves.
const { PI, cos, sin } = Math,
  tau = 2 * PI;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const polar = (a, r, y) => vec(cos(a) * r, y, sin(a) * r);
const timber = [0.34, 0.146, 0.057],
  dark = [0.106, 0.046, 0.021],
  bark = [0.186, 0.092, 0.055],
  teak = [0.49, 0.245, 0.105],
  cord = [0.56, 0.376, 0.191],
  iron = [0.028, 0.037, 0.04],
  fire = [5.5, 1.76, 0.28],
  jade = [0.085, 2.67, 1.67];
const dye = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function village() {
  let state = 71351;
  const rnd = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const verts = [],
    face = [],
    hue = [],
    wind = [],
    uv = [];
  function vertex(p, c, u = 0, v = 0, w = 0) {
    verts.push(p.x, p.y, p.z);
    hue.push(...c);
    uv.push(u, v);
    wind.push(w);
    return wind.length - 1;
  }
  function quad(a, b, c, d) {
    face.push(a, b, d, b, c, d);
  }
  // Transport a ring frame along a bent and tapering centreline. Wound ribs
  // divide into fine grooves in the material, rather than tiled bark images.
  function limb(points, radii, color, n = 7, flute = 0) {
    let length = 0,
      side = vec(0, 0, 1);
    points.forEach((p, i) => {
      const axis = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize();
      if (Math.abs(side.dot(axis)) > 0.98)
        side = Math.abs(axis.x) < 0.9 ? vec(1, 0, 0) : vec(0, 1, 0);
      side.addScaledVector(axis, -side.dot(axis)).normalize();
      const up = new T.Vector3().crossVectors(axis, side);
      if (i) length += p.distanceTo(points[i - 1]);
      for (let j = 0; j <= n; j++) {
        const a = (tau * j) / n;
        const phase = a * 13 + length * 0.28 + 0.5 * sin(a * 4 - length * 0.38);
        const d =
          flute *
          (sin(phase) +
            0.57 * cos(phase * 2) +
            0.23 * sin(a * 19 + length * 0.5));
        const r = radii[i] * (1 + d);
        const q = p
          .clone()
          .addScaledVector(side, cos(a) * r)
          .addScaledVector(up, sin(a) * r);
        const k = vertex(q, dye(color, 1 + 3.8 * d), a * radii[0], length);
        if (i && j) quad(k - n - 2, k - n - 1, k, k - 1);
      }
    });
  }
  function rail(p, q, r, c, n = 5) {
    limb([p, q], [r, r], c, n);
  }
  function lantern(p, r = 0.21, c = fire) {
    const levels = [-0.99, -0.85, -0.53, 0, 0.55, 0.86, 0.99];
    limb(
      levels.map((t) => p.clone().add(vec(0, t * r * 1.42, 0))),
      [0.58, 0.72, 0.94, 1, 0.94, 0.72, 0.58].map((x) => x * r),
      c,
      10,
    );
    for (const t of [-1, 0, 1]) {
      const q = p.clone().add(vec(0, t * r * 1.32, 0));
      rail(
        q,
        q.clone().add(vec(0, r * (t ? 0.28 : 0.086), 0)),
        r * (t ? 0.81 : 1.04),
        iron,
        10,
      );
    }
    rail(p, p.clone().add(vec(0, -r * 2.26, 0)), r * 0.079, cord);
  }
  function sag(a, b, drop, r, color) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      pts.push(
        a
          .clone()
          .lerp(b, t)
          .add(vec(0, -drop * 4 * t * (1 - t), 0)),
      );
    }
    limb(
      pts,
      pts.map(() => r),
      color,
      4,
    );
    return pts[3];
  }
  function planks(a, b, inner, outer, y, c) {
    const pa = polar(a, inner, y),
      pb = polar(b, inner, y),
      pc = polar(b, outer, y),
      pd = polar(a, outer, y);
    const l = outer - inner,
      w = (b - a) * outer;
    quad(
      vertex(pa, c, 0, 0),
      vertex(pb, c, w, 0),
      vertex(pc, c, w, l),
      vertex(pd, c, 0, l),
    );
  }
  const trunk = [],
    widths = [];
  for (let i = 0; i <= 44; i++) {
    const r =
      i < 24
        ? 2.01 + 0.81 * Math.exp(-i * 0.29)
        : 2.01 * Math.pow(Math.max(0.01, (45 - i) / 21), 0.72);
    const sway = 0.13 + Math.max(i - 29, 0) * 0.076;
    trunk.push(vec(sin(i * 0.31) * sway, i - 0.08, cos(i * 0.22) * sway));
    widths.push(r);
  }
  limb(trunk, widths, bark, 80, 0.077);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14;
    if (Math.abs(a - PI / 2) < 0.42) continue;
    limb(
      [
        polar(a, 1.64, 4 + rnd() * 3),
        polar(a + 0.18, 2.09, 1.92),
        polar(a, 3.08, 0.53),
        polar(a - 0.12, 4.2 + rnd(), -0.22),
      ],
      [0.35, 0.69, 0.45, 0.1],
      bark,
      10,
      0.07,
    );
  }
  // Several heights of forked boughs leave a hollow of daylight above the roofs.
  function spray(p, s) {
    const angle = rnd() * tau,
      length = 1.05 + s * 0.46;
    for (let j = 0; j < 8; j++) {
      const a = angle + j * 2.4;
      const q = p
        .clone()
        .add(polar(a, length * (0.66 + 0.41 * rnd()), rnd() * 0.95 - 0.38));
      const mid = p
          .clone()
          .lerp(q, 0.52)
          .add(vec(0, 0.12, 0)),
        side = polar(a + PI / 2, length * (0.135 + 0.13 * rnd()), 0.15);
      const c = dye(
        [0.102, 0.421, 0.159],
        (0.57 + 0.95 * rnd()) * (0.7 + 0.2 * s),
      );
      if (rnd() < 0.16) {
        c[0] *= 2.6;
        c[2] *= 0.57;
      }
      const base = vertex(p, dye(c, 0.41), 0, 0, 0.19);
      const tip = vertex(q, c, 0.5, 1, 0.92);
      const left = vertex(mid.clone().sub(side), c, 0, 0.5, 0.63);
      const right = vertex(mid.clone().add(side), dye(c, 0.8), 1, 0.5, 0.63);
      quad(base, left, tip, right);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.399,
      h = 29 + Math.floor(i * 0.78),
      r = 12.5 - i * 0.38 + rnd() * 1.76;
    const elbow = polar(a + 0.18, r * 0.44, h + 3.32);
    const fork = polar(a, r * 0.69, h + 4.77);
    limb(
      [
        trunk[h],
        polar(a - 0.08, 2, h + 1.7),
        elbow,
        fork,
        polar(a - 0.29, r, h + 7.1),
      ],
      [1.03, 0.87, 0.64, 0.43, 0.084],
      bark,
      10,
      0.046,
    );
    for (let j = 0; j < 4; j++) {
      const dir = a + (j - 1.5) * 0.232;
      const tip = polar(
        dir,
        r * (0.76 + 0.34 * rnd()),
        h + 5.18 + rnd() * 2.34,
      );
      limb(
        [
          j === 0 ? elbow : fork,
          tip
            .clone()
            .lerp(fork, 0.38)
            .add(vec(0, -0.57, 0)),
          tip,
        ],
        [0.28, 0.19, 0.067],
        bark,
        7,
      );
      for (let k = 0; k < 21; k++) {
        const theta = rnd() * tau,
          dist = Math.sqrt(rnd()),
          level = (1 - dist) * 1.93 + rnd() * 1.43 - 0.44;
        spray(tip.clone().add(polar(theta, dist * 2.97, level)), level);
      }
      if (i < 9) {
        const end = tip.clone().add(vec(0.29, -4 - 6 * rnd(), 0.31));
        rail(tip, end, 0.026, [0.044, 0.118, 0.064], 4);
        for (let k = 1; k <= 7; k++) {
          const p = tip.clone().lerp(end, k / 7),
            c = [0.14, 0.34, 0.075];
          const v = p.clone().add(vec(0.09, -0.49, 0.08));
          quad(
            vertex(p, c),
            vertex(v.clone().add(vec(0.19, 0, 0.1)), c),
            vertex(v.clone().add(vec(0.04, -0.31, 0)), c, 0, 0, 0.41),
            vertex(v.clone().sub(vec(0.14, 0, 0.1)), c),
          );
        }
      }
    }
  }
  // The hardwood walking surface is made of three staggered rings of boards.
  for (let k = 0; k < 3; k++) {
    const n = [76, 133, 203][k];
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + 0.5)) / n,
        b = (tau * (j + 1.5)) / n;
      // The last half metre of the climb moves outward onto this lip.
      const inner =
        k === 0 && Math.abs((a + b) / 2 - PI / 2) < 0.19 ? 4.05 : 1.8 + 3.4 * k;
      planks(a, b, inner, 5.2 + 3.4 * k, 23.98, dark);
      planks(
        a + 0.00078,
        b - 0.00078,
        inner + 0.014,
        5.19 + 3.4 * k,
        24,
        dye(teak, 0.69 + 0.42 * rnd()),
      );
    }
  }
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36,
      b = ((j + 1) * tau) / 36;
    const A = (r, h) => polar(a, r, h),
      B = (r, h) => polar(b, r, h);
    rail(A(12, 23.78), B(12, 23.78), 0.22, dark, 7);
    rail(A(11.78, 23.5), A(11.78, 25.14), 0.086, timber, 6);
    for (const y of [24.48, 24.98])
      sag(A(11.78, y), B(11.78, y), 0.127, 0.028, cord);
    if (j % 3 === 0) lantern(A(11.78, 25.39), 0.167, j % 6 ? fire : jade);
    if (j % 2) continue;
    rail(A(1.8, 23.72), A(12, 23.72), 0.23, timber);
    if (Math.abs(a - PI / 2) > 0.34) {
      rail(A(1.76, 17.84), A(10, 23.68), 0.225, dark, 7);
      const tie = A(2, 30.28);
      rail(tie, A(11.96, 23.71), 0.044, cord);
    }
  }
  for (const sign of [-1, 1])
    rail(vec(0.49 * sign, 0, 3.3), vec(0.49 * sign, 25, 3.3), 0.069, teak, 7);
  for (let i = 1; i < 80; i++) {
    const h = i * 0.3;
    rail(
      vec(-0.51, h, 3.3),
      vec(0.51, h, 3.3),
      0.044,
      i % 10 === 0 ? jade : teak,
      6,
    );
    if (i % 16 === 1) lantern(vec(0.76, h + 0.71, 3.26), 0.163);
  }
  // Roundhouses have an open inward-facing doorway and a flared copper roof.
  const roofs = [
    [0.039, 0.256, 0.246],
    [0.56, 0.109, 0.051],
    [0.063, 0.177, 0.244],
    [0.505, 0.247, 0.071],
  ];
  [0, PI / 3, PI, (4 * PI) / 3].forEach((a, index) => {
    const sky = roofs[index],
      o = polar(a, 9.3, 24);
    const h = 2.68 + index * 0.167;
    const at = (t, r, y) => o.clone().add(polar(a + PI + t, r, y));
    for (let j = -18; j < 18; j++) {
      const u = (j * tau) / 36,
        v = ((j + 1) * tau) / 36;
      const glass = Math.abs(j + 0.5) > 3 && Math.abs(j + 0.5) < 7;
      const board = dye(teak, 0.59 + rnd() * 0.46);
      const panel = (lo, hi, r1, r2, c) => {
        const l = hi - lo;
        quad(
          vertex(at(u, r1, lo), c, 0, 0),
          vertex(at(u, r2, hi), c, 0, l),
          vertex(at(v, r2, hi), c, 0.4, l),
          vertex(at(v, r1, lo), c, 0.4, 0),
        );
      };
      if (Math.abs(j + 0.5) < 2) panel(2.16, h, 1.94, 1.94, board);
      else if (glass) {
        panel(0, 0.86, 1.94, 1.94, board);
        panel(0.86, 1.98, 1.94, 1.94, [2.01, 0.86, 0.261]);
        panel(1.98, h, 1.94, 1.94, board);
        rail(at(u, 1.98, 1.44), at(v, 1.98, 1.44), 0.036, dark, 4);
      } else panel(0, h, 1.94, 1.94, board);
      rail(at(u, 1.95, 0), at(u, 1.95, h), j % 3 ? 0.028 : 0.069, dark, 4);
      rail(at(u, 2.43, h - 0.28), at(v, 2.43, h - 0.28), 0.079, iron);
      for (let k = 0; k < 4; k++) {
        const r = 2.56 - k * 0.607;
        panel(
          h - 0.29 + k * 0.33,
          h + 0.11 + k * 0.33,
          r,
          r - 0.715,
          dye(sky, 0.68 + rnd() * 0.59),
        );
      }
    }
    rail(at(0, 0, h), at(0, 0, h + 2), 0.143, dark);
    lantern(at(0, 0, h + 2.2), 0.23, jade);
    for (const d of [-1, 1]) {
      const pin = at(d * 0.49, 2.24, h - 0.24);
      const end = pin.clone().add(vec(0, -0.63, 0));
      rail(pin, end, 0.024, iron);
      lantern(end, 0.16);
    }
    const midpoint = sag(
      at(0, 1.8, h + 0.78),
      polar(a + 0.51, 2.14, 29.91),
      0.68,
      0.026,
      cord,
    );
    lantern(midpoint, 0.21);
  });
  for (const x of [-4.86, -3.14])
    rail(vec(x, 24, 6.1), vec(x, 24.39, 6.1), 0.128, dark, 6);
  for (let j = 0; j < 3; j++) {
    const z = 5.91 + j * 0.19;
    quad(
      vertex(vec(-5, 24.46, z), teak),
      vertex(vec(-5, 24.46, z + 0.18), teak),
      vertex(vec(-3, 24.46, z + 0.18), teak),
      vertex(vec(-3, 24.46, z), teak),
    );
  }
  const g = new T.BufferGeometry();
  for (const [name, data, size] of [
    ['position', verts, 3],
    ['tone', hue, 3],
    ['gust', wind, 1],
    ['uv', uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(data, size));
  g.setIndex(face);
  g.computeVertexNormals();
  return g;
}

export function tree(ctx) {
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { clock },
    vertexShader: `
    attribute float gust; attribute vec3 tone;
    uniform float clock;
    varying vec3 shade,loc,n,world;
    varying vec2 board;
    void main(){
      vec3 p=position;
      float breeze=sin(clock*1.34+p.z*.29+p.y*.43)+.47*sin(clock*3.8+p.x*.92);
      p.x+=breeze*(gust*.29+.26*smoothstep(31.,48.,p.y));
      p.y+=gust*.12*sin(clock*2.38+p.x+p.z);
      world=(modelMatrix*vec4(p,1.)).xyz;
      n=normal;loc=p;shade=tone;board=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader: `
    varying vec3 shade,loc,n,world;
    varying vec2 board;
    float h(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.005838))));}
    float noise2d(vec2 x){
      vec2 p=floor(x),t=fract(x);t=t*t*(3.-2.*t);
      return mix(mix(h(p),h(p+vec2(1.,0.)),t.x),mix(h(p+vec2(0.,1.)),h(p+1.),t.x),t.y);
    }
    void main(){
      float d=distance(cameraPosition,world);
      vec3 normal=normalize(n);
      vec3 c=shade;
      if(max(c.r,c.g)<1.){
        float sun=dot(normal,normalize(vec3(-.4,.84,.27)));
        c*=.49+.35*sun+.06*sin(loc.x*1.2+loc.z);
        if(loc.y>31. && shade.g>shade.r){
          c+=shade*.38*smoothstep(32.,46.,loc.y);
          c+=vec3(.038,.11,.042)*pow(1.-abs(normal.y),3.);
        }else{
          float grain=board.x+.024*sin(board.y*2.4)+.064*noise2d(board*vec2(8.,1.2));
          float grain1=noise2d(vec2(grain*46.,board.y*4.6));
          c*=1.+(.83*grain1+.43*h(floor(board*169.))-.63)*(1.-smoothstep(10.,30.,d));
          float r=length(loc.xz);
          float a=atan(loc.z,loc.x);
          float da=abs(fract(a*.95493+.5)-.5)*10.;
          float candle=exp(-1.16*length(vec3(r-11.78,loc.y-25.35,da)));
          c+=candle*vec3(.71,.264,.053);
          float soft=length(vec2(r-8.,loc.y-25.4));
          c+=vec3(.33,.116,.037)*exp(-soft)*pow(abs(cos(3.*a)),5.);
          c*=.6+.4*smoothstep(.0,.46,abs(loc.y-24.));
        }
      }
      gl_FragColor=vec4(mix(c,vec3(.065,.102,.15),smoothstep(48.,158.,d)),1.);
    }`,
  });
  const root = new T.Mesh(village(), mat);
  root.name = 'Soundings · high houses';
  root.layers.set(ctx.layers.EXTERIOR);
  return {
    root,
    update(dt, time) {
      clock.value = time;
    },
    dispose() {
      root.removeFromParent();
      root.geometry.dispose();
      mat.dispose();
    },
  };
}
