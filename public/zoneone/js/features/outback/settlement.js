// Limewashed salt sheds, pumping mills, drying cloth and marram along the trails.
import * as T from 'three';
import { paths } from './trail.js';

export function settlement(ctx, root) {
  let seed = 3301;
  const r = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const grass = document.createElement('canvas');
  grass.width = grass.height = 256;
  const g = grass.getContext('2d');
  for (let i = 0; i < 136; i++) {
    const x = r() * 224 + 16,
      y = 254 - r() * 205 * (1 - Math.abs(x - 128) / 226);
    const dx = (x - 128) * 0.21 + 21 * r(),
      t = 110 + r() * 141;
    g.strokeStyle = 'rgb(' + t + ',' + t + ',' + t + ')';
    g.lineWidth = 1 + 2 * r();
    g.beginPath();
    g.moveTo(98 + x * 0.24, 256);
    g.quadraticCurveTo(x, y + 10, x + dx, y);
    g.stroke();
    if (i % 9 === 0) {
      g.lineWidth = 3;
      g.lineTo(x + dx + 4, y - 24);
      g.stroke();
    }
  }
  const reeds = new T.CanvasTexture(grass);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      time: { value: 0 },
      reeds: { value: reeds },
      wall: { value: ctx.mats.wallPaint.map },
      rust: { value: ctx.mats.rust.map },
    },
    vertexShader: `
 attribute float kind;varying vec2 st;varying vec3 n,loc,col;flat varying float k;uniform float time;
 void main(){
   k=kind;st=uv;col=instanceColor;vec3 v=position;
   vec3 p=(instanceMatrix*vec4(v,1.)).xyz;
   if(k==3.||k==4.){
     float factor=k==3.?1.-uv.y:uv.y;
     float wave=sin(time*2.+p.x*.93+p.z)*.11+sin(time*4.+p.z*1.7+p.x*6.)*.04;
     p.x+=factor*wave;p.z+=factor*(.084+wave);p.y+=factor*wave*.3;
   }
   n=normalize(mat3(instanceMatrix)*normal);
   loc=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec2 st;varying vec3 n,loc,col;flat varying float k;
 uniform sampler2D reeds,wall,rust;
 void main(){
  vec2 t=mix(vec2(loc.x+loc.z,loc.y),loc.xz,step(.6,abs(n.y)));
  vec3 c=col;
  float light=.51+.77*max(dot(normalize(n),vec3(-.68,.54,.49)),0.);
  float ao=.56+.44*smoothstep(0.,1.39,loc.y);
  if(k==4.){
   vec4 tuft=texture2D(reeds,st);if(tuft.a<.42)discard;
   c*=tuft.r*(.3+1.35*st.y);light=1.;ao=1.;
  } else if(k==3.){
   vec2 v=abs(fract(st*vec2(5.,9.))-.5);
   float motif=1.-smoothstep(.014,.075,abs(v.x+v.y-.41));
   c=mix(c,vec3(.89,.61,.25),.64*motif+.29*step(.45,abs(st.y-.5)));
   c*=.88+.16*sin(33.*st.x+st.y*2.);light=1.;
  } else if(k==2.){
    c*=.77+.47*texture2D(rust,t*vec2(.63,.116)).g+.11*sin(t.x*42.);
  } else if(k==1.){
    float lime=texture2D(wall,t*.37).r;
    c*=.49+.98*lime;
    vec2 joint=t*vec2(1.73,3.42);joint.x+=.45*mod(floor(joint.y),2.);
    float seam=smoothstep(.45,.5,max(abs(fract(joint.x)-.5),abs(fract(joint.y)-.5)));
    c*=1.-seam*smoothstep(.18,.54,.61-lime)*.36;
    c*=.66+.34*smoothstep(.33,1.46,loc.y+lime);
  }
  float f=1.-exp(-.004*max(0.,1./gl_FragCoord.w-15.));
  gl_FragColor=vec4(mix(c*ao*light,vec3(.52,.415,.308),f),1.);
 }`,
  });
  const group = new T.Group();
  root.add(group);
  group.name = 'Salt works';
  const geo = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.46, 1, 12),
    new T.PlaneGeometry(1, 1, 6, 3),
    new T.PlaneGeometry(),
    new T.IcosahedronGeometry(0.5),
  ];
  const batches = geo.map(() => []),
    mills = [],
    huts = [],
    o = new T.Object3D();
  function add(
    shape,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    k = 0,
    yaw = 0,
    tilt = 0,
    pitch = 0,
  ) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(pitch, yaw, tilt, 'YXZ');
    o.updateMatrix();
    batches[shape].push({ matrix: o.matrix.clone(), color: new T.Color(c), k });
  }
  const timber = 0x663c2d,
    coal = 0x261d21,
    amber = 0xffb056,
    shutters = [0x1d6163, 0x1f373e, 0x476d7c, 0xa94425],
    fabric = [0x973d26, 0xd49125, 0x254559, 0xffdda2];
  function house(x, z, w, d) {
    const h = 2.67 + r() * 0.85,
      wall = pick([0xe8ba82, 0xc0774b, 0xae563a, 0xdfd3ab]),
      paint = pick(shutters);
    huts.push({ x, z, w, d });
    const a = (c, y, u, v, b, f, e, k = 0) =>
      add(0, c, x + u, y, z + v, b, f, e, k);
    a(wall, h / 2, 0, 0, w, h, d, 1);
    a(timber, h, 0, 0, w + 0.35, 0.19, d + 0.37);
    const shed = r() > 0.6;
    if (shed) {
      for (const s of [-1, 1])
        add(
          0,
          paint,
          x,
          h + d * 0.071,
          z + s * d * 0.264,
          w + 0.66,
          0.13,
          d * 0.597,
          2,
          0,
          0,
          s * 0.265,
        );
    } else {
      for (const s of [-1, 1]) {
        a(wall, h + 0.23, s * w * 0.49, 0, 0.21, 0.43, d, 1);
        a(wall, h + 0.23, 0, s * d * 0.49, w, 0.43, 0.21, 1);
      }
      if (r() > 0.32) {
        add(1, paint, x + 0.86, h + 0.75, z, 1.52, 1.46, 1.52, 2);
        for (const up of [0.24, 0.63, 1.32])
          add(1, coal, x + 0.86, h + up, z, 1.56, 0.07, 1.56);
      }
    }
    for (let i = -3; i <= 3; i++)
      a(timber, h - 0.18, (w * i) / 7, 0, 0.123, 0.12, d + 0.69);
    const side = d * 0.5;
    for (const s of [-1, 1]) {
      a(coal, 1.12, 0, s * (side + 0.026), 1.31, 2.24, 0.066);
      for (let j = -3; j <= 3; j++)
        a(paint, 1.04, j * 0.15, s * (side + 0.075), 0.143, 2.05, 0.063, 2);
      for (const y of [0.25, 1.78])
        a(timber, y, 0, s * (side + 0.134), 1.09, 0.114, 0.077);
      for (const q of [-1, 1]) {
        const off = q * w * 0.327;
        a(coal, 1.65, off, s * (side + 0.029), 0.912, 1.04, 0.085);
        a(paint, 1.104, off, s * (side + 0.124), 1.05, 0.109, 0.25);
        for (let v = -2; v <= 2; v++)
          a(
            timber,
            1.65,
            off + 0.166 * v,
            s * (side + 0.086),
            0.041,
            1.04,
            0.05,
          );
        a(coal, 1.6, w * 0.5 * s, q * d * 0.246, 0.053, 0.98, 0.954);
        for (const l of [-1, 1])
          a(
            paint,
            1.6,
            (w * 0.5 + 0.042) * s,
            q * d * 0.246 + l * 0.343,
            0.113,
            1.13,
            0.358,
            2,
          );
      }
    }
    for (const s of [-1, 1])
      a(timber, 1.17, s * 1.51, side + 1.52, 0.115, 2.34, 0.115);
    add(
      0,
      pick(fabric),
      x,
      2.41,
      z + side + 0.86,
      3.34,
      0.067,
      2,
      2,
      0,
      0,
      0.155,
    );
    a(timber, 2.245, 0, side + 1.74, 3.65, 0.124, 0.125);
    // Fringed screens shade the entry. The corner posts take a wind pennant.
    add(2, paint, x, 2.19, z + side + 1.79, 3.46, 0.207, 1, 3);
    if (x < 0 || z < -30) {
      const post = x + w * 0.46;
      add(0, timber, post, h + 0.53, z + side, 0.056, 2.7, 0.056);
      add(2, paint, post - 0.599, h + 1.47, z + side, 1.24, 0.62, 1, 3);
    }
    for (let j = 0; j < 14; j++) {
      const dx = j * 0.21 - 1.37;
      a(
        j % 2 === 0 ? amber : paint,
        2.046,
        dx,
        side + 1.78,
        0.047,
        0.18,
        0.042,
      );
    }
    a(amber, 2.05, 0.86, side + 0.174, 0.132, 0.235, 0.186);
    for (let j = 0; j < 3; j++) {
      const xx = x + w * 0.39 + r() * 0.65,
        zz = z + side + r(),
        sz = 0.38 + r() * 0.36;
      add(1, timber, xx, sz * 0.5, zz, 0.44, sz, 0.44, 2);
      for (const y of [0.14, 0.88])
        add(1, coal, xx, sz * y, zz, 0.462, 0.046, 0.462);
    }
    // A low drying line on the yard wall.
    const len = w * 0.77;
    for (const s of [-1, 1])
      a(timber, 1.19, s * len * 0.5, -side - 1.52, 0.064, 2.38, 0.064);
    a(coal, 2.27, 0, -side - 1.52, len, 0.025, 0.025);
    for (let j = 0; j < 5; j++) {
      const height = 0.67 + r() * 0.79;
      add(
        2,
        pick(fabric),
        x + (j - 2) * len * 0.184,
        2.26 - height * 0.5,
        z - side - 1.52,
        len * 0.159,
        height,
        1,
        3,
      );
    }
  }
  function clear(x, z, pad) {
    if (x > -6 - pad && x < 15 + pad && z > -10 - pad && z < 15 + pad)
      return false;
    for (const dz of [-pad, 0, pad])
      if (paths(-z - dz).some((a) => Math.abs(a - x) < 4 + pad)) return false;
    return huts.every(
      (h) =>
        Math.abs(x - h.x) > h.w * 0.5 + pad + 1.1 ||
        Math.abs(z - h.z) > h.d * 0.5 + pad + 3.8,
    );
  }
  function mill(x, z, H) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        add(
          0,
          timber,
          x + s * 0.75,
          H * 0.5,
          z + t * 0.75,
          0.18,
          H * 1.035,
          0.18,
          0,
          0,
          0.101 * s,
          -0.101 * t,
        );
      for (let j = 0; j < 4; j++) {
        const span = 2.5 - 0.52 * j;
        for (const t of [-1, 1])
          add(
            0,
            timber,
            x,
            (H * (j + 0.5)) / 4,
            z + s * span * 0.5,
            0.084,
            Math.hypot(span, H * 0.25),
            0.07,
            0,
            0,
            t * Math.atan2(span, H * 0.25),
          );
      }
    }
    add(0, timber, x, H, z, 1.76, 0.216, 1.86);
    add(1, 0x904128, x, H + 0.67, z, 0.97, 1.21, 0.97, 2);
    const start = batches[0].length;
    for (let i = 0; i < 12; i++) {
      const theta = (Math.PI * i) / 6;
      for (const [offset, w, len, c] of [
        [1.32, 0.058, 2.66, coal],
        [2.35, 0.73, 1.47, i % 3 === 1 ? 0xb34126 : 0xe0c18f],
      ]) {
        add(
          0,
          c,
          x - Math.sin(theta) * offset,
          H + 0.53 + Math.cos(theta) * offset,
          z + 1.22,
          w,
          len,
          0.09,
          2,
          0,
          theta,
        );
      }
    }
    add(
      1,
      amber,
      x,
      H + 0.53,
      z + 1.28,
      0.69,
      0.36,
      0.69,
      0,
      0,
      0,
      Math.PI / 2,
    );
    mills.push({ x, y: H + 0.53, z: z + 1.22, start, rate: 0.49 + r() * 0.43 });
  }
  for (const [x, z, h] of [
    [-6, -31, 12],
    [31, -19, 10],
    [-53, -80, 12],
    [26, -118, 11],
    [-57, -181, 14],
    [57, -190, 13],
  ]) {
    mill(x, z, h);
    huts.push({ x, z, w: 2.68, d: 2.68 });
  }
  for (const [x, z] of [
    [-3, -17],
    [14, -18],
    [-13, -42],
    [17, -33],
    [-19, 5],
    [26, 9],
  ])
    house(x, z, 6, 5);
  for (let i = 0; i < 125; i++) {
    const x = r() * 128 - 59,
      z = r() * 242 - 220;
    if (clear(x, z, 5) && Math.abs(z + 130) > 12)
      house(x, z, 5.38 + r() * 2.7, 4.27 + r() * 2);
    if (huts.length > 44) break;
  }
  for (let i = 0; i < 915; i++) {
    const x = r() * 139 - 65,
      z = r() * 248 - 225;
    if (!clear(x, z, 0.24)) continue;
    if (i % 4 === 0) {
      const sz = r() ** 3 * 2 + 0.23;
      for (let j = 0; j < 4; j++) {
        const a = sz * (r() + 0.37);
        add(
          4,
          pick([0x974429, 0xd6825a, 0xba5432]),
          x + r() * sz,
          0.127 * a,
          z + r() * sz,
          a * 1.47,
          a,
          a * 1.33,
          1,
          r() * 6,
          r() * 0.84,
        );
      }
    }
    for (let j = 0; j < 6; j++) {
      const h = 0.29 + r() * 0.67;
      add(
        3,
        pick([0xcc9446, 0xe2b263, 0xb58d4a, 0x9b7432]),
        x + r() * 2 - 1,
        h * 0.49,
        z + r() * 2 - 1,
        h * 1.88,
        h,
        1,
        4,
        r() * Math.PI,
      );
    }
  }
  const meshes = batches.map((a, i) => {
    const m = new T.InstancedMesh(geo[i], mat, a.length);
    const kinds = new Float32Array(a.length);
    a.forEach(({ matrix, color, k }, j) => {
      m.setMatrixAt(j, matrix);
      m.setColorAt(j, color);
      kinds[j] = k;
    });
    geo[i].setAttribute('kind', new T.InstancedBufferAttribute(kinds, 1));
    m.layers.set(ctx.layers.EXTERIOR);
    group.add(m);
    return m;
  });
  // A soft contact footprint and a second elongated falloff below each eave.
  // Kept local so the shadow remains aligned after the root is repositioned.
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
      void main(){
       vec2 p=abs(2.*st-1.);
       float fall=1.-smoothstep(.63,1.,max(p.x,p.y));
       gl_FragColor=vec4(.038,.021,.027,.59*fall);
      }`,
    }),
    huts.length * 2,
  );
  huts.forEach(({ x, z, w, d }, i) => {
    const mill = w < 3;
    o.rotation.set(0, 0, 0);
    o.position.set(x, 0.018, z);
    o.scale.set(w + 2.43, 1, d + 2.34);
    o.updateMatrix();
    shade.setMatrixAt(i * 2, o.matrix);
    o.position.set(x + (mill ? 3.8 : 1.6), 0.02, z - (mill ? 3.4 : 1.1));
    o.rotation.y = 0.68;
    o.scale.set(mill ? 12 : w + 5, 1, mill ? 1.7 : d + 1);
    o.updateMatrix();
    shade.setMatrixAt(i * 2 + 1, o.matrix);
  });
  shade.layers.set(ctx.layers.EXTERIOR);
  group.add(shade);
  const pivot = new T.Matrix4(),
    shift = new T.Matrix4(),
    m = new T.Matrix4();
  return {
    huts,
    update(dt, t) {
      mat.uniforms.time.value = t;
      const boxes = meshes[0];
      boxes.instanceMatrix.clearUpdateRanges();
      for (const { x, y, z, start, rate } of mills) {
        pivot
          .makeRotationZ(t * rate)
          .setPosition(x, y, z)
          .multiply(shift.makeTranslation(-x, -y, -z));
        for (let i = start; i < start + 24; i++)
          boxes.setMatrixAt(i, m.multiplyMatrices(pivot, batches[0][i].matrix));
        boxes.instanceMatrix.addUpdateRange(start * 16, 24 * 16);
      }
      boxes.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      group.removeFromParent();
      for (const a of [
        ...geo,
        ...meshes,
        mat,
        reeds,
        shade,
        shade.material,
        shade.geometry,
      ])
        a.dispose();
    },
  };
}
