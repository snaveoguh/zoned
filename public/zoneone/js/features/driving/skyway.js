import * as T from 'three';
import { frame, half, lap } from './orbit.js';
import { glassworks } from '../city/glassworks.js';

// Stream a 3 km arc around the car. Adjacent cross sections share
// coordinates and the lap seam is exactly periodic.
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
        surface+=vec3(.42,.52,.54)*stripe*step(mod(s,12.),4.)*(.76+.21*grit);
        surface+=vec3(1.13,.52,.096)*side;
        surface*=.66+.34*smoothstep(.012,.096,abs(mod(s+15.,30.)-15.));
        gl_FragColor=vec4(surface,1.);
      }`,
  });
  const box = new T.BoxGeometry(),
    metal = new T.MeshBasicMaterial();
  const pieces = [],
    pose = new T.Object3D();
  for (let j = 0; j < sections; j++) {
    const root = new T.Group(),
      verts = [],
      uv = [],
      ids = [],
      items = [];
    function add(s, x, y, w, h, l, color, sloped = false) {
      const f = frame(s, x);
      pose.position.set(f.x, f.y + y, f.z);
      pose.rotation.set(sloped ? f.pitch : 0, f.yaw, 0, 'YXZ');
      pose.scale.set(w, h, l);
      pose.updateMatrix();
      items.push([pose.matrix.clone(), new T.Color(...color)]);
    }
    const ink = [0.028, 0.04, 0.055],
      silver = [0.19, 0.235, 0.26],
      cyan = [0.025, 1.96, 3.21],
      gold = [3.22, 0.63, 0.09];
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
      if (i % 12 === 0) add(s, 0, -91, 6, 180, 5, ink);
      if (i % 48 === 0) {
        for (const k of [-1, 1]) add(s, 13.4 * k, 7, 0.91, 14, 1.4, ink);
        add(s, 0, 13.4, 28, 1.34, 2, ink);
        add(s, 0, 12.69, 27, 0.14, 1, cyan);
        add(s, 0, 10.9, 17, 3.3, 0.28, [0.016, 0.061, 0.079]);
        for (const k of [-1, 1])
          for (const x of [-6, -2, 2, 6]) {
            add(s, x + k * 0.43, 10.9, 0.23, 1.32, 0.4, cyan);
            items.at(-1)[0].elements[4] = -0.88 * k;
          }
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
    pieces.push(root);
  }
  const glass = glassworks(group);
  const source = ctx.scene.getObjectByName('Canyon · LED artwork');
  let adverts;
  if (source) {
    const geometry = new T.PlaneGeometry(1, 1);
    const crop = new T.InstancedBufferAttribute(new Float32Array(72 * 4), 4);
    geometry.setAttribute('crop', crop);
    adverts = new T.InstancedMesh(geometry, source.material, 72);
    const panels = [
      [0, 768],
      [768, 768],
      [1536, 512],
    ];
    for (let i = 0; i < 72; i++) {
      const s = (lap * (i + 0.42)) / 72,
        side = i % 2 === 0 ? -1 : 1;
      const [left, w] = panels[(i + Math.floor(i / 5)) % 3];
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
    group.add(adverts);
  }

  group.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  ctx.scene.add(group);
  return {
    group,
    update(s) {
      const j = Math.floor(s / span);
      pieces.forEach((o, i) => {
        const k = (((i - j) % sections) + sections) % sections;
        o.visible = k <= 2 || k >= sections - 2;
      });
      glass.update(s);
    },
    dispose() {
      group.removeFromParent();
      glass.dispose();
      adverts?.geometry.dispose();
      adverts?.dispose();
      for (const p of pieces) {
        p.children[0].geometry.dispose();
        p.children[1].dispose();
      }
      metal.dispose();
      box.dispose();
      road.dispose();
    },
  };
}
