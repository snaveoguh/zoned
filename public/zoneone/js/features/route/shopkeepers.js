// Close-range shop workers. Keep the worker's original face and hands and
// fit a wrapped head cloth, shawl and work apron to the commuter skeleton.
import * as T from 'three';
import { tailor, faceSurface } from '../lens-lobby/commuters.js';
import { characters } from '../catalog/people.js';

// Spice trader, tide reader, radio repairer, roof gardener and tailor.
const staff = [24, 43, 265, 8, 147];
function dress(profile, i) {
  const cloth = new T.Color(profile.cloth);
  const accent = new T.Color(profile.trim);
  const lining = accent.clone().lerp(cloth, 0.29);
  const shade = cloth.clone().multiplyScalar(0.42);
  const skin = T.MathUtils.clamp(
    new T.Color(profile.skin).r / 0.31,
    0.44,
    2.18,
  );
  const brass = 0xddaa56;
  return {
    palette: [cloth, lining, shade, skin, profile.hair],
    finish({ attach, oval, box, cut }) {
      // Profiled strips follow the skull in overlapping courses. Every bind
      // vertex carries the colour of the folded seam, trim or fabric.
      function band(joint, y, rx, rz, depth, tilt, twist, tint, edge) {
        const g = new T.TorusGeometry(1, 0.08, 12, 52);
        const p = g.attributes.position;
        const colors = [];
        for (let k = 0; k < p.count; k++) {
          const a = ((k % 53) * Math.PI) / 26,
            b = (Math.floor(k / 53) * Math.PI) / 6;
          const ripple =
            0.002 * Math.sin(10 * a + 3 * y) + 0.0013 * Math.sin(21 * a + b);
          const r = depth * Math.cos(b) + ripple;
          p.setXYZ(
            k,
            (rx + r) * Math.sin(a),
            y +
              depth * 0.82 * Math.sin(b) +
              tilt * Math.sin(a) +
              twist * Math.cos(a * 2 + 0.6),
            (rz + r) * Math.cos(a) + 0.006,
          );
          const hem = edge && Math.abs(Math.sin(b) - 0.5) < 0.15;
          colors.push(
            ...(hem ? accent : tint)
              .clone()
              .multiplyScalar(
                (0.7 + 0.27 * Math.cos(b) + 0.04 * Math.sin(a * 9)) / skin,
              )
              .toArray(),
          );
        }
        if (joint.endsWith('Elbow'))
          g.translate(joint === 'RElbow' ? 0.207 : -0.207, 0, 0);
        g.computeVertexNormals();
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
        attach(joint, g);
      }
      const side = i % 2 ? -1 : 1;
      const low = profile.headwear === 'hijab' || profile.headwear === 'scarf';
      oval('Skull', 0, 1.759, -0.004, 0.118, 0.095, 0.137, shade);
      for (let k = 0; k < (low ? 4 : 6); k++) {
        const width = 1 - Math.pow(k / 7, 2) * 0.34;
        band(
          'Skull',
          1.728 + 0.023 * k,
          0.112 * width,
          0.132 * width,
          0.025,
          Math.sin(1.22 * k + 0.4) * 0.026 * side,
          -0.007,
          k === 2 ? lining : cloth,
          k === 0 || k === 3,
        );
      }
      oval('Skull', 0, low ? 1.813 : 1.837, 0, 0.088, 0.037, 0.102, cloth);
      oval('Skull', side * 0.105, 1.757, 0.075, 0.026, 0.025, 0.022, brass);
      oval('Skull', side * 0.112, 1.759, 0.088, 0.014, 0.014, 0.014, 0x175555);
      for (let k = 0; k < 5; k++) {
        band(
          'Spine',
          1.411 + 0.031 * k,
          0.183 - 0.017 * k,
          0.138 - 0.009 * k,
          0.031,
          side * (0.024 - 0.009 * k),
          -0.041 + 0.006 * k,
          k === 1 ? lining : cloth,
          k === 2 || k === 4,
        );
      }
      if (low) oval('Skull', 0, 1.647, -0.079, 0.12, 0.168, 0.092, cloth);
      // Broad work bib wraps the torso, with biased pocket and brass eyelets.
      const bib = shade.clone().lerp(new T.Color(profile.trousers), 0.44);
      cut(
        'Spine',
        0,
        [
          [0.808, 0.191, 0.148],
          [0.826, 0.204, 0.15],
          [1.025, 0.18, 0.134],
          [1.219, 0.179, 0.159],
          [1.337, 0.192, 0.155],
          [1.355, 0.185, 0.152],
        ],
        bib,
      );
      for (const d of [-1, 1]) {
        box(
          'Spine',
          d * 0.093,
          1.37,
          0.135,
          0.027,
          0.128,
          0.017,
          lining,
          -d * 0.27,
        );
        oval('Spine', d * 0.086, 1.338, 0.147, 0.008, 0.008, 0.006, brass);
        oval(
          d > 0 ? 'RWrist' : 'LWrist',
          d * 0.207,
          0.858,
          0,
          0.043,
          0.067,
          0.044,
          lining,
        );
        band(
          d > 0 ? 'RElbow' : 'LElbow',
          0.944,
          0.052,
          0.047,
          0.007,
          0,
          0,
          lining,
          true,
        );
      }
      box('Spine', 0.062, 1.237, 0.151, 0.115, 0.092, 0.012, cloth, -0.05);
      box('Spine', 0.061, 1.279, 0.16, 0.119, 0.009, 0.006, accent, -0.05);
      for (let j = 0; j < 5; j++)
        box(
          'Spine',
          0.026 + j * 0.014,
          1.243,
          0.161,
          0.006,
          0.02 + j * 0.006,
          0.004,
          brass,
          0.19,
        );
    },
  };
}

function woven(ctx) {
  const m = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.83,
      envMapIntensity: 0.025,
    }),
    { boxProj: false },
  );
  const patch = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'counter-weave-1';
  m.onBeforeCompile = function (sh, r) {
    patch.call(this, sh, r);
    sh.vertexShader =
      'varying vec3 bolt;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbolt=position;',
      );
    sh.fragmentShader =
      'varying vec3 bolt;\n' +
      sh.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 threads=vec2(bolt.x+.48*bolt.z,bolt.y-.33*bolt.x);
      vec2 pitch=fwidth(threads);
      float linen=(sin(threads.x*957.)+sin(threads.y*1310.))*.055;
      float fold=sin(121.*bolt.y+sin(29.*bolt.x)+bolt.z*46.)*.047;
      float fabric=1.-step(1.542,bolt.y)*step(bolt.y,1.718);
      diffuseColor.rgb*=1.+fabric*(fold+linen*(1.-smoothstep(.001,.005,max(pitch.x,pitch.y))));
    `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
      float edge=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.);
      irradiance+=vec3(.85,.76,.65)+vec3(2.2,1.78,1.45)*max(0.,dot(geometryNormal,normalize(vec3(.48,.81,.46))));
      #include <lights_fragment_end>
      reflectedLight.indirectSpecular+=vec3(.062,.17,.19)*pow(edge,3.);
    `,
        );
  };
  return m;
}

export function counters(ctx) {
  const stations = [];
  let source,
    keep,
    loading = false,
    disposed = false,
    material;
  const local = new T.Vector3();
  function release(scene) {
    scene.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose();
        m.skeleton?.dispose();
      }
    });
  }
  async function load() {
    loading = true;
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (disposed) return release(scene);
    keep = faceSurface(scene.getObjectByName('Face').geometry);
    source = scene;
    material = woven(ctx);
  }
  function register(group, index, s) {
    stations.push({ group, index, s, gesture: 0 });
  }
  function update(s, jobs) {
    for (const shop of stations) {
      const { group, index: i } = shop;
      const near = Math.abs(s - shop.s) < 38;
      if (shop.person) shop.stock.visible = shop.person.actor.visible = near;
      if (!near) continue;
      if (!loading)
        load().catch((e) => console.error('Shop worker unavailable', e));
      if (!source) continue;
      if (!shop.person) {
        const profile = characters[staff[i]];
        shop.person = tailor(source, keep, i + 4, material, dress(profile, i));
        const actor = shop.person.actor;
        actor.name = 'Shopkeeper · ' + profile.name;
        actor.userData.characterId = profile.id;
        actor.scale.set(profile.width, profile.height, 0.99);
        actor.layers.set(ctx.layers.EXTERIOR);
        actor.position.set(0, 0, 5.26);
        actor.rotation.y = Math.PI;
        group.add(actor);
        shop.stock = wares(i, ctx);
        group.add(shop.stock);
        shop.job = jobs[i];
      }
      const { parts: b } = shop.person;
      const t = ctx.time || 0,
        breath = Math.sin(t * 1.91 + 0.76 * i);
      group.worldToLocal(local.copy(ctx.player.pos));
      const looking = local.z > -0.6 && Math.abs(local.x) < 2.2;
      const glance = looking
        ? T.MathUtils.clamp(Math.atan2(-local.x, 5.26 - local.z), -0.58, 0.58)
        : Math.sin(t * 0.71) * 0.27;
      if (shop.job !== jobs[i]) {
        shop.gesture = t + 2.35;
        shop.job = jobs[i];
      }
      const talk = Math.sin(
        Math.PI * T.MathUtils.clamp((shop.gesture - t) / 2.35, 0, 1),
      );
      b.Pelvis.position.x = 0.012 * Math.sin(0.94 * t);
      b.Spine.rotation.set(0.06 + 0.01 * breath, glance * 0.24, 0.014 * breath);
      b.Skull.rotation.set(
        (looking ? -0.05 : 0.22) +
          0.04 * breath +
          0.076 * talk * Math.sin(t * 7),
        glance * 0.73,
        0.025 * Math.cos(0.87 * t),
      );
      for (const d of [-1, 1]) {
        const k = d === 1 ? 'R' : 'L';
        const reach = d === 1 ? talk : 0;
        b[k + 'Shoulder'].rotation.set(
          -0.48 - 0.2 * reach + 0.09 * Math.sin(t + d),
          0.17 * d,
          0.13 * d,
        );
        b[k + 'Elbow'].rotation.x =
          -0.89 - 0.8 * reach + 0.13 * Math.sin(t * 1.68 + d);
        b[k + 'Wrist'].rotation.z = 0.26 * d + 0.27 * reach * Math.sin(7 * t);
      }
    }
  }
  function dispose() {
    disposed = true;
    if (source) release(source);
    for (const { person, stock } of stations)
      if (person) {
        person.actor.removeFromParent();
        stock.removeFromParent();
        stock.geometry.dispose();
        stock.material.dispose();
        person.actor.geometry.dispose();
        person.actor.skeleton.dispose();
      }
    material?.dispose();
  }
  return { register, update, dispose };
}

// Coordinates are local to the recessed counter. Linear colour triples avoid
// consuming the district generator's random stream.
export function counterStock(i, plate, bulb, neon) {
  const dark = [0.032, 0.024, 0.023],
    copper = [0.46, 0.18, 0.068],
    warm = [-2.7, 1.54, 0.56],
    rim = [0.49, 0.29, 0.12];
  // Small illuminated till with a perforated grille.
  plate(-0.61, 1.12, 1.47, 0.32, 0.21, 0.26, dark);
  plate(-0.61, 1.154, 1.333, 0.27, 0.093, 0.017, neon);
  for (let j = 0; j < 7; j++)
    plate(-0.712 + 0.034 * j, 1.063, 1.333, 0.013, 0.032, 0.012, copper);
  // Overhead pendant lamps and cable.
  for (const d of [-1, 1]) {
    const x = d * 1.14;
    plate(x, 2.96, 2.15, 0.014, 0.92, 0.014, dark);
    bulb(x, 2.54, 2.15, 0.18, 0.24, 0.18, copper);
    bulb(x, 2.447, 2.15, 0.286, 0.071, 0.286, rim);
    bulb(x, 2.395, 2.15, 0.147, 0.125, 0.147, warm);
  }

  if (!i)
    for (let j = 0; j < 8; j++)
      plate(
        0.61 + 0.014 * j,
        1.307 + 0.02 * Math.sin(j),
        1.5,
        0.009,
        0.325,
        0.009,
        rim,
        0.07 * j - 0.26,
        0.25 - j * 0.075,
      );
}

// One indexed batch per open counter. UVs follow the circumference of
// each vessel so the paint and plaited reed bands wrap around its profile.
function wares(index, ctx) {
  const xyz = [],
    uv = [],
    tint = [],
    ix = [],
    type = [];
  const pi = Math.PI;
  let seed = 88 + index;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function turn(x, y, z, w, h, rows, color, kind = 0, facets = 20) {
    const base = xyz.length / 3,
      n = rows.length,
      c = new T.Color(color);
    for (let j = 0; j <= facets; j++) {
      const a = (j * 2 * pi) / facets;
      for (let k = 0; k < n; k++) {
        const [r, v] = rows[k];
        const radius =
          w *
          r *
          (1 +
            0.022 * Math.sin(3 * a + v * 3) +
            (kind === 2 ? 0.051 * Math.cos(8 * a + v) : 0));
        xyz.push(x + radius * Math.sin(a), y + v * h, z + radius * Math.cos(a));
        uv.push(j / facets, v);
        type.push(kind);
        const shade = 0.56 + 0.44 * Math.min(1, v * 3);
        tint.push(c.r * shade, c.g * shade, c.b * shade);
        const q = base + j * n + k;
        if (j && k) ix.push(q - n - 1, q - 1, q, q - n - 1, q, q - n);
      }
    }
  }
  const bottle = [
    [0.64, 0],
    [0.82, 0.04],
    [1, 0.26],
    [0.99, 0.49],
    [0.9, 0.66],
    [0.44, 0.81],
    [0.4, 0.94],
    [0.54, 0.95],
    [0.54, 1],
    [0.35, 1],
    [0.31, 0.84],
    [0, 0.82],
  ];
  const sack = [
    [0.68, 0],
    [0.94, 0.04],
    [1, 0.28],
    [0.94, 0.67],
    [0.65, 0.79],
    [0.38, 0.84],
    [0.42, 0.9],
    [0.56, 0.97],
    [0, 1],
  ];
  const saucer = [
    [0.48, 0],
    [0.52, 0.12],
    [0.75, 0.34],
    [0.94, 0.74],
    [1, 1],
    [0.92, 1],
    [0.84, 0.72],
    [0.64, 0.36],
    [0, 0.2],
  ];
  const orb = [
    [0, 0],
    [0.58, 0.06],
    [0.93, 0.26],
    [1, 0.53],
    [0.88, 0.79],
    [0.58, 0.95],
    [0.21, 1],
    [0, 0.92],
  ];
  const glazes = [
    0x297483, 0x933b28, 0xdbab67, 0x284157, 0x7a5032, 0x69947e, 0x633641,
  ];
  for (let j = 0; j < 3; j++) {
    const y = 0.933 + 0.63 * j;
    for (let n = -6; n <= 6; n++) {
      if (!n && j === 1) continue;
      const x = n * 0.344 + 0.023 * Math.sin(j + n),
        z = 3.26 + 0.13 * rand(),
        h = 0.26 + 0.28 * rand();
      const glaze = glazes[Math.floor(rand() * glazes.length)];
      if ((n + 2 * j) % 4 === 0) {
        turn(x, y, z, 0.154, h, sack, 0xb28553, 2);
      } else if ((n + j) % 5 === 0) {
        for (let a = 0; a < 4; a++)
          turn(x, y + 0.05 * a, z, 0.146, 0.124, saucer, glaze, 1);
      } else {
        const width = 0.081 + rand() * 0.064;
        turn(x, y, z, width, h, bottle, glaze, 1);
        if (rand() < 0.65)
          turn(
            x,
            y + h - 0.01,
            z,
            width * 0.4,
            0.042,
            [
              [0.68, 0],
              [0.93, 0.88],
              [0.85, 1],
              [0, 1],
            ],
            0xa27444,
          );
      }
    }
  }
  // Inlaid bowls and the earthenware cutlery pot.
  if (!index) {
    for (let a = 0; a < 3; a++)
      turn(
        0.34,
        1.014 + 0.049 * a,
        1.4,
        0.122,
        0.117,
        saucer,
        a === 1 ? 0xac5935 : 0x247786,
        1,
        32,
      );
    turn(
      0.66,
      1.014,
      1.5,
      0.092,
      0.23,
      [
        [0.69, 0],
        [0.92, 0.1],
        [1, 0.91],
        [0.98, 1],
        [0.89, 1],
        [0.82, 0.2],
        [0, 0.16],
      ],
      0x9a4c2b,
      1,
    );
    for (const d of [-1, 1]) {
      const x = d * 1.14;
      turn(
        x,
        1.014,
        1.58,
        0.351,
        0.224,
        [
          [0.69, 0],
          [0.86, 0.12],
          [0.95, 0.52],
          [1, 0.86],
          [1.01, 0.94],
          [1, 1],
          [0.94, 1],
          [0.88, 0.47],
          [0, 0.39],
        ],
        0xbf8149,
        3,
        48,
      );
      for (let j = 0; j < 17; j++) {
        const a = j * 2.399,
          r = 0.069 * Math.sqrt(j);
        const fx = x + r * Math.sin(a),
          fz = 1.58 + r * Math.cos(a),
          fy = 1.242 - (0.106 * r) / 0.28;
        const hue =
          d < 0 ? (j % 2 ? 0x738932 : 0x5f982b) : j % 3 ? 0xca5222 : 0xe69927;
        turn(fx, fy, fz, 0.074, 0.157, orb, hue, 4, 14);
        turn(
          fx,
          fy + 0.147,
          fz,
          0.01,
          0.033,
          [
            [1, 0],
            [0.82, 1],
            [0, 1],
          ],
          0x492b17,
          0,
          6,
        );
      }
    }
  }
  // A woven counter runner lies directly on the slab and folds over its edge.
  const base = xyz.length / 3;
  for (let j = 0; j <= 40; j++) {
    for (const [z, y, t] of [
      [1.015, 0.792, 0],
      [1.015, 1.01, 0.21],
      [1.021, 1.017, 0.22],
      [2.034, 1.017, 1],
    ]) {
      xyz.push(-0.865 + (1.73 * j) / 40, y + 0.0014 * Math.cos(j * 1.72), z);
      uv.push(j / 40, t);
      type.push(5);
      tint.push(0.28, 0.046, 0.039);
    }
    if (j)
      for (let k = 0; k < 3; k++) {
        const q = base + j * 4 + k;
        ix.push(q - 4, q - 3, q, q - 3, q + 1, q);
      }
  }
  const geometry = new T.BufferGeometry();
  for (const [key, data, n] of [
    ['position', xyz, 3],
    ['st', uv, 2],
    ['dye', tint, 3],
    ['kind', type, 1],
  ])
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, n));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
    attribute vec2 st;attribute vec3 dye;attribute float kind;
    varying vec2 cloth;varying vec3 pigment,N,eye;varying float id;
    void main(){
      cloth=st;id=kind;pigment=dye;
      N=normal;
      eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 cloth;varying vec3 pigment,N,eye;varying float id;
    void main(){
      vec3 c=pigment,n=normalize(N),v=normalize(eye);
      vec2 p=cloth;
      float yarn=sin(412.*p.x)*cos(327.*p.y);
      vec3 ochre=vec3(.81,.44,.16);
      vec3 indigo=vec3(.018,.052,.075);
      if(id>.5&&id<1.5){
        float arc=.47+.07*sin(56.55*p.x);
        if(abs(p.y-arc)<.025||abs(abs(p.y-.47)-.145)<.015||p.y>.954)c=ochre;
        if(abs(p.y-.47)<.014||abs(p.y-.74)<.018)c=indigo;
      }else if(id>1.5&&id<3.5){
        c*=.83+.11*yarn+.1*sin(124.*p.y+sin(150.8*p.x));
        if(abs(p.y-.84)<.037||abs(p.y-.28)<.024)c*=.24;
      }else if(id>4.5){
        vec2 q=abs(fract(p*vec2(13.,8.))-.5);
        float rhombus=q.x+q.y;
        c=mix(c,indigo,step(.42,rhombus));
        if(abs(rhombus-.38)<.032||rhombus<.1)c=ochre;
        c*=.87+.095*yarn;
      }
      vec3 L=normalize(vec3(.46,.93,-.48));
      float diffuse=max(0.,dot(n,L));
      float gloss=pow(max(0.,dot(n,normalize(v+L))),24.);
      vec3 outc=c*(vec3(.27,.31,.36)+vec3(1.14,.82,.51)*diffuse);
      outc+=vec3(1.,.81,.56)*gloss*(id>.5&&id<1.5?.45:.055);
      gl_FragColor=vec4(outc,1.);
    }`,
  });
  const batch = new T.Mesh(geometry, mat);
  batch.position.z = 2.75;
  batch.layers.set(ctx.layers.EXTERIOR);
  return batch;
}
