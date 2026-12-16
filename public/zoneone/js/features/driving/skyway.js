import { traffic } from './traffic.js';
import * as T from 'three';
import { endlessFrame as frame, half, lap, seed } from './orbit.js';
import { glassworks } from '../city/glassworks.js';

// Stream five sectors, keyed by the absolute travel distance.
export function skyway(ctx) {
  const group = new T.Group();
  group.name = 'Halo expressway';
  const sections = 24,
    span = lap / sections,
    count = 96;
  const road = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st; varying vec3 world;
      void main(){
        st=uv;world=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st; varying vec3 world;
      float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.005838))));}
      void main(){
        float x=abs(st.x),s=st.y;
        float d=length(cameraPosition-world);
        float grit=hash(floor(st*76.));
        float wear=.54+.4*sin(s*.12+sin(st.x*3.1))+grit*.22;
        float aa=clamp(fwidth(st.x),.008,.32);
        float stripe=1.-smoothstep(.059,.059+aa,abs(mod(st.x+2.,4.)-2.));
        float side=1.-smoothstep(.083,.083+aa,abs(x-12.));
        float tyre=smoothstep(.24,.68,abs(abs(mod(st.x,4.)-2.)-.78));
        float lamps=pow(max(0.,cos(s*.15708+grit*.33)),7.);
        vec3 surface=vec3(.031,.044,.058)*(.62+.24*tyre+.35*grit+.29*wear);
        surface+=mix(vec3(.015,.125,.174),vec3(.34,.104,.035),step(0.,st.x))*lamps*exp(-.19*abs(x-11.))*(.32+wear);
        surface+=vec3(.092,.116,.155)*pow(1.-clamp(abs(cameraPosition.y-world.y)/max(d,.01),0.,1.),6.)*wear;
        surface+=vec3(.84,.18,.089)*exp(-.43*abs(x-8.))*pow(max(0.,cos(s*.03144-2.63)),12.)*wear;
        // Angular ribs and the eclipse cast elongated, broken pools on wet asphalt.
        float beam=pow(max(0.,cos(s*.2514+grit*.39)),9.);
        surface+=mix(vec3(.02,.21,.28),vec3(.42,.057,.02),step(0.,st.x))*beam*wear*smoothstep(1.,12.,x);
        surface+=vec3(.42,.52,.54)*stripe*step(mod(s,12.),4.)*(.76+.21*grit);
        surface+=vec3(1.13,.52,.096)*side;
        surface*=.66+.34*smoothstep(.012,.096,abs(mod(s+15.,30.)-15.));
        gl_FragColor=vec4(surface,1.);
      }`,
  });
  const box = new T.BoxGeometry(),
    metal = new T.MeshBasicMaterial();
  const pieces = new Map(),
    pose = new T.Object3D();
  const streams = traffic(ctx, group);
  const source = ctx.scene.getObjectByName('Canyon · LED artwork');
  const glass = glassworks(group);
  // Luminous ribs, a low bore of folded metal, or an open stretch below
  // suspended lights. Keep an unobstructed lane under the gantries.
  const palettes = [
    [
      [0.09, 2.16, 3.4],
      [4, 0.42, 0.083],
    ],
    [
      [2.87, 0.045, 0.55],
      [0.39, 0.17, 3.18],
    ],
    [
      [0.018, 2.24, 1.75],
      [1.96, 1.38, 0.48],
    ],
    [
      [0.87, 0.27, 2.8],
      [3.51, 0.71, 0.11],
    ],
  ];
  function populate(j) {
    const root = new T.Group(),
      verts = [],
      uv = [],
      ids = [],
      items = [];
    function add(s, x, y, w, h, l, color, sloped = false, roll = 0) {
      const f = frame(s, x);
      pose.position.set(f.x, f.y + y, f.z);
      pose.rotation.set(sloped ? f.pitch : 0, f.yaw, roll, 'YXZ');
      pose.scale.set(w, h, l);
      pose.updateMatrix();
      items.push([pose.matrix.clone(), new T.Color(...color)]);
    }
    const ink = [0.028, 0.04, 0.055],
      silver = [0.19, 0.235, 0.26],
      [cyan, gold] = palettes[Math.floor(seed(j) * 4)];
    const theme = Math.floor(seed(j + 831) * 3);
    const tint = theme === 1 ? gold : cyan;
    const portal = (s, r, n, roll, depth) => {
      for (let k = 0; k < n; k++) {
        const a = (2 * Math.PI * k) / n + roll;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r + 4;
        const w = 2 * r * Math.tan(Math.PI / n);
        const spin = a + Math.PI / 2;
        add(s, x, y, w + 0.12, 1.13, depth, ink, false, spin);
        add(
          s,
          x,
          y,
          w * 0.94,
          0.23,
          depth + 0.12,
          k % 7 === 0 ? gold : tint,
          false,
          spin,
        );
      }
    };
    // A distant artificial eclipse suspended over each approach.
    const eventS = (j + 0.73) * span;
    const r = 33 + seed(j + 535) * 22;
    const shift = (seed(j + 121) - 0.5) * 39;
    for (let i = 0; i < 88; i++) {
      const a = (i * Math.PI) / 44;
      const x = shift + r * Math.cos(a),
        y = r + 29 + r * Math.sin(a);
      const spin = a + Math.PI / 2;
      add(eventS, x, y, r * 0.0715, 6.6, 4.7, ink, false, spin);
      add(eventS - 2.52, x, y, r * 0.0716, 1.19, 0.47, gold, false, spin);
      if (i % 3) add(eventS - 2.61, x, y, r * 0.044, 5, 0.2, cyan, false, spin);
    }
    for (let i = 0; i <= count; i++) {
      const s = (j + i / count) * span;
      for (const sign of [-1, 1]) {
        const f = frame(s, sign * half);
        verts.push(f.x, f.y, f.z);
        uv.push(sign * half, s);
      }
      if (!i) continue;
      const v = i * 2;
      ids.push(v - 2, v, v - 1, v, v + 1, v - 1);
      const z = s - span / count / 2,
        d = span / count;
      add(z, 0, -1.28, 27.4, 2.18, d * 1.18, ink, true);
      for (const sign of [-1, 1]) {
        const tint = sign > 0 ? gold : cyan;
        add(z, sign * half, 0.43, 0.48, 1.14, d * 1.12, silver, true);
        add(
          z,
          sign * (half - 0.25),
          0.71,
          0.06,
          0.083,
          d * 1.12,
          i % 5 ? ink : tint,
          true,
        );
        if (i % 6 === 0) {
          add(s, sign * half, 4.6, 0.19, 9.25, 0.23, ink);
          add(s, sign * 12, 9, 3.25, 0.2, 0.34, ink);
          add(s, sign * 11.8, 8.84, 2.75, 0.16, 0.36, tint);
        }
      }
      if (i >= 10 && i <= 36) {
        const u = (i - 10) / 26;
        if (theme === 0 && i % 4 === 2)
          portal(s, 18 + 3 * Math.cos(6.28 * u), 12, 0.53 * u, 1.8);
        if (theme === 1 && i % 2 === 0) {
          add(s, 0, 15, 34, 1.2, 12.9, ink, true);
          add(s, 0, 14.33, 23, 0.23, 0.48, tint, true, 0.035 * Math.cos(u * 8));
          for (const side of [-1, 1]) {
            add(s, side * 15, 7.5, 1.7, 19, 1.8, ink, false, -side * 0.14);
            add(s, side * 14.1, 7.5, 0.12, 18, 1.68, cyan, false, -side * 0.14);
          }
        }
        if (theme === 2 && i % 3 === 0) {
          for (const side of [-1, 1]) {
            const h = 19 + 12 * Math.sin(5 * u + side);
            add(s, side * 16, h / 2, 1.6, h, 2.5, ink, false, side * 0.12);
            add(s, side * 16, h / 2, 0.29, h, 2.7, tint, false, side * 0.12);
          }
        }
      }
      if (i % 12 === 0) add(s, 0, -91, 6, 180, 5, ink);
      if (i % 48 === 0) {
        for (const k of [-1, 1]) add(s, 13.4 * k, 7, 0.91, 14, 1.4, ink);
        add(s, 0, 13.4, 28, 1.34, 2, ink);
        add(s, 0, 12.69, 27, 0.14, 1, cyan);
        add(s, 0, 10.9, 17, 3.3, 0.28, [0.016, 0.061, 0.079]);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ids);
    const fittings = new T.InstancedMesh(box, metal, items.length);
    items.forEach(([m, c], i) => {
      fittings.setMatrixAt(i, m);
      fittings.setColorAt(i, c);
    });
    root.add(new T.Mesh(geo, road), fittings);
    group.add(root);
    pieces.set(j, root);
    streams.signs(root, j);
    let adverts;
    if (source) {
      const geometry = new T.PlaneGeometry(1, 1);
      const crop = new T.InstancedBufferAttribute(new Float32Array(3 * 4), 4);
      geometry.setAttribute('crop', crop);
      adverts = new T.InstancedMesh(geometry, source.material, 3);
      const panels = [
        [0, 768],
        [768, 768],
        [1536, 512],
      ];
      for (let i = 0; i < 3; i++) {
        const s = (lap * (3 * j + i + 0.42)) / 72,
          side = i % 2 === 0 ? -1 : 1;
        const [left, w] = panels[(i + Math.floor(seed(j + 404) * 3)) % 3];
        const f = frame(s, side * 21.8);
        pose.position.set(f.x, f.y + 15, f.z);
        pose.rotation.set(0, f.yaw + Math.PI + side * 0.52, 0);
        pose.scale.set((26 * w) / 1536, 26, 1);
        pose.updateMatrix();
        adverts.setMatrixAt(i, pose.matrix);
        crop.setXYZW(
          i,
          (left + 4) / 2048,
          516 / 2048,
          (w - 8) / 2048,
          1528 / 2048,
        );
      }
      root.add(adverts);
    }

    root.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  }
  function release(piece) {
    piece.removeFromParent();
    piece.children[0].geometry.dispose();
    for (const obj of piece.children) {
      if (!obj.isInstancedMesh) continue;
      if (obj.geometry !== box) obj.geometry.dispose();
      obj.dispose();
    }
  }
  group.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  ctx.scene.add(group);
  return {
    group,
    update(s, cars, time) {
      streams.update(cars, time);
      const j = Math.floor(s / span);
      for (const [i, piece] of pieces) {
        if (Math.abs(i - j) <= 2) continue;
        release(piece);
        pieces.delete(i);
      }
      for (let i = j - 2; i <= j + 2; i++) if (!pieces.has(i)) populate(i);
      glass.update(s);
    },
    dispose() {
      group.removeFromParent();
      glass.dispose();
      streams.dispose();
      pieces.forEach(release);
      pieces.clear();
      metal.dispose();
      box.dispose();
      road.dispose();
    },
  };
}
