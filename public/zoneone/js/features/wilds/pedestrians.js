import { streetReactions } from './reaction.js';
import { walkers } from '../night/walkers.js';
import * as T from 'three';
import { character } from '../catalog/people.js';
import { size, noise, parcel } from './plan.js';

// Two counter-flowing lanes with circular corners, parametrised in metres.
const radius = 2,
  arc = (radius * Math.PI) / 2;
function locals(x, z) {
  const place = parcel(x, z),
    list = [];
  if (place.village || place.forest) return list;
  for (const dir of [-1, 1]) {
    const inset = dir > 0 ? 1.35 : 2.75;
    // Shorten the two side runs by the actual pavement offset. Keeping the
    // arc lengths in the path avoids skating or snapping at street corners.
    const onQuay = x >= 10 && x <= 14 && (z === -2 || z === -3);
    const shift = onQuay ? (dir > 0 ? 4.26 : 5.01) - inset : 0;
    const straight = size - 2 * (inset + radius),
      depth = straight - shift,
      centre = (z === -2 ? 1 : -1) * shift * 0.5,
      quarter = straight + arc,
      half = quarter + depth + arc;
    const n = 10 + Math.floor(noise(x, z, dir + 22) * 7);
    for (let i = 0; i < n; i++) {
      const seed = noise(x, z, i + dir * 30);
      list.push({
        straight,
        quarter,
        depth,
        centre,
        half,
        pace: 1,
        dir,
        offset: ((i + seed * 0.6) * 2 * half) / n,
        speed: dir * (1.13 + 0.51 * noise(x, z, dir + 33)),
        delay: 0,
        talk: 0,
        turn: 0,
        profile: character(seed * 500),
        chats: 0,
      });
    }
  }
  return list;
}

export function pedestrians(ctx, root) {
  const reactions = streetReactions(ctx, root);
  const off = ctx.events?.on('run:started', () => {
    blocks.clear();
    reactions.reset();
    nearest = null;
  });
  const blocks = new Map(),
    batches = [],
    max = 25 * 32;
  // Local fill follows the sign colours, even far outside the apartment's
  // light probes. Correct for the nonuniform scales on the sleeves and shoes.
  const fabric = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 n, dye, eye;
      void main(){
        mat3 m = mat3(instanceMatrix);
        vec3 scale2 = vec3(dot(m[0],m[0]), dot(m[1],m[1]), dot(m[2],m[2]));
        n = normalize(m * (normal / scale2));
        dye = instanceColor;
        vec4 pos = modelMatrix * instanceMatrix * vec4(position,1.);
        eye = cameraPosition - pos.xyz;
        gl_Position = projectionMatrix * viewMatrix * pos;
      }`,
    fragmentShader: `
      varying vec3 n, dye, eye;
      void main(){
        vec3 N = normalize(n);
        float key = dot(N,vec3(.5,.8,.3));
        float value = .31 + .38*smoothstep(-.38,.18,key) + .31*smoothstep(.3,.85,key);
        vec3 rim = mix(vec3(.017,.16,.22), vec3(.20,.02,.055), smoothstep(-.5,.5,N.z));
        float facing = dot(N,normalize(eye));
        vec3 rgb = dye * value + rim * (.055 + 1.-smoothstep(.12,.36,facing));
        rgb *= .19 + .81*smoothstep(.0,.14,facing);
        gl_FragColor = vec4(mix(rgb,vec3(.065,.102,.15),smoothstep(24.,145.,length(eye))),1.);
      }`,
  });
  function batch(shape, n, material = fabric) {
    const mesh = new T.InstancedMesh(shape, material, n * max);
    mesh.layers.set(ctx.layers.EXTERIOR);
    mesh.frustumCulled = false;
    mesh.name = 'Fold · street crowd';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, new T.Color());
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    root.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const shape = (rows) =>
    new T.LatheGeometry(
      rows.map(([x, y]) => new T.Vector2(x, y)),
      8,
    );
  const coat = batch(
    shape([
      [0, -0.5],
      [0.51, -0.49],
      [0.43, -0.32],
      [0.36, 0.01],
      [0.47, 0.34],
      [0.46, 0.41],
      [0.23, 0.5],
      [0, 0.5],
    ]),
    1,
  );
  const limb = batch(
    shape([
      [0, -0.5],
      [0.39, -0.49],
      [0.5, -0.37],
      [0.42, 0.2],
      [0.5, 0.37],
      [0.32, 0.5],
      [0, 0.5],
    ]),
    10,
  );
  const soft = batch(new T.SphereGeometry(0.5, 9, 6), 16);
  const box = batch(new T.BoxGeometry(), 16);
  const lights = batch(new T.BoxGeometry(), 4, new T.MeshBasicMaterial());
  const shade = batch(
    new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2),
    1,
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const base = new T.Object3D(),
    piece = new T.Object3D(),
    color = new T.Color(),
    matrix = new T.Matrix4();
  function part(mesh, c, x, y, z, w, h, d, rx = 0, rz = 0) {
    piece.position.set(x, y, z);
    piece.rotation.set(rx, 0, rz);
    piece.scale.set(w, h, d);
    piece.updateMatrix();
    mesh.setMatrixAt(
      mesh.count,
      matrix.multiplyMatrices(base.matrix, piece.matrix),
    );
    mesh.setColorAt(mesh.count++, color.setHex(c));
  }
  const dark = 0x17151e;
  function draw(a, time, d2) {
    const { id, height, width, cloth, trim, trousers, skin, hair, headwear } =
      a.profile;
    const close = d2 < 17 * 17,
      mid = d2 < 31 * 31;
    const cycle = (time - a.delay) * Math.abs(a.speed) * 4.6 + id;
    const step = a.pace * Math.sin(cycle);
    const hip = 0.92 - 0.04 * step * step;
    const long = id % 3 === 1;
    const accent = [0x55edff, 0xff5d77, 0xffcb44, 0xb899ff][id % 4];
    base.scale.set(width, height, 1);
    base.updateMatrix();
    const down = a.down || 0;
    part(shade, 0x050415, 0, 0.016, -down * 0.82, 0.82, 1, 0.55 + down * 1.49);
    if (a.fall) {
      base.position.y += a.lift;
      base.rotation.x = -1.53 * down;
      base.updateMatrix();
    }
    part(
      coat,
      cloth,
      0,
      hip + (long ? 0.13 : 0.26),
      0,
      0.52,
      long ? 0.86 : 0.62,
      0.36,
      0.055,
    );
    part(soft, skin, 0, hip + 0.73, 0.04, 0.214, 0.284, 0.223);
    const wrap = ['hijab', 'scarf', 'wrap', 'turban'].includes(headwear);
    part(
      soft,
      wrap ? trim : hair,
      0,
      hip + 0.795,
      -0.007,
      0.25,
      wrap ? 0.288 : 0.187,
      0.27,
    );
    part(
      soft,
      wrap ? trim : trousers,
      0,
      hip + 0.566,
      0.02,
      0.326,
      0.174,
      0.314,
    );
    if (mid) {
      part(soft, dark, 0, hip + 0.747, 0.114, 0.231, 0.067, 0.089);
      part(lights, accent, 0.02, hip + 0.75, 0.162, 0.148, 0.012, 0.006);
      part(soft, trousers, 0, hip + 0.293, -0.164, 0.339, 0.431, 0.203, -0.08);
      part(box, trim, 0, hip + 0.305, -0.265, 0.32, 0.078, 0.036, -0.08);
      part(box, trim, 0, hip + 0.29, 0.166, 0.036, 0.45, 0.02, 0, -0.62);
      if (headwear === 'cap')
        part(box, cloth, 0, hip + 0.823, 0.154, 0.23, 0.027, 0.149, 0.09);
      if (wrap) part(soft, trim, 0, hip + 0.692, -0.067, 0.28, 0.38, 0.235);
      else if (id % 2)
        part(soft, hair, 0, hip + 0.874, -0.106, 0.17, 0.176, 0.163);
    }
    if (close) {
      part(soft, skin, 0, hip + 0.69, 0.15, 0.037, 0.039, 0.035);
      part(box, 0x58302f, 0, hip + 0.66, 0.138, 0.066, 0.009, 0.012);
      part(lights, accent, -0.061, hip + 0.245, -0.277, 0.094, 0.017, 0.009);
      part(
        soft,
        trim,
        0,
        hip + (long ? -0.277 : -0.027),
        -0.016,
        0.534,
        0.056,
        0.375,
      );
      if (id % 4 === 0) {
        part(box, cloth, 0.025, hip + 0.597, -0.21, 0.21, 0.21, 0.298, 0.12);
        part(box, trim, 0.025, hip + 0.598, -0.21, 0.044, 0.22, 0.31, 0.12);
      }
    }
    for (const s of [-1, 1]) {
      const x = 0.107 * s,
        foot = 0.32 * step * s,
        lift = a.talk || a.angry ? 0 : Math.max(0, s * Math.cos(cycle)) * 0.146;
      const knee = 0.485 + lift * 0.47,
        bend = foot * 0.5 + 0.043 + lift * 0.73;
      part(
        limb,
        trousers,
        x,
        (hip + knee) / 2,
        bend / 2,
        0.206,
        Math.hypot(hip - knee, bend) + 0.12,
        0.227,
        -Math.atan2(bend, hip - knee),
      );
      part(
        limb,
        trousers,
        x,
        (knee + 0.1 + lift) / 2,
        (bend + foot) / 2,
        long ? 0.147 : 0.182,
        Math.hypot(knee - 0.1 - lift, foot - bend) + 0.085,
        0.192,
        -Math.atan2(foot - bend, knee - 0.1 - lift),
      );
      if (mid)
        part(soft, dark, x, 0.086 + lift, foot + 0.056, 0.157, 0.16, 0.326);
      if (close) {
        part(box, trim, x, 0.032 + lift, foot + 0.056, 0.158, 0.042, 0.321);
        part(soft, trim, s * 0.117, hip + 0.723, -0.007, 0.054, 0.133, 0.12);
        part(
          box,
          cloth,
          x * 1.66,
          (hip + knee) / 2,
          bend / 2,
          0.098,
          0.18,
          0.156,
          -0.13,
        );
      }
      const elbow = -s * step * 0.136,
        wave = !a.fall && ((a.talk && s === 1) || a.angry);
      const hand = wave ? 0.32 : elbow * 2 + 0.111;
      const hy = wave
        ? (a.angry ? 0.48 : 0.36) + 0.09 * Math.sin(time * 9 + s)
        : -0.098 + 0.064 * step * step;
      part(
        limb,
        cloth,
        s * 0.245,
        hip + 0.343,
        elbow / 2,
        0.176,
        0.395,
        0.198,
        -Math.atan2(elbow, 0.32),
        s * 0.152,
      );
      part(
        limb,
        long ? cloth : trousers,
        s * 0.27,
        hip + (0.2 + hy) / 2,
        (elbow + hand) / 2,
        0.125,
        Math.hypot(0.2 - hy, hand - elbow) + 0.064,
        0.134,
        -Math.atan2(hand - elbow, 0.2 - hy),
      );
      if (mid) part(soft, skin, s * 0.27, hip + hy, hand, 0.102, 0.142, 0.11);
      if (close)
        part(soft, trim, s * 0.27, hip + 0.2, elbow, 0.15, 0.064, 0.159);
    }
  }
  let nearest;
  let closePeople;
  const nearby = [];
  const forward = new T.Vector3();
  function renderWalker(a, time) {
    base.position.set(a.X, a.floor, a.Z);
    base.rotation.set(0, a.heading, 0, 'YXZ');
    draw(a, time, a.distance);
  }
  function update(x, z, dt, time, connected = false) {
    if (x >= 10 && x <= 14 && z >= -4 && z <= -1) {
      closePeople ??= walkers(ctx, root);
      closePeople.begin();
      ctx.camera?.getWorldDirection(forward);
    } else if (closePeople) {
      closePeople.dispose();
      closePeople = null;
    }
    const px = ctx.player.pos.x - root.position.x,
      pz = ctx.player.pos.z - root.position.z;
    reactions.begin(dt);
    nearby.length = 0;
    let best = 2.55 ** 2;
    nearest = null;
    for (const m of batches) m.count = 0;
    for (const [key, b] of blocks)
      if (Math.abs(b.i - x) > 2 || Math.abs(b.j - z) > 2) blocks.delete(key);
    for (let i = connected ? Math.max(0, x - 2) : x - 2; i <= x + 2; i++)
      for (let j = z - 2; j <= z + 2; j++) {
        const key = i + ',' + j;
        if (!blocks.has(key)) blocks.set(key, { i, j, list: locals(i, j) });
        for (const a of blocks.get(key).list) {
          const { quarter: q, straight, depth, centre, half, dir } = a;
          if (a.angry) a.angry = Math.max(0, a.angry - dt);
          a.pace +=
            ((a.talk || a.angry ? 0 : 1) - a.pace) * (1 - Math.exp(-dt * 10));
          a.delay += dt * (1 - a.pace);
          a.talk = Math.max(0, a.talk - dt);
          const u = (a.offset + (time - a.delay) * a.speed) / (2 * half);
          const dist = (u - Math.floor(u)) * 2 * half;
          const side = dist % half;
          const edge = (dist >= half ? 2 : 0) + (side >= q ? 1 : 0);
          const along = side >= q ? side - q : side;
          const length = edge % 2 ? depth : straight;
          const angle = Math.max(0, along - length) / radius;
          const dx =
              -length / 2 + Math.min(length, along) + radius * Math.sin(angle),
            dz = -(edge % 2 ? straight : depth) / 2 - radius * Math.cos(angle);
          const X =
            (i - x) * size +
            size / 2 +
            (edge === 0 ? dx : edge === 1 ? -dz : edge === 2 ? -dx : dz);
          const Z =
            (j - z) * size +
            size / 2 +
            centre +
            (edge === 0 ? dz : edge === 1 ? dx : edge === 2 ? -dz : -dx);
          const distanceX = X + 36 * (x - 11);
          const d2 = (px - X) ** 2 + (pz - Z) ** 2;
          if (d2 > 52 * 52) {
            a.detailed = false;
            continue;
          }

          const heading = ((dir - edge) * Math.PI) / 2 - angle;
          const delta = Math.atan2(px - X, pz - Z) - heading;
          a.turn +=
            ((a.talk || a.angry
              ? Math.atan2(Math.sin(delta), Math.cos(delta))
              : 0) -
              a.turn) *
            (1 - Math.exp(-dt * 9));
          a.X = X;
          a.Z = Z;
          a.heading = heading + a.turn;
          a.distance = d2;
          reactions.visit(a, dt);
          if (
            !a.fall &&
            d2 < best &&
            Math.abs(ctx.player.pos.y - root.position.y) < 1.3
          ) {
            best = d2;
            nearest = a;
          }
          const lateral = Math.abs(Z + 36 * (z + 2));
          a.floor =
            distanceX > 0 && distanceX < 108 && lateral < 6
              ? lateral > 3.8
                ? 0.083
                : 0.031
              : 0;
          if (closePeople && d2 < 36 ** 2) {
            // Spend detail along the camera sightline as well as around
            // the player's feet, especially at car chase-camera distances.
            const front = (X - px) * forward.x + (Z - pz) * forward.z;
            // Ease across the sightline and favour incumbent skeletons.
            // Tiny camera turns used to swap whole outfits at the pool limit.
            a.priority =
              d2 +
              520 * T.MathUtils.smoothstep(-front, 2, 8) +
              270 * T.MathUtils.smoothstep(lateral, 6, 12) -
              (a.detailed ? 65 : 0);
            nearby.push(a);
          } else {
            a.detailed = false;
            renderWalker(a, time);
          }
        }
      }
    reactions.finish();
    // Spend the finite skeleton pool on the nearest walkers first, regardless
    // of which parcel they came from. The rest retain their batched meshes.
    nearby.sort((a, b) => a.priority - b.priority);
    for (const a of nearby) {
      a.detailed = closePeople.draw(a, a.X, a.Z, a.heading, time, a.floor);
      if (!a.detailed) renderWalker(a, time);
    }
    for (const m of batches)
      if (m.count) {
        for (const attr of [m.instanceMatrix, m.instanceColor]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, m.count * attr.itemSize);
          attr.needsUpdate = true;
        }
      }
  }
  return {
    update,
    prompt() {
      if (nearest?.angry)
        return 'APOLOGISE · ' + nearest.profile.name.toUpperCase();
      return nearest
        ? (
            'Talk · ' +
            nearest.profile.name +
            ' · ' +
            nearest.profile.occupation
          ).toUpperCase()
        : null;
    },
    interact() {
      if (!nearest || nearest.fall) return false;
      if (nearest.angry) {
        nearest.angry = 0;
        nearest.talk = 1.4;
        ctx.hud.toast(nearest.profile.name + ' · Just leave me alone.', 2300);
        return true;
      }
      nearest.talk = 4;
      const p = nearest.profile;
      ctx.hud.toast(
        p.name + ' · ' + (nearest.chats++ % 2 ? p.history : p.line),
        4800,
      );
      return true;
    },
    dispose() {
      off?.();
      reactions.dispose();
      closePeople?.dispose();
      for (const m of batches) {
        m.removeFromParent();
        m.dispose();
        m.geometry.dispose();
        if (m.material !== fabric) m.material.dispose();
      }
      fabric.dispose();
      blocks.clear();
    },
  };
}
