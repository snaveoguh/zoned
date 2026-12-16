import * as T from 'three';

// Local metres. The two forks reunite at the old survey stones. Return
// three coincident lanes on the common stretch so callers can retain lane IDs.
export function paths(s) {
  const t = s <= 130 ? (s - 30) / 100 : (s - 140) / 100;
  if (t <= 0 || t >= 1) return [5, 5, 5];
  const f = Math.sin(Math.PI * t) ** 2;
  const drift = s <= 130 ? 1 : -1;
  return [
    5 - f * (39 + 4 * Math.sin(10 * t)),
    5 + f * drift * (5 + 7 * Math.sin(8 * t)),
    5 + f * (42 + 5 * Math.cos(11 * t)),
  ];
}

const { sin, cos, PI } = Math;
const rise = (v, a, b) => T.MathUtils.smoothstep(v, a, b);
function slope(x, z) {
  const margin = Math.max(Math.abs(x - 5) - 75, Math.abs(z + 113) - 149);
  const ridge =
    sin(x * 0.034 + z * 0.015) +
    0.58 * cos(z * 0.043 - x * 0.036) +
    0.18 * sin(x * 0.081 + z * 0.093);
  const folds =
    1.32 * cos(0.14 * x + 0.09 * z) + 0.73 * sin(0.21 * z - 0.23 * x);
  return (
    rise(margin, 0, 48) * (16 + ridge * 6 + folds) +
    rise(margin, 28, 135) * (39 + 14 * ridge + folds) +
    rise(margin, 105, 161) * 27
  );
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
  const m = new T.MeshStandardMaterial({ roughness: 0.94 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grass = { value: tex };
    sh.uniforms.loam = { value: ctx.mats.floorConc.map };
    sh.uniforms.rock = { value: ctx.mats.wallPaint.map };
    sh.vertexShader =
      `attribute vec3 fork,grade;
      varying vec3 trailP,centre,incline,terrainNormal;
    ` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      trailP=position;centre=fork;incline=grade;terrainNormal=normal;
    `,
      );
    sh.fragmentShader =
      `uniform sampler2D grass,loam,rock;
      varying vec3 trailP,centre,incline,terrainNormal;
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
      float lumps=texture2D(rock,q*.027).r;
      float pebbles=texture2D(loam,q*.38).r;
      float dirt=texture2D(rock,q*.136).g;
      float dust=1.-smoothstep(width-.44,width+.33,lane+.7*dirt+.35*lumps-.31);
      float rut=1.-smoothstep(.04,.21,abs(lane-.87+.031*sin(q.y*.62)));
      vec3 turf=texture2D(grass,q*.31).rgb;
      vec3 meadow=vec3(.058,.079,.024)+turf*vec3(1.16,1.06,.78);
      meadow*=.65+.87*lumps+.38*pebbles;
      meadow=mix(meadow,vec3(.16,.157,.14)*(.39+1.66*dirt),1.-smoothstep(.37,.86,terrainNormal.y));
      vec3 earth=vec3(.42,.237,.106)*(.41+pebbles*1.44+.56*dirt+.26*lumps);
      vec3 grains=fract(floor(q.xyx*64.)*.1031);
      grains+=dot(grains,grains.yzx+33.33);
      float grit=fract((grains.x+grains.y)*grains.z);
      earth*=.906+.188*grit-rut*.24;
      earth=mix(earth,meadow,.23*(1.-smoothstep(.18,.57,lane)));
      vec3 col=mix(meadow,earth,dust);
      float mist=smoothstep(9.,83.,trailP.y);
      diffuseColor.rgb=mix(col,vec3(.29,.394,.414),mist);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        outgoingLight=mix(outgoingLight,vec3(.58,.57,.515),.68*mist);
        #include <opaque_fragment>
      `,
        );
  };
  const land = new T.Mesh(g, m);
  land.receiveShadow = true;
  group.add(land);
  return tex;
}

// Folded sprays of needle clusters. Wind bends the tips only.
function spruce() {
  const pts = [],
    shade = [];
  for (let k = 0; k < 12; k++) {
    const a = k * 2.3999,
      y = 0.19 + 0.063 * k,
      r = (1 - y) * 0.35;
    for (let j = 0; j < 5; j++) {
      const t = a + (2 * PI * j) / 5;
      const at = (u, b, h) => [u * sin(b), h, u * cos(b)];
      const v = [
        at(0, t, y + 0.159),
        at(r * 0.8, t - 0.69, y),
        at(r, t, y - 0.058),
        at(r * 0.79, t + 0.68, y),
      ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pts.push(...v[i]);
        const value = i === 0 ? 0.53 : i === 1 ? 0.66 : i === 2 ? 1 : 0.8;
        shade.push(value, value, value);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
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
      x - 0.083,
      0,
      z - 0.06,
      x * 1.52,
      0.6 + 0.4 * sin(i * 1.8),
      z * 1.56,
      x + 0.083,
      0,
      z + 0.06,
    );
    shade.push(0.29, 0.29, 0.27, 1, 1, 0.81, 0.39, 0.39, 0.37);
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
  const timber = 0x523b29;
  function pine(x, z, H) {
    const y = slope(x, z) - 0.69;
    add('post', timber, x, y + H * 0.32, z, H * 0.041, H * 0.76, H * 0.041);
    add(
      'spruce',
      [0x25432d, 0x455c35, 0x274c41, 0x6e763c][Math.floor(random() * 4)],
      x,
      y,
      z,
      H,
      H,
      H,
      random() * 6,
    );
  }
  for (let i = 0; i < 1300; i++) {
    const x = 5 + 389 * (random() - 0.5),
      z = -113 + 489 * (random() - 0.5);
    const distance = Math.max(Math.abs(x - 5) - 75, Math.abs(z + 113) - 149);
    if (distance < 1 || distance > 71 || (z < -251 && Math.abs(x - 5) < 16))
      continue;
    if (distance < 47) pine(x, z, 6 + random() * 18);
    if (distance < 9) continue;
    const r = 4 + random() * 12;
    add(
      'crag',
      0x68685d,
      x,
      slope(x, z) - r * 0.17,
      z,
      r,
      r * 0.71,
      r * 1.4,
      random() * 6,
      0.14,
    );
  }
  for (let i = 0; i < 10800; i++) {
    const z = 34 - random() * 292,
      x = 5 + random() * 146 - 73;
    const road = Math.min(...paths(-z).map((v) => Math.abs(v - x)));
    if (road < 2.3) continue;
    const h = 0.18 + random() * 0.49;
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
    for (const s of [24, 126, 144, 238, 254]) {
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
  box(iron, 5, 4, -271, 8.4, 8.4, 0.5);
  for (let i = -9; i <= 9; i++)
    box(timber, 5 + i * 0.421, 4.16, -270.65, 0.36, 8.37, 0.37);
  for (const h of [1, 4.8, 6.97]) box(iron, 5, h, -270.39, 8, 0.29, 0.32);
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
  geo.bulb = geo.box;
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
    if (plants)
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.windTime = time;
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
      };
    const mesh = new T.InstancedMesh(geo[k], mat, list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, ink.set(c));
    });
    mesh.castShadow = k === 'box' || k === 'spruce';
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.traverse((m) => m.layers.set(ctx.layers.DYNAMIC));
  return {
    update(dt, t) {
      time.value = t;
    },
    dispose() {
      group.removeFromParent();
      tex.dispose();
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
