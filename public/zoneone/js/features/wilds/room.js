import * as T from 'three';
import { tailor } from '../lens-lobby/commuters.js';

// The Fold's shop floors are outside the baked probes. Light in room space.
export function room(ctx, origin, spec) {
  const root = new T.Group(),
    colliders = [],
    batches = [[], [], []];
  root.position.copy(origin);
  root.name = 'Night workshop ' + spec.id;
  let seed = spec.id * 7281 + 43;
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const trade = spec.shop;
  const hue = [0xff3468, 0xff932e, 0x9c66ff, 0x29caff, 0x74ff92][trade];
  const ink = 0x181a2a,
    bronze = 0xbf8045,
    wood = 0x86442e,
    wall = 0x425366,
    paper = 0xffdda0;
  const hot = new T.Color(hue).multiplyScalar(2.6),
    ice = new T.Color(1.1, 2.6, 3),
    amber = new T.Color(3, 1.4, 0.43);
  const mat = new T.ShaderMaterial({
    uniforms: {
      tint: { value: new T.Color(hue) },
      plaster: { value: ctx.mats.wallPaint.map },
      rust: { value: ctx.mats.rust.map },
    },
    vertexShader: `varying vec3 n,p,c;
void main(){
 vec4 point=instanceMatrix*vec4(position,1.);
 n=mat3(instanceMatrix)*normal;p=point.xyz;c=instanceColor;
 gl_Position=projectionMatrix*modelViewMatrix*point;
}`,
    fragmentShader: `varying vec3 n,p,c; uniform vec3 tint; uniform sampler2D plaster,rust;
vec3 bulb(vec3 at,vec3 col){
 vec3 v=at-p;
 return col*(.12+max(0.,dot(normalize(n),normalize(v))))/(.72+dot(v,v));
}
void main(){
 vec2 uv=abs(normalize(n).y)>.55?p.xz:vec2(p.x+p.z,p.y);
 float stone=texture2D(plaster,uv*.3).r;
 float grain=texture2D(rust,uv*vec2(.27,.73)).g;
 vec3 l=vec3(.24,.23,.33)+bulb(vec3(-3.2,2.4,0.),vec3(7.,3.7,1.8))
 +bulb(vec3(3.2,1.9,0.),vec3(.7,4.,6.))
 +bulb(vec3(0.,2.,-2.7),tint*5.+.8)+bulb(vec3(0.,2.8,2.4),vec3(3.,2.,1.7));
 float edge=min(5.-abs(p.x),4.-abs(p.z));
 float ao=.48+.52*smoothstep(0.,.8,edge+min(1.,p.y));
 vec3 color=c*l*ao*(.77+.67*stone+.56*grain);
 if(p.y<.005&&n.y>0.){
 vec2 tile=abs(fract(uv*vec2(1.,2.))-.5);
 color*=1.-.7*smoothstep(.47,.5,max(tile.x,tile.y));
 float ripple=(grain-.3)*.27;
 color+=tint*.2*stone/(.32+pow(abs(p.x+ripple),2.)+.23*abs(p.z+3.));
 }
 if(max(max(c.r,c.g),c.b)>1.)color=c;
 gl_FragColor=vec4(color,1.);
}`,
  });
  function b(x, y, z, w, h, d, color, type = 0, rz = 0, rx = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz));
    m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z);
    batches[type].push([m, new T.Color(color)]);
  }
  function solid(x, y, z, w, h, d, c) {
    b(x, y, z, w, h, d, c);
    colliders.push(
      new T.Box3().setFromCenterAndSize(
        new T.Vector3(x, y, z).add(origin),
        new T.Vector3(w, h, d),
      ),
    );
  }
  solid(0, -0.1, 0, 10, 0.2, 8, wall);
  solid(0, 3.9, 0, 10, 0.2, 8, ink);
  for (const s of [-1, 1]) {
    solid(s * 5.1, 1.9, 0, 0.2, 3.8, 8, wall);
    solid(0, 1.9, s * 4.1, 10, 3.8, 0.2, wall);
    b(s * 0.5, 1.24, 3.94, 0.98, 2.48, 0.1, ink);
    b(s * 1.08, 1.3, 3.86, 0.07, 2.6, 0.1, ice);
    for (let i = 0; i < 10; i++) {
      const z = i * 0.8 - 3.6;
      b(s * 2.5, 3.69, z, 5, 0.18, 0.1, i % 3 ? wall : bronze);
      b(s * 4.95, 1.85, z, 0.1, 3.7, 0.1, bronze);
    }
    for (let j = 0; j < 3; j++)
      b(
        s * (4.4 - j * 0.22),
        3.45,
        0,
        0.17,
        8,
        0.17,
        j ? wood : bronze,
        1,
        0,
        Math.PI / 2,
      );
  }
  b(0, 2.6, 3.85, 2.22, 0.09, 0.13, ice);
  // Backlit miniature city in the window.
  b(0, 2.1, -3.96, 5, 2.9, 0.07, 0x38678c);
  for (let i = 0; i < 18; i++) {
    const x = (i - 8.5) * 0.273,
      h = 0.4 + r() * 2;
    b(x, 1 + h / 2, -3.88, 0.265, h, 0.06, ink);
    for (let j = 0; j < h * 8; j++)
      if (r() < 0.55)
        b(x, 1 + 0.12 * j, -3.84, 0.16, 0.027, 0.03, r() < 0.7 ? ice : hot);
  }
  for (let i = -3; i <= 3; i++) b(i * 0.82, 2, -3.76, 0.07, 3.4, 0.12, bronze);
  for (let i = 0; i < 4; i++) b(0, 1 + i * 0.8, -3.75, 5, 0.08, 0.1, ink);
  // Pendant lanterns.
  for (const x of [-3.6, 3.6]) {
    for (const z of [-2.5, 0, 2.5]) {
      const y = 2.73 + r() * 0.45;
      b(x, (y + 3.8) / 2, z, 0.022, 3.8 - y, 0.022, ink, 1);
      b(x, y, z, 0.43, 0.49, 0.43, x < 0 ? amber : hot, 1);
      for (let j = -3; j <= 3; j++)
        b(x, y + j * 0.082, z, 0.46, 0.019, 0.46, ink, 1);
    }
  }
  function stock(x, y, z) {
    const shade = [paper, hue, wood, bronze, wall][Math.floor(r() * 5)];
    switch (trade) {
      case 0:
        for (let k = 0; k < 3; k++)
          b(
            x,
            y + 0.045 + k * 0.09,
            z,
            0.43,
            0.083,
            0.3,
            k === 1 ? paper : shade,
          );
        break;
      case 1:
        b(x, y + 0.14, z, 0.31, 0.3, 0.31, shade, 2);
        b(x, y + 0.29, z, 0.2, 0.05, 0.2, bronze, 1);
        b(x, y + 0.33, z, 0.06, 0.05, 0.06, ink, 1);
        break;
      case 2:
        for (let i = -1; i <= 1; i++) {
          b(x + i * 0.14, y + 0.2, z, 0.13, 0.4, 0.13, shade, 1);
          b(x + i * 0.14, y + 0.23, z, 0.14, 0.05, 0.14, ink, 1);
        }
        break;
      case 3:
        b(x, y + 0.14, z, 0.42, 0.28, 0.26, ink);
        for (let k = 0; k < 4; k++)
          b(
            x,
            y + 0.05 + k * 0.06,
            z + 0.14,
            0.29,
            0.015,
            0.02,
            k ? wall : hot,
          );
        break;
      case 4:
        b(x, y + 0.12, z, 0.26, 0.24, 0.26, wood, 1);
        for (let k = -2; k <= 2; k++)
          b(
            x + 0.07 * k,
            y + 0.34,
            z + 0.07 * Math.sin(k),
            0.09,
            0.39,
            0.12,
            k % 2 ? 0x459365 : 0x90bc53,
            2,
            -k * 0.45,
          );
        break;
    }
  }
  for (const s of [-1, 1]) {
    solid(s * 3.72, 1.6, -3.73, 2.37, 3.2, 0.48, ink);
    for (let j = 0; j < 5; j++) {
      const y = 0.34 + j * 0.58;
      b(s * 3.72, y, -3.43, 2.39, 0.07, 0.53, wood);
      b(s * 3.72, y, -3.15, 2.34, 0.022, 0.03, bronze);
      for (let i = 0; i < 4; i++)
        if (r() < 0.87) stock(s * 3.72 + (i - 1.5) * 0.53, y + 0.036, -3.39);
    }
  }
  solid(-3.69, 0.51, 0, 0.78, 1.02, 3, wood);
  solid(-4.57, 0.45, 0, 0.94, 0.9, 2.87, ink);
  b(-3.69, 1.02, 0, 0.93, 0.08, 3.12, bronze);
  for (let i = -11; i <= 11; i++)
    b(-3.28, 0.51, i * 0.13, 0.07, 0.9, 0.05, ink);
  b(-3.23, 0.89, 0, 0.04, 0.04, 2.98, hot);
  for (const z of [-1, 1]) stock(-3.65, 1.07, z);
  solid(0, 0.48, -3.24, 3.25, 0.96, 1, wood);
  b(0, 0.99, -3.24, 3.34, 0.1, 1.09, bronze);
  b(0, 1.05, -3.21, 1.42, 0.02, 0.79, ink);
  for (let i = -2; i <= 2; i++) stock(i * 0.57, 1.07, -3.22);
  for (let i = -2; i <= 2; i++) {
    b(i * 0.62, 0.51, -2.72, 0.58, 0.78, 0.05, ink);
    b(i * 0.62, 0.8, -2.67, 0.34, 0.03, 0.04, amber);
  }
  solid(4.32, 0.55, 0, 1.35, 1.1, 2.28, ink);
  b(4.31, 1.89, 0, 0.46, 1.6, 2.36, bronze);
  b(4.06, 1.89, 0, 0.08, 1.52, 2.22, ink);
  for (let i = -12; i <= 12; i++) {
    const h = 0.1 + r() * 0.78;
    b(4, 1.35 + h / 2, i * 0.078, 0.03, h, 0.049, i % 4 ? ice : hot);
    for (let j = 0; j < 4; j++)
      b(
        3.71 + j * 0.085,
        1.113,
        i * 0.078,
        0.06,
        0.02,
        0.063,
        r() < 0.1 ? ice : wall,
      );
  }
  b(4, 2.46, 0, 0.03, 0.05, 2, ice);
  for (let i = 0; i < 3; i++) {
    if (!batches[i].length) continue;
    const mesh = new T.InstancedMesh(
      [
        () => new T.BoxGeometry(),
        () => new T.CylinderGeometry(0.5, 0.5, 1, 16),
        () => new T.SphereGeometry(0.5, 12, 9),
      ][i](),
      mat,
      batches[i].length,
    );
    batches[i].forEach(([m, c], j) => {
      mesh.setMatrixAt(j, m);
      mesh.setColorAt(j, c);
    });
    mesh.layers.set(ctx.layers.DYNAMIC);
    root.add(mesh);
  }
  ctx.scene.add(root);
  let closed = false;
  async function staff() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (!closed) {
      const { actor, parts } = tailor(
        scene,
        null,
        spec.id % 10,
        new T.MeshBasicMaterial({ vertexColors: true }),
      );
      actor.position.set(-4.46, 0, 0);
      actor.rotation.y = Math.PI / 2;
      parts.RElbow.rotation.x = -1;
      parts.LElbow.rotation.x = -0.76;
      actor.layers.set(ctx.layers.DYNAMIC);
      root.add(actor);
    }
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
      o.skeleton?.dispose();
    });
  }
  if (typeof window !== 'undefined')
    staff().catch((e) => console.warn('Workshop attendant unavailable', e));
  return {
    colliders,
    dispose() {
      closed = true;
      root.removeFromParent();
      for (const m of root.children) {
        m.dispose?.();
        m.geometry.dispose();
        m.skeleton?.dispose();
        if (m.material !== mat) m.material.dispose();
      }
      mat.dispose();
    },
  };
}
