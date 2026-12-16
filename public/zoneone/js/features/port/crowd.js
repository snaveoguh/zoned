import { streetMaterial, tailor } from '../lens-lobby/commuters.js';
import * as T from 'three';
import { character } from '../catalog/people.js';
import {
  portPoint,
  portCoords,
  radius,
  circumference as circuit,
} from './path.js';

const TAU = Math.PI * 2;
const stalls = [8, 40, 56];
const garage = 24,
  beacon = 55,
  beaconLane = -9.48;
const repairPrompts = [
  'MECHANIC · GREEN LIGHT · 9 CR',
  'MECHANIC · ASK FOR DIRECTIONS',
  'MECHANIC · CLAIM 9 CR',
  'TALK · MECHANIC',
];
const repairLines = [
  'Take this relay. The red lamp 31 m along the water, just before the ferry. Nine credits if it goes green.',
  'Look for the blue diamond by the ferry ramp. Fit the relay there, then come back.',
  'Green all the way from here! Nine credits, as promised.',
  'That green blink means the captain can find us through the fog.',
];
const prompts = ['TAKE ICE RUN · 12 CR', 'COLLECT ICE', 'DELIVER ICE · 12 CR'];
const answers = [
  'The skiffs came in early. Fetch ice from the third stall, 32 m toward the ferry.',
  'Here. Take this block to the fish seller at the next stall, 16 m toward the ferry.',
  'That will keep the catch fresh. Here’s your 12 CR.',
];
const dark = 0x1a1516;
const delta = (a, b) => a - b - Math.round((a - b) / circuit) * circuit;

// Register before route so wallet reconstruction includes both jobs.
// Ice-only runs retain the original integer snapshot.
export function marketLedger(ctx) {
  const info = (ctx.state.portMarket = {
    stage: 0,
    repair: 0,
    greeting: 0,
    get earned() {
      return (this.stage === 3 ? 12 : 0) + (this.repair === 3 ? 9 : 0);
    },
  });
  const valid = (n) => (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0);
  function set(data) {
    info.stage = valid(data?.stage ?? data);
    info.repair = valid(data?.repair);
    info.greeting = 0;
  }
  const off = ctx.events.on('run:started', () => set(0));
  const stop = ctx.run.persist('portMarket', {
    get: () =>
      info.repair ? { stage: info.stage, repair: info.repair } : info.stage,
    set,
  });
  return () => {
    off();
    stop();
    delete ctx.state.portMarket;
  };
}

export function population() {
  const list = [];
  let seed = 59102;
  const rng = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function add(s, lane, speed, heading, vendor = false) {
    const id = list.length;
    list.push({
      id,
      s,
      lane,
      stream: lane,
      mechanic: vendor && s === garage,
      speed,
      heading,
      vendor,
      seated: vendor && id % 3 === 0,
      shop: vendor ? stalls.indexOf(s) : -1,
      phase: rng() * TAU,
      profile: character(id * 137),
      chats: 0,
      talk: 0,
      hit: 0,
      alarm: 0,
    });
  }
  for (let s = 8; s <= 2248; s += 16) {
    add(s, 8.94, 0, Math.PI / 2, true);
    add(s + (s === garage ? 4.7 : 1.73), 6.84, 0, -Math.PI / 2 + 0.36);
    add(s - (s === garage ? 4.7 : 2.1), 6.46, 0, -Math.PI / 2 - 0.35);
    add(s + 5, -7.2, 0, -0.85);
    add(s + 6.25, -6.86, 0, -3.66);
    for (const lane of [-8.45, -6.02, -4.95, 4.81, 5.57, 6.03]) {
      const direction = lane > 0 ? 1 : -1;
      // A common pace per stream preserves irregular gaps around the seam.
      add(
        s + rng() * 9 - 4.5,
        lane + 0.36 * (rng() - 0.5),
        direction * (0.78 + 0.11 * Math.abs(lane)),
        direction > 0 ? 0 : Math.PI,
      );
    }
  }
  return list;
}
export function crowd(ctx, group) {
  const people = population(),
    local = [],
    market = ctx.state.portMarket;
  const material = ctx.patchMaterial(
    new T.MeshStandardMaterial({ roughness: 0.88 }),
  );
  const batches = [];
  function batch(geo, count, mat = material) {
    const m = new T.InstancedMesh(geo, mat, count);
    m.layers.set(ctx.layers.EXTERIOR);
    m.name = 'Quay pedestrians';
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.receiveShadow = mat === material;
    m.castShadow = mat === material;
    m.count = 0;
    group.add(m);
    batches.push(m);
    return m;
  }
  const shape = (profile) =>
    new T.LatheGeometry(
      profile.map(([y, x]) => new T.Vector2(x, y)),
      8,
    );
  const soft = batch(
    shape([
      [-0.5, 0],
      [-0.425, 0.26],
      [-0.15, 0.45],
      [0.17, 0.5],
      [0.408, 0.4],
      [0.5, 0],
    ]),
    3400,
  );
  const drape = batch(
    shape([
      [-0.5, 0.01],
      [-0.48, 0.51],
      [-0.35, 0.475],
      [-0.098, 0.394],
      [0.23, 0.487],
      [0.387, 0.495],
      [0.5, 0.147],
    ]),
    900,
  );
  const boxes = batch(new T.BoxGeometry(), 1300);
  const shade = batch(
    new T.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2),
    256,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  const marker = batch(
    new T.OctahedronGeometry(0.5),
    5,
    new T.MeshBasicMaterial(),
  );
  const fixed = new T.Color(0.025, 3.8, 0.67),
    fault = new T.Color(3.8, 0.09, 0.03),
    aqua = new T.Color(0.08, 2.05, 3.8);
  const mast = portPoint(beacon, beaconLane);
  function signal(s, time) {
    if (Math.abs(delta(beacon, s)) < 105) {
      base.makeRotationY(-beacon / radius).setPosition(mast);
      part(boxes, 0x293639, 0, 0.066, 0, 0.355, 0.132, 0.355);
      part(soft, 0xaf813b, 0, 0.57, 0, 0.145, 1.01, 0.145);
      part(boxes, 0xc87c2d, 0, 0.92, 0, 0.268, 0.36, 0.292);
      part(boxes, 0x153337, -0.137, 0.92, 0, 0.036, 0.249, 0.184);
      const repaired = market.repair >= 2;
      part(
        boxes,
        repaired ? 0x65dfab : 0xcd4033,
        -0.156,
        0.94,
        0,
        0.018,
        0.15,
        0.094,
      );
      for (const y of [1.137, 1.466])
        part(soft, 0x253838, 0, y, 0, 0.284, 0.096, 0.284);
      const pulse = repaired ? 0.26 + 0.044 * Math.sin(time * 5) : 0.22;
      part(
        marker,
        repaired ? fixed : fault,
        0,
        1.306,
        0,
        pulse,
        0.387,
        pulse,
        time,
      );
    }
    if (market.repair === 3) return;
    const lamp = market.repair === 1;
    if (Math.abs(delta(lamp ? beacon : garage, s)) > 105) return;
    base.identity().setPosition(lamp ? mast : portPoint(garage, 7.42));
    part(
      marker,
      aqua,
      0,
      1.94 + 0.055 * Math.sin(time * 2.4),
      0,
      0.15,
      0.279,
      0.15,
      time,
      0.3,
    );
  }
  const amber = new T.Color(3.2, 1.35, 0.05);
  const obj = new T.Object3D(),
    base = new T.Matrix4(),
    col = new T.Color();
  function part(mesh, tone, x, y, z, w, h, d, angle = 0, tilt = 0) {
    const i = mesh.count;
    if (i >= mesh.instanceMatrix.count) return;
    obj.position.set(x, y, z);
    obj.rotation.set(angle, 0, tilt);
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix.premultiply(base));
    mesh.setColorAt(i, tone.isColor ? tone : col.setHex(tone));
    mesh.count++;
  }
  function limb(color, x, y, z, endY, endZ, width) {
    part(
      soft,
      color,
      x,
      (y + endY) / 2,
      (z + endZ) / 2,
      width,
      0.056 + Math.hypot(y - endY, z - endZ),
      width,
      Math.atan2(z - endZ, y - endY),
    );
  }
  // Four authored looks use the worker rig close up. Keep the rest of the
  // quay on the instanced catalogue, including these four at long range.
  const featured = new Map();
  let clothMaterial,
    loading = false,
    released = false;
  async function loadLooks() {
    loading = true;
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (!released) {
      clothMaterial = streetMaterial(ctx);
      for (let n = 0; n < 4; n++) {
        const look = tailor(scene, null, n, clothMaterial);
        look.actor.name = 'Quay · ' + character(n).name;
        look.actor.userData.characterId = n;
        look.actor.layers.set(ctx.layers.EXTERIOR);
        look.actor.visible = false;
        look.actor.scale.setScalar([0.96, 1.01, 0.99, 1.04][n]);
        group.add(look.actor);
        featured.set(n, look);
      }
    }
    scene.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose();
        m.material.dispose();
        m.skeleton?.dispose();
      }
    });
  }
  function dress(a, t, hip, swing) {
    if (!loading)
      loadLooks().catch((e) => console.error('Quay clothing unavailable', e));
    const hero = featured.get(a.profile.id);
    if (!hero) return false;
    const { actor, parts: b } = hero;
    actor.visible = true;
    actor.position.copy(portPoint(a.s, a.lane));
    actor.rotation.y = a.heading - a.s / radius;
    b.Pelvis.position.y = hip;
    b.Spine.rotation.set(
      0.034 + 0.011 * Math.cos(t * 2) - 0.17 * a.hit,
      0.087 * swing,
      0.026 * Math.sin(t),
    );
    b.Skull.rotation.set(
      0.037 * Math.cos(2 * t),
      -0.14 * swing + 0.045 * Math.sin(t),
      0.032 * Math.cos(t),
    );
    for (const side of [-1, 1]) {
      const k = side > 0 ? 'R' : 'L';
      b[k + 'Shoulder'].rotation.set(
        0.39 * side * swing - 0.078,
        0,
        0.167 * side,
      );
      b[k + 'Elbow'].rotation.x =
        -0.18 -
        0.14 * Math.abs(swing) -
        (a.talk && side === 1 ? 0.42 + 0.32 * Math.sin(2.4 * t) : 0);
      b[k + 'Hip'].rotation.x = -0.37 * side * swing;
      b[k + 'Knee'].rotation.x = 0.05 + Math.max(0, -side * swing) * 0.36;
      b[k + 'Ankle'].rotation.x =
        -b[k + 'Knee'].rotation.x - b[k + 'Hip'].rotation.x;
    }
    return true;
  }
  function render(a, t, distance) {
    const near = distance < 24;
    const { id, phase, seated } = a;
    const {
      skin,
      hair,
      cloth,
      trim,
      trousers: legs,
      height,
      width,
      garment,
      face,
      headwear,
      pattern,
      stride,
    } = a.profile;
    const longSleeve =
      garment === 'coat' || garment === 'robe' || headwear === 'hijab';
    const walk = a.speed && !a.talk ? 1 : 0;
    const swing = walk * Math.sin(phase) * stride;
    const nod = 0.009 * Math.sin(t * 2 + id);
    const hip = seated ? 0.55 : 0.91 - 0.026 * walk * Math.cos(2 * phase);
    const top = hip + 0.53 + nod;
    const lean = -0.16 * a.hit;
    base.makeRotationY(-a.s / radius + a.heading);
    base.scale(obj.scale.set(width, height, 0.94 + width * 0.06));
    base.setPosition(portPoint(a.s, a.lane));
    part(shade, 0x070909, 0, 0.019, 0, 0.81, 1, 0.69);
    if (
      a.profile.id < 4 &&
      !a.vendor &&
      !seated &&
      distance < 32 &&
      dress(a, t, hip, swing)
    )
      return;
    // Beyond the stalls where hands and feet shrink below a pixel,
    // keep a walking silhouette with two legs, one tunic and a head.
    if (distance > 48) {
      if (!seated)
        for (const k of [-1, 1])
          limb(legs, k * 0.105, hip, 0, 0.07, k * 0.275 * swing, 0.187);
      part(drape, cloth, 0, hip + 0.21, 0, 0.614, 0.673, 0.354);
      part(soft, skin, 0, top + 0.141, 0, 0.231, 0.299, 0.238);
      return;
    }
    if (seated) {
      part(soft, 0x584537, 0, 0.26, 0, 0.36, 0.54, 0.36);
      part(soft, 0xb8a27e, 0, 0.48, 0, 0.39, 0.044, 0.39);
    }

    for (const k of [-1, 1]) {
      const footZ = seated ? 0.43 : k * 0.275 * swing;
      const footY = seated
        ? 0.11
        : 0.082 + walk * 0.088 * Math.max(0, k * Math.cos(phase));
      const knee = seated ? 0.52 : (hip + footY) / 2;
      const kneeZ = seated
        ? 0.4
        : footZ * 0.5 + 0.055 + 0.082 * walk * Math.max(0, k * Math.cos(phase));
      const x = 0.105 * k;
      if (near || seated) {
        limb(legs, x, hip, 0, knee, kneeZ, 0.185);
        limb(legs, x, knee, kneeZ, footY, footZ, 0.14);
        part(soft, dark, x, footY - 0.012, footZ + 0.055, 0.142, 0.119, 0.257);
        part(soft, trim, x, footY - 0.062, footZ + 0.054, 0.146, 0.038, 0.262);
        part(soft, legs, x, knee, kneeZ, 0.151, 0.178, 0.155);
      } else limb(legs, x, hip, 0, footY, footZ, 0.168);
      const elbow = top - 0.29,
        ez = -k * swing * 0.127;
      const wave =
        (a.talk || a.alarm) && k === 1 ? 0.42 + 0.05 * Math.sin(6 * t) : 0;
      const wrist = elbow - 0.252 + (seated ? 0.18 : 0) + wave;
      const wz = seated ? 0.41 : ez * 1.85 + 0.09 + wave * 0.53;
      limb(
        garment === 'vest' ? trim : cloth,
        k * 0.225,
        top - 0.026,
        lean,
        elbow,
        ez,
        0.152,
      );
      limb(
        longSleeve ? cloth : skin,
        k * 0.242,
        elbow + 0.026,
        ez,
        wrist,
        wz,
        longSleeve ? 0.127 : 0.105,
      );
      if (near)
        part(soft, skin, k * 0.247, wrist - 0.037, wz, 0.09, 0.148, 0.099);
    }
    // Garment lengths and openings alter the silhouette as well as the dye.
    const hem = seated
      ? 0.044
      : ({ robe: 0.647, coat: 0.326, tunic: 0.182 }[garment] ?? 0.053);
    const depth = garment === 'coat' ? 0.38 : 0.324;
    part(
      drape,
      cloth,
      0,
      hip + 0.235,
      lean * 0.5,
      0.476,
      0.604,
      depth,
      lean * 1.55,
    );
    if (hem > 0.08) {
      part(
        drape,
        cloth,
        0,
        hip - hem * 0.5,
        0.025,
        0.519,
        hem + 0.135,
        0.44,
        0,
        0.052 * swing,
      );
      part(
        soft,
        trim,
        0,
        hip - hem + 0.012,
        0.025,
        0.525,
        0.048,
        0.46,
        0,
        0.052 * swing,
      );
    }
    part(soft, skin, 0, top + 0.006, lean, 0.134, 0.169, 0.148);
    const head = top + 0.157;
    const jaw =
      face === 'square'
        ? 0.213
        : face === 'round'
          ? 0.207
          : face === 'angular'
            ? 0.178
            : 0.186;
    const skull = face === 'long' ? 0.282 : face === 'round' ? 0.224 : 0.25;
    part(soft, skin, 0, head, lean + 0.015, jaw, skull, 0.217);
    const covered =
      headwear === 'hijab' || headwear === 'wrap' || headwear === 'turban';
    part(
      soft,
      covered ? trim : hair,
      0,
      head + 0.076,
      lean - 0.016,
      jaw + 0.023,
      0.159,
      0.225,
    );
    if (headwear === 'hijab') {
      part(drape, trim, 0, head - 0.028, lean - 0.042, 0.272, 0.399, 0.253);
      part(soft, trim, 0, top - 0.011, lean, 0.399, 0.141, 0.321, -0.26);
      for (const k of [-1, 1])
        part(
          soft,
          trim,
          k * 0.096,
          head - 0.018,
          lean + 0.044,
          0.069,
          0.247,
          0.095,
          0,
          0.098 * k,
        );
    } else if (headwear === 'scarf') {
      part(soft, trim, 0, top + 0.012, lean, 0.328, 0.122, 0.31, 0.16);
      // Two linked tails react to wind and walking speed.
      const wind = 0.26 + 0.145 * Math.sin(t * 2 + id) + 0.4 * walk;
      const y = top - 0.145 * Math.cos(wind),
        z = lean - 0.107 - 0.145 * Math.sin(wind);
      part(drape, trim, 0.083, y, z, 0.139, 0.341, 0.035, wind);
      part(
        drape,
        trim,
        0.091,
        2 * y - top - 0.119,
        2 * z - lean + 0.107 - 0.164 * Math.sin(wind + 0.33),
        0.142,
        0.336,
        0.033,
        wind + 0.33,
        0.14,
      );
    } else if (headwear === 'turban' || headwear === 'wrap') {
      for (let i = 0; i < 3; i++)
        part(
          soft,
          i === 1 ? cloth : trim,
          0,
          head + 0.084 + i * 0.033,
          lean,
          0.247 - i * 0.009,
          0.097,
          0.258,
          -0.08,
          i % 2 ? 0.21 : -0.16,
        );
      if (headwear === 'wrap')
        part(soft, trim, 0.044, head + 0.178, lean - 0.09, 0.144, 0.13, 0.145);
    } else if (headwear === 'brim' || headwear === 'cap') {
      const wide = headwear === 'brim';
      part(
        soft,
        trim,
        0,
        head + 0.088,
        lean + (wide ? 0 : 0.12),
        wide ? 0.414 : 0.202,
        0.028,
        wide ? 0.426 : 0.188,
        0.085,
      );
      part(soft, cloth, 0, head + 0.13, lean, 0.219, 0.126, 0.239);
    } else if (id % 3 === 1)
      part(soft, hair, 0, head + 0.092, lean - 0.113, 0.179, 0.184, 0.172);
    if (!near) return;
    part(soft, trim, 0, hip + 0.044, 0, 0.459, 0.049, depth + 0.006);
    if (garment === 'apron') {
      part(
        drape,
        trim,
        0,
        hip + 0.085,
        0.169,
        0.32,
        seated ? 0.53 : 0.786,
        0.042,
        0.03,
      );
      part(boxes, cloth, 0, hip + 0.021, 0.201, 0.208, 0.138, 0.018);
    } else if (garment === 'vest' || garment === 'coat') {
      for (const k of [-1, 1]) {
        part(
          drape,
          trim,
          0.057 * k,
          top - 0.14,
          lean + 0.153,
          0.071,
          0.26,
          0.033,
          -0.04,
          -k * 0.45,
        );
        part(boxes, trim, 0.122 * k, hip + 0.166, 0.154, 0.101, 0.029, 0.024);
      }
    } else if (pattern === 'stripe' || pattern === 'check') {
      for (let i = 0; i < 3; i++)
        part(
          soft,
          trim,
          0,
          top - 0.132 - i * 0.057,
          lean * 0.76,
          0.479,
          0.019,
          0.343,
        );
      if (pattern === 'check')
        for (let i = -1; i <= 1; i++)
          part(
            boxes,
            trim,
            0.075 * i,
            top - 0.178,
            lean * 0.76 + 0.161,
            0.014,
            0.158,
            0.024,
          );
    } else if (pattern === 'border') {
      part(
        boxes,
        0x6a4129,
        0.01,
        hip + 0.242,
        lean * 0.5 + 0.171,
        0.044,
        0.699,
        0.026,
        0.12,
        0.65,
      );
      part(soft, trim, 0.212, hip + 0.06, 0.134, 0.189, 0.242, 0.175);
    }
    for (const k of [-1, 1]) {
      part(
        soft,
        dark,
        k * 0.04,
        head + 0.015,
        lean + 0.116,
        0.029,
        0.011,
        0.013,
      );
      part(
        soft,
        hair,
        k * 0.042,
        head + 0.038,
        lean + 0.111,
        0.051,
        0.012,
        0.013,
        0,
        0.1 * k,
      );
      if (!covered)
        part(soft, skin, k * jaw * 0.49, head, lean, 0.031, 0.064, 0.042);
    }
    if (face === 'square')
      part(soft, skin, 0, head - 0.048, lean + 0.018, 0.159, 0.119, 0.176);
    part(
      soft,
      skin,
      0,
      head - 0.01,
      lean + 0.118,
      face === 'angular' ? 0.029 : 0.042,
      0.061,
      0.043,
    );
    part(soft, 0x502423, 0, head - 0.048, lean + 0.106, 0.054, 0.013, 0.014);
  }
  function update(dt, time, s) {
    local.length = 0;
    for (const { actor } of featured.values()) actor.visible = false;
    for (const m of batches) m.count = 0;
    for (const a of people) {
      a.hit = Math.max(0, a.hit - dt * 3);
      a.talk = Math.max(0, a.talk - dt);
      a.alarm = Math.max(0, a.alarm - dt);
      const step = a.talk ? 0 : dt * a.speed * (a.alarm ? 1.7 : 1);
      a.s = (a.s + step + circuit) % circuit;
      a.phase = (a.phase + Math.abs(step) * 4.72) % TAU;
      const distance = Math.abs(delta(a.s, s));
      if (distance > 115) continue;
      if (distance < 6) local.push(a);
      // The authored mechanic uses the vendor's interaction slot.
      if (a.mechanic) continue;
      if (a.speed || (a.talk && a.profile.id < 4 && !a.vendor)) {
        if (a.stream > 4.7)
          a.lane =
            a.stream -
            0.66 * (1 - T.MathUtils.smoothstep(Math.abs(a.s - garage), 2, 7));
        const dir = a.talk
          ? Math.atan2(
              ctx.player.pos.x - portPoint(a.s, a.lane).x,
              ctx.player.pos.z - portPoint(a.s, a.lane).z,
            ) +
            a.s / radius
          : a.speed > 0
            ? 0
            : Math.PI;
        const turn = dir - a.heading;
        a.heading +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-9 * dt));
      }
      render(a, time, distance);
    }
    if (market.stage < 3 && Math.abs(delta(stalls[market.stage], s)) < 105) {
      base.identity().setPosition(portPoint(stalls[market.stage], 7.42));
      part(
        marker,
        amber,
        0,
        1.94 + 0.06 * Math.sin(time * 2.7),
        0,
        0.146,
        0.284,
        0.146,
        time,
        0.3,
      );
    }
    signal(s, time);
    for (const m of batches)
      if (m.count) {
        for (const attr of [m.instanceMatrix, m.instanceColor]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, m.count * attr.itemSize);
          attr.needsUpdate = true;
        }
      }
  }
  function nearest(combat = false) {
    const p = ctx.player;
    if (
      !p.enabled ||
      p.vehicle ||
      p.bicycle ||
      p.skate ||
      !ctx.run.active ||
      ctx.run.dying
    )
      return;
    const { s, lateral } = portCoords(p.pos);
    if (!combat && market.repair === 1 && p.pos.distanceToSquared(mast) < 4)
      return { signal: true };
    let best,
      score = Infinity;
    for (const a of local) {
      if (
        !combat &&
        a.mechanic &&
        Math.abs(s - garage) < 2.5 &&
        lateral >= 5.25
      )
        return a;
      const along = delta(a.s, s),
        across = a.lane - lateral;
      const distance = Math.hypot(along, across);
      if (distance > (combat ? 1.85 : a.vendor ? 3.24 : 2.12)) continue;
      const angle = p.yaw + Math.PI + s / radius;
      const dot =
        (along * Math.cos(angle) - across * Math.sin(angle)) /
        Math.max(0.01, distance);
      if (combat && dot < 0.1) continue;
      const rank = distance - dot * 0.71 - (a.shop === market.stage ? 2.3 : 0);
      if (rank < score) {
        score = rank;
        best = a;
      }
    }
    return best;
  }
  function prompt() {
    const a = nearest();
    if (!a) return null;
    if (a.signal) return 'FIT RELAY · FERRY BEACON';
    if (a.mechanic) return repairPrompts[market.repair];
    return a.shop === market.stage
      ? prompts[a.shop]
      : (
          'TALK · ' +
          a.profile.name +
          ' · ' +
          a.profile.occupation
        ).toUpperCase();
  }
  function interact() {
    const a = nearest();
    if (!a) return false;
    if (a.signal) {
      market.repair = 2;
      ctx.sound.burst(574, 4, 0.13, 0.27);
      ctx.hud.toast(
        'BEACON ONLINE · Return to the mechanic, 31 m back toward Holloway.',
        4300,
      );
      return true;
    }
    if (a.mechanic) {
      market.greeting++;
      ctx.hud.toast(repairLines[market.repair], 5200);
      if (market.repair === 0) market.repair = 1;
      else if (market.repair === 2) {
        market.repair = 3;
        ctx.state.money += 9;
      }
      return true;
    }
    a.talk = 3.4;
    if (a.shop === market.stage) {
      ctx.hud.toast(answers[market.stage++], 4100);
      if (market.stage === 3) {
        ctx.state.money += 12;
      }
    } else
      ctx.hud.toast(
        a.profile.name +
          ' · ' +
          (a.chats++ % 2 ? a.profile.history : a.profile.line),
        4900,
      );
    return true;
  }
  function strike(beat, style) {
    const a = nearest(true);
    if (!a) return false;
    a.hit = beat === 3 || style === 'reversal' ? 1.55 : 1;
    a.talk = 0;
    for (const bystander of local) bystander.alarm = 3;
    ctx.state.route?.report?.();
    ctx.sound.burst(153, 1, 0.11, 0.34);
    ctx.hud.toast('QUAY · ASSAULT REPORTED', 1800);
    return true;
  }
  function dispose() {
    released = true;
    for (const { actor } of featured.values()) {
      actor.removeFromParent();
      actor.geometry.dispose();
      actor.skeleton.dispose();
    }
    clothMaterial?.dispose();
    for (const m of batches) {
      m.removeFromParent();
      m.geometry.dispose();
      m.dispose();
      if (m.material !== material) m.material.dispose();
    }
    material.dispose();
  }
  function visit(id) {
    const person = people.find(
      (a) =>
        a.profile.id === id &&
        !a.vendor &&
        Math.abs(a.s - garage) > 6 &&
        a.s > 5,
    );
    if (!person) return;
    person.talk = 18;
    if (id < 4) person.heading = person.speed < 0 ? Math.PI : 0;
    return person;
  }
  return { update, prompt, interact, strike, dispose, visit };
}
