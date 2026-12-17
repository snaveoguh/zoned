import * as T from 'three';
import { noise, size } from './plan.js';

// The Fold's street grid has a clear corridor at each parcel boundary.
// Traffic stays in those corridors, with separate altitudes at crossings.
// A single faceted hull shared by the fleet, nose pointing down local -Z.
function cab() {
  const positions = [],
    colors = [];
  function quad(a, b, c, d, paint) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) colors.push(...paint);
  }
  // Each transverse section is [distance, half-beam, keel, chine, roof].
  function loft(sections, paints) {
    let last;
    for (const [z, w, lo, mid, hi] of sections) {
      const row = [
        [-0.74 * w, lo, z],
        [-w, mid, z],
        [-0.74 * w, hi, z],
        [0.74 * w, hi, z],
        [w, mid, z],
        [0.74 * w, lo, z],
      ];
      if (last) {
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6;
          quad(last[i], row[i], row[j], last[j], paints[i]);
        }
      }
      if (!last || z === sections.at(-1)[0]) {
        quad(row[0], row[1], row[4], row[5], paints[0]);
        quad(row[1], row[2], row[3], row[4], paints[1]);
      }
      last = row;
    }
  }
  const dark = [0.026, 0.035, 0.057],
    trim = [0.23, 0.25, 0.27],
    enamel = [-1, 0, 0],
    glass = [0.018, 0.048, 0.077],
    amber = [5, 1.5, 0.07];
  loft(
    [
      [-2.28, 0.57, -0.03, 0.04, 0.12],
      [-1.54, 0.96, -0.27, 0.07, 0.25],
      [0.45, 1, -0.28, 0.06, 0.26],
      [1.99, 0.85, -0.19, 0.09, 0.37],
    ],
    [dark, enamel, enamel, enamel, dark, dark],
  );
  loft(
    [
      [-1.51, 0.77, 0.22, 0.24, 0.26],
      [-0.47, 0.79, 0.22, 0.32, 0.74],
      [0.53, 0.76, 0.21, 0.35, 0.74],
      [1.48, 0.73, 0.25, 0.34, 0.36],
    ],
    [trim, glass, glass, glass, trim, dark],
  );
  function panel(x, y, z, w, h, d, color) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      u = y + h / 2,
      n = z - d / 2,
      f = z + d / 2;
    quad([a, l, n], [b, l, n], [b, u, n], [a, u, n], color);
    quad([a, l, f], [b, l, f], [b, u, f], [a, u, f], color);
    quad([a, u, f], [b, u, f], [b, u, n], [a, u, n], color);
    quad([a, l, f], [b, l, f], [b, l, n], [a, l, n], color);
    for (const k of [a, b])
      quad([k, l, f], [k, u, f], [k, u, n], [k, l, n], color);
  }
  panel(0, 0.75, 0, 1.18, 0.045, 1.04, enamel);
  panel(0, 0.85, 0, 0.58, 0.16, 0.19, amber);
  for (const s of [-1, 1]) {
    panel(0.36 * s, 0.054, -2.3, 0.34, 0.078, 0.05, [6, 8, 9]);
    panel(0.51 * s, 0.135, 2, 0.58, 0.085, 0.06, [8, 0.05, 0.1]);
    panel(0.79 * s, -0.17, 0.61, 0.32, 0.27, 2.75, trim);
    panel(0.86 * s, -0.23, 0.61, 0.16, 0.16, 2.81, dark);
    panel(0.82 * s, -0.316, 0.61, 0.09, 0.016, 2.35, [0.12, 2.5, 3.6]);
    panel(0.93 * s, 0.12, 0.26, 0.068, 0.056, 2.48, amber);
    panel(0.79 * s, -0.15, 2.024, 0.26, 0.135, 0.09, [0.08, 3, 6]);
    for (const z of [-1.37, 1.43]) {
      panel(0.82 * s, -0.27, z, 0.47, 0.18, 0.53, dark);
      panel(0.82 * s, -0.37, z, 0.31, 0.043, 0.36, [0.25, 2, 4]);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('paint', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function streaks() {
  const p = [],
    uv = [];
  // Crossing ribbons read from both the street and elevated viewpoints.
  for (const x of [-0.79, 0.79])
    for (const upright of [false, true]) {
      for (const [u, v] of [
        [0, -1],
        [0, 1],
        [1, 1],
        [0, -1],
        [1, 1],
        [1, -1],
      ]) {
        const w = v * (0.21 + u * 0.17);
        p.push(x + (upright ? 0 : w), -0.15 + (upright ? w : 0), 2.06 + u * 6);
        uv.push(u, v);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}

export function skytraffic(ctx, root) {
  const fleet = new T.InstancedMesh(
    cab(),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `
      attribute vec3 paint;
      varying vec3 light;
      void main(){
        vec4 pt=modelViewMatrix*instanceMatrix*vec4(position,1.);
        vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*normal);
        float edge=pow(1.-min(1.,abs(dot(n,normalize(pt.xyz)))),3.);
        vec3 color=paint.r<0.?instanceColor:paint;
        light=color+vec3(.15,.21,.33)*edge;
        light=mix(light,vec3(.08,.09,.12),smoothstep(32.,136.,length(pt.xyz)));
        gl_Position=projectionMatrix*pt;
      }`,
      fragmentShader: `varying vec3 light;void main(){gl_FragColor=vec4(light,1.);}`,
    }),
    160,
  );
  const trails = new T.InstancedMesh(
    streaks(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){
      float k=max(0.,1.-abs(v.y));
      float a=(.35*k*k+1.7*pow(k,12.))*pow(max(0.,1.-v.x),2.);
      gl_FragColor=vec4(.054,.91,1.62,a);
    }`,
    }),
    160,
  );
  trails.material.forceSinglePass = true;
  for (const mesh of [fleet, trails]) {
    mesh.layers.set(ctx.layers.EXTERIOR);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
  }
  const body = new T.Object3D();
  const paints = [0xff8a23, 0x40cccc, 0xef3151, 0xc0bb9c, 0x485187].map(
    (c) => new T.Color(c),
  );
  const period = 8 * size;
  return {
    update(x, z, dt, time) {
      let i = 0;
      for (let axis = 0; axis < 2; axis++) {
        const along = (axis ? x : z) * size;
        for (let offset = -3; offset <= 4; offset++) {
          const street = (axis ? z : x) + offset;
          for (let tier = 0; tier < 2; tier++) {
            const dir = tier ? -1 : 1;
            const speed = 10 + 7 * noise(street, axis, tier);
            const travel =
              dir * time * speed +
              period * noise(street, tier, axis + 3) -
              along;
            for (let slot = 0; slot < 5; slot++) {
              const seed = noise(street, axis + 3 * tier, slot + 11);
              const s = T.MathUtils.euclideanModulo(
                travel + (period * slot) / 5 + seed * 15 + period / 2,
                period,
              );
              const a = s - period / 2 + 18,
                b = size * offset + dir * 0.66;
              if ((a - 18) ** 2 + (b - 18) ** 2 > 131 ** 2) continue;
              const phase = 3 * time + seed * 60;
              body.position.set(
                axis ? a : b,
                7 + 5 * axis + 9 * tier + 0.13 * Math.sin(phase),
                axis ? b : a,
              );
              body.rotation.set(
                0.017 * Math.cos(phase),
                axis ? (-dir * Math.PI) / 2 : dir > 0 ? Math.PI : 0,
                0.032 * Math.sin(phase * 0.5),
                'YXZ',
              );
              body.scale.set(1, 0.92 + seed * 0.3, 0.9 + seed * 0.28);
              body.updateMatrix();
              fleet.setColorAt(i, paints[Math.floor(seed * paints.length)]);
              fleet.setMatrixAt(i, body.matrix);
              trails.setMatrixAt(i++, body.matrix);
            }
          }
        }
      }
      for (const mesh of [fleet, trails]) {
        mesh.count = i;
        mesh.instanceMatrix.needsUpdate = true;
      }
      fleet.instanceColor.needsUpdate = true;
    },
    dispose() {
      for (const mesh of [fleet, trails]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
