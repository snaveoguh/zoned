import * as T from 'three';

import { passDistance } from './clearance.js';
import { paths } from './paths.js';
export { paths };

const { sin, cos, PI } = Math;
const rise = (v, a, b) => T.MathUtils.smoothstep(v, a, b);
function slope(x, z) {
  const margin = Math.max(Math.abs(x - 5) - 75, Math.abs(z + 113) - 149);
  if (margin <= 0) return 0;
  const edge = rise(passDistance(x, z), 12, 54);
  const ridge =
    sin(x * 0.034 + z * 0.015) +
    0.58 * cos(z * 0.043 - x * 0.036) +
    0.18 * sin(x * 0.081 + z * 0.093) +
    0.086 * sin(0.154 * x - 0.081 * z + sin(z * 0.12)) +
    0.051 * cos(0.24 * z + 0.213 * x);
  const folds =
    1.32 * cos(0.14 * x + 0.09 * z) + 0.73 * sin(0.21 * z - 0.23 * x);
  // A gorge drops below the deck at the gate, with an unbroken shoulder
  // on either side. Lower the first vertex row to avoid coplanar asphalt.
  const cut = 0.08 + rise(margin, 0, 75) * 22;
  return (
    -(1 - edge) * cut +
    edge *
      (rise(margin, 0, 48) * (16 + ridge * 6 + folds) +
        rise(margin, 28, 135) * (39 + 14 * ridge + folds) +
        rise(margin, 105, 161) * 27)
  );
}
// A seamless height-lit aggregate tile. Each stone is an oblique lens
// sunk into packed clay, with a dark contact edge and a chipped sunny side.
// Its mip chain lets the same sample read as fine silt from across a field.
function aggregate() {
  const size = 512,
    data = new Uint8Array(size * size * 4);
  let state = 7601;
  const rnd = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 82 + 76 * rnd();
    data[i + 1] = rnd() * 255;
    data[i + 2] = 128;
    data[i + 3] = 255;
  }
  for (let i = 0; i < 13200; i++) {
    const x = rnd() * size,
      y = rnd() * size,
      r = 1.4 + 8.7 * rnd() ** 6;
    const a = rnd() * PI,
      cs = cos(a) / r,
      sn = sin(a) / r,
      oval = 1.08 + rnd() * 0.89;
    const tone = 56 + rnd() * 139;
    for (let z = Math.floor(y - r); z <= y + r; z++)
      for (let u = Math.floor(x - r); u <= x + r; u++) {
        const sx = (u - x) * cs + (z - y) * sn,
          sy = ((z - y) * cs - (u - x) * sn) * oval;
        const d = sx * sx + sy * sy;
        if (d > 1) continue;
        const j = ((z & 511) * size + (u & 511)) * 4;
        const sun = (x - u + (z - y) * 0.64) / r;
        const v =
          d > 0.75
            ? 45 + sun * 32
            : tone + sun * 83 + 28 * (1 - d) + rnd() * 29;
        data[j] = Math.max(8, Math.min(255, v));
        data[j + 2] = d > 0.75 ? 30 : 189 + 44 * (1 - d);
      }
  }
  const tex = new T.DataTexture(data, size, size);
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
function valley(ctx, group) {
  // Extra metre of flat seam around the play area keeps terrain triangles
  // below the walkable slope tolerance at the edge.
  const g = new T.PlaneGeometry(520, 660, 208, 330)
    .rotateX(-PI / 2)
    .translate(5, 0, -113);
  const p = g.attributes.position;
  const lanes = [],
    grade = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const h = slope(x, z);
    p.setY(i, h);
    lanes.push(...paths(-z));
    const a = paths(-z - 0.1),
      b = paths(-z + 0.1);
    for (let n = 0; n < 3; n++)
      grade.push(1 / Math.hypot(1, (a[n] - b[n]) * 5));
  }
  g.computeVertexNormals();
  g.setAttribute('fork', new T.Float32BufferAttribute(lanes, 3));
  g.setAttribute('grade', new T.Float32BufferAttribute(grade, 3));
  const tex = new T.TextureLoader().load(
    './assets/greenway/leafy_grassDiffuse.jpg',
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const gravel = aggregate();
  const dusk = { value: 0 };
  const m = new T.MeshStandardMaterial({ roughness: 0.94 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.wetDusk = dusk;
    sh.uniforms.shale = { value: gravel };
    sh.uniforms.grass = { value: tex };
    sh.uniforms.loam = { value: ctx.mats.floorConc.map };
    sh.uniforms.rock = { value: ctx.mats.wallPaint.map };
    sh.vertexShader =
      `attribute vec3 fork,grade;
      varying vec3 trailP,centre,incline,terrainNormal,trailEye;
    ` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      trailP=position;centre=fork;incline=grade;terrainNormal=normal;
      trailEye=cameraPosition-modelMatrix[3].xyz;
    `,
      );
    sh.fragmentShader =
      `uniform sampler2D grass,loam,rock,shale;
      uniform float wetDusk;
      // Approximate one lit strip reflected in rutted mud. On a level
      // mirror its virtual image lies as far below the ground as the
      // real emitter is above it. Broaden along the eye-light axis.
      vec3 shineOnRoad(vec3 eye,vec2 soil,vec3 source,vec3 colour,float radius,vec2 jitter,float wet){
        vec2 span=source.xz-eye.xz;
        float run=max(.01,length(span));
        vec2 axis=span/run;
        vec2 side=vec2(-axis.y,axis.x);
        vec2 toLight=soil-source.xz;
        float spill=1./(1.+dot(toLight,toLight)*.68);
        float fraction=max(.02,eye.y)/(max(.02,eye.y)+source.y);
        float along=dot(soil-eye.xz,axis);
        float width=radius*(.18+fraction)+.021*run;
        float crossTrack=dot(soil-eye.xz,side)+jitter.x*(.24+.051*run);
        float across=max(0.,abs(crossTrack)-width*.46);
        float delta=along-fraction*run+jitter.y*(.69+.14*run);
        float lobe=delta/(.44+.158*run);
        float peak=exp(-lobe*lobe*.74-across*across/(.018+width*width*.14));
        float broad=exp(-abs(lobe)*.72-abs(crossTrack)/(width+.15));
        float reach=smoothstep(0.,.48,along)*(1.-smoothstep(run,run+.5,along));
        float fade=1.-smoothstep(15.,41.,run);
        return colour*(spill*.116+reach*fade*wet*(.76*peak+.23*broad));
      }
      float trailNoise(vec2 q){
        vec2 f=fract(q);f=f*f*(3.-2.*f);
        return texture2D(shale,(floor(q)+f+.5)/512.).g;
      }
      varying vec3 trailP,centre,incline,terrainNormal,trailEye;
    ` +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 q=trailP.xz+trailP.y*vec2(.3,.52);
      vec3 d=abs(trailP.x-centre)*incline;
      float lane=min(d.x,min(d.y,d.z));
      float width=d.y<=lane?2.58:1.71;
      float pockets=trailNoise(q*.18);
      float bank=trailNoise(q*.84);
      float dirt=trailNoise(q*3.94);
      vec3 chips=texture2D(shale,q*.21).rgb;
      float gravel=texture2D(shale,mat2(.67,.74,-.74,.67)*q*.49).r;
      float scuff=texture2D(loam,q*.44).r;
      float loose=(pockets-.5)*.63+(bank-.5)*.53+(dirt-.5)*.38;
      float dust=(1.-smoothstep(width-.63,width+.22,lane+loose))*(1.-smoothstep(.05,1.5,trailP.y));
      float axle=abs(lane-.87+.049*sin(q.y*.62)+.061*(bank-.5));
      float rut=1.-smoothstep(.074,.23,axle);
      float ridge=1.-smoothstep(.01,.07,abs(axle-.222));
      float tread=step(.7,fract(q.y*6.2+axle*3.5))*rut;
      vec3 turf=texture2D(grass,q*.31).rgb;
      vec3 meadow=mix(vec3(.048,.081,.024),vec3(.27,.219,.062),pockets);
      meadow=(meadow*.58+turf*vec3(1.46,1.41,.89))*(.53+.58*bank+.42*dirt);
      vec3 earth=mix(vec3(.267,.13,.056),vec3(.64,.409,.217),.52*bank+.48*pockets);
      float fleck=(chips.r-.5)*1.56+(gravel-.5)*.91;
      earth*=max(.17,.68+scuff*.53+fleck*(.45+.51*smoothstep(.36,width,lane))+.28*dirt-.31*rut+.17*ridge-.078*tread);
      earth+=vec3(.13,.095,.062)*smoothstep(.83,.98,chips.r)*bank;
      earth=mix(earth,meadow,.39*(1.-smoothstep(.18,.57,lane+loose))*(.44+bank));
      vec3 col=mix(meadow,earth,dust);
      // Exposed tilted strata with rock faces and thin shelves of scrub.
      vec2 cliff=vec2(q.x*.67+q.y*.45,trailP.y*.46+q.x*.095);
      float layer=trailNoise(cliff*vec2(.24,3.8)+bank*.34);
      float stone=texture2D(rock,cliff*.13).r;
      float rocky=1.-smoothstep(.53,.94,terrainNormal.y+.23*(pockets-.5));
      vec3 rockCol=mix(vec3(.12,.098,.083),vec3(.48,.385,.26),layer)*(.43+stone+bank*.32);
      col=mix(col,rockCol,rocky);
      col*=.72+.28*smoothstep(.22,.84,pockets+layer*.43)+.12*gravel;
      float mist=smoothstep(16.,112.,trailP.y);
      // Anchor the two awnings, well and approach lanterns to the soil.
      vec2 aq=abs(vec2(q.x-1.3,min(abs(q.y+23.7),abs(q.y+244.))));
      float awning=max(aq.x-1.66,aq.y-.96);
      float shade=.61*(1.-smoothstep(-.16,1.04,awning));
      shade+=.49*(1.-smoothstep(.94,2.03,length(q+vec2(0.,125.))));
      vec2 lightQ=vec2(abs(q.x-5.)-3.48,q.y);
      float post=min(min(abs(q.y+30.),abs(q.y+126.)),min(abs(q.y+144.),min(abs(q.y+238.),abs(q.y+254.))));
      shade+=.49*(1.-smoothstep(.045,.48,length(vec2(lightQ.x,post))));
      diffuseColor.rgb=mix(col,vec3(.23,.303,.316),mist*.56)*(1.-shade);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 fill=mix(vec3(.29,.305,.38),vec3(.037,.055,.104),wetDusk);
        vec3 horizon=mix(vec3(.58,.57,.515),vec3(.023,.049,.114),wetDusk);
        outgoingLight=mix(outgoingLight+diffuseColor.rgb*fill,horizon,.44*mist);
        if(wetDusk>.5){
          outgoingLight*=mix(vec3(.42,.55,.73),vec3(.28,.42,.67),mist);
          if(trailP.y<.15){
            // Patchy standing water gathers along the two tyre impressions.
            // High-frequency glints shear transversely across small ripples.
            float ripple=trailNoise(q*vec2(5.6,34.));
            float hollow=.28*pockets+.34*bank+.22*dirt+.16*gravel+.119*rut-.07*ridge;
            float pool=smoothstep(.389,.609,hollow);
            float wet=(.12+.88*pool)*(.32+.68*dust)*(.32+1.31*ripple);
            vec2 jitter=vec2((chips.r-.5)*1.16+(dirt-.5)*.52,(ripple-.5)*1.52+gravel-.5);
            vec3 Vroad=normalize(trailEye-trailP);
            float fresnel=pow(1.-clamp(Vroad.y,.0,1.),4.);
            outgoingLight*=1.-.66*pool;
            outgoingLight+=vec3(.043,.108,.213)*fresnel*wet;
            if(q.y> -47.){
              outgoingLight+=shineOnRoad(trailEye,q,vec3(1.3,2.41,-22.4),vec3(.008,1.46,2.02),1.51,jitter,wet);
              outgoingLight+=shineOnRoad(trailEye,q,vec3(9.,2.75,-21.25),vec3(2.43,.012,.53),1.33,jitter,wet);
              outgoingLight+=shineOnRoad(trailEye,q,vec3(9.,1.96,-24.),vec3(2.13,.51,.044),.76,jitter,wet);
            }
            float stop=q.y> -78.?30.:(q.y> -135.?126.:(q.y> -191.?144.:(q.y> -246.?238.:254.)));
            vec3 lamp=vec3(1.58,.607,.139);
            outgoingLight+=shineOnRoad(trailEye,q,vec3(1.52,1.7,-stop),lamp,.31,jitter,wet);
            outgoingLight+=shineOnRoad(trailEye,q,vec3(8.48,1.7,-stop),lamp,.31,jitter,wet);
          }
        }
        #include <opaque_fragment>
      `,
        );
  };
  const land = new T.Mesh(g, m);
  land.receiveShadow = true;
  group.add(land);
  return {
    dusk,
    dispose() {
      tex.dispose();
      gravel.dispose();
    },
  };
}

// One hand-grown spray for the whole pass. The mip chain integrates small
// needles into a continuous but ragged silhouette on the distant ridge.
function needles() {
  const n = 256,
    data = new Uint8Array(n * n * 4);
  let seed = 847;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function stem(x, y, u, v, thick, light) {
    const len = Math.ceil(Math.hypot(u - x, v - y));
    for (let i = 0; i <= len; i++) {
      const t = i / Math.max(1, len),
        r = thick * (1 - 0.69 * t);
      const px = x + (u - x) * t,
        py = y + (v - y) * t;
      for (let a = Math.floor(px - r); a <= px + r; a++)
        for (let b = Math.floor(py - r); b <= py + r; b++) {
          if (a < 0 || a >= n || b < 0 || b >= n) continue;
          const off = (a + b * n) * 4;
          const value = light * (0.74 + 0.26 * t);
          data[off] = value;
          data[off + 1] = value * 0.94;
          data[off + 2] = value * 0.78;
          data[off + 3] = 255;
        }
    }
  }
  stem(128, 0, 128, 250, 4, 111);
  for (let j = 0; j < 36; j++) {
    const sign = j % 2 ? 1 : -1;
    const y = j * 5.66 + 7;
    const spread = sign * (0.56 + 0.44 * rand()) * 104 * (1 - (j / 37) ** 2);
    const climb = 16 + rand() * 24;
    stem(128, y, 128 + spread, y + climb, 2, 152);
    for (let k = 0; k < 22; k++) {
      const t = rand(),
        x = 128 + t * spread,
        base = y + t * climb;
      const a = rand() * 3.85 - 1.38;
      const len = (7 + rand() * 21) * (1 - 0.46 * t);
      stem(
        x,
        base,
        x + sign * len * cos(a),
        base + len * sin(a),
        1.6 + rand() * 2,
        136 + rand() * 119,
      );
    }
  }
  const map = new T.DataTexture(data, n, n);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Broken, swept boughs around a single leader. Alternate the roll of each
// frond to reveal branch tips through the gaps from below and from the side.
function spruce() {
  const pts = [],
    shade = [],
    uv = [],
    indices = [];
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996 + 0.34 * sin(12.63 * i),
      t = i / 46;
    const start = 0.19 + 0.73 * t + 0.037 * cos(9.1 * i);
    const radius =
      (0.121 + 0.111 * (0.5 + 0.5 * sin(i * 17.43))) *
      (1 - 0.61 * t) *
      (0.79 + 0.21 * sin(i * 3.11));
    const lift = 0.017 + 0.067 * t + 0.041 * cos(8.72 * i);
    for (let k = 0; k <= 2; k++)
      for (const dir of [-1, 1]) {
        const d = k * 0.5,
          w = dir * radius * (0.35 + 0.12 * sin(i * 15.1));
        const v = pts.length / 3;
        const x = sin(a) * radius * d + cos(a) * w,
          z = cos(a) * radius * d - sin(a) * w;
        const roll = w * (i % 2 ? 0.91 : -0.78);
        pts.push(x, start + lift * d - 0.042 * sin(PI * d) + roll, z);
        uv.push(dir > 0 ? 1 : 0, d);
        const bright = 0.52 + 0.54 * d + 0.22 * t + 0.19 * sin(7.11 * i);
        shade.push(bright * (0.88 + 0.18 * t), bright, bright * 0.94);
        if (k && dir > 0) indices.push(v - 3, v - 2, v, v - 3, v, v - 1);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Scree lies in the hillside, with a wide buried foot and chipped upper edge.
function outcrop() {
  const g = new T.IcosahedronGeometry(0.5, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const chip = 0.94 + 0.16 * sin(x * 24 + z * 32 + y * 9);
    p.setXYZ(
      i,
      x * chip + 0.13 * y,
      y > 0 ? 0.68 * y + 0.091 * sin(x * 9 + z * 5) : y * 1.75,
      z * (1 - 0.48 * y) * chip,
    );
  }
  g.computeVertexNormals();
  return g;
}
function tussock() {
  const g = new T.BufferGeometry(),
    pts = [],
    shade = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39,
      x = 0.32 * sin(a),
      z = 0.32 * cos(a);
    pts.push(
      x - 0.012,
      0,
      z - 0.018,
      x * 1.52,
      0.6 + 0.4 * sin(i * 1.8),
      z * 1.56,
      x + 0.012,
      0,
      z + 0.018,
    );
    shade.push(0.53, 0.55, 0.47, 1, 1, 0.81, 0.67, 0.61, 0.49);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  g.computeVertexNormals();
  return g;
}

export function trail(ctx, root) {
  const group = new T.Group();
  group.name = 'Chalk Pass';
  root.add(group);
  const tex = valley(ctx, group);
  const dummy = new T.Object3D(),
    ink = new T.Color();
  const geo = {
    post: new T.CylinderGeometry(0.36, 0.5, 1, 7),
    box: new T.BoxGeometry(),
    crag: new T.IcosahedronGeometry(0.5, 0),
    spruce: spruce(),
    outcrop: outcrop(),
    grass: tussock(),
    ring: new T.TorusGeometry(1, 0.077, 8, 48),
  };
  let seed = 83;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rows = {};
  function add(k, c, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    (rows[k] ??= []).push([dummy.matrix.clone(), c]);
  }
  const spray = needles();
  const timber = 0x785031;
  function pine(x, z, H) {
    const y = slope(x, z) - 0.85;
    add('post', timber, x, y + H * 0.41, z, H * 0.037, H * 1.03, H * 0.037);
    add(
      'spruce',
      [0x628849, 0x9ca45d, 0x4e845e, 0xa49e56][Math.floor(random() * 4)],
      x,
      y,
      z,
      H * (0.67 + 0.48 * (1 + sin(x + z))),
      H,
      H * (0.81 + 0.32 * (1 + cos(x))),
      random() * 6,
      0,
      0,
    );
  }
  for (let i = 0; i < 1300; i++) {
    const x = 5 + 389 * (random() - 0.5),
      z = -113 + 489 * (random() - 0.5);
    const distance = Math.max(Math.abs(x - 5) - 75, Math.abs(z + 113) - 149);
    if (distance < 1 || distance > 71 || passDistance(x, z) < 29) continue;
    if (distance < 47) pine(x, z, 6 + random() * 18);
    if (distance < 9) continue;
    const r = 4 + random() * 12;
    add(
      'outcrop',
      i % 2 ? 0xa28868 : 0x9c896f,
      x,
      slope(x, z) - r * 0.105 - 0.43,
      z,
      r,
      r * 1.12,
      r * 1.4,
      random() * 6,
      0.14,
    );
  }
  for (let i = 0; i < 10800; i++) {
    const z = 34 - random() * 292,
      x = 5 + random() * 146 - 73;
    const road = Math.min(...paths(-z).map((v) => Math.abs(v - x)));
    if (road < 2.3 || Math.abs(paths(-z)[1] - x) < 3.58) continue;
    const h = 0.108 + random() * 0.37;
    add(
      'grass',
      i % 4 ? 0xa3a450 : 0xcdab53,
      x,
      -0.03,
      z,
      h * 1.83,
      h,
      h * 1.83,
      random() * 6.28,
    );
  }
  for (let i = 0; i < 1450; i++) {
    const z = -random() * 253,
      lane = i % 3;
    const width = lane === 1 ? 2.6 : 1.79;
    const x =
      paths(-z)[lane] + (random() < 0.5 ? -1 : 1) * (width + random() * 1.31);
    const size = 0.046 + random() ** 3 * 0.26;
    add(
      'crag',
      i % 3 ? 0x897151 : 0xb7a180,
      x,
      0,
      z,
      size,
      size * 0.52,
      size * 0.8,
      i,
    );
  }
  // Twin battered pylons and a suspended brass sun. All masonry is behind
  // the approach line, leaving the entire gate apron usable.
  const stone = 0x897761,
    cream = 0xc7b092,
    iron = 0x293035,
    brass = 0xb57536;
  const box = (...args) => add('box', ...args);
  // Match the surviving roof walls, open west landing and cistern bounds.
  for (const [x, z, w, d] of [
    [6.5, -0.15, 13.6, 0.3],
    [6.5, 9.15, 13.6, 0.3],
    [-0.15, 2.9, 0.3, 5.8],
    [-0.15, 8.7, 0.3, 0.6],
    [13.15, 4.5, 0.3, 9],
  ]) {
    box(stone, x, 3.24, z, w, 0.9, d);
    box(cream, x, 3.695, z, w + 0.06, 0.09, d + 0.06);
  }
  for (const z of [5.8, 8.4]) box(brass, -0.15, 3.26, z, 0.32, 0.95, 0.15);
  box(stone, 5.05, 2.95, -1.5, 3.3, 5.9, 4.2);
  box(iron, 5.05, 5.92, -1.5, 3.61, 0.14, 4.46);
  box(iron, 8.75, 4.89, 1.8, 2.5, 1.6, 1.6);
  for (const y of [4.12, 5.6]) box(brass, 8.75, y, 1.8, 2.56, 0.08, 1.66);
  for (const x of [7.65, 9.85]) box(timber, x, 3.45, 1.8, 0.2, 1.32, 1.32);
  for (const sign of [-1, 1]) {
    const x = 5 + sign * 6.02;
    box(stone, x, 6.4, -266, 4.5, 12.8, 7);
    box(iron, x, 13.35, -266, 5.04, 1.1, 7.41);
    box(cream, x, 14.03, -266, 5.44, 0.28, 7.76);
    box(brass, x, 12.72, -262.36, 4.6, 0.11, 0.29);
    box(iron, x, 5.75, -262.4, 2.19, 11.46, 0.39);
    for (let i = -2; i <= 2; i++) {
      box(
        brass,
        x + i * 0.35,
        7.4,
        -262.13,
        0.14,
        7.18 - Math.abs(i) * 1.09,
        0.17,
      );
    }
    box(0xa02d1e, x, 4.86, -262.01, 1.28, 6.75, 0.11);
    box(0xf1b45b, x, 5.35, -261.925, 0.73, 0.73, 0.07, 0, 0.785);
    box(iron, x, 5.35, -261.87, 0.48, 0.48, 0.08, 0, 0.785);
    for (let i = 0; i < 13; i++) {
      const a = 5 + sign * (11.64 + i * 6.34),
        H = 5.12 + random() * 1.14;
      box(stone, a, H * 0.5, -266, 6.33, H, 3.7);
      box(cream, a, H, -266, 6.4, 0.27, 4);
      box(iron, a - sign * 2.82, H * 0.5, -264.02, 0.52, H + 0.44, 0.62);
      for (let j = 0; j < 5; j++)
        box(timber, a + j * 1.18 - 2.2, H + 0.67, -266, 0.18, 1.34, 0.18);
      box(timber, a, H + 1.14, -266, 6.35, 0.11, 0.19);
    }
    for (const s of [30, 126, 144, 238, 254]) {
      const a = 5 + sign * 3.48;
      add(
        'post',
        timber,
        a,
        0.86,
        -s,
        0.21,
        1.79,
        0.21,
        0.01 * sign,
        0.05 * sign,
      );
      box(cream, a, 1.38, -s, 0.36, 0.17, 0.3);
      box(iron, a, 1.71, -s, 0.29, 0.49, 0.29);
      add('bulb', 0xffb657, a, 1.69, -s + 0.15, 0.19, 0.27, 0.04);
      box(brass, a, 2, -s, 0.41, 0.104, 0.41);
    }
  }
  box(iron, 5, 9.1, -266, 9.7, 2.38, 5.16);
  box(cream, 5, 10.31, -266, 10.1, 0.33, 5.82);
  // Retracted portcullis. Keep its timber slats and amber brasswork on
  // the reverse of the lintel so the city approach has its own silhouette.
  box(iron, 5, 10, -269, 8.4, 4.2, 0.5);
  for (let i = -9; i <= 9; i++)
    box(timber, 5 + i * 0.421, 9.9, -269.35, 0.36, 4.12, 0.37);
  for (const h of [8.32, 11.38]) box(iron, 5, h, -269.6, 8, 0.29, 0.32);
  add('ring', brass, 5, 11.93, -262.81, 3.23, 3.23, 3.23);
  add('ring', 0xf2c075, 5, 11.93, -262.62, 2.79, 2.79, 2.79);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12;
    box(
      brass,
      5 + 2.28 * sin(a),
      11.93 + 2.28 * cos(a),
      -262.77,
      0.14,
      i % 3 ? 0.73 : 1.34,
      0.19,
      0,
      -a,
    );
  }
  box(0xb9492b, 5, 11.93, -262.61, 1.24, 1.24, 0.48, 0, 0.785);
  add('bulb', 0xffc766, 5, 11.93, -262.34, 0.66, 0.66, 0.12, 0, 0.785);
  // Kilima's two viewing chambers share one clock. The hour wheel and
  // planetary train turn in opposite directions around the original lens.
  geo.bulb = geo.box;
  geo.hour = geo.box;
  geo.minute = geo.box;
  geo.dome = new T.SphereGeometry(0.5, 24, 10, 0, 2 * PI, 0, PI / 2);
  geo.drum = new T.CylinderGeometry(0.5, 0.5, 1, 24);
  geo.flag = new T.PlaneGeometry(1, 1, 8, 7);
  const patina = 0x396761,
    gilt = 0xe8ad4f;
  for (const [wheel, N, r] of [
    ['hour', 60, 3.54],
    ['minute', 18, 1.26],
  ]) {
    for (let i = 0; i < N; i++) {
      const a = (i * 2 * PI) / N;
      const major = i % 3 === 0;
      add(
        wheel,
        major ? gilt : brass,
        r * sin(a),
        r * cos(a),
        0,
        major ? 0.19 : 0.117,
        major ? (wheel === 'hour' ? 1.07 : 0.91) : 0.49,
        0.18,
        0,
        -a,
      );
      if (major)
        add(
          wheel,
          patina,
          (r + 0.13) * sin(a),
          (r + 0.13) * cos(a),
          0.112,
          0.107,
          0.113,
          0.063,
          0,
          -a + 0.785,
        );
    }
  }
  for (const r of [0.76, 1.66, 3.75])
    add('ring', r === 1.66 ? patina : gilt, 5, 11.93, -262.84, r, r, r * 0.48);
  add('drum', iron, 5, 11.93, -263.14, 5.58, 0.21, 5.58, 0, 0, PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    add(
      'bulb',
      0xffbd42,
      5 + 2.32 * sin(a),
      11.93 + 2.32 * cos(a),
      -262.54,
      0.137,
      0.137,
      0.109,
      0,
      0.785,
    );
  }
  for (const side of [-1, 1]) {
    const x = 5 + side * 6.02;
    for (const [y, d, h, c] of [
      [14.48, 4.17, 0.73, patina],
      [14.86, 4.7, 0.18, brass],
      [16.07, 3.73, 2.42, iron],
      [17.29, 4.51, 0.2, gilt],
      [17.52, 4.9, 0.28, patina],
      [20.08, 0.69, 0.38, brass],
      [21.04, 0.128, 2.25, gilt],
    ]) {
      add('drum', c, x, y, -266, d, h, d);
    }
    add('dome', patina, x, 17.63, -266, 4.48, 4.81, 4.48);
    for (let j = 0; j < 16; j++) {
      const t = (j * PI) / 8;
      const u = sin(t),
        v = cos(t);
      box(cream, x + u * 1.99, 16.09, -266 + v * 1.99, 0.144, 2.28, 0.184, t);
      add(
        'bulb',
        0xf5a646,
        x + u * 1.88,
        16.1,
        -266 + v * 1.88,
        0.216,
        1.34,
        0.084,
        t,
      );
      for (let n = 0; n < 4; n++) {
        const a = (PI * (n + 0.5)) / 8;
        box(
          brass,
          x + u * 2.27 * cos(a),
          17.63 + 2.43 * sin(a),
          -266 + v * 2.27 * cos(a),
          0.055,
          0.96,
          0.068,
          t,
          0,
          -a,
        );
      }
    }
    add('flag', 0xb82a1a, x + side * 1.42, 21.33, -266, 2.82, 1.12, 1);
    add('ring', gilt, x, 21.99, -266, 0.42, 0.42, 0.42);
    for (let i = 0; i < 13; i++) {
      const a = 5 + side * (11.64 + i * 6.34);
      // Patchwork armour, courses of dark block and old drainage slots.
      box(iron, a, 0.45, -264.07, 6.34, 0.91, 0.27);
      box(cream, a, 1.01, -263.99, 6.32, 0.139, 0.32);
      box(timber, a, 4.78, -264.04, 6.32, 0.19, 0.26);
      for (let j = 0; j < 4; j++) {
        const q = a + side * (j * 1.31 - 1.87);
        box(iron, q, 3.92, -264.11, 0.27, 0.88, 0.18);
        box(brass, q, 3.44, -264, 0.47, 0.094, 0.12);
        box(cream, q, 1.58, -264.11, 1.17, 0.91, 0.18);
        const offset = sin(((j + 0.5) * PI) / 4);
        add(
          'flag',
          [0xaa341e, 0xf3a342, patina][(i + j) % 3],
          q,
          5.79 - offset * 0.97,
          -263.46,
          1.12,
          1.61,
          1,
        );
        box(
          brass,
          q,
          6.56 - offset * 0.97,
          -263.43,
          1.4,
          0.061,
          0.061,
          0,
          side * (j - 1.5) * 0.35,
        );
      }
      if (i % 3 === 0) {
        box(stone, a, 3.57, -265, 2.09, 7.16, 3.77);
        box(patina, a, 7.2, -265, 2.49, 0.23, 4.2);
        box(brass, a, 7.42, -265, 2.29, 0.16, 3.94);
        add('dome', patina, a, 7.51, -265, 2.16, 2.14, 2.16);
        add('flag', 0x9f3019, a, 4.3, -262.77, 1.25, 4.91, 1);
      }
    }
    for (const h of [8.75, 9.77, 10.79]) {
      box(brass, 5 + side * 2.16, h, -269.63, 3.11, 0.17, 0.18);
      for (let j = 0; j < 6; j++)
        box(
          cream,
          5 + side * (0.85 + j * 0.5),
          h,
          -269.75,
          0.069,
          0.075,
          0.067,
        );
    }
    add('ring', gilt, 5 + side * 0.62, 9.25, -269.91, 0.363, 0.363, 0.36);
  }
  const gears = [];
  const time = { value: 0 };
  for (const [k, list] of Object.entries(rows)) {
    const plants = k === 'spruce' || k === 'grass';
    const mat =
      k === 'bulb'
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({
            roughness: 0.91,
            vertexColors: plants,
            side: plants ? T.DoubleSide : T.FrontSide,
          });
    if (k === 'box' || k === 'crag' || k === 'post') {
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.pitting = { value: ctx.mats.wallPaint.map };
        sh.uniforms.weather = { value: ctx.mats.rust.map };
        sh.vertexShader =
          'varying vec3 masonry;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        masonry=(instanceMatrix*vec4(position,1.)).xyz;`,
          );
        sh.fragmentShader =
          'uniform sampler2D pitting,weather;varying vec3 masonry;\n' +
          sh.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 course=vec2(masonry.x+masonry.z,masonry.y);
        float pits=texture2D(pitting,course*.57).g;
        float runoff=texture2D(weather,course*vec2(.55,.063)).r;
        diffuseColor.rgb*=.43+.96*pits+.53*runoff;
        if(masonry.z< -262.||masonry.z> -4.){
          vec2 bond=course*vec2(1.03,2.7);
          bond.x+=.5*mod(floor(bond.y),2.);
          vec2 joint=abs(fract(bond)-.5);
          float mortar=smoothstep(.441,.49,max(joint.x,joint.y)+.045*(pits-.5));
          float chip=texture2D(weather,course*1.6).g;
          diffuseColor.rgb*=.81+.56*chip-.35*mortar;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.067,.032),.48*(1.-smoothstep(.04,1.03,masonry.y+runoff)));
        }`,
          );
      };
    }
    if (k === 'flag') {
      mat.side = T.DoubleSide;
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.windTime = time;
        sh.vertexShader =
          'uniform float windTime;varying vec2 pennant;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        pennant=uv;
        float gust=windTime*2.+instanceMatrix[3].x;
        transformed.z+=.059*(1.-uv.y)*(sin(uv.x*21.)+1.7*sin(gust+uv.x*3.));
        transformed.y+=.19*(1.-uv.y)*abs(uv.x-.5);`,
          );
        sh.fragmentShader =
          'varying vec2 pennant;\n' +
          sh.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 q=abs(pennant-.5);
        if(abs(q.x+q.y-.31)<.034 || abs(q.y-.37)<.027)diffuseColor.rgb=vec3(.94,.54,.14);
        diffuseColor.rgb*=.8+.2*cos(pennant.x*21.);
        `,
          );
      };
    }
    if (k === 'spruce') {
      mat.map = spray;
      mat.alphaTest = 0.29;
      mat.alphaToCoverage = true;
    }
    if (k === 'outcrop' || k === 'crag') {
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.grit = { value: ctx.mats.wallPaint.map };
        sh.uniforms.twilight = tex.dusk;
        sh.vertexShader =
          'varying vec3 chipPoint;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          chipPoint=(instanceMatrix*vec4(position,1.)).xyz;`,
          );
        sh.fragmentShader =
          'uniform sampler2D grit; uniform float twilight;varying vec3 chipPoint;\n' +
          sh.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec2 vein=vec2(chipPoint.x+chipPoint.z*.43,chipPoint.y-.21*chipPoint.z);
          float coarse=texture2D(grit,vein*.21).g;
          float ledge=.79+.13*sin(vein.y*6.+coarse*4.);
          outgoingLight=(outgoingLight+diffuseColor.rgb*mix(vec3(.38,.35,.32),vec3(.036,.061,.105),twilight))*ledge*(.7+coarse);
          #include <opaque_fragment>`,
          );
      };
    }
    if (plants)
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.windTime = time;
        sh.uniforms.twilight = tex.dusk;
        sh.fragmentShader = 'uniform float twilight;\n' + sh.fragmentShader;
        sh.vertexShader =
          'uniform float windTime;\n' +
          sh.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        float t=windTime*1.48+dot(instanceMatrix[3].xz,vec2(.13,.29));
        transformed.x+=sin(t)*position.y*position.y*.072/max(.85,length(instanceMatrix[0].xyz));
      `,
          );
        sh.fragmentShader = sh.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          outgoingLight+=diffuseColor.rgb*mix(vec3(.63,.61,.55),vec3(.047,.092,.148),twilight);
          #include <opaque_fragment>`,
        );
      };
    const mesh = new T.InstancedMesh(geo[k], mat, list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, ink.set(c));
    });
    if (k === 'hour' || k === 'minute') {
      mesh.position.set(5, 11.93, -262.43);
      gears.push([mesh, k === 'hour' ? 0.068 : -0.31]);
    }
    mesh.castShadow = k === 'box' || k === 'spruce' || k === 'outcrop';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.traverse((m) => m.layers.set(ctx.layers.DYNAMIC));
  return {
    update(dt, t) {
      time.value = t;
      tex.dusk.value = ctx.state?.outback?.dusk ? 1 : 0;
      for (const [wheel, speed] of gears) wheel.rotation.z = speed * t;
    },
    dispose() {
      group.removeFromParent();
      tex.dispose();
      spray.dispose();
      group.children.forEach((m) => {
        m.material.dispose();
        m.dispose?.();
      });
      new Set(group.children.map((m) => m.geometry)).forEach((g) =>
        g.dispose(),
      );
    },
  };
}
