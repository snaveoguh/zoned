import { surface } from '../surface.js';
// Salt House quay. A permanent ring of sun-bleached town houses, with detailed
// street furniture streamed separately in groups of three stalls.
import * as T from 'three';
import { portPoint } from './path.js';
import { rewind } from './rewind.js';
import { reed } from '../billboards/script.js';

const chalk = 0xe6c89f,
  tea = 0x47332c,
  ink = 0x271e25,
  rope = 0xb68955;
const coral = [
  0xd99674, 0xe6c194, 0xb76e50, 0xcb9769, 0x8caa9d, 0xecd7af, 0xc87d64,
  0xdfb090,
];
const dyes = [
  0xa54632, 0x236764, 0x596f78, 0xb05934, 0xd29644, 0x38767b, 0x6c4351,
];
const cloth = [
  0xf0dbb6, 0xb87c57, 0xe4a24d, 0x8faeb1, 0x96869d, 0x526b7b, 0xbd5b50,
];
const fruit = [0xea582c, 0xf2aa26, 0x8ba538, 0x684853, 0xbb351e, 0xded576];
const names = [
  'SAFFRON',
  'SALT',
  'ICE',
  'FISH',
  'DRIFT',
  'DUSK',
  'TEA',
  'PEARL',
];
const TAU = 2 * Math.PI;
const wrap = (i) => ((i % 47) + 47) % 47;
export function marketBlocks(s) {
  const at = Math.min(
    46,
    Math.floor((((s % (TAU * 360)) + TAU * 360) % (TAU * 360)) / 48),
  );
  return [-2, -1, 0, 1, 2].map((i) => wrap(at + i));
}
function random(i) {
  let t = (i + 1) * 107;
  return () => (t = (t * 16807) % 2147483647) / 2147483647;
}
function letters() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const c = canvas.getContext('2d');
  names.forEach((n, i) => {
    const y = i * 128;
    c.fillStyle = '#153a3b';
    c.fillRect(0, y, 512, 128);
    c.lineWidth = 3;
    c.strokeStyle = '#efb362';
    c.strokeRect(8, y + 6, 496, 116);
    reed(c, n, 28, y + 3, 456, 85, '#efdab2');
    c.fillStyle = '#ffbc73';
    c.textAlign = 'center';
    c.font = 'bold 23px monospace';
    c.fillText(n.split('').join('  '), 256, y + 108);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function finish(ctx, atlas) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      t: { value: 0 },
      night: { value: 0 },
      lime: { value: ctx.mats?.wallPaint?.map },
      rust: { value: ctx.mats?.rust?.map },
      text: { value: atlas },
    },
    vertexShader: `
    attribute vec3 detail;
    uniform float t;
    varying vec3 tint,wn,p,local; flat varying vec3 kind;
    varying vec2 coord;
    void main(){
      local=position; kind=detail;coord=uv;
      vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
      if(detail.x==3.){
        float fold=sin(uv.x*18.+detail.z*25.)*.043;
        q.x+=(.119*sin(t*2.+q.z*.92+detail.z)+fold)*(1.-uv.y);
        q.y+=.033*cos(uv.x*12.+t*1.3)*(1.-uv.y);
        q.z+=.076*sin(q.x*1.8+t*1.42)*(1.-uv.y);
      }
      if(detail.x==2.) q.y+=sin(t*1.6+q.z*.66)*.059+cos(uv.x*19.)*.022;
      p=q;wn=normalize(mat3(instanceMatrix)*normal);tint=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    fragmentShader: `
    uniform sampler2D lime,rust,text;
      ${surface}
    uniform float night;
    varying vec3 tint,wn,p,local; flat varying vec3 kind;
    varying vec2 coord;
    void main(){
      vec3 n=normalize(wn); vec3 col=tint;
      vec2 st=vec2(dot(p.xz,vec2(n.z,-n.x)),p.y);
      if(abs(n.y)>.75)st=p.xz;
      vec3 patina=brokenGrain(lime,st*.26,tint.rb*5.);
      float stain=texture2D(rust,st*vec2(.71,.08)).g;
      float ground=smoothstep(3.,4.27,p.y);
      float height=smoothstep(3.,8.1,p.y);
      float lamp=0.;
      if(kind.x==0.||kind.x==9.){
        float leak=pow(1.-clamp(stain*3.3,0.,1.),3.);
        col*=.53+patina*.87;
        col*=.76+.23*ground-.18*leak;
        col=mix(col,vec3(.29,.146,.087),.55*(1.-smoothstep(.021,.18,patina.r)));
        if(kind.x==9.&&abs(n.y)<.4){
          vec2 bay=fract(vec2((abs(n.x)>.7?local.z:local.x)*4.,p.y/3.15));
          float sill=smoothstep(.09,.1,bay.y)*(1.-smoothstep(.12,.14,bay.y));
          float upper=step(.15,bay.y)*(1.-step(.72,bay.y));
          vec2 pane=abs(bay-.5);
          float lit=step(.78,fract(18.32*kind.z+floor(p.y/3.15)*.47));
          vec3 glass=mix(vec3(.021,.031,.035),vec3(1.1,.62,.2),lit*(.29+night));
          col=mix(col,glass,upper*step(pane.x,.24)*step(.018,pane.x));
          col*=1.-sill*.52;
        }
      }else if(kind.x==1.||kind.x==8.){
        col*=.57+patina.r*.43+stain*.56;
        if(kind.x==8.)col*=.53+.62*fract(p.y*12.);
      }else if(kind.x==2.){
        float a=fract(coord.x*10.);
        col=mix(col,vec3(.85,.66,.42),1.-smoothstep(.203,.225,abs(a-.5)));
        col*=.74+.59*patina.r;
      }else if(kind.x==3.){
        float band=step(.81,fract(coord.y*7.))*step(.6,kind.z);
        col*=.92+.18*sin(coord.x*21.-kind.z*4.)-.44*band;
      }else if(kind.x==4.) lamp=1.;
      else if(kind.x==5.){
        vec2 q=vec2(1.-coord.x,(7.-kind.y+clamp(coord.y,.012,.988))/8.);
        col=texture2D(text,q).rgb*(.78+.39*patina.g);
        lamp=.26;
      }else if(kind.x==7.){
        float r=length(coord-.5)*2.;
        gl_FragColor=vec4(0.009,.005,.003,.83*(1.-smoothstep(.25,1.,r)));return;
      }
      float light=.61+.53*max(dot(n,normalize(vec3(.89,.74,.37))),0.)+.18*n.y;
      vec3 lit=col*light*mix(vec3(1.29,1.18,1.06),vec3(.22,.31,.52),night);
      lit*=.68+.32*height;
      if(kind.x==6.||kind.x==3.)lit+=col*.33;
      if(kind.x!=5.)lit*=kind.y;
      lit+=col*lamp*(2.12+night*2.);
      float haze=smoothstep(30.,210.,distance(cameraPosition,p));
      gl_FragColor=vec4(mix(lit,vec3(.17,.22,.24)*(1.-night*.78),.47*haze),1.);
    }`,
  });
}

// Pointed ogee portals cut out of a thick wall, with a projecting outer lip.
function arcade() {
  const a = new T.Shape();
  a.moveTo(-1.94, 0);
  a.lineTo(-1.94, 4.54);
  a.lineTo(1.94, 4.54);
  a.lineTo(1.94, 0);
  a.lineTo(1.57, 0);
  a.lineTo(1.57, 2.04);
  a.bezierCurveTo(1.57, 3.06, 0.46, 3.42, 0, 4.06);
  a.bezierCurveTo(-0.46, 3.42, -1.57, 3.06, -1.57, 2.04);
  a.lineTo(-1.57, 0);
  a.closePath();
  return new T.ExtrudeGeometry(a, {
    depth: 0.45,
    bevelEnabled: false,
    curveSegments: 9,
  });
}
function tunic() {
  const geometry = new T.PlaneGeometry(1, 1, 12, 8);
  const v = geometry.attributes.position;
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i),
      y = v.getY(i);
    if (y < 0.21) x *= 0.58;
    if (y > 0.3)
      y -= 0.13 * Math.max(0, 1 - Math.abs(x) * 7) + 0.17 * Math.abs(x);
    v.setXY(i, x, y);
  }
  return geometry;
}

export function market(ctx, group) {
  const root = new T.Group();
  root.name = 'Salt House · tide bazaar';
  group.add(root);
  const atlas = letters();
  const mat = finish(ctx, atlas);
  const ao = finish(ctx, atlas);
  ao.transparent = true;
  ao.depthWrite = false;
  const shapes = [
    new T.BoxGeometry(),
    arcade(),
    new T.PlaneGeometry(1, 1, 12, 5),
    tunic(),
    new T.IcosahedronGeometry(0.5, 0),
    new T.CylinderGeometry(0.54, 0.4, 1, 10),
    new T.PlaneGeometry(),
  ];
  const chunks = new Map(),
    pose = new T.Object3D(),
    matrix = new T.Matrix4();
  function build(first, last, street) {
    const block = new T.Group(),
      batches = shapes.map(() => []);
    function emit(
      g,
      x,
      y,
      z,
      w,
      h,
      d,
      color,
      kind = 1,
      lum = 1,
      rx = 0,
      ry = 0,
      rz = 0,
    ) {
      pose.position.set(x, y, z - 10);
      pose.scale.set(w, h, d);
      pose.rotation.set(rx, ry, rz, 'YXZ');
      pose.updateMatrix();
      batches[g].push([
        new T.Matrix4().multiplyMatrices(matrix, pose.matrix),
        color,
        kind,
        lum,
        rand(),
      ]);
    }
    const box = (...args) => emit(0, ...args);
    let rand;
    for (let i = first; i < last; i++) {
      rand = random(i);
      const pick = (a) => a[Math.floor(rand() * a.length)];
      const s = i * 16 + 8;
      matrix
        .makeRotationY(-Math.PI / 2 - s / 360)
        .setPosition(portPoint(s, 10));
      const wall = pick(coral),
        paint = pick(dyes),
        cladding = pick(dyes),
        floors = 1 + Math.floor(rand() * 4),
        top = 4.58 + floors * 3.19;
      if (!street) {
        // Each block has a recessed shadow gallery, contrasting lime wash,
        // several roof silhouettes and a stepped second row into the town.
        box(0, 2.21, 16.93, 15.61, 4.45, 8.5, 0x32292a, 0, 0.37);
        box(0, (top + 4.47) / 2, 15.25, 15.58, top - 4.47, 10.6, wall, 0);
        box(0, top, 15.29, 15.91, 0.28, 11.09, chalk, 0);
        box(0, top + 0.46, 10.27, 15.51, 0.76, 0.27, wall, 0);
        box(0, 4.49, 10.11, 15.8, 0.32, 0.93, chalk, 0);
        box(2, top + 1.47, 16, 6.2, 3, 5.5, pick(coral), 0);
        for (let j = 0; j < 2; j++) {
          const high = 15 + rand() * 29;
          box(
            j * 7.59 - 3.8,
            high * 0.5 - 3,
            22.8,
            7.68,
            high + 6,
            5,
            pick(coral),
            9,
            0.76,
          );
          box(j * 7.59 - 3.8, high - 1.8, 22.7, 7.93, 0.32, 5.38, tea);
          box(j * 7.59 - 3.8, high + 0.69, 22.4, 3.49, 1.5, 2.7, wall, 0);
        }
        for (let j = 0; j < 4; j++) {
          const x = (j - 1.5) * 3.88;
          emit(1, x, 0, 10.28, 1, 1, 1, wall, 0);
          for (let f = 0; f < floors; f++) {
            const y = 6.19 + 3.19 * f;
            box(x, y, 9.9, 1.48, 2.06, 0.21, ink, 1, 0.4);
            box(x, y - 0.99, 9.73, 1.94, 0.15, 0.53, chalk, 0);
            box(x, y + 0.97, 9.72, 1.81, 0.22, 0.47, tea);
            for (let side of [-1, 1])
              box(
                x + side * (0.78 + rand() * 0.23),
                y,
                9.66,
                0.5,
                1.79,
                0.097,
                paint,
                8,
                1,
                0,
                side * (rand() - 0.5) * 1.67,
              );
            if (rand() < 0.25)
              box(x, y, 9.78, 0.69, 1.45, 0.04, 0xde974f, 4, 0.51);
          }
        }
        continue;
      }
      // Teak balcony and open arcade. Hooks carry pendant shades and reels.
      const bay = (rand() < 0.5 ? -1 : 1) * 3.8;
      box(bay, 5.15, 9.16, 6.9, 0.23, 1.96, tea);
      for (let k = 0; k < 19; k++) {
        box(bay - 3.25 + k * 0.36, 5.74, 8.26, 0.071, 0.91, 0.073, paint);
        if (k % 3 === 0)
          box(
            bay - 3.25 + k * 0.36,
            4.8,
            9.24,
            0.19,
            0.21,
            2.32,
            tea,
            1,
            0.68,
            0.29,
          );
      }
      box(bay, 6.27, 8.26, 6.92, 0.13, 0.17, paint);
      box(bay, 6.21, 8.26, 6.86, 0.036, 0.19, rope);
      for (const side of [-1, 1]) {
        box(bay + side * 3.31, 5.92, 9.2, 0.09, 0.11, 2, paint);
        box(side * 5.76, 1.65, 12.53, 2.56, 3.3, 0.32, paint, 8, 0.43);
        for (let k = 0; k < 8; k++)
          box(
            side * 5.76 - 0.96 + k * 0.28,
            1.53,
            12.32,
            0.047,
            3.13,
            0.1,
            tea,
          );
        for (let k = 0; k < 4; k++) {
          const x = side * 5.86 - 1.26 + k * 0.84;
          emit(5, x, 0.46, 10.81, 0.68, 0.9, 0.67, pick(coral), 1, 0.56);
          emit(5, x, 0.91, 10.81, 0.72, 0.076, 0.68, rope);
        }
        box(side * 2.56, 1.46, 7.95, 0.088, 2.99, 0.088, tea);
        box(side * 2.56, 2.55, 8.45, 0.08, 0.075, 1.59, rope, 1, 0.9, -0.75);
        box(side * 2.56, 1.64, 10.18, 0.094, 3.3, 0.094, tea);
        box(side * 2.56, 2.26, 7.95, 0.115, 0.19, 0.111, rope);
        box(side * 2.56, 2.32, 7.95, 0.12, 0.043, 0.12, paint);
        box(side * 2.35, 1.98, 8.31, 0.012, 1.49, 0.012, ink);
        emit(5, side * 2.35, 2.1, 8.31, 0.32, 0.19, 0.32, 0xbc8749);
        emit(4, side * 2.35, 1.97, 8.31, 0.147, 0.2, 0.147, 0xffad4f, 4);
      }
      // Sagging laundry line from balcony to balcony. Billow each garment
      // below its top edge and clip a few short torn flags to the same rope.
      const yLine = (x) => 5.35 + 0.022 * x * x;
      for (let k = 0; k < 16; k++) {
        const x = k - 7.5;
        box(x, yLine(x), 7.76, 1.04, 0.022, 0.022, tea, 1, 1, 0, 0, 0.044 * x);
        if (rand() < 0.25) continue;
        const h = 0.68 + rand() * 0.65,
          w = 0.58 + rand() * 0.4;
        emit(
          k % 3 ? 3 : 2,
          x,
          yLine(x) - h * 0.43,
          7.76,
          w,
          h,
          1,
          pick(cloth),
          3,
          1,
          0,
          rand() * 0.26,
          0.044 * x,
        );
        for (const d of [-1, 1])
          box(
            x + d * w * 0.23,
            yLine(x) + 0.015,
            7.7,
            0.038,
            0.134,
            0.041,
            rope,
          );
      }
      // Cast shadow on the deck, layered stripe canvas, woven hanging sign.
      emit(6, 0, 0.026, 8.94, 7.9, 4.97, 1, ink, 7, 1, -Math.PI / 2);
      emit(6, 0, 0.029, 10.8, 16.8, 4.18, 1, ink, 7, 1, -Math.PI / 2);
      emit(2, 0, 3.05, 9.01, 5.67, 3.23, 1, cladding, 2, 1, 1.29);
      emit(2, 0, 2.45, 7.46, 5.67, 0.34, 1, cladding, 2);
      box(0, 2.59, 7.46, 5.74, 0.057, 0.079, rope);
      if (i !== 1) {
        box(0, 3.47, 7.71, 3.59, 1.05, 0.17, tea);
        emit(2, 0, 3.47, 7.62, 3.37, 0.9, 1, ink, 5, i % names.length);
        for (const k of [-1, 1])
          box(1.52 * k, 2.96, 7.71, 0.073, 0.84, 0.096, tea);
      }
      // Keep the strip behind the counter free for the moving merchant.
      box(0, 0.43, 8.21, 5.16, 0.824, 0.68, tea);
      for (let n = 0; n < 7; n++)
        box(
          0,
          0.1 + 0.102 * n,
          7.862,
          5.17,
          0.088,
          0.049,
          n % 3 ? paint : tea,
          1,
          0.76 + rand() * 0.23,
        );
      box(0, 0.84, 8.23, 5.29, 0.082, 0.82, rope);
      if (i === 1) continue;
      for (let j = -2; j <= 2; j++) {
        const x = j * 1.006;
        box(x, 0.91, 8.18, 0.94, 0.063, 0.6, tea);
        for (const d of [-1, 1]) {
          box(x, 0.966, 8.18 + d * 0.31, 0.95, 0.155, 0.027, rope);
          box(x + d * 0.464, 0.966, 8.18, 0.028, 0.16, 0.6, tea);
        }
        const fish = i % 8 === 3;
        const ice = i % 8 === 2;
        const crop = ice ? 0xadeaf0 : pick(fruit);
        if (fish) {
          // Seven slender silver fish on a bed of ice, split turquoise tails.
          box(x, 1, 8.18, 0.86, 0.104, 0.56, 0xadced2);
          for (let k = -3; k <= 3; k++) {
            const centre = x + k * 0.119;
            const y = 1.08 + 0.026 * rand();
            emit(4, centre, y, 8.13, 0.12, 0.088, 0.424, 0xb5c8c3, 6);
            for (const sign of [-1, 1]) {
              emit(
                4,
                centre + sign * 0.023,
                y,
                8.37,
                0.043,
                0.031,
                0.158,
                0x388381,
                6,
                1,
                0,
                sign * 0.46,
              );
            }
          }
          continue;
        }
        for (let k = 0; k < 21; k++) {
          const u = ((k % 7) - 3) * 0.12,
            v = Math.floor(k / 7) - 1;
          const r = 0.116 + rand() * 0.052;
          emit(
            ice ? 0 : 4,
            x + u + rand() * 0.03,
            1.012 + 0.092 * Math.cos(u * 4) * Math.cos(v) + rand() * 0.05,
            8.16 + 0.17 * v,
            r,
            r * (j === 0 ? 1.51 : 1),
            r,
            crop,
            6,
            0.7 + rand() * 0.31,
            rand(),
            rand(),
          );
        }
      }
      for (const side of [-1, 1]) {
        const x = side * 1.77;
        for (let k = 0; k < 4; k++) {
          const z = 9.15 + (k % 2) * 0.76;
          box(
            x,
            0.32 + Math.floor(k / 2) * 0.62,
            z,
            0.86,
            0.59,
            0.71,
            0x7c5535,
            8,
          );
          box(x, 0.56 + Math.floor(k / 2) * 0.62, z, 0.9, 0.076, 0.74, rope);
        }
        for (let k = 0; k < 5; k++) {
          const h = 0.26 + rand() * 0.32;
          emit(
            5,
            x - 0.31 + k * 0.15,
            1.26 + h / 2,
            9.08,
            0.14,
            h,
            0.14,
            pick(dyes),
          );
          emit(5, x - 0.31 + k * 0.15, 1.29 + h, 9.08, 0.075, 0.13, 0.075, tea);
        }
      }
    }
    for (let g = 0; g < batches.length; g++) {
      const list = batches[g];
      if (!list.length) continue;
      const geometry = shapes[g].clone();
      const detail = new T.InstancedBufferAttribute(
        new Float32Array(list.length * 3),
        3,
      );
      geometry.setAttribute('detail', detail);
      const mesh = new T.InstancedMesh(
        geometry,
        g === 6 ? ao : mat,
        list.length,
      );
      list.forEach(([m, c, k, l, r], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new T.Color(c));
        detail.setXYZ(i, k, l, r);
      });
      mesh.layers.set(ctx.layers.EXTERIOR);
      block.add(mesh);
    }
    root.add(block);
    return block;
  }
  function free(block) {
    block.removeFromParent();
    for (const mesh of block.children) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
  const shells = build(0, 141, false);
  let prev = -1,
    removeBench;
  return {
    update(dt, time, s) {
      mat.uniforms.t.value = time;
      mat.uniforms.night.value = ctx.state.city?.slot === 'night' ? 1 : 0;
      const blocks = marketBlocks(s);
      if (blocks.includes(0)) {
        removeBench ??= rewind(ctx, group);
      } else if (removeBench) {
        removeBench();
        removeBench = null;
      }
      if (prev === blocks[2]) return;
      prev = blocks[2];
      for (const [i, b] of chunks)
        if (!blocks.includes(i)) {
          free(b);
          chunks.delete(i);
        }
      for (const i of blocks)
        if (!chunks.has(i)) chunks.set(i, build(i * 3, i * 3 + 3, true));
    },
    dispose() {
      for (const block of chunks.values()) free(block);
      chunks.clear();
      removeBench?.();
      free(shells);
      shapes.forEach((g) => g.dispose());
      mat.dispose();
      ao.dispose();
      atlas?.dispose();
      root.removeFromParent();
    },
  };
}
