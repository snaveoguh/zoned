import * as T from 'three';
import { reed } from '../billboards/script.js';

export const crossings = [24, 46, 70];
const courts = [35, 58];

// Feasible capsule centres. Rectangles overlap at every junction, so the same
// projection works from all four approaches, including when reversing a bike.
const spaces = [
  ...crossings.map((s) => [s - 1.94, s + 1.94, 0, 31.66]),
  [22.06, 71.94, 12.36, 15.64],
  [22.06, 71.94, 26.36, 29.64],
  ...courts.flatMap((s) => [
    [s - 0.94, s + 0.94, 15.35, 16.56],
    [s - 2.31, s + 2.31, 16.45, 20.23],
  ]),
];
export function projectBlock(local, lateral, halfWidth) {
  const sign = lateral < 0 ? -1 : 1,
    x = Math.abs(lateral);
  let s = local,
    u = Math.min(halfWidth, x),
    error = (x - u) ** 2;
  for (const [a, b, min, max] of spaces) {
    if (!error) break;
    const z = Math.max(a, Math.min(b, local)),
      y = Math.max(min, Math.min(max, x));
    const e = (z - local) ** 2 + (y - x) ** 2;
    if (e < error) {
      s = z;
      u = y;
      error = e;
    }
  }
  // Parked courier coupes alternate sides. The opposite overlook remains open.
  const parked =
    sign > 0
      ? Math.abs(s - 24) < 2.3 || Math.abs(s - 70) < 2.3
      : Math.abs(s - 46) < 2.3;
  return { s, lateral: sign * (parked ? Math.min(u, 29.72) : u) };
}

// Twelve shop emblems share one mask. Stack the two names for narrow signs.
function signMask() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1152;
  const g = canvas.getContext('2d');
  g.strokeStyle = '#fff';
  g.shadowColor = '#fff';
  g.shadowBlur = 6;
  g.lineWidth = 4;
  const marks = [
    'ASH BAY',
    'MUD TEA',
    'SALT DEN',
    'NET BAR',
    'SEA GAS',
    'LOW SUN',
    'DRY INN',
    'TIN ROW',
    'KELP ICE',
    'WAX DYE',
    'OLD FIN',
    'DEW LAB',
  ];
  marks.forEach((mark, i) => {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 384;
    g.strokeRect(x + 18, y + 19, 220, 346);
    mark
      .split(' ')
      .forEach((word, j) =>
        reed(g, word, x + 28, y + 47 + j * 148, 200, 132, '#fff'),
      );
  });
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  return texture;
}

// Keep the structural shells in one shared draw. Stream the bazaar fittings
// separately, using a wider unload radius so doubling back keeps the stalls.
function streetMaterial(ctx) {
  return new T.ShaderMaterial({
    uniforms: {
      signs: { value: signMask() },
      concrete: { value: ctx.mats?.floorConc?.map },
      rust: { value: ctx.mats?.rust?.map },
      peeling: { value: ctx.mats?.wallPaint?.map },
      tags: { value: ctx.level?.decals?.[1]?.material.map },
      other: { value: ctx.level?.decals?.[2]?.material.map },
      ambient: { value: 0.32 },
    },
    vertexShader: `
      varying vec3 tint,world,n,local,v;
      varying float mode,wear,z; varying vec3 viewRay; varying vec2 finish;
      void main(){
        vec4 q=instanceMatrix*vec4(position,1.);
        mode=instanceMatrix[0].w;
        wear=instanceMatrix[1].w;
        z=q.z-instanceMatrix[2].w;
        viewRay=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)-q.xyz;
        v=q.xyz;
        local=position;
        // One stable finish per instance, even after a stream out and return.
        vec3 seed=fract(instanceMatrix[3].xyz*vec3(.271,.141,.318));
        seed+=dot(seed,seed.yzx+33.33);
        finish=fract((seed.xy+seed.yz)*seed.zx);
        world=(modelMatrix*vec4(v,1.)).xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        tint=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 tint,world,n,local,v;
      varying float mode,wear,z; varying vec3 viewRay; varying vec2 finish;
      uniform sampler2D concrete,rust,peeling,tags,other,signs;
      uniform float ambient;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
      }
      // Analytic reflector for shop lamps. The specular lobe narrows on
      // smooth patches. Geometric image reflections belong to the post pass.
      vec3 pool(vec3 source, vec3 hue, vec3 eye, vec2 slope, float gloss){
        vec3 dv=source-vec3(abs(v.x),v.y,z);
        float falloff=1./(1.+.18*dot(dv,dv));
        vec3 halfDir=normalize(eye+normalize(dv));
        vec2 miss=halfDir.xz-slope;
        float width=mix(.087,.008,gloss);
        float highlight=width/(width+dot(miss,miss));
        return hue*falloff*(.043+gloss*highlight*highlight*2.25);
      }
      float occlusion(vec2 p,vec2 halfSize){
        vec2 outside=max(abs(p)-halfSize,vec2(0.));
        return smoothstep(.03,1.,length(outside));
      }
      void main(){
        const vec3 rose=vec3(3.25,.042,.32), ice=vec3(.028,1.58,2.25);
        const vec3 hot=vec3(1.85,.46,.064);
        float x=abs(v.x), center=z<46.?35.:58., offset=z-center;
        float signSide=sign(v.x);
        vec3 eye=normalize(viewRay)*vec3(signSide,1.,1.);
        float fade=1.-smoothstep(47.,71.,length(viewRay));
        if(mode>7.5){
          // Enamel backing with luminous concentric and wave pictograms.
          vec2 a=local.xy*vec2(1.,1.64);
          float ring=abs(length(a)-.318);
          float bars=abs(abs(a.y)-.597);
          float wave=abs(abs(a.y-.12*sin(a.x*10.))-.106);
          float core=mode>8.5?wave:min(ring,abs(length(a)-.181));
          float d=min(max(core,abs(a.x)-.346),max(bars,abs(a.x)-.31));
          float tube=(1.-smoothstep(.018,.027+fwidth(d),d))+.21*exp(-21.*d);
          if(mode>9.5){
            float index=mod(floor(mode-9.5),12.);
            vec2 tile=vec2(mod(index,4.),floor(index*.25));
            float u=abs(n.x)>.8?-local.z*sign(n.x):local.x*sign(n.z);
            vec2 xy=clamp(vec2(u,-local.y)+.5,.01,.99);
            tube=texture2D(signs,(tile+xy)/vec2(4.,3.)).a;
          }
          vec3 col=vec3(.015,.017,.022)+abs(tint)*tube*step(.9,mode>21.5?abs(n.x):abs(n.z));
          gl_FragColor=vec4(col,1.);return;
        }
        if(tint.r<0.){gl_FragColor=vec4(-tint.r,tint.gb,1.);return;}
        vec2 uv=abs(n.y)>.7?v.xz:vec2(abs(n.x)>.6?v.z:v.x,v.y);
        vec2 surface=uv;
        uv=uv*vec2(.72+.69*finish.x,.83+.41*finish.y)+finish*7.;
        vec3 diffuse=tint*(.7+.57*finish.x);
        vec3 lit=vec3(0.);

        float dirt=texture2D(concrete,uv*vec2(.29,.048)).r;
        if(mode>6.5){
          vec2 pane=vec2(abs(n.z)>.8?local.x:local.z,local.y)+.5;
          float id=finish.x;
          float blind=step(.07,fract(pane.y*19.));
          float shade=.09+.8*smoothstep(.24,.85,pane.y);
          float goods=hash(vec2(floor(uv.x*8.),finish.y));
          float clutter=smoothstep(.08,.1,pane.y-.36*goods);
          float bar=step(.06,fract(pane.x*(3.+floor(finish.y*6.))));
          shade*=.44+.56*bar;
          shade*=.37+.63*smoothstep(.0,.15,.5-abs(pane.x-.5));
          vec3 lamp=mix(vec3(.99,.321,.064),vec3(.46,.204,.104),id);
          if(finish.y<.19) lamp=vec3(.16,.4,.45);
          lit+=lamp*shade*(.17+.83*clutter)*(.46+.54*blind);
          diffuse*=.33;
        }else if(mode>4.5){
          vec2 st=vec2(local.z*sign(n.x),local.y)+.5;
          vec4 tag=mode>5.5?texture2D(other,st):texture2D(tags,st);
          if(tag.a<.28 || abs(n.x)<.6)discard;
          diffuse=tag.rgb*.8+.023;
          lit=tag.rgb*.084;
        }else if(mode>3.5){
          diffuse*=.45+2.2*texture2D(peeling,uv*.35).rgb;
        }else if(mode>2.5){
          diffuse*=.45+3.4*texture2D(rust,uv*.49).rgb;
        }else if(mode>1.5){
          vec3 slab=texture2D(concrete,uv*.41).rgb;
          float gutter=abs(mod(v.x+1.,2.)-1.);
          float edge=smoothstep(.005,.024,gutter);
          float joint=smoothstep(.0,.022,abs(mod(v.z+1.3,2.6)-1.3));
          diffuse*=(.21+6.*slab)*(.55+.45*edge*joint);
          vec2 cobble=v.xz*vec2(3.5,5.);
          cobble.x+=.48*mod(floor(cobble.y),2.);
          float cell=hash(floor(cobble));
          float rim=length(max(abs(fract(cobble)-.5)-vec2(.39,.34),0.)*vec2(1.5,1.));
          float face=1.-smoothstep(.125,.163,rim+.02*cell);
          diffuse*=mix(1.,(.31+.82*face)*(.61+.72*cell),1.-smoothstep(9.,26.,length(viewRay)));
          // Contact darkening along every bank and inside the four rooms.
          float depth=z<46.?8.75:9.75;
          float ao=min(occlusion(vec2(x-8.,offset),vec2(4.04,depth)),
                       occlusion(vec2(x-21.,offset),vec2(5.08,depth)));
          ao=min(ao,smoothstep(.04,.84,30.-x));
          if(abs(x-18.)<2.8 && abs(offset)<2.76)
            ao=smoothstep(.04,.88,min(20.48-x,2.45-abs(offset)));
          ao=.19+.81*ao;
          float stain=texture2D(concrete,uv*.116).r;
          float gravel=texture2D(rust,uv*vec2(.76,2.1)).r;
          float damage=hash(floor(uv*vec2(39.,71.)));
          gravel*=.68+.68*damage;
          diffuse*=.37+1.84*gravel+stain;
          vec2 grain=texture2D(peeling,uv*vec2(1.1,3.7)).rg;
          float gloss=.17+.83*smoothstep(.07,.28,.48*slab.r+stain+.18*gravel);
          gloss*=.68+.32*damage;
          vec2 slope=(vec2(slab.r+gravel*.63,grain.r)-vec2(.14,.34))*vec2(.22,.28)+.014*vec2(sin(47.*uv.x),sin(35.*uv.y));
          diffuse*=ao*(1.-.54*gloss);
          if(fade>.0 && n.y>.7){
            float lane=x<20.?14.:28.;
            float lampZ=center+(offset<0.?-5.6:5.6);
            vec3 reflection=pool(vec3(lane-1.18,4.21,lampZ),rose,eye,slope,gloss);
            reflection+=pool(vec3(lane+1.19,3.72,center),ice,eye,slope,gloss);
            reflection+=pool(vec3(lane-1.58,2.42,center),hot,eye,slope,gloss);
            float crossZ=z<35.?24.:z<58.?46.:70.;
            float pole=x<14.?8.:x<25.5?20.:31.;
            reflection+=pool(vec3(pole,3.47,crossZ+(crossZ==46.?2.04:-2.04)),pole==20.?rose:ice,eye,slope,gloss);
            lit+=reflection*ao*fade*(.33+.67*joint*edge);
          }
        }else if(mode>.5){
          diffuse*=.57+1.85*texture2D(concrete,uv*.28).rgb;
          if(abs(n.y)<.7 && v.y>3.8){
            vec2 q=(surface-vec2(.18+finish.x,.79))/vec2(1.24+1.23*finish.x,2.83);
            vec2 pane=abs(fract(q)-.5);
            float seed=hash(floor(q)+finish);
            if(pane.x<.297+.16*finish.y&&pane.y<.19+.2*finish.x&&pane.x>.018&&seed>.15){
              diffuse=vec3(.013,.028,.044);
              if(seed>.71)lit=mix(vec3(.54,.292,.122),vec3(.141,.356,.46),step(.86,seed))*(.21+fract(q.y)*.7);
            }
            diffuse*=.41+.59*smoothstep(.025,.135,fract(q.y+.5));
          }
        }
        diffuse*=mix(1.,.43+1.9*dirt,wear);
        float sky=.36+.34*n.y+.22*abs(n.z)+.12*abs(n.x);
        vec3 c=diffuse*sky*ambient;
        float leak=texture2D(rust,uv*vec2(.75,.087)).r;
        float chalk=texture2D(peeling,uv*.72).x;
        c*=mix(1.,.43+1.34*leak+.58*chalk+.84*dirt,wear);
        
        float ripple=hash(floor(uv*vec2(18.,3.)));
        if(abs(n.y)<.75){
          float wash=exp(-abs(v.y-2.8)*1.75);
          float lane=x<20.?14.:28.;
          vec2 d=vec2(x-lane,offset);
          float f1=length(vec3(d.x+1.18,v.y-4.21,abs(d.y)-5.6));
          float f2=length(vec3(d.x-1.19,v.y-3.72,d.y));
          vec3 bounced=rose/(1.+f1*f1*.68)+ice/(1.+f2*f2*.57);
          c+=fade*bounced*(.066+.36*chalk+.051*ripple);
          // Cast grime follows gravity under projecting eaves. Higher
          // frequencies break up the coat on cracked service doors.
          float drip=texture2D(rust,uv*vec2(1.87,.075)).r;
          float grime=wear*smoothstep(.15,.39,drip+leak*.48);
          c*=1.-grime*.54;
          c+=grime*vec3(.026,.01,.004)*(.12+.88*chalk);
          c*=.47+.53*smoothstep(.0,.63,abs(v.y-2.98));
          c+=vec3(.032,.021,.009)*wash*(.36+chalk)*(.74+.26*ripple);
          c*=mix(1.,.64+.23*ripple+.62*chalk,wear*.79);
        }
        c*=n.y>.88?1.:.16+.84*smoothstep(.01,.63,abs(v.y));
        if(x>15.7&&x<21.&&abs(offset)<2.78&&v.y<3.42){
          // Bounce from ceiling practical and shelf backlight. The cupboard
          // bays along the rear wall receive less light at their edges.
          vec3 d=vec3(x-18.6,v.y-3.26,offset);
          float strip=1./(1.+dot(d,d));
          float back=smoothstep(18.,20.5,x)*smoothstep(.4,1.3,v.y);
          c+=fade*(diffuse+.034)*(vec3(3.7,2.3,.97)*strip+vec3(.61,.79,.96)*back);
          c*=.44+.56*smoothstep(.0,.49,2.78-abs(offset));
        }
        c+=lit;
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

export function buildQuarters(ctx, parent, offsets, gates) {
  const root = new T.Group();
  root.name = 'Market quarters';
  parent.add(root);
  const geo = new T.BoxGeometry(),
    mat = streetMaterial(ctx);
  const o = new T.Object3D(),
    color = new T.Color();
  const shells = [],
    active = new Map();
  const zones = offsets.map((b) => gates.filter((g) => g < b).length);
  const palettes = [
    [0x725746, 0x485452, 0x77533a, 0x574541],
    [0x5b655a, 0x385960, 0x84463b, 0x758482],
    [0x45445b, 0x355474, 0x879094, 0x527267],
    [0x879498, 0x889c89, 0xb09f8b, 0x4c6d74],
    [0xc7c6b9, 0xa7afb6, 0x8c765c, 0xd4cbb7],
  ];
  const amber = [-2.65, 0.63, 0.093],
    blue = [-0.028, 1.58, 2.25],
    rose = [-3.25, 0.042, 0.32],
    red = [-1.9, 0.067, 0.028],
    gold = [-1.45, 1.12, 0.67],
    jade = [-0.17, 1.17, 0.76];
  const soot = 0x1b2226,
    zinc = 0x606465,
    stain = 0x773b27;
  let target, base, age;
  function box(x, y, z, w, h, d, c, kind = 0, rx = 0, ry = 0, rz = 0) {
    o.position.set(x, y, base + z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(w, h, d);
    o.updateMatrix();
    const m = o.matrix.clone();
    m.elements[3] = kind;
    m.elements[7] = age;
    m.elements[11] = base;
    target.push([
      m,
      (typeof c === 'number' ? color.setHex(c) : color.setRGB(...c)).clone(),
    ]);
  }
  function mesh(list, name) {
    const m = new T.InstancedMesh(geo, mat, list.length);
    m.name = name;
    m.layers.set(ctx.layers.EXTERIOR);
    const tmp = new T.Matrix4();
    const bound = new T.Box3();
    geo.computeBoundingBox();
    const b = new T.Box3();
    list.forEach(([a, c], i) => {
      m.setMatrixAt(i, a);
      m.setColorAt(i, c);
      tmp.copy(a);
      tmp.elements[3] = tmp.elements[7] = tmp.elements[11] = 0;
      bound.union(b.copy(geo.boundingBox).applyMatrix4(tmp));
    });
    m.boundingSphere = bound.getBoundingSphere(new T.Sphere());
    root.add(m);
    return m;
  }
  const strips = [
    [26.25, 43.75],
    [48.25, 67.75],
  ];
  function draw(i, detail) {
    base = offsets[i];
    const zone = zones[i],
      poor = zone < 2,
      palette = palettes[zone];
    age = 1 - zone * 0.21;
    let seed = 1441 + i * 817;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const lamp = zone === 4 ? gold : pick([amber, blue, jade, red]);
    for (const sign of [-1, 1]) {
      const piece = (x, y, s, w, h, d, c, kind = 0, rx = 0, ry = 0, rz = 0) =>
        box(sign * x, y, s, w, h, d, c, kind, rx, sign * ry, sign * rz);
      if (!detail) {
        piece(18, -0.36, 47, 28, 0.72, 50.5, poor ? 0x615953 : 0x898e8d, 2);
        for (const end of [21.86, 72.14]) {
          piece(18, 0.58, end, 28, 1.16, 0.22, pick(palette), 3);
          piece(18, 1.19, end, 28, 0.063, 0.29, zinc);
        }
        piece(31.9, 0.59, 47, 0.2, 1.18, 50.5, pick(palette), 3);
        for (const z of [26, 45, 65]) {
          piece(21, -31, z, 2.35, 61, 2.35, soot);
          piece(18, -1.28, z, 27, 1.3, 2.65, zinc, 3);
        }
      }
      for (const [a, b] of strips) {
        const c = (a + b) / 2,
          len = b - a;
        if (!detail) {
          // Three separate banks of patched apartments, with a recessed ground floor.
          for (const [x, w] of [
            [8, 7.68],
            [21, 9.85],
            [30.98, 1.82],
          ]) {
            const h =
              3.84 +
              2.83 * Math.floor(rand() * (i === 0 ? 2 : 4) + zone * 0.62);
            const tone = pick(palette);
            if (x === 21) {
              piece(23.34, 1.83, c, 5.1, 3.66, len, tone, 1);
              for (const k of [-1, 1]) {
                piece(
                  18.42,
                  1.83,
                  c + (k * (len + 5.5)) / 4,
                  4.72,
                  3.66,
                  (len - 5.5) / 2,
                  tone,
                  1,
                );
                piece(16.13, 1.8, c + k * 2, 0.18, 3.6, 1.49, tone, 4);
              }
              piece(16.13, 3.13, c, 0.18, 1.06, 2.52, tone, 3);
            } else piece(x, 1.83, c, w, 3.66, len, tone, 1);
            // Broken roofline and deep inset end bays on the older walk-ups.
            const cut = rand() < 0.32 ? 0 : len * (0.21 + rand() * 0.26);
            const side = rand() < 0.5 ? -1 : 1;
            piece(
              x,
              h / 2 + 3.66,
              c + side * cut * 0.5,
              w,
              h,
              len - cut,
              tone,
              1,
            );
            if (cut) {
              const wing = h + (rand() > 0.48 || h < 5 ? 2.83 : -2.83);
              const wz = c - side * (len - cut) * 0.5;
              piece(
                x,
                3.66 + wing * 0.5,
                wz,
                w * 0.86,
                wing,
                cut,
                pick(palette),
                1,
              );
              piece(
                x,
                wing + 3.71,
                wz,
                w * 0.86 + 0.21,
                0.19,
                cut + 0.15,
                soot,
                3,
              );
            }
            const crown = c + side * cut * 0.5;
            piece(
              x,
              h + 3.71,
              crown,
              w + 0.34,
              0.19,
              len - cut + 0.15,
              soot,
              3,
            );
            if (rand() < 0.71) {
              const overhang = poor ? 0.67 : 1.12;
              const floors = Math.floor(h / 2.83);
              for (let j = 1; j <= floors; j++) {
                const level = 3.66 + 2.83 * j;
                piece(
                  x,
                  level,
                  crown,
                  w + overhang,
                  0.16,
                  len - cut + 0.13,
                  zinc,
                  3,
                );
                if (j % 2 === 0)
                  piece(
                    x,
                    level + 0.36,
                    crown,
                    w + overhang,
                    0.61,
                    len - cut + 0.13,
                    pick(palette),
                    4,
                  );
              }
            }
            if (x !== 30.98) {
              piece(x, h + 4.3, crown - 2, 2.2, 1.2, 4, zinc, 3);
              piece(x, h + 4.95, crown - 2, 2.32, 0.14, 4.08, soot);
              for (let j = 0; j < 3; j++)
                piece(
                  x + 1.3 + j * 0.41,
                  h + 4.36,
                  crown + 3,
                  0.24,
                  1.67 + j * 0.29,
                  0.24,
                  zinc,
                  3,
                );
            }
          }
          continue;
        }
        // Recessed market rooms with workbenches, bins, stacked stock and lintels.
        piece(18.45, 3.54, c, 5, 0.21, 5.5, soot);
        piece(18.6, 3.32, c, 0.24, 0.078, 2.11, gold);
        piece(20.56, 0.5, c, 0.39, 1, 5.34, stain, 3);
        const shelfLight = pick([
          [-0.111, 0.262, 0.294],
          [-0.361, 0.132, 0.033],
          [-0.212, 0.2, 0.128],
        ]);
        piece(20.77, 2.09, c, 0.045, 2.23, 5.32, shelfLight);
        piece(20.54, 3.24, c, 0.51, 0.19, 5.37, soot);
        piece(18.6, 3.38, c, 0.44, 0.096, 2.35, soot);
        for (const dz of [-2.68, -0.89, 0.89, 2.68]) {
          piece(20.48, 2.09, c + dz, 0.421, 2.19, 0.048, soot);
          piece(20.32, 0.56, c + dz, 0.026, 0.83, 0.027, zinc);
        }
        for (let j = 0; j < 4; j++) {
          const y = 1.07 + j * 0.55;
          piece(20.56, y, c, 0.49, 0.07, 5.38, zinc);
          for (let k = 0; k < 11; k++) {
            if (rand() < 0.19) continue;
            const height = 0.15 + rand() * 0.24;
            const bottle = rand() < 0.38;
            const pack = pick([...palette, stain, zinc, 0xd69a48, 0x396767]);
            piece(
              20.5,
              y + 0.038 + height / 2,
              c - 2.36 + k * 0.47,
              0.25,
              height,
              bottle ? 0.147 : 0.23 + rand() * 0.15,
              pack,
              3,
            );
            const bottleZ = c - 2.36 + k * 0.47;
            if (bottle)
              piece(20.5, y + height + 0.078, bottleZ, 0.07, 0.096, 0.07, pack);
            else
              piece(
                20.366,
                y + 0.04 + height * 0.64,
                bottleZ,
                0.013,
                0.049,
                0.213,
                0xd3b795,
              );
          }
        }
        for (const k of [-1, 1]) {
          piece(18.58, 0.51, c + k * 2.54, 4.32, 1.02, 0.34, soot, 3);
          piece(18.58, 1.06, c + k * 2.54, 4.46, 0.08, 0.44, zinc);
          piece(16.08, 1.34, c + k * 1.27, 0.12, 2.65, 0.093, soot);
          piece(16.015, 1.77, c + k * 1.29, 0.023, 1.31, 0.026, blue);
          // Overhead tool racks, task lamps and service terminal.
          const station = c + k * 2.69;
          piece(18.45, 2.08, station, 3.82, 1.41, 0.082, soot);
          piece(18.45, 2.86, station - k * 0.21, 3.89, 0.093, 0.54, zinc);
          piece(18.45, 2.79, station - k * 0.37, 2.21, 0.039, 0.069, lamp);
          for (let j = 0; j < 13; j++) {
            const height = 0.15 + rand() * 0.74;
            piece(
              16.82 + j * 0.254,
              2.43 - height * 0.5,
              station - k * 0.12,
              0.054 + rand() * 0.12,
              height,
              0.12,
              pick(palette),
              3,
            );
          }
          piece(17.21, 1.37, station - k * 0.24, 0.63, 0.54, 0.19, soot);
          piece(
            17.21,
            1.39,
            station - k * 0.353,
            0.57,
            0.42,
            0.04,
            [-0.026, 0.26, 0.327],
          );
          for (let j = 0; j < 6; j++)
            piece(
              17.18,
              1.24 + j * 0.052,
              station - k * 0.38,
              0.17 + rand() * 0.27,
              0.016,
              0.02,
              soot,
            );
          piece(17.14, 1.15, station - k * 0.35, 0.71, 0.059, 0.3, zinc);
        }
        piece(15.95, 2.71, c, 0.16, 0.065, 2.73, lamp);
        piece(15.965, 3.075, c, 0.19, 0.64, 2.69, soot);
        for (let j = -1; j <= 1; j++)
          piece(
            15.864,
            3.075,
            c + j * 0.68,
            0.016,
            0.51,
            0.39,
            j === 0 ? blue : lamp,
            22 + Math.floor(rand() * 12),
          );

        // Scarred returns, rainwater stacks and extractor cowls flank every door.
        if (poor) {
          // Foot-worn passage. Flattened cans and torn ticket stock lie outside
          // the swinging doorway, away from the propped stools and shutter.
          for (let j = 0; j < 21; j++) {
            const w = 0.05 + rand() * 0.13;
            piece(
              12.47 + rand() * 1.75,
              0.009,
              a + rand() * len,
              w,
              0.008,
              w * 1.4,
              pick([zinc, stain, 0xa79772, 0x765745]),
              0,
              0,
              rand() * 3,
            );
          }
        }
        for (const k of [-1, 1]) {
          const t = c + k * 5.6;
          piece(15.96, 1.66, t, 0.23, 3.32, 4.8, pick(palette), 4);
          piece(15.81, 0.37, t, 0.15, 0.71, 4.82, soot, 3);
          piece(15.77, 3.26, t, 0.23, 0.28, 4.9, zinc, 3);
          piece(
            15.56,
            3.42,
            t,
            0.96,
            0.103,
            5.12,
            pick(palette),
            3,
            0.0,
            0.0,
            0.14,
          );
          if (poor)
            piece(15.833, 1.74, t, 0.021, 1.82, 3.67, soot, k === 1 ? 5 : 6);
          for (const dx of [0, 0.13, 0.29]) {
            piece(15.71 + dx, 2.63, t + 1.96 * k, 0.084, 5.26, 0.091, zinc, 3);
            piece(15.71 + dx, 4.86, t + 1.96 * k, 0.91, 0.084, 0.092, zinc, 3);
          }
          piece(15.78, 4.46, t, 0.71, 1.09, 1.97, zinc, 3);
          for (let row = 0; row < 10; row++)
            piece(15.403, 4.044 + row * 0.09, t, 0.06, 0.038, 1.76, soot);
          if (rand() > 0.5) {
            piece(15.61, 1.37, t - 1.91 * k, 0.36, 0.74, 0.61, soot, 3);
            piece(15.424, 1.49, t - 1.91 * k, 0.028, 0.21, 0.36, blue);
          }
        }
        for (const lane of [14, 28]) {
          for (const k of [-1, 1]) {
            const z = c + k * 5.6;
            const height = 1.22 + rand() * 1.62;
            piece(
              lane - 1.18,
              5.17 - height * 0.5,
              z,
              0.72 + rand() * 0.56,
              height,
              0.124,
              rose,
              rand() < 0.25 ? 8 : 10 + Math.floor(rand() * 12),
            );
            piece(lane - 1.46, 5.23, z, 1.3, 0.088, 0.13, soot);
            piece(lane - 1.18, 5.16, z, 0.08, 0.19, 0.08, zinc);
          }
          piece(
            lane + 1.19,
            3.72,
            c,
            1.19,
            1.77,
            0.094,
            blue,
            rand() < 0.42 ? 9 : 10 + Math.floor(rand() * 12),
          );
          piece(lane + 1.52, 4.67, c, 1.24, 0.094, 0.24, zinc);
          piece(lane + 1.19, 4.59, c, 0.093, 0.28, 0.14, soot);
          piece(lane - 1.58, 2.42, c, 0.25, 0.069, 2.95, amber);
        }
        // Small shops and recessed corrugated shutters along all three internal frontages.
        for (const [x, facing] of [
          [4.16, -1],
          [11.84, 1],
          [25.925, 1],
          [30.07, -1],
        ]) {
          const facade = (u, y, t, w, h, d, tone, kind = 0, tilt = 0) =>
            piece(
              x + u * facing,
              y,
              t,
              w,
              h,
              d,
              tone,
              kind,
              0,
              0,
              tilt * facing,
            );
          const shops = 3 + Math.floor(rand() * 2),
            span = len / shops;
          for (let j = 0; j < shops; j++) {
            const t = a + (j + 0.5) * span;
            const light = pick([lamp, gold, blue, amber]);
            const shutter = poor && rand() < 0.37;
            const trim = pick(palette);
            facade(0.02, 1.62, t, 0.056, 3.23, span - 0.24, soot);
            facade(0.065, 1.53, t - span / 2 + 0.08, 0.21, 3.06, 0.19, trim, 3);
            if (shutter) {
              facade(0.074, 1.28, t, 0.053, 2.55, span - 0.39, zinc, 3);
              for (let k = 1; k < 15; k++)
                facade(0.115, k * 0.17, t, 0.04, 0.038, span - 0.39, soot);
              facade(
                0.155,
                1.36,
                t,
                0.012,
                1.51,
                span - 0.64,
                soot,
                rand() > 0.5 ? 5 : 6,
              );
            } else {
              facade(
                0.053,
                1.66,
                t,
                0.067,
                1.5,
                span - 0.61,
                pick([0x24454c, 0x643e31, 0x515944]),
                7,
              );
              if (rand() > 0.56) {
                const drop = 0.2 + 0.57 * rand();
                facade(
                  0.17,
                  2.31 - drop * 0.5,
                  t + 0.48,
                  0.046,
                  drop,
                  span * 0.46,
                  trim,
                  4,
                );
                facade(
                  0.18,
                  2.31 - drop,
                  t + 0.48,
                  0.063,
                  0.04,
                  span * 0.46,
                  soot,
                );
              }
              for (let k = -1; k <= 1; k++)
                facade(
                  0.097,
                  1.68,
                  t + k * span * 0.21,
                  0.05,
                  1.66,
                  0.069,
                  soot,
                );
              facade(0.131, 2.28, t, 0.052, 0.042, span - 0.63, light);
              facade(0.12, 0.68, t, 0.25, 1.21, span - 0.44, trim, 3);
              facade(0.16, 1.31, t, 0.31, 0.09, span - 0.4, zinc);
              for (let k = 0; k < 6; k++) {
                const h = 0.15 + 0.27 * rand();
                facade(
                  0.138,
                  1.35 + h / 2,
                  t + span * (rand() - 0.5) * 0.72,
                  0.14,
                  h,
                  0.11 + rand() * 0.15,
                  pick(palette),
                );
              }
            }
            const overhang = 0.54 + rand() * 0.97;
            facade(
              0.5 * overhang,
              2.98,
              t,
              overhang,
              0.093,
              span - 0.14,
              trim,
              poor ? 3 : 0,
              -0.17,
            );
            const valance = 0.18 + 0.28 * rand();
            facade(
              overhang,
              2.93 - valance * 0.5,
              t,
              0.065,
              valance,
              span - 0.14,
              trim,
              4,
            );
            if (rand() > 0.56) {
              for (let m = -3; m <= 3; m++) {
                facade(
                  overhang + 0.04,
                  2.93 - valance * 0.5,
                  t + m * span * 0.128,
                  0.014,
                  valance,
                  0.15,
                  zone === 4 ? 0xccbb97 : 0xb69c71,
                  4,
                );
              }
            }
            if (rand() > 0.29)
              facade(
                overhang,
                2.91 - valance,
                t,
                0.056,
                0.053,
                span * 0.56,
                light,
              );
            if (rand() > 0.48) {
              if (
                Math.abs(t + 0.78 - c) > 1.18 &&
                Math.abs(Math.abs(t + 0.78 - c) - 5.6) > 0.51
              ) {
                facade(
                  0.48,
                  4.19,
                  t + 0.78,
                  0.94,
                  1.48,
                  0.15,
                  light,
                  10 + Math.floor(rand() * 12),
                );
                facade(0.48, 4.96, t + 0.78, 0.98, 0.11, 0.18, soot);
              }
            }
          }
          if (poor) {
            const t = a + 2.47 + rand() * (len - 4.94);
            // Tin boiler, flue and factory pipe bands.
            facade(0.27, 4.99, t, 0.65, 1.74, 1.41, stain, 3);
            for (const y of [4.27, 5.07, 5.73])
              facade(0.34, y, t, 0.65, 0.071, 1.46, zinc);
            facade(0.55, 5.96, t + 0.32, 0.21, 1.92, 0.22, soot, 3);
            facade(0.25, 6.83, t + 0.32, 0.92, 0.21, 0.23, soot, 3);
          }
          facade(0.27, 3.66, c, 0.21, 0.22, len, zinc, 3);
          for (const k of [-1, 1]) {
            facade(
              0.34,
              2.23,
              c + k * (len / 2 - 0.22),
              0.135,
              4.46,
              0.13,
              stain,
              3,
            );
            for (let m = 0; m < 4; m++)
              facade(
                0.34,
                0.44 + m * 1.3,
                c + k * (len / 2 - 0.22),
                0.17,
                0.09,
                0.18,
                zinc,
              );
          }
        }
        for (const edge of [a, b]) {
          const forward = edge === a ? -1 : 1;
          for (const x of [8, 21]) {
            piece(x, 0.29, edge + forward * 0.085, 7.65, 0.58, 0.17, soot, 3);
            const name = 10 + Math.floor(rand() * 12);
            const style = pick([lamp, blue, rose, amber]);
            for (let j = 0; j < 3; j++) {
              const bay = x - 1.22 + j * 1.22;
              piece(
                bay,
                4.22,
                edge + forward * 0.12,
                1.19,
                1.57,
                0.22,
                style,
                10 + ((name + j) % 12),
              );
            }
            piece(x, 5.04, edge + forward * 0.18, 3.74, 0.11, 0.39, soot);
            piece(x, 3.43, edge + forward * 0.18, 3.75, 0.076, 0.35, soot);

            piece(
              x,
              3.26,
              edge + forward * 0.68,
              7.77,
              0.13,
              1.56,
              pick(palette),
              3,
            );
            piece(x, 2.73, edge + forward * 0.34, 7.72, 0.13, 0.72, soot);
            for (let k = -2; k <= 2; k++) {
              const y = 1.78;
              piece(
                x + k * 1.42,
                y,
                edge + forward * 0.094,
                1.33,
                1.65,
                0.17,
                0x213138,
                7,
              );
              piece(
                x + k * 1.42,
                1.78,
                edge + forward * 0.2,
                0.09,
                1.65,
                0.09,
                zinc,
              );
              piece(
                x + k * 1.42,
                1.36,
                edge + forward * 0.2,
                1.36,
                0.054,
                0.09,
                soot,
              );
              piece(
                x + k * 1.42,
                2.56,
                edge + forward * 0.195,
                1.21,
                0.073,
                0.03,
                k % 2 ? zinc : lamp,
              );
            }
          }
        }
      }
      if (!detail) continue;
      for (const s of crossings) {
        for (let j = 0; j < 3; j++) {
          // Catenary approximation between service brackets above the crossing.
          const sag = 0.56 + rand() * 0.88;
          const h = (x) => 4.6 + 0.33 * j - sag * (1 - ((x - 17) / 14) ** 2);
          for (let x = 3; x < 31; x += 2) {
            const dy = h(x + 2) - h(x);
            piece(
              x + 1,
              h(x) + dy / 2,
              s + j * 0.21,
              Math.hypot(2, dy) + 0.018,
              0.035,
              0.036,
              soot,
              0,
              0,
              0,
              Math.atan2(dy, 2),
            );
          }
        }
        // Join the cable runs over the highway to a bracket on each fascia.
        for (let j = 0; j < 3; j++)
          piece(1.5, 4.6 + 0.33 * j, s + j * 0.21, 3.01, 0.035, 0.036, soot);
        if (poor && s !== 46) {
          for (let j = 0; j < 8; j++) {
            const x = 5 + j * 0.74,
              h = 0.18 + rand() * 0.54;
            piece(x, 4.4 - h * 0.5, s - 0.41, 0.61, h, 0.042, pick(palette), 4);
          }
          piece(8, 4.4, s - 0.41, 9, 0.06, 0.06, soot);
          piece(3.93, 4.43, s, 0.052, 0.054, 1.04, soot);
          piece(12.44, 4.43, s - 1.43, 0.055, 0.055, 2.06, soot);
          piece(12.44, 2.24, s - 2.17, 0.09, 4.5, 0.09, soot);
        }
        for (const x of [3.93, 31]) {
          // Wall-mounted brackets leave a clear pedestrian crossing.
          piece(x, 5.01, s + 0.2, 0.12, 1.32, 0.65, soot);
          const edge = s + (s === 46 ? 2.08 : -2.08);
          piece(x, 2.64, edge, 0.115, 5.28, 0.108, soot, 3);
          piece(
            x,
            5.23,
            (s + 0.2 + edge) / 2,
            0.14,
            0.11,
            Math.abs(s + 0.2 - edge),
            zinc,
            3,
          );
        }
        for (const x of [8, 20, 31]) {
          piece(
            x,
            1.72,
            s + (s === 46 ? 2.04 : -2.04),
            0.14,
            3.5,
            0.14,
            zinc,
            3,
          );
          piece(
            x,
            3.47,
            s + (s === 46 ? 2.04 : -2.04),
            1.25,
            0.08,
            0.19,
            x === 20 ? rose : blue,
          );
        }
      }
    }
  }
  target = shells;
  offsets.forEach((_, i) => draw(i, false));
  mesh(shells, 'Market decks and housing');
  function update(s) {
    mat.uniforms.ambient.value =
      ctx.state?.city?.slot === 'golden'
        ? 1.1
        : ctx.state?.city?.slot === 'night'
          ? 0.22
          : 0.43;
    offsets.forEach((offset, i) => {
      const d = Math.abs(s - offset - 47);
      if (d < 94 && !active.has(i)) {
        target = [];
        draw(i, true);
        active.set(i, mesh(target, 'Market fittings ' + i));
      } else if (d > 128 && active.has(i)) {
        const old = active.get(i);
        root.remove(old);
        old.dispose();
        active.delete(i);
      }
    });
  }
  update(0);
  return {
    update,
    dispose() {
      root.removeFromParent();
      root.children.forEach((m) => m.dispose());
      active.clear();
      geo.dispose();
      mat.uniforms.signs.value?.dispose();
      mat.dispose();
    },
  };
}
