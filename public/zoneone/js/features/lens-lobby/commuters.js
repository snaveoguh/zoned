import { cel } from '../../ink.js';
import { finishing } from './finishing.js';
import { streetLook } from './street-look.js';
// Lens office staff. Reuse the original worker's rig, hands and facial features,
// tailoring the clothing in the same bind space. One skinned draw per person.
import * as T from 'three';
import { cycle, solveLeg, armSwing } from '../player/gait.js';

// The worker's cap, cowl and visor are distinct connected surfaces in Face.
// Keep the face itself, eyeballs and irises, then rebuild jaw and scalp below.
export function faceSurface(geometry) {
  const pos = geometry.attributes.position,
    idx = geometry.index.array;
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  function find(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < idx.length; i += 3) {
    parent[find(idx[i])] = find(idx[i + 1]);
    parent[find(idx[i + 2])] = find(idx[i + 1]);
  }
  const components = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = find(i);
    if (!components.has(k)) components.set(k, { size: 0, eye: true });
    const part = components.get(k);
    part.size++;
    if (pos.getY(i) < 1.663 || pos.getY(i) > 1.71 || pos.getZ(i) < 0.09)
      part.eye = false;
  }
  const keep = new Set(
    [...components].filter(([, c]) => c.eye || c.size > 800).map(([k]) => k),
  );
  return (i) => keep.has(find(i));
}

// Wool, shirt, tie, skin multiplier, hair. The uniform badge is the only
// shared colour on every jacket.
const wardrobe = [
  [0x232b40, 0xf2e8de, 0x8b3036, 1.17, 0x281a13],
  [0x494440, 0xd7e5eb, 0x2f404f, 1.76, 0x605955],
  [0x21383b, 0xdcd4c7, 0x90442c, 0.61, 0x171a1a],
  [0x423248, 0xe7d7c4, 0x191c27, 1.43, 0x452515],
  [0x222025, 0xe8e9f1, 0x325777, 0.81, 0x161517],
  [0x32405a, 0xdde5ff, 0x493241, 1.92, 0x9b8468],
];
export function tailor(worker, keep, id, material, outfit, portrait) {
  const [coat, shirt, tie, skin, hair] =
    outfit?.palette ?? wardrobe[id % wardrobe.length];
  const leather = 0x251f21,
    gold = 0xb98a50;
  const pelvis = worker.getObjectByName('Pelvis').clone();
  const bones = worker
    .getObjectByName('Canvas')
    .skeleton.bones.map((b) => pelvis.getObjectByName(b.name));
  const joints = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  const vertices = [],
    tones = [],
    normals = [],
    indices = [],
    binding = [];
  const color = new T.Color();
  function attach(joint, geom, tint, filter = null) {
    const { position: p, normal: n, color: c } = geom.attributes,
      ix = geom.index.array;
    const start = vertices.length / 3,
      map = new Int32Array(p.count);
    let count = start;
    for (let i = 0; i < p.count; i++) {
      if (filter && !filter(i)) continue;
      map[i] = count++;
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (c)
        color
          .fromBufferAttribute(c, i)
          .multiplyScalar(outfit ? skin : [1.5, 1, 1.95, 1.28][id % 4]);
      else color.set(tint);
      vertices.push(x, y, z);
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      tones.push(color.r, color.g, color.b);
      binding.push(
        joint === 'Blink' || joint === 'Iris'
          ? joints.Skull
          : joints[joint || (x > 0 ? 'RWrist' : 'LWrist')],
        joint === 'Blink' ? 1 + (id % 4) : joint === 'Iris' ? 5 + (id % 4) : 0,
        0,
        0,
      );
    }
    for (let i = 0; i < ix.length; i += 3) {
      if (
        filter &&
        (!filter(ix[i]) || !filter(ix[i + 1]) || !filter(ix[i + 2]))
      )
        continue;
      indices.push(map[ix[i]], map[ix[i + 1]], map[ix[i + 2]]);
    }
  }
  if (outfit)
    attach('Skull', worker.getObjectByName('Face').geometry, null, keep);
  const hands = worker.getObjectByName('Hands').geometry;
  attach(null, hands, null, (i) => hands.attributes.position.getY(i) < 0.875);
  const box = (joint, x, y, z, w, h, d, c, a = 0) =>
    attach(joint, new T.BoxGeometry(w, h, d).rotateZ(a).translate(x, y, z), c);
  const oval = (joint, x, y, z, w, h, d, c, a = 0) =>
    attach(
      joint,
      new T.SphereGeometry(1, 16, 10)
        .scale(w, h, d)
        .rotateZ(a)
        .translate(x, y, z),
      c,
    );
  function cut(joint, x, rows, c) {
    const g = new T.LatheGeometry(
      rows.map(([y, w]) => new T.Vector2(w, y)),
      24,
    );
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [y, w, d, z = 0] = rows[i % rows.length];
      p.setXYZ(i, p.getX(i) + x, y, (p.getZ(i) * d) / w + z);
    }
    g.computeVertexNormals();
    attach(joint, g, c);
  }
  let faceOffset;
  if (!outfit) {
    // Fold faces share the final skinned buffers. Avoid allocating thousands
    // of disposable Three geometries when a group enters the scene.
    const ab = new T.Vector3(),
      ac = new T.Vector3(),
      origin = new T.Vector3();
    function triangle(joint, tint, a, b, c) {
      const index = vertices.length / 3;
      origin.fromArray(a);
      ab.fromArray(b)
        .sub(origin)
        .cross(ac.fromArray(c).sub(origin))
        .normalize();
      color.set(tint);
      vertices.push(...a, ...b, ...c);
      for (let n = 0; n < 3; n++) {
        normals.push(ab.x, ab.y, ab.z);
        tones.push(color.r, color.g, color.b);
        binding.push(joints[joint], 0, 0, 0);
      }
      indices.push(index, index + 1, index + 2);
    }
    const tools = { attach, oval, box, cut, triangle };
    if (portrait) {
      faceOffset = vertices.length / 3;
      attach('Skull', portrait, 0x995137);
    }
    streetLook(id % 4, tools, !!portrait);
    finishing(id % 4, tools);
  } else {
    const face = new T.Color(0x975f44).multiplyScalar(skin);
    const beard = id % 3 === 0 ? new T.Color(hair).lerp(face, 0.21) : face;
    cut(
      'Skull',
      0,
      [
        [1.45, 0.061, 0.058],
        [1.558, 0.056, 0.062, 0.005],
        [1.631, 0.061, 0.061],
      ],
      face,
    );
    cut(
      'Skull',
      0,
      [
        [1.562, 0.01, 0.012, 0.08],
        [1.568, 0.038, 0.051, 0.055],
        [1.583, 0.064, 0.088, 0.024],
        [1.608, 0.07, 0.1, 0.013],
        [1.633, 0.074, 0.097, 0.009],
        [1.643, 0.057, 0.07, 0.012],
      ],
      beard,
    );
    oval('Skull', 0, 1.607, 0.112, 0.026, 0.005, 0.004, 0x693630);
    oval('Skull', 0, 1.609, 0.115, 0.024, 0.0015, 0.001, 0x31191a);
    oval('Skull', 0, 1.724, 0.001, 0.093, 0.096, 0.114, hair);
    oval('Skull', 0, 1.664, -0.035, 0.083, 0.094, 0.075, hair);
    const part = id % 2 ? 1 : -1;
    for (let j = 0; j < 7; j++)
      oval(
        'Skull',
        part * (j - 3) * 0.018,
        1.783 - 0.003 * (j - 3) ** 2,
        0.038,
        0.035,
        0.036 + 0.004 * (id % 4),
        0.081,
        hair,
        0.31 * part,
      );
    if (id % 4 === 3) oval('Skull', 0, 1.72, -0.101, 0.069, 0.058, 0.057, hair);
    if (id % 3 === 1) {
      for (const side of [-1, 1]) {
        attach(
          'Skull',
          new T.TorusGeometry(0.028, 0.0023, 5, 24)
            .scale(1, 0.78, 1)
            .translate(0.035 * side, 1.686, 0.141),
          gold,
        );
        box('Skull', 0.069 * side, 1.691, 0.083, 0.003, 0.004, 0.12, leather);
      }
      box('Skull', 0, 1.69, 0.142, 0.016, 0.003, 0.004, gold);
    }
    cut(
      'Spine',
      0,
      [
        [0.851, 0.162, 0.112],
        [0.872, 0.182, 0.128],
        [1.002, 0.166, 0.112],
        [1.118, 0.153, 0.106],
        [1.31, 0.187, 0.126],
        [1.42, 0.209, 0.109],
        [1.465, 0.207, 0.096],
        [1.492, 0.116, 0.082],
        [1.505, 0.072, 0.073],
      ],
      coat,
    );
    cut(
      'Spine',
      0,
      [
        [1.473, 0.074, 0.079],
        [1.522, 0.069, 0.073],
      ],
      shirt,
    );
    // Pressed shirt front, folded lapels and a narrow silk tie.
    function panel(c, offset, width, centre = () => 0) {
      const points = [],
        faces = [];
      for (let j = 0; j <= 10; j++) {
        const u = j / 10;
        const y = 1.18 + 0.318 * u,
          z = 0.119 + 0.019 * Math.sin(Math.PI * u) - 0.033 * u ** 3 + offset;
        for (const d of [-1, 1]) {
          const x = centre(u) + d * width(u);
          points.push(x, y, z - x * x * 1.1);
        }
        const i = j * 2;
        if (i) faces.push(i - 2, i - 1, i, i - 1, i + 1, i);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      attach('Spine', g, c);
    }
    panel(shirt, 0.001, (u) => 0.012 + 0.052 * u);
    panel(tie, 0.005, (u) => 0.015 - 0.007 * u);
    for (const d of [-1, 1])
      panel(
        new T.Color(coat).multiplyScalar(1.32),
        0.006,
        (u) => 0.006 + 0.02 * Math.sin(u * Math.PI),
        (u) => d * (0.016 + 0.054 * u),
      );
    box('Spine', 0, 1.464, 0.116, 0.025, 0.027, 0.016, tie, 0.78);
    for (const h of [1.002, 1.093, 1.184])
      oval('Spine', 0.005, h, 0.119, 0.007, 0.007, 0.005, gold);
    box('Spine', 0.108, 1.349, 0.109, 0.066, 0.009, 0.015, shirt, 0.085);
    box('Spine', 0.106, 1.323, 0.112, 0.047, 0.021, 0.005, gold);
    box('Spine', 0.11, 1.323, 0.116, 0.032, 0.008, 0.003, leather);
    for (const side of [-1, 1]) {
      const k = side === 1 ? 'R' : 'L',
        x = 0.1 * side,
        a = 0.207 * side;
      cut(
        k + 'Hip',
        x,
        [
          [0.462, 0.075, 0.079],
          [0.51, 0.079, 0.084],
          [0.54, 0.074, 0.082],
          [0.65, 0.085, 0.092],
          [0.837, 0.097, 0.114],
          [0.937, 0.097, 0.111],
        ],
        coat,
      );
      cut(
        k + 'Knee',
        x,
        [
          [0.071, 0.068, 0.072],
          [0.11, 0.071, 0.071],
          [0.124, 0.069, 0.069],
          [0.135, 0.072, 0.071],
          [0.28, 0.073, 0.074],
          [0.47, 0.075, 0.08],
          [0.526, 0.073, 0.08],
        ],
        coat,
      );
      oval(k + 'Ankle', x, 0.052, 0.048, 0.066, 0.052, 0.143, leather);
      oval(k + 'Ankle', x, 0.023, 0.05, 0.069, 0.021, 0.147, 0x1a1817);
      cut(
        k + 'Shoulder',
        a,
        [
          [1.11, 0.056, 0.062],
          [1.16, 0.061, 0.061],
          [1.24, 0.062, 0.067],
          [1.389, 0.073, 0.078],
          [1.431, 0.067, 0.069],
          [1.46, 0.052, 0.053],
          [1.469, 0.012, 0.019],
        ],
        coat,
      );
      cut(
        k + 'Elbow',
        a,
        [
          [0.872, 0.048, 0.044],
          [0.926, 0.051, 0.046],
          [1.04, 0.058, 0.059],
          [1.142, 0.058, 0.059],
          [1.169, 0.053, 0.057],
        ],
        coat,
      );
      cut(
        k + 'Elbow',
        a,
        [
          [0.854, 0.041, 0.039],
          [0.882, 0.044, 0.042],
        ],
        shirt,
      );
      box(
        'Spine',
        0.129 * side,
        1.02,
        0.072,
        0.074,
        0.011,
        0.016,
        leather,
        0.06 * side,
      );
    }
    outfit.finish({ attach, oval, box, cut });
  }
  const geo = new T.BufferGeometry();
  const weights = new Float32Array(binding.length);
  for (let i = 0; i < weights.length; i += 4) weights[i] = 1;
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(binding, 4));
  geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
  if (portrait) {
    // Indexed bind-space UVs keep the ink flush to the sculpt as it turns.
    const uv = new T.BufferAttribute(new Float32Array(tones.length), 3);
    const src = portrait.attributes.uv;
    for (let i = 0; i < src.count; i++)
      uv.setXYZ(faceOffset + i, src.getX(i), src.getY(i), 1);
    geo.setAttribute('portraitUV', uv);
  }
  geo.setIndex(indices);
  const actor = new T.SkinnedMesh(geo, material);
  actor.name = 'Lens staff ' + id;
  actor.add(pelvis);
  actor.updateMatrixWorld();
  actor.bind(new T.Skeleton(bones));
  if (!outfit) {
    pelvis.getObjectByName('RShoulder').rotation.z = 0.17;
    pelvis.getObjectByName('LShoulder').rotation.z = -0.17;
  }
  actor.castShadow = actor.receiveShadow = true;
  actor.boundingSphere = new T.Sphere(new T.Vector3(0, 0.91, 0), 1.24);
  actor.scale.set(0.91 + 0.05 * (id % 3), 0.92 + 0.028 * (id % 5), 0.96);
  return { actor, parts: Object.fromEntries(bones.map((b) => [b.name, b])) };
}

// A pair of narrow oval paths in the unobstructed aisle. Distance advances
// the same planted-foot curve as the worker. At the ends, ease into a turn.
function animate({ actor, parts: b }, i, t) {
  const sign = i % 2 ? 1 : -1;
  const time = t + i * 2.37;
  const phaseShift = i > 1 ? Math.PI : 0;
  let move = 0,
    phase = 0;
  if (i < 4) {
    const rate = sign < 0 ? 0.151 : 0.132;
    const beat = t * rate + phaseShift + 0.61 * sign;
    const a = Math.sin(beat),
      c = Math.cos(beat);
    actor.position.set(sign * 1.54 + 0.564 * c, 0, -3.29 + 9.7 * a);
    actor.rotation.y = Math.atan2(-0.564 * a, 9.7 * c);
    const speed = rate * Math.hypot(0.564 * a, 9.7 * c);
    move = Math.min(1, speed / 1.23);
    phase = actor.userData.stride || 0;
    actor.userData.pace = speed;
  } else {
    const z = [4, -2, -8][Math.floor((i - 4) / 2)];
    actor.position.set(sign * (4.62 + 0.28 * Math.sin(i)), 0, z - 1.31);
    actor.rotation.y = -sign * 0.27;
  }
  const breath = Math.sin(1.65 * time);
  const height = 0.917 - 0.038 * move * (1 - Math.cos(phase * 2)) * 0.5;
  b.Pelvis.position.set(0.014 * move * Math.cos(phase), height, 0);
  b.Spine.rotation.set(
    0.049 + 0.047 * move + 0.013 * breath,
    0.095 * move * Math.sin(phase) + 0.048 * Math.cos(time),
    0.017 * breath,
  );
  b.Skull.rotation.set(
    (i < 4 ? -0.029 : 0.175) + 0.062 * Math.cos(time * 0.84),
    0.28 * Math.sin(time * 0.64),
    0.015 * breath,
  );
  for (const side of [-1, 1]) {
    const k = side > 0 ? 'R' : 'L';
    const [reach, lift] = cycle(phase + (side === 1 ? 0 : Math.PI), 0);
    const { hip, knee, roll } = solveLeg(
      height - 0.074 - lift * 0.089 * move,
      side * 0.01,
      0.307 * reach * move,
    );
    b[k + 'Hip'].rotation.set(hip, 0, roll);
    b[k + 'Knee'].rotation.x = knee;
    b[k + 'Ankle'].rotation.x = -hip - knee;
    const carry = i < 4 && side > 0;
    const swing = armSwing(phase, side, move, 0, 1);
    b[k + 'Shoulder'].rotation.set(
      i < 4
        ? swing.shoulder * (carry ? 0.27 : 0.71)
        : -0.26 + 0.13 * Math.sin(time + side),
      0,
      side * (carry ? 0.184 : 0.158),
    );
    b[k + 'Elbow'].rotation.x =
      i < 4
        ? carry
          ? -0.106
          : -0.25 + swing.elbow
        : -0.923 - 0.26 * Math.sin(time * 0.7 + side);
    b[k + 'Wrist'].rotation.set(
      carry ? 0.1 : 0.037 * breath,
      0,
      carry ? -0.184 : 0,
    );
  }
}

export function commuters(ctx, root) {
  const group = new T.Group();
  group.name = 'Transfer office';
  root.add(group);
  const staff = [];
  let source,
    keep,
    loading = false,
    disposed = false,
    time = 0;
  const material = streetMaterial(ctx);
  const mask = new T.DataTexture(
    Uint8Array.from({ length: 32 * 32 * 4 }, (_, i) => {
      if (i % 4 !== 3) return 0;
      const pixel = i >> 2;
      return Math.round(
        147 *
          Math.max(
            0,
            1 -
              Math.hypot(
                ((pixel % 32) - 15.5) / 16,
                ((pixel >> 5) - 15.5) / 16,
              ),
          ) **
            1.5,
      );
    }),
    32,
    32,
  );
  mask.needsUpdate = true;
  mask.magFilter = T.LinearFilter;
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(1.1, 0.83).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: mask,
      transparent: true,
      depthWrite: false,
    }),
    10,
  );
  shadow.count = 0;
  shadow.frustumCulled = false;
  shadow.layers.set(ctx.layers.EXTERIOR);
  group.add(shadow);
  const matrix = new T.Matrix4();
  function release(scene) {
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
        o.skeleton?.dispose();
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
    if (disposed) {
      release(scene);
      return;
    }
    keep = null;
    source = scene;
  }
  return {
    update(dt, active) {
      group.visible = !!active;
      if (!active || disposed) return;
      if (!loading)
        load().catch((e) => console.warn('Office staff unavailable', e));
      if (source && staff.length < 10) {
        const person = tailor(source, keep, staff.length, material);
        person.actor.layers.set(ctx.layers.EXTERIOR);
        group.add(person.actor);
        staff.push(person);
        if (staff.length === 10) {
          release(source);
          source = keep = null;
        }
      }
      time += dt;
      staff.forEach((person, i) => {
        const { actor } = person;
        animate(person, i, time);
        if (i < 4) {
          const stride = actor.userData.stride || 0;
          actor.userData.stride =
            (stride +
              (dt * Math.PI * actor.userData.pace) / (0.614 * actor.scale.z)) %
            (2 * Math.PI);
        }
        shadow.setMatrixAt(
          i,
          matrix.makeTranslation(actor.position.x, 0.012, actor.position.z),
        );
      });
      shadow.count = staff.length;
      shadow.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      if (source) release(source);
      group.removeFromParent();
      staff.forEach(({ actor }) => {
        actor.geometry.dispose();
        actor.skeleton.dispose();
      });
      shadow.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
      mask.dispose();
      material.dispose();
    },
  };
}

export function streetMaterial(ctx) {
  const mat = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      side: T.DoubleSide,
      envMapIntensity: 0.016,
    }),
    { boxProj: false },
  );
  const patch = mat.onBeforeCompile;
  const time = { value: 0 };
  mat.onBeforeRender = () => {
    time.value = ctx.time ?? 0;
  };
  mat.customProgramCacheKey = () => 'quay-ink-4';
  mat.onBeforeCompile = function (sh, renderer) {
    patch.call(this, sh, renderer);
    sh.uniforms.faceTime = time;
    sh.vertexShader =
      'uniform float faceTime;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    // skinIndex.y has zero weight. It identifies eyelid or iris and timing.
    if(skinIndex.y>0.){
      float id=mod(skinIndex.y-1.,4.);
      float clock=faceTime+id*.87;
      float period=3.15+.33*id;
      float phase=mod(clock,period)-1.74;
      float blink=step(.001,faceTime)*smoothstep(-.069,-.013,phase)*(1.-smoothstep(.019,.141,phase));
      transformed.y=mix(position.y,1.676+.105*(position.y-1.68),blink);
      if(skinIndex.y>4.){
       float glance=.0021*smoothstep(.48,.56,sin(clock*1.47));
       transformed.x+=glance;
       transformed.z-=sign(position.x)*glance*.58;
      }
    }`,
      );
    sh.fragmentShader = cel(sh.fragmentShader, false, ctx.ink !== false);
  };
  return mat;
}
