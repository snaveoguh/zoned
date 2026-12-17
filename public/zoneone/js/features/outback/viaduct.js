import * as T from 'three';
import { point } from '../route/path.js';
import { paths } from './paths.js';

// Chainage runs continuously from Kilima into the old route. The crossing's
// existing kilometre posts, patrols and delivery stops need no recalibration.
export const join = 540;
const radius = 32;
const bend = join - (Math.PI * radius) / 2;
const curve = new T.CubicBezierCurve3(
  new T.Vector3(5, 59.96, -262),
  new T.Vector3(5, 59.96, -573),
  point(join - radius, -400).setY(59.96),
  point(join - radius, -radius).setY(59.96),
);
curve.arcLengthDivisions = 1200;
export const gate = bend - curve.getLength();
const distances = [0];
for (let i = 1; i <= 500; i++) {
  const u = 262 - i * 0.5;
  distances.push(
    distances[i - 1] + Math.hypot(0.5, paths(u)[1] - paths(u + 0.5)[1]),
  );
}
export const village = gate - distances[484];
function road(s) {
  if (s >= join) return point(s);
  if (s >= bend) {
    const angle = (s - bend) / radius;
    const along = join - radius * Math.cos(angle);
    return point(along, radius * (Math.sin(angle) - 1)).setY(point(along).y);
  }
  if (s >= gate) {
    const t = (s - gate) / (bend - gate);
    const arch = Math.sin(t * Math.PI);
    const p = curve.getPointAt(t);
    p.y +=
      (point(join - radius).y - 59.96) * t * t * (3 - 2 * t) + 13 * arch * arch;
    return p;
  }
  let lo = 0,
    hi = distances.length - 1;
  while (hi - lo > 1) {
    const m = (hi + lo) >> 1;
    if (distances[m] < gate - s) lo = m;
    else hi = m;
  }
  const u =
    262 -
    0.5 * (lo + (gate - s - distances[lo]) / (distances[hi] - distances[lo]));
  return new T.Vector3(paths(u)[1], 59.96, -u);
}

export function position(s, x = 0) {
  const p = road(s);
  const f = road(s + 0.05).sub(road(s - 0.05));
  const yaw = Math.atan2(f.x, f.z);
  p.x += Math.cos(yaw) * x;
  p.z -= Math.sin(yaw) * x;
  if (s > bend && s < join) {
    // Superelevate to the existing inclined deck. Suspension samples the
    // same surface as the pavement, including the downhill return lane.
    const along = join - (radius + x) * Math.cos((s - bend) / radius);
    p.y += (point(along).y - p.y) * T.MathUtils.smoothstep(s, bend, bend + 15);
  }
  p.yaw = yaw;
  return p;
}

// The crown, kerb reflectors and tyre bands share a continuous road-space UV.
// The glancing highlights use the same scanned aggregate as the quay.
function paving(ctx, gate, join, sample, branch) {
  const verts = [],
    uv = [],
    indices = [];
  const n = Math.ceil((join - gate) / 1.2);
  for (let i = 0; i <= n; i++) {
    const s = gate + ((join - gate) * i) / n;
    const w = branch
      ? 4.2
      : 3.71 +
        0.49 * T.MathUtils.smoothstep(s, gate + 9, gate + 38) -
        0.49 * T.MathUtils.smoothstep(s, join - 44, join - 18);
    for (let k = -2; k <= 2; k++) {
      let x = (w * k) / 2;
      const v = sample(s, x);
      // Stitch the new lane to the old kerb, keeping the road surface
      // single-layered where the two alignments share a carriageway.
      if (branch && s < 29) {
        const seam = position(branch.fork + s, -4.19);
        const outer = sample(s, -w);
        v.lerpVectors(outer, seam, (k + 2) / 4);
        x = -w + outer.distanceTo(v);
      }
      verts.push(v.x, v.y + 0.031, v.z);
      uv.push(x, s - gate);
      const b = i * 5 + k + 2;
      if (i && k > -2) indices.push(b - 6, b - 1, b - 5, b - 1, b, b - 5);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    uniforms: {
      aggregate: { value: ctx.mats.floorConc.map },
      grain: { value: ctx.mats.floorConc.normalMap },
    },
    vertexShader: `
      varying vec2 road;
      varying vec3 view;
      void main(){
        road=uv;
        view=cameraPosition-position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 road;
      varying vec3 view;
      uniform sampler2D aggregate,grain;
      float stripe(float d,float w){
        float aa=max(fwidth(d),.001);
        return 1.-smoothstep(w-aa,w+aa,abs(d));
      }
      void main(){
        float x=abs(road.x),d=road.y;
        vec2 uv=road*vec2(.24,.184);
        float grit=texture2D(aggregate,uv).r;
        vec2 N=texture2D(grain,uv).rg*2.-1.;
        float drain=smoothstep(3.29,3.62,x);
        float bars=stripe(fract(d*.5)-.5,.28);
        float post=mod(d+6.,12.)-6.;
        float oil=stripe(abs(x-1.55)-.91,.31);
        vec3 rgb=vec3(.16,.187,.18)*(.51+1.77*grit)*(.94-.34*oil);
        float line=stripe(x-.135,.041)+stripe(x-3.18,.053);
        float on=1.-smoothstep(1.2,1.4,abs(post));
        rgb+=vec3(1.08,.82,.41)*(line+on*stripe(x-2.98,.06))*(.44+grit);
        rgb=mix(rgb,vec3(.049,.067,.064)*(.74+.48*bars),drain);
        rgb*=1.-.82*stripe(post,.037);
        float rim=pow(1.-clamp(dot(normalize(view),normalize(vec3(N.x*.23,1.,N.y*.23))),0.,1.),5.);
        rgb+=rim*(.37+.23*oil)*vec3(.24,.34,.32);
        rgb+=vec3(.26,.98,.62)*exp(-abs(x-3.54)*1.9-abs(post)*.44)*(.63+.73*grit);
        gl_FragColor=vec4(rgb,1.);
      }`,
  });
  if (branch) {
    material.polygonOffset = true;
    material.polygonOffsetUnits = -2;
  }
  return new T.Mesh(geometry, material);
}

export function viaduct(ctx) {
  return buildSpan(ctx, gate, join, position);
}

export function buildSpan(ctx, gate, join, sample, branch) {
  const group = new T.Group();
  group.name = branch ? 'East · Fold causeway' : 'Sun Gate · salt viaduct';
  group.add(paving(ctx, gate, join, sample, branch));
  const rows = [],
    pose = new T.Object3D();
  const metal = new T.Color(0x324142),
    concrete = new T.Color(0x667069),
    jade = new T.Color(0.48, 3.4, 1.85),
    amber = new T.Color(3.2, 1.18, 0.19);
  const v = new T.Vector3(),
    up = new T.Vector3(0, 0, 1);
  function beam(a, b, w, h, c) {
    v.subVectors(b, a);
    pose.position.lerpVectors(a, b, 0.5);
    pose.scale.set(w, h, v.length() + 0.012);
    pose.quaternion.setFromUnitVectors(up, v.normalize());
    pose.updateMatrix();
    rows.push([pose.matrix.clone(), c]);
  }
  function pt(s, x, y) {
    const p = sample(s, x);
    p.y += y;
    return p;
  }
  const end = branch ? join : join - 19;
  for (let i = 0; gate + 3 * i < end; i++) {
    const a = gate + 3 * i,
      b = Math.min(a + 3, end);
    beam(
      pt(a, 0, -0.52),
      pt(b, 0, -0.52),
      !branch && a < gate + 12 ? 7.4 : 8.38,
      0.9,
      metal,
    );
    for (const k of [-1, 1]) {
      if (branch) {
        if ((k > 0 && a < 30) || a > join - 10) continue;
      } else {
        if (k > 0 && a > join - 25) continue;
        if (k < 0 && a >= gate + 48 && a < gate + 81) continue;
      }
      const offset = (s) =>
        branch
          ? k * 4.06
          : k *
            (3.62 +
              0.44 * T.MathUtils.smoothstep(s, gate + 10, gate + 36) -
              0.44 * T.MathUtils.smoothstep(s, join - 44, join - 18));
      const x = offset(a);
      beam(pt(a, x, 0.17), pt(b, offset(b), 0.17), 0.32, 0.44, concrete);
      beam(pt(a, x, 1), pt(b, offset(b), 1), 0.17, 0.13, metal);
      beam(pt(a, x, 0.32), pt(a, x, 1), 0.1, 0.15, metal);
      if (i % 4 === 0)
        beam(
          pt(a, x - k * 0.115, 0.99),
          pt(a + 1.24, x - k * 0.115, 0.99),
          0.078,
          0.112,
          k > 0 ? jade : amber,
        );
    }
    if (i % 16 === 8) {
      beam(pt(a, 0, -0.8), pt(a, 0, -84), 2.7, 3.2, concrete);
      for (const k of [-1, 1]) {
        beam(pt(a, 0, -6), pt(a, 3.56 * k, -0.62), 1.76, 0.84, metal);
        if (branch ? a < 40 : k < 0 && i === 24) continue;
        beam(pt(a, 3.97 * k, 0.1), pt(a, 4.86 * k, 5.7), 0.18, 0.22, metal);
        beam(pt(a, 4.86 * k, 5.7), pt(a, 2.32 * k, 6.4), 0.23, 0.24, metal);
        beam(pt(a, 4.27 * k, 5.74), pt(a, 2.4 * k, 6.26), 0.12, 0.16, jade);
      }
    }
  }
  // Splayed suspension fans. The road curvature limits the long stays.
  for (const distance of branch ? [264, 900, 1176] : [222, 486, 774]) {
    const s = gate + distance;
    for (const k of [-1, 1]) {
      const foot = pt(s, k * 5, -1),
        high = pt(s, k * 8.8, 29);
      beam(foot, high, 1.14, 1.74, concrete);
      beam(pt(s, k * 4.42, 0.12), pt(s, k * 8.14, 28.8), 0.08, 0.12, jade);
      beam(high, pt(s, k * 8.87, 29.58), 1.23, 1.73, amber);
      for (let j = 1; j <= 7; j++)
        for (const dir of [-1, 1])
          beam(
            pt(s, k * (7.29 + 0.19 * j), 17 + j * 1.55),
            pt(s + dir * j * 4.8, k * 4.45, -0.08),
            0.087,
            0.087,
            metal,
          );
    }
    beam(pt(s, -8.32, 24), pt(s, 8.32, 24), 1.22, 1.2, metal);
    beam(pt(s, -8.32, 23.3), pt(s, 8.32, 23.3), 0.21, 0.16, amber);
  }
  const steel = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    rows.length,
  );
  rows.forEach(([m, c], i) => {
    steel.setMatrixAt(i, m);
    steel.setColorAt(i, c);
  });
  group.add(steel);
  branch?.signs(group);
  group.traverse((m) => {
    m.layers.set(ctx.layers.EXTERIOR);
    m.layers.enable(ctx.layers.DYNAMIC);
  });
  ctx.scene.add(group);
  return {
    dispose() {
      group.removeFromParent();
      for (const m of group.children) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
        m.dispose?.();
      }
    },
  };
}
