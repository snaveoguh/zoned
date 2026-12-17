// Zone 3 • Rain Gardens. The raised deck is owned by route/path. All high
// frequency detail lives in these streamed batches, outside the flat bake.
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point, coords, parkStart, parkEnd } from './route/path.js';

import { tree, wisteria } from './greenway/wisteria.js';
const mid = (parkStart + parkEnd) / 2;
function rng(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function planting() {
  const rand = rng(8734),
    trees = [],
    seats = [];
  for (const side of [-1, 1]) {
    for (let i = -114; i < 117; i += 7) {
      const z = i + rand() * 3;
      trees.push({ x: side * (4.65 + rand() * 1.5), z, h: 5 + rand() * 4 });
      trees.push({
        x: side * (8.9 + rand() * 1.9),
        z: z + rand() * 3,
        h: 6 + rand() * 6,
      });
    }
    for (let z = -100; z <= 100; z += 20) seats.push({ x: side * 7.48, z });
  }
  return {
    trees: [...trees.filter((t) => Math.abs(t.z - tree.z) > 9), tree],
    seats,
  };
}
export function furniture(builder, layout) {
  const boxes = [];
  for (const { x, z, h, ancient } of [...layout.trees, ...layout.seats]) {
    const p = point(mid + z, x),
      r = ancient ? 1.09 : h ? 0.155 : 0.4;
    boxes.push(
      builder.addCollider(
        new T.Box3(
          p.clone().add(new T.Vector3(-r, 0, -r)),
          p.clone().add(new T.Vector3(r, h ? 2.96 : 0.65, r)),
        ),
      ),
    );
  }
  return () => boxes.forEach((box) => builder.removeCollider(box));
}

function sheet(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const texture = new T.CanvasTexture(canvas);
  return [canvas.getContext('2d'), texture];
}
// Branch sprays are drawn once, with gaps between individual leaves.
function spray() {
  const [c, map] = sheet(512, 512),
    rand = rng(1235);
  for (let i = 0; i < 44; i++) {
    const a = rand() * Math.PI * 2,
      r = 65 + rand() * 141;
    const x = 256 + r * Math.sin(a),
      y = 256 + r * Math.cos(a);
    c.strokeStyle = '#343521';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(256, 256);
    c.lineTo(x, y);
    c.stroke();
    for (let j = 0; j < 22; j++) {
      const t = rand() * 0.72 + 0.28;
      const u = 256 + (x - 256) * t + (rand() - 0.5) * 67,
        v = 256 + (y - 256) * t + (rand() - 0.5) * 67;
      const l = 35 + Math.floor(rand() * 42 - 14 * t);
      c.fillStyle = 'hsl(' + (65 + rand() * 43) + ',46%,' + l + '%)';
      c.beginPath();
      c.ellipse(u, v, 7 + rand() * 12, 3 + rand() * 5, rand() * 3.14, 0, 7);
      c.fill();
    }
  }
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function garden(ctx, layout) {
  const group = new T.Group(),
    origin = point(mid),
    forward = point(mid + 1).sub(origin);
  group.name = 'Rain Gardens';
  group.position.copy(origin);
  group.rotation.y = Math.atan2(forward.x, forward.z);
  const rand = rng(3417),
    textures = new Set(),
    loader = new T.TextureLoader();
  const tex = (name, colour = true) => {
    const m = loader.load('./assets/greenway/' + name + '.jpg');
    m.wrapS = m.wrapT = T.RepeatWrapping;
    m.anisotropy = 4;
    if (colour) m.colorSpace = T.SRGBColorSpace;
    textures.add(m);
    return m;
  };
  const time = { value: 0 },
    sun = { value: 1 },
    axle = { value: new T.Vector2() },
    foot = { value: new T.Vector3() };
  const [brush, shade] = sheet(256, 2048);
  textures.add(shade);
  brush.fillStyle = 'white';
  brush.fillRect(0, 0, 256, 2048);
  function shadow(x, z, w, h, alpha) {
    brush.save();
    brush.translate(((x + 12) * 256) / 24, ((120 - z) * 2048) / 240);
    brush.scale((w * 256) / 24, (h * 2048) / 240);
    const gradient = brush.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    brush.fillStyle = gradient;
    brush.fillRect(-1, -1, 2, 2);
    brush.restore();
  }
  const ground = new T.Mesh(
    new T.PlaneGeometry(24, 240).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        stone: { value: tex('mossy_cobblestoneDiffuse') },
        stoneN: { value: tex('mossy_cobblestonenor_gl', false) },
        grass: { value: tex('leafy_grassDiffuse') },
        grassN: { value: tex('leafy_grassnor_gl', false) },
        shade: { value: shade },
        time,
        sun,
        foot,
        axle,
      },
      vertexShader: `varying vec2 p;
 void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform sampler2D stone,grass,stoneN,grassN,shade;
 uniform vec3 foot;uniform vec2 axle;uniform float time,sun;
 void main(){
 vec2 q=p*.32, r=p*.246;
 float d=abs(p.x);
 float wear=texture2D(grass,p*.061).g;
 float field=smoothstep(2.5,3.0,d+wear*.45+.08*sin(p.y*3.));
 vec3 colour=mix(texture2D(stone,q).rgb*.79,texture2D(grass,r).rgb*vec3(.33,.92,.45),field);
 vec3 norm=normalize(mix(texture2D(stoneN,q).rgb,texture2D(grassN,r).rgb,field)*2.-1.);
 float light=.58+.5*max(0.,dot(norm,normalize(vec3(.45,-.65,.77))));
 vec2 wind=vec2(.16,.11)*sin(time*1.68+p.y*.62);
 float ao=texture2D(shade,(p+wind*wear)/vec2(24.,240.)+.5).r;
 vec2 delta=p-foot.xz;
 float contact=exp(-dot(delta,delta*vec2(7.,3.)))*.78*clamp(1.-foot.y,0.,1.);
 if(dot(axle,axle)>.05){
  vec2 tire=vec2(abs(dot(delta,normalize(axle)))-.55,dot(delta,normalize(vec2(axle.y,-axle.x))));
  contact=max(contact,.93*exp(-dot(tire,tire*vec2(41.,135.))));
 }
 float shimmer=pow(max(0.,norm.z),16.)*wear*(1.-field);
 vec2 b=p-vec2(2.,6.);
 float pool=exp(-dot(b,b)*.021)*(.5+wear*.81+.16*sin(time+p.y));
 gl_FragColor=vec4(vec3(.097,.029,.179)*pool*(1.-contact)+(colour*light+vec3(.13,.21,.29)*shimmer)*(.16+ao*.94)*(1.-contact)*sun,1.);
 }`,
    }),
  );
  ground.position.y = 0.012;
  group.add(ground);
  const poses = [],
    crowns = [],
    wood = [],
    lamp = [],
    blades = [],
    o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  function piece(list, x, y, z, w, h, d, tint, angle = 0, tilt = 0) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(tilt, angle, 0, 'YXZ');
    o.updateMatrix();
    list.push([o.matrix.clone(), new T.Color(tint)]);
  }
  function limb(a, b, r) {
    const delta = b.clone().sub(a);
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(r, delta.length() + 0.05, r);
    o.quaternion.setFromUnitVectors(up, delta.normalize());
    o.updateMatrix();
    poses.push([o.matrix.clone(), new T.Color(0.65, 0.68, 0.54)]);
  }
  for (const { x, z, h, ancient } of layout.trees) {
    if (ancient) continue;
    const base = new T.Vector3(x, 0, z),
      fork = new T.Vector3(
        x + rand() * 0.6 - 0.3,
        h * (0.27 + rand() * 0.12),
        z + 0.36 * rand(),
      );
    limb(base, fork, h * 0.029);
    const spine = fork
      .clone()
      .add(new T.Vector3(rand() - 0.5, h * 0.39, rand() - 0.5));
    limb(fork, spine, 0.017 * h);
    shadow(x, z, 1.65, 1.48, 0.91);
    for (let j = 0; j < 9; j++) {
      const a = 2.4 * j + rand() * 0.46,
        spread = h * (0.16 + rand() * 0.26) * (1 - j / 15);
      const end = new T.Vector3(
        x + Math.cos(a) * spread,
        h * (0.49 + j * 0.056 + rand() * 0.12),
        z + Math.sin(a) * spread,
      );
      const joint = fork.clone().lerp(spine, j / 12 + rand() * 0.08);
      const elbow = joint.clone().lerp(end, 0.54);
      elbow.y -= 0.12 + rand() * 0.33;
      elbow.x += rand() - 0.5;
      elbow.z += rand() - 0.5;
      limb(joint, elbow, h * 0.012);
      const twig = elbow
        .clone()
        .lerp(end, 0.75)
        .add(new T.Vector3(rand() - 0.5, -0.26, rand() - 0.5));
      limb(elbow, twig, h * 0.005);
      piece(
        crowns,
        twig.x,
        twig.y,
        twig.z,
        1.4,
        1.16,
        1,
        0x659041,
        a + 0.4,
        0.8,
      );
      limb(elbow, end, h * 0.007);
      const size = 1.9 + rand() * 2;
      shadow(end.x - 1, end.z + 2, size * 0.81, size * 0.69, 0.49);
      for (let k = 0; k < 4; k++) {
        const tone = new T.Color().setHSL(
          0.18 + rand() * 0.085,
          0.23 + rand() * 0.29,
          0.13 + (0.26 * j) / 9 + rand() * 0.17,
        );
        piece(
          crowns,
          end.x + rand() - 0.5,
          end.y + rand() - 0.5,
          end.z + rand() - 0.5,
          size,
          size * 0.85,
          1,
          tone,
          a + k * 1.1,
          (rand() - 0.5) * 2.8,
        );
      }
    }
  }
  for (const { x, z } of layout.seats) {
    for (let i = 0; i < 5; i++)
      piece(wood, x, 0.61, z + (i - 2) * 0.11, 1.4, 0.08, 0.096, 0xb67b47);
    for (const k of [-1, 1]) {
      piece(wood, x + k * 0.48, 0.286, z, 0.105, 0.57, 0.51, 0x353c3b);
      piece(lamp, x + k * 0.677, 0.61, z, 0.052, 0.09, 0.5, 0xffba52);
    }
    shadow(x, z, 1.5, 0.81, 0.92);
  }
  for (let z = -112; z < 120; z += 16) {
    const x = (z % 32 ? 1 : -1) * 3.43;
    piece(wood, x, 0.61, z, 0.085, 1.21, 0.085, 0x353b33);
    piece(lamp, x, 1.13, z, 0.123, 0.29, 0.123, 0xffca6a);
    piece(wood, x, 1.31, z, 0.2, 0.067, 0.2, 0x353b33);
    shadow(x, z, 0.5, 0.47, 0.85);
  }
  for (let i = 0; i < 19000; i++) {
    const x = (rand() < 0.5 ? 1 : -1) * (2.94 + rand() * 8.93),
      z = rand() * 239 - 119.5;
    if (Math.abs(Math.abs(x) - 7.5) < 1) continue;
    const h = 0.075 + rand() * 0.3 + 0.092 * Math.sin(x * 4 + z * 0.7);
    piece(
      blades,
      x,
      0.015,
      z,
      0.28,
      Math.max(0.07, h),
      0.32,
      new T.Color().setHSL(0.18 + rand() * 0.14, 0.46, 0.18 + rand() * 0.22),
      rand() * 6.28,
    );
  }
  function batch(data, geo, mat) {
    const m = new T.InstancedMesh(geo, mat, data.length);
    data.forEach(([a, c], i) => {
      m.setMatrixAt(i, a);
      m.setColorAt(i, c);
    });
    group.add(m);
    return m;
  }
  const bark = tex('bark_willowDiffuse');
  shadow(6, 6, 3.6, 3.6, 0.98);
  shadow(1, 6, 11, 10, 0.45);
  wisteria(group, bark, time, sun, rng(78003), sheet, textures);
  batch(
    poses,
    new T.CylinderGeometry(0.63, 1, 1, 7),
    ctx.patchMaterial(
      new T.MeshStandardMaterial({ map: bark, roughness: 0.93 }),
      { boxProj: false },
    ),
  );
  batch(
    wood,
    new T.BoxGeometry(),
    ctx.patchMaterial(new T.MeshStandardMaterial({ roughness: 0.76 }), {
      boxProj: false,
    }),
  );
  batch(
    lamp,
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: new T.Color(2.42, 1.62, 0.88) }),
  );
  const sprayMap = spray();
  textures.add(sprayMap);
  function leaves(grass) {
    return new T.ShaderMaterial({
      uniforms: { time, sun, sprays: { value: sprayMap } },
      side: T.DoubleSide,
      vertexShader: `varying vec2 coord;varying vec3 tint;uniform float time;
 void main(){
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 vec3 root=instanceMatrix[3].xyz;
 float gust=sin(time*1.78+root.z*.63+root.x*.46)+.34*sin(time*3.1+p.x*2.);
 float bend=${grass ? 'position.y*.11' : '(.024*p.y+.046*position.y)'};
 p.x+=bend*gust;p.z+=.54*bend*gust;
 coord=uv;tint=instanceColor*(.67+.4*uv.y+.06*gust);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec2 coord;varying vec3 tint;uniform sampler2D sprays;uniform float sun;
 void main(){vec3 col=tint;
 ${grass ? 'col*=.11+.64*coord.y;' : 'vec4 leaf=texture2D(sprays,coord);if(leaf.a<.46)discard;col*=leaf.rgb*1.52;'}
 gl_FragColor=vec4(col*sun,1.);
 }`,
    });
  }
  batch(crowns, new T.PlaneGeometry(), leaves(false));
  const g = new T.BufferGeometry(),
    verts = [],
    uv = [];
  for (let i = 0; i < 7; i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5;
    verts.push(
      x - 0.064,
      0,
      z,
      x + 0.064,
      0,
      z,
      x + rand() - 0.5,
      0.68 + rand() * 0.41,
      z + 0.14,
    );
    uv.push(0, 0, 1, 0, 0.5, 1);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  batch(blades, g, leaves(true));
  group.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  ctx.scene.add(group);
  return {
    group,
    update(p, t) {
      time.value = t;
      sun.value =
        ctx.state.city?.slot === 'night'
          ? 0.31
          : ctx.state.city?.slot === 'golden'
            ? 1.23
            : 0.8;
      const { s, lateral } = coords(p);
      const bike = ctx.player.bicycle;
      if (bike)
        axle.value.set(
          Math.sin(bike.heading + Math.PI - group.rotation.y),
          Math.cos(bike.heading + Math.PI - group.rotation.y),
        );
      else axle.value.set(0, 0);
      foot.value.set(lateral, p.y - origin.y, s - mid);
    },
    dispose() {
      group.removeFromParent();
      group.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
        if (m.isInstancedMesh) m.dispose();
      });
      textures.forEach((m) => m.dispose());
    },
  };
}
registerSystem({
  id: 'greenway',
  init(ctx) {
    const layout = planting(),
      remove = furniture(ctx.builder, layout);
    let park;
    const info = (ctx.state.greenway = {
      trees: layout.trees.length,
      active: false,
      wind: 0,
    });
    this.update = (_, dt, t) => {
      const { s } = coords(ctx.player.pos);
      info.active = Math.abs(s - mid) < 245;
      if (!park && info.active) park = garden(ctx, layout);
      if (!park) return;
      park.group.visible = info.active;
      if (info.active) {
        info.wind = t;
        park.update(ctx.player.pos, t);
      }
    };
    this.dispose = () => {
      remove();
      park?.dispose();
      delete ctx.state.greenway;
    };
  },
});
