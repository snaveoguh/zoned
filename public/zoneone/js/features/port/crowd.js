import * as T from 'three';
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
const voices = [
  'My brother gets in on the last boat. I’ll wait here.',
  'Those blue buckets? The bottom ones leak.',
  'The early ferry carries water. The late one carries gossip.',
  'Fresh tamarind at the next stall. Ask for the sour ones.',
  'Keep the change. Bring back the bottle.',
  'Three more baskets and I can close for the day.',
  'The salt gets into everything. Even the radio.',
  'Mind the tide. The steps vanish after dark.',
  'They moved the queue again. I was first this morning.',
  'The tide turned before the bells today.',
  'If you need work, ask about ice at the first stall.',
  'You can smell the cloves from the ferry.',
];
const colours = [
  0xca6532, 0x296575, 0x96823b, 0xaf333c, 0x49406c, 0xbb9563, 0x43795f,
  0x314354, 0xc6c5b2, 0x6c3c46, 0x278689, 0xd19a38,
];
const skin = [0x653c2b, 0x8d5032, 0x633227, 0xa5643f, 0x543126, 0x713c2d];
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
      skin: skin[Math.floor(rng() * skin.length)],
      cloth: colours[Math.floor(rng() * colours.length)],
      trim: colours[Math.floor(rng() * colours.length)],
      height: 0.91 + 0.18 * rng(),
      width: 0.85 + 0.28 * rng(),
      style: Math.floor(rng() * 6),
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
    for (const lane of [-5.35, -3.92, -2.38, 1.85, 3.44, 5.06]) {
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
      [-0.45, 0.36],
      [-0.31, 0.49],
      [0.28, 0.5],
      [0.46, 0.37],
      [0.5, 0],
    ]),
    3400,
  );
  const drape = batch(
    shape([
      [-0.5, 0.01],
      [-0.48, 0.51],
      [-0.22, 0.48],
      [0.02, 0.41],
      [0.36, 0.49],
      [0.44, 0.43],
      [0.5, 0.2],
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
      Math.atan2(endZ - z, endY - y),
    );
  }
  function render(a, t, distance) {
    const near = distance < 24;
    const { id, cloth, trim, phase, style, seated } = a;
    const walk = a.speed && !a.talk ? 1 : 0;
    const swing = walk * Math.sin(phase);
    const nod = 0.009 * Math.sin(t * 2 + id);
    const hip = seated ? 0.55 : 0.91 - 0.026 * walk * Math.cos(2 * phase);
    const top = hip + 0.53 + nod;
    const lean = -0.16 * a.hit;
    base.makeRotationY(-a.s / radius + a.heading);
    base.scale(obj.scale.set(a.width, a.height, 1));
    base.setPosition(portPoint(a.s, a.lane));
    part(shade, 0x070909, 0, 0.019, 0, 0.81, 1, 0.69);
    // Beyond the stalls where hands and feet shrink below a pixel,
    // keep a walking silhouette with two legs, one tunic and a head.
    if (distance > 48) {
      if (!seated)
        for (const k of [-1, 1])
          limb(0x252934, k * 0.105, hip, 0, 0.07, k * 0.275 * swing, 0.187);
      part(drape, cloth, 0, hip + 0.21, 0, 0.614, 0.673, 0.354);
      part(soft, a.skin, 0, top + 0.141, 0, 0.231, 0.299, 0.238);
      return;
    }
    if (seated) {
      part(soft, 0x584537, 0, 0.26, 0, 0.36, 0.54, 0.36);
      part(soft, 0xb8a27e, 0, 0.48, 0, 0.39, 0.044, 0.39);
    }
    const legs = style === 1 || style === 5 ? trim : 0x252934;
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
      } else limb(legs, x, hip, 0, footY, footZ, 0.168);
      const elbow = top - 0.29,
        ez = -k * swing * 0.127;
      const wave =
        (a.talk || a.alarm) && k === 1 ? 0.42 + 0.05 * Math.sin(6 * t) : 0;
      const wrist = elbow - 0.252 + (seated ? 0.18 : 0) + wave;
      const wz = seated ? 0.41 : ez * 1.85 + 0.09 + wave * 0.53;
      limb(cloth, k * 0.247, top - 0.036, lean, elbow, ez, 0.141);
      limb(a.skin, k * 0.247, elbow, ez, wrist, wz, 0.098);
      if (near)
        part(soft, a.skin, k * 0.247, wrist - 0.037, wz, 0.09, 0.148, 0.099);
    }
    const skirt = (style === 1 || style === 5) && !seated;
    if (skirt) part(drape, trim, 0, hip - 0.215, 0, 0.547, 0.64, 0.49);
    part(
      drape,
      cloth,
      0,
      hip + 0.24,
      lean * 0.5,
      0.494,
      0.617,
      0.338,
      lean * 1.5,
    );
    part(soft, a.skin, 0, top + 0.016, lean, 0.14, 0.155, 0.153);
    const head = top + 0.157;
    part(soft, a.skin, 0, head, lean + 0.015, 0.194, 0.256, 0.218);
    part(
      soft,
      style === 1 ? trim : dark,
      0,
      head + 0.081,
      lean - 0.004,
      0.209,
      0.139,
      0.231,
    );
    if (!near) return;
    part(soft, trim, 0, hip + 0.009, 0, 0.51, 0.054, 0.353);
    if (style === 1 || style === 5) {
      for (let i = 0; i < 3; i++)
        part(
          soft,
          cloth,
          0,
          head + 0.091 + i * 0.027,
          lean,
          0.232 - i * 0.012,
          0.068,
          0.24,
          -0.12,
          0.12,
        );
      part(soft, trim, 0, top, lean, 0.31, 0.069, 0.259);
    } else if (style === 2) {
      part(soft, dark, 0, head + 0.111, lean - 0.086, 0.162, 0.151, 0.154);
    } else if (style === 3) {
      part(soft, trim, 0, head + 0.09, lean, 0.362, 0.04, 0.392);
      part(soft, trim, 0, head + 0.132, lean, 0.224, 0.11, 0.236);
    }
    if (style === 0 || style === 4) {
      part(
        boxes,
        0x6a4129,
        0.01,
        hip + 0.242,
        lean * 0.5 + 0.171,
        0.043,
        0.71,
        0.026,
        0.12,
        0.65,
      );
      part(soft, trim, 0.212, hip + 0.06, 0.134, 0.189, 0.242, 0.175);
    } else {
      for (let i = 0; i < 3; i++)
        part(
          soft,
          trim,
          0,
          top - 0.139 - i * 0.051,
          lean * (0.78 - i * 0.08),
          0.467,
          0.021,
          0.349,
        );
    }
    for (const side of [-1, 1]) {
      part(
        soft,
        dark,
        side * 0.041,
        head + 0.016,
        lean + 0.118,
        0.036,
        0.015,
        0.012,
      );
      part(soft, a.skin, side * 0.095, head, lean, 0.026, 0.065, 0.04);
    }
    part(soft, a.skin, 0, head - 0.012, lean + 0.121, 0.034, 0.057, 0.034);
    part(soft, 0x562a24, 0, head - 0.052, lean + 0.115, 0.051, 0.011, 0.011);
  }
  function update(dt, time, s) {
    local.length = 0;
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
      if (a.speed) {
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
      : a.vendor
        ? 'TALK · TRADER'
        : 'TALK · LOCAL';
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
    } else ctx.hud.toast(voices[a.id % voices.length], 3100);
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
    for (const m of batches) {
      m.removeFromParent();
      m.geometry.dispose();
      m.dispose();
      if (m.material !== material) m.material.dispose();
    }
    material.dispose();
  }
  return { update, prompt, interact, strike, dispose };
}
