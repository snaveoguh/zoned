import { surface } from '../surface.js';
import * as T from 'three';
import { counters, counterStock } from './shopkeepers.js';
import {signboard,stockroom} from './halls.js';
import { quarters, parkStart,parkEnd,depots, point, gates, length, shopCentres } from './path.js';

const steel = 0x465255,
  tar = 0x1d2225,
  clay = 0x984629,
  copper = 0xba793a;
const milk = 0xe4dcca,
  glass = 0x294047,
  gold = 0xd5ac55;
const flame = [-2.4, 0.44, 0.08],
  jade = [-0.095, 1.55, 1.3],
  rose = [-2, 0.078, 0.32],
  silk = [-1.65, 1.25, 0.71];
const wards = [
  ['Silt exchange', steel, clay, flame],
  ['Pump courts', 0x394849, 0xd58f27, jade],
  ['Relay row', 0x343348, 0x865668, rose],
  ['Orchid galleries', 0x547670, 0xbab49b, jade],
  ['Crown gardens', milk, gold, silk],
];

export const shops = shopCentres.map((s, i) => ({
  s,
  side: -1,
  type: ['food', 'pumps', 'relay', 'orchid', 'salon'][i],
  name: ['Silt Kitchen', 'Sump Works', 'Relay Nine', 'Orchid House', 'Aureate Salon'][i],
  prompt: [
    'Ask for hot broth',
    'Ask about the pumps',
    'Check the message wire',
    'Ask for fresh water',
    'Ask for an audience',
  ][i],
}));

// One shader for masonry, metalwork, cloth and glowing tubes. Motion codes live in
// the instance matrix padding (affine w is reconstructed after transformation).
function finish(ctx) {
  return new T.ShaderMaterial({
    uniforms: { concrete:{value:ctx.mats?.floorConc?.map??null}, time: { value: 0 }, light: { value: 0.4 } },
    vertexShader: `
      varying vec3 paint, n, world, local;
      varying float decay;
      varying vec3 roomPos;
      uniform float time;
      void main() {
        paint=instanceColor;
        local=position;
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        float motion=instanceMatrix[0].w;
        decay=instanceMatrix[1].w;
        if(motion>0.) {
          float wave=sin(time*1.84+motion);
          if(motion<10.) p.x+=.047*wave;
          else p.z+=.085*wave*(.5-position.y);
        }
        roomPos=p;
        n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        world=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 paint, n, world, local;
      varying float decay;
      varying vec3 roomPos;
      uniform sampler2D concrete;
      ${surface}
      uniform float light;
      float hash(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1137,.1379));
        q+=dot(q,q.yxz+19.19);return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec3 col=paint;
        if(col.r<0.) col.r=-col.r;
        else {
          vec2 v=abs(n.y)>.6?world.xz:vec2(world.x+world.z*.73,world.y);
          float streak=hash(floor(v*vec2(9.,.68)));
          float grain=hash(floor(v*32.));
          float dirt=.69*streak+.31*grain;
          if(abs(n.y)<.5 && decay>.1){
            float grit=texture2D(concrete,v*vec2(.36,.27)).g;
            float damp=1.-smoothstep(.12,.86,roomPos.y+.63*grit);
            col*=mix(1.,.75+.64*grit-.31*damp,decay);
          }
          col=mix(col,vec3(.27,.068,.023),smoothstep(.69,.91,dirt)*decay);
          float sky=.45+.29*n.y+.18*dot(n,vec3(.61,.38,-.51));
          vec3 viewDir=normalize(cameraPosition-world);
          float rim=pow(1.-max(0.,dot(viewDir,n)),4.);
          col=light*(col*sky*(1.-decay*dirt*.93)+rim*vec3(.13,.18,.23)*(1.-decay*.62));
          vec3 q=roomPos;
          float influence=max(0.,1.-abs(q.x)*.23)*smoothstep(.2,2.,q.z)*(1.-smoothstep(3.6,4.3,q.y));
          vec3 lamp=decay>.9?vec3(.22,.78,1.1):decay>.6?vec3(1.,.42,.12):
                    decay>.3?vec3(.94,.31,.61):decay>.1?vec3(.33,.89,.47):vec3(1.15,.83,.46);
          float stripe=exp(-8.*pow(abs(abs(q.x)-1.78),2.));
          float pool=.24+.6*pow(abs(cos((q.z-2.48)*1.146)),4.);
          col+=influence*lamp*(paint*(.43+pool)+.096*stripe*pool*max(0.,n.y));
          if(abs(q.y)<.01 && n.y>.9) {
            vec3 slab=brokenGrain(concrete,q.xz*.29,(world.xz-q.xz)*.031);
            vec2 tile=abs(fract(q.xz*vec2(.67,.49))-.5);
            float seam=smoothstep(.484,.498,max(tile.x,tile.y));
            float occlusion=(1.-smoothstep(2.12,3.1,abs(q.x))*.82)*(1.-.75*smoothstep(6.9,8.3,q.z));
            float wet=smoothstep(.13,.48,slab.r);
            col=(col*(.13+slab*1.75)+lamp*stripe*(.018+wet*.15)*pool)*occlusion*(1.-.74*seam);
          }
          col*=.85+.15*local.y+.17*grain;
        }
        gl_FragColor=vec4(col,1.);
      }`,
  });
}

export function districts(ctx, root) {
  const keepers = counters(ctx);
  const blocks = [],
    material = finish(ctx),
    pose = new T.Object3D(),
    color = new T.Color();
  const box = new T.BoxGeometry();
  const lathe = new T.LatheGeometry(
    [
      [0, -0.5],
      [0.44, -0.44],
      [0.5, 0.25],
      [0.37, 0.42],
      [0, 0.5],
    ].map(([x, y]) => new T.Vector2(x, y)),
    7,
  );
  let seed = 7717;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const rooms=[], shopSigns=[];
  const limits = [94, ...gates, length];

  function frontage(s, side, count, index) {
    const [title, wall, trim, lamp] = wards[index];
    const slum = index < 2,
      palace = index === 4;
    const walkIn = side === -1 && s === shops[index].s;
    if (walkIn) count = 3;
    const group = new T.Group();
    group.name = walkIn ? shops[index].name : title;
    root.add(group);
    if (walkIn) shopSigns.push(signboard(ctx,group,index,shops[index].name,true));
    blocks.push({ group, s });
    // Local +Z points into the shop. Align independently on each bank.
    group.position.copy(point(s, side * 4.04));
    const normal = point(s, side * 5.04).sub(group.position);
    group.rotation.y = Math.atan2(normal.x, normal.z);
    const frames = [],
      rounds = [];
    let recess = 0;
    function piece(batch, x, y, z, w, h, d, tint, rx = 0, rz = 0, motion = 0) {
      pose.position.set(x, y, z + recess);
      pose.scale.set(w, h, d);
      pose.rotation.set(rx, 0, rz);
      pose.updateMatrix();
      const m = pose.matrix.clone();
      m.elements[3] = motion;
      m.elements[7] = [1, 0.72, 0.44, 0.18, 0.045][index];
      const c =
        typeof tint === 'number'
          ? color
              .setHex(tint)
              .multiplyScalar(0.83 + rand() * 0.28)
              .toArray()
          : tint;
      batch.push([m, c]);
    }
    const plate = (...args) => piece(frames, ...args);
    const bulb = (...args) => piece(rounds, ...args);
    if(side===1 && s===depots[index]){
      rooms[index]=stockroom(group,index,plate,bulb,wall,trim,ctx);
    }else{
    const span = palace ? 10 : 7.2;
    const depth = walkIn ? 8.84 : 8.5;
    plate(0, -0.32, depth / 2, count * span, 0.64, depth, wall);
    plate(0, -0.16, 0.032, count * span, 0.14, 0.06, trim);
    for (let i = 0; i < count; i++) {
      const x = span * (i - (count - 1) / 2);
      plate(x, -31.7, 5.7, 1.26, 63, 1.73, wall);
      plate(x, -2.4, 3.65, 0.66, 5.76, 0.59, steel, 0.85);
      const roof = slum ? 3.3 + rand() * 0.72 : 3.7 + index * 0.39;
      const accent = slum ? pick([trim, 0x755440, 0x254b55, 0x7c272c]) : trim;
      const neon = slum ? pick([flame, jade, lamp]) : lamp;
      const entry = walkIn && i === 1;
      if (entry) {
        for (const side of [-1, 1]) {
          plate(side * 1.67, 1.56, 1.89, 0.22, 3.12, 3.74, wall);
          plate(side * 1.543, 1.55, 0.12, 0.026, 3.1, 0.12, neon);
          plate(side * 1.535, 0.18, 1.92, 0.041, 0.048, 3.72, neon);
        }
        plate(0, 3.16, 1.94, 3.54, 0.15, 3.81, trim);
        plate(0, 3.07, 1.82, 1.35, 0.04, 0.16, silk);
        plate(0, roof, 1.42, span, 0.18, 2.86, accent);
        recess = 2.75;
      }
      const backHeight = roof + 1 + Math.floor(rand() * 4) * 2.9;
      plate(x, backHeight / 2, entry ? 4.92 : 6, span - 0.075, backHeight, entry ? 2.26 : 4.42, wall);
      for (let y = roof + 1.3; y < backHeight; y += 2.9) {
        plate(x, y, 3.76, span - 0.75, 1.69, 0.12, glass);
        for (let j = -2; j <= 2; j++) {
          const lit = rand() < 0.43;
          plate(x + j * span * 0.16, y, 3.68, span * 0.135, 1.42, 0.04, lit ? [-0.45, 0.26, 0.13] : tar);
        }
        plate(x, y - 0.91, 3.42, span - 0.23, 0.15, 0.87, accent);
      }
      plate(x, roof, 2.11, span - 0.05, 0.19, 4.08, accent);
      plate(x, roof - 0.16, 0.22, span - 0.06, 0.18, 0.21, wall);
      plate(x, roof - 0.27, 0.25, span * 0.68, 0.043, 0.07, neon);
      plate(x, 1.6, 3.72, span - 0.34, 3.2, 0.11, tar);
      for (const dir of [-1, 1]) {
        const edge = x + dir * (span * 0.5 - 0.21);
        plate(edge, roof * 0.5, 0.65, palace ? 0.39 : 0.145, roof, palace ? 0.43 : 0.15, trim);
        plate(edge, roof * 0.5, 3.64, 0.26, roof, 0.26, trim);
      }
      // Activity behind the counter, with staggered small shifts of weight.
      const vendor = x + rand() * 1.7 - 0.85,
        phase = 1 + rand() * 6,
        coat = pick([0x653737, 0x59726a, 0x303339, 0x705034]);
      if(entry){
        keepers.register(group,index,s);
        // Keep the rest of this district's seeded layout unchanged.
        for(let n=0;n<8;n++)rand();
        counterStock(index,plate,bulb,neon);
      }else{
        for (const dir of [-1, 1]) {
          bulb(vendor + dir * 0.11, 0.49, 2.53, 0.185, 1, 0.23, tar);
          bulb(vendor + dir * 0.24, 1.21, 2.44, 0.14, 0.57, 0.161, coat, -0.41, dir * 0.13, phase);
        }
        bulb(vendor, 1.19, 2.53, 0.53, 0.77, 0.346, coat, 0, 0, phase);
        bulb(vendor, 1.64, 2.46, 0.234, 0.313, 0.255, pick([0x905e44, 0xc58c64, 0x764230]), 0, 0, phase);
        bulb(vendor, 1.744, 2.49, 0.264, 0.181, 0.285, tar, 0, 0, phase);
      }
      plate(x, 0.46, 1.54, span * 0.65, 0.92, 0.84, wall);
      plate(x, 0.96, 1.54, span * 0.68, 0.105, 1.04, accent);
      plate(x, 0.83, 1.11, span * 0.62, 0.037, 0.038, neon);
      for (let shelf = 0; shelf < 3; shelf++) {
        const y = 0.9 + 0.63 * shelf;
        plate(x, y, 3.33, span * 0.7, 0.066, 0.66, accent);
        for (let k = -3; k <= 3; k++) {
          const h = 0.15 + rand() * 0.35;
          if(entry){ rand();rand();rand();continue; }
          plate(
            x + k * 0.61,
            y + h * 0.5 + 0.034,
            3.37,
            0.23 + rand() * 0.32,
            h,
            0.38,
            pick([wall, trim, glass, clay, milk]),
          );
        }
      }
      if (index === 0) {
        // Broken awning hems, food baskets and salvaged rain barrels.
        for (let j = -5; j <= 5; j++) {
          if (rand() < 0.15) continue;
          const h = 0.35 + rand() * 0.48;
          plate(
            x + j * 0.575,
            roof - 0.18 - h / 2,
            0.24,
            0.558,
            h,
            0.032,
            j % 3 ? accent : 0xa78658,
            0,
            0.03 * rand(),
            11 + i,
          );
        }
        for (const dir of [-1, 1]) {
          if(entry){for(let n=0;n<48;n++)rand(); continue;}
          plate(x + dir * 1.33, 1.14, 1.5, 1.13, 0.24, 0.73, copper);
          for (let k = 0; k < 11; k++)
            bulb(
              x + dir * 1.33 + rand() * 0.91 - 0.45,
              1.29 + rand() * 0.056,
              1.25 + rand() * 0.47,
              0.212,
              0.213,
              0.2,
              dir > 0 ? 0xc68839 : 0x74883a,
            );
          bulb(x + dir * 2.86, 0.61, 1.27, 0.84, 1.22, 0.84, steel);
          for (const y of [0.25, 0.92]) plate(x + dir * 2.86, y, 1.27, 0.8, 0.052, 0.8, clay);
        }
      } else if (index === 1) {
        // Pump shops sell refurbished pipework beneath rooftop separators.
        for (let j = -1; j <= 1; j++) {
          bulb(x + j * 1.68, roof + 1.49, 2, 1.42, 3.14, 1.42, steel);
          plate(x + j * 1.68, roof + 1, 2, 1.43, 0.23, 1.43, trim);
          plate(x + j * 1.68, roof + 3, 2, 0.29, 1.37, 0.29, tar);
          bulb(x + 2.8, 0.31 + j * 0.21, 2.3, 0.4, 2.64, 0.4, copper, Math.PI / 2);
        }
        plate(x, roof + 3.6, 2, 4.78, 0.39, 0.36, steel);
      } else if (index === 2) {
        // Relay repair kiosks with staggered vertical status bars.
        for (let j = 0; j < 5; j++) {
          const h = 3 + 3 * Math.sin(j * 0.86);
          plate(x - 2.73 + j * 0.23, roof + h / 2, 0.63, 0.2, h, 0.72, wall);
          plate(x - 2.73 + j * 0.23, roof + h / 2, 0.254, 0.083, h - 0.29, 0.044, j % 2 ? jade : rose);
        }
        for (let k = -2; k <= 2; k++) {
          plate(x + k * 0.84, 1.31, 1.5, 0.58, 0.55, 0.18, tar, -0.16);
          plate(x + k * 0.84, 1.33, 1.395, 0.48, 0.41, 0.021, k % 2 ? jade : glass, -0.16);
        }
      } else {
        // Landscaped salons, then gilded colonnades and suspended chandeliers.
        for (const dir of [-1, 1]) {
          const a = x + dir * (span / 2 - 1);
          bulb(a, 0.45, 0.99, 1.12, 0.96, 1.12, milk);
          bulb(a, 1.42, 0.99, 0.14, 1.92, 0.14, copper);
          for (let k = 0; k < 6; k++)
            bulb(
              a + rand() * 0.62 - 0.31,
              1.76 + rand() * 0.68,
              0.89 + rand() * 0.37,
              0.82,
              palace ? 1.92 : 0.92,
              0.87,
              pick([0x285440, 0x577539, 0x3c673e]),
            );
          if (palace) {
            plate(a, roof - 0.48, 0.86, 1.79, 0.28, 0.34, gold, 0, dir * 0.54);
            for (let k = 0; k < 5; k++)
              plate(a + dir * (0.59 + k * 0.118), roof * 0.5, 0.38, 0.061, roof, 0.12, gold);
          }
        }
        for (let k = -3; k <= 3; k++) {
          const h = (palace ? 1.24 : 0.72) + 0.35 * Math.cos(k);
          plate(x + k * 0.51, roof - h / 2, 1.89, 0.032, h, 0.032, copper);
          bulb(x + k * 0.51, roof - h, 1.89, 0.28, 0.51, 0.28, silk);
        }
      }
      recess = 0;
    }
    }
    for (const [batch, geometry] of [
      [frames, box],
      [rounds, lathe],
    ]) {
      if(!batch.length)continue;
      const mesh = new T.InstancedMesh(geometry, material, batch.length);
      batch.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, color.fromArray(c));
      });
      // Shader metadata occupies the unused homogeneous row, so skip
      // the default per-instance perspective divide during bounds creation.
      mesh.boundingSphere = new T.Sphere(
        new T.Vector3(0, geometry === box ? -24 : 2, 4),
        geometry === box ? 45 : 17,
      );
      mesh.layers.set(ctx.layers.EXTERIOR);
      group.add(mesh);
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = limits[i] + 21,
      b = limits[i + 1] - 25;
    for (const side of [-1, 1]) {
      for (let s = a + (side > 0 ? 13 : 0); s < b; s += 34 + rand() * 27)
        if((s===a || s===a+13 || !quarters.some(base=>s>base+5 && s<base+88)) && (s<parkStart-14 || s>parkEnd+14)) frontage(s, side, 2 + Math.floor(rand() * 2), i);
    }
  }
  const update = (playerS,jobs=[]) => {
    keepers.update(playerS,jobs);
    rooms.forEach(({parcel},i)=>parcel.visible=!(jobs[i]>=2));
    material.uniforms.time.value = performance.now() * 0.001;
    const slot = ctx.state.city?.slot;
    material.uniforms.light.value = slot === 'golden' ? 1.28 : slot === 'night' ? 0.22 : 0.69;
    for (const { group, s } of blocks) group.visible = Math.abs(playerS - s) < 134;
  };
  update.dispose=()=>{keepers.dispose();rooms.forEach(({map})=>map.dispose());shopSigns.forEach(map=>map.dispose());};
  update(0);
  return update;
}
