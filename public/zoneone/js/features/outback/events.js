// The east road. Workers pay only on handoff. Hide the credit claim once
// resolved so a loop around the road cannot duplicate the reward.
import * as T from 'three';
import { paths } from './trail.js';
import { armSwing, cycle, solveLeg } from '../player/gait.js';

const roles = [
  ['Imani', 23, 1, -1.7, 0],
  ['Oni', 78, 1, 1.2, 3],
  ['Sal', 125, 1, -1.8, 2],
  ['Rook', 138, 1, 0.9, 1],
  ['Isi', 191, 0, -1, 3],
  ['Nori', 243, 1, -1.7, 0],
];
const fresh = () => ({
  first: 0,
  second: 0,
  confronted: 0,
  chase: 0,
  loot: 0,
  distance: 0,
  earned: 0,
});
export function encounters(ctx, root) {
  const { state, player, hud } = ctx;
  const trade = (state.trailTrade = fresh());
  const people = roles.map(([name, s, lane, offset, style]) => {
    const home = new T.Vector3(paths(s)[lane] + offset, 0, -s);
    return { name, style, home, pos: home.clone(), yaw: 0, phase: 0 };
  });
  const local = new T.Vector3(),
    aim = new T.Vector3();
  const line = (text) => hud.toast(text, 4000);
  let loading = false,
    disposed = false,
    mat;
  const token = new T.OctahedronGeometry(0.104);
  const amber = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1, 0.028) });
  const red = new T.MeshBasicMaterial({ color: new T.Color(3, 0.045, 0.025) });
  const neutral = new T.MeshBasicMaterial({ color: 0x2e374a });
  const silhouette = new T.CapsuleGeometry(0.24, 1.04, 4, 8);
  function add(mesh) {
    mesh.layers.set(ctx.layers.DYNAMIC);
    root.add(mesh);
    return mesh;
  }
  for (const p of people) {
    p.marker = add(new T.Mesh(token, amber));
    p.stand = add(new T.Mesh(silhouette, neutral));
    p.stand.position.copy(p.pos);
    p.stand.position.y = 0.8;
    p.stand.visible = p.marker.visible = false;
  }
  async function load() {
    loading = true;
    const [{ GLTFLoader }, { MeshoptDecoder }, { tailor, streetMaterial }] =
      await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
        import('../lens-lobby/commuters.js'),
      ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    try {
      if (disposed) return;
      mat = streetMaterial(ctx);
      // Rig one person per frame, including staggered loading on slower devices.
      for (const p of people) {
        if (disposed) break;
        Object.assign(p, tailor(scene, null, p.style, mat));
        add(p.actor);
        p.actor.name = p.name + ' · trail';
        p.actor.visible = false;
        p.stand.visible = false;
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    } finally {
      scene.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
          m.skeleton?.dispose();
        }
      });
    }
  }
  const updatePay = () => {
    trade.earned =
      8 * (trade.first === 2) +
      9 * (trade.second === 2) -
      (trade.chase === 1 ? trade.loot : 0);
  };
  const reset = () => {
    Object.assign(trade, fresh());
    people.forEach((p) => p.pos.copy(p.home));
  };
  const off = ctx.events.on('run:started', reset);
  const forget = ctx.run.persist('trailTrade', {
    get: () => ({ ...trade }),
    set: (d) => {
      reset();
      if (
        !d ||
        ![d.first, d.second, d.chase].every((n) => [0, 1, 2].includes(n))
      )
        return;
      const { first, second, chase } = d;
      Object.assign(trade, {
        first,
        second,
        chase,
        confronted: d.confronted & 3,
        loot:
          first === 2 && Number.isInteger(d.loot)
            ? Math.max(0, Math.min(4, d.loot))
            : 0,
        distance: Number.isFinite(d.distance)
          ? T.MathUtils.clamp(d.distance, 0, 39)
          : 0,
      });
      if (chase === 1) {
        const s = 138 + trade.distance;
        people[3].pos.set(paths(s)[1] + 0.9, 0, -s);
      }
      updatePay();
    },
  });
  function task(i) {
    switch (i) {
      case 0:
        return trade.first === 0
          ? 'IMANI · CARRY A WATER FILTER · 8 CR'
          : trade.first === 1
            ? 'ASK WHERE TO DELIVER'
            : null;
      case 1:
        return !(trade.confronted & 1) ? 'REFUSE THE ROAD LEVY' : null;
      case 2:
        return trade.first === 1
          ? 'SAL · DELIVER FILTER · +8 CR'
          : trade.second === 0
            ? 'SAL · TAKE LETTERS TO NORI · 9 CR'
            : trade.second === 1
              ? 'ASK ABOUT NORI'
              : null;
      case 3:
        return trade.chase === 1
          ? 'CATCH ROOK · RECOVER ' + trade.loot + ' CR'
          : null;
      case 4:
        return !(trade.confronted & 2) ? 'STAND YOUR GROUND' : null;
      case 5:
        return trade.second === 1
          ? 'NORI · HAND OVER LETTERS · +9 CR'
          : trade.second === 0
            ? 'ASK ABOUT WORK'
            : null;
    }
  }
  function nearest() {
    if (!root.visible || !player.enabled || !ctx.run.active || player.vehicle)
      return -1;
    local.copy(player.pos).sub(root.position);
    let j = -1,
      d = 2.7;
    people.forEach((p, i) => {
      const dist = p.pos.distanceTo(local);
      if (dist < d && task(i)) {
        j = i;
        d = dist;
      }
    });
    return j;
  }
  function interact() {
    const i = nearest();
    if (i < 0) return false;
    const old = trade.earned;
    if (i === 0) {
      trade.first = 1;
      line(
        'Imani · Sal needs this filter. Find her where the three roads meet.',
      );
    } else if (i === 1 || i === 4) {
      trade.confronted |= i === 1 ? 1 : 2;
      line(
        i === 1
          ? 'Oni · Fine. Try your luck with the pickpocket ahead.'
          : 'Isi · All right, keep moving.',
      );
    } else if (i === 2) {
      if (trade.first === 1) {
        trade.first = 2;
        line('Sal · A clean well at last. +8 CR · I have another job for you.');
      } else {
        trade.second = 1;
        line(
          'Sal · Take these letters to Nori at the last fork, just before the gate.',
        );
      }
    } else if (i === 3) {
      trade.chase = 2;
      line('Rook drops your purse · +' + trade.loot + ' CR recovered');
    } else if (trade.second === 1) {
      trade.second = 2;
      line(
        'Nori · They wrote back! The whole village will want to hear. +9 CR',
      );
    } else
      line('Nori · Find Sal back at the middle fork. She pays for deliveries.');
    updatePay();
    state.money += trade.earned - old;
    return true;
  }
  function update(dt, t) {
    if (!loading)
      load().catch((e) => console.warn('Trail actors unavailable', e));
    local.copy(player.pos).sub(root.position);
    for (const [i, p] of people.entries()) {
      const dist = local.distanceTo(p.pos);
      const rough = i === 1 || i === 4,
        active = rough && task(i);
      const thief = i === 3;
      const model = p.actor || p.stand;
      const hot = !player.vehicle && dist < 8 && active;
      if (hot && !p.warned) {
        line(
          i === 1
            ? 'Oni · Pay us for this road, stranger.'
            : 'Isi · What have you got in that bag?',
        );
        p.warned = true;
      }
      if (!hot) p.warned = false;
      if (
        thief &&
        !player.vehicle &&
        dist < 3.2 &&
        trade.first === 2 &&
        trade.chase === 0 &&
        state.money > 0 &&
        ctx.run.active
      ) {
        trade.loot = Math.min(4, state.money);
        trade.chase = 1;
        state.money -= trade.loot;
        updatePay();
        line(
          'Rook stole ' +
            trade.loot +
            ' CR · Follow the red signal and press E to recover it.',
        );
      }
      aim.copy(p.home);
      const fleeing = thief && trade.chase === 1;
      if (fleeing) {
        trade.distance = Math.min(39, trade.distance + dt * 3.15);
        const s = 138 + trade.distance;
        aim.set(paths(s)[1] + 0.9, 0, -s);
      } else if (hot && p.home.distanceTo(local) < 9) {
        aim.copy(local);
        aim.y = 0;
      }
      // Keep the doorway clear for a car passing either way. At the two
      // narrow stalls the traders wait by the awning rather than inside it.
      const yielding = player.vehicle && dist < 37 && i !== 4;
      if (yielding) {
        if (i === 0 || i === 5) {
          aim.x = 2.24;
          aim.z = i === 0 ? -21.45 : -241.8;
        } else {
          aim.x = paths(-aim.z)[1] + (i === 2 ? -3.16 : 3.32);
        }
      }
      const dx = aim.x - p.pos.x,
        dz = aim.z - p.pos.z,
        d = Math.hypot(dx, dz);
      const step = Math.min(
        Math.max(0, d - (hot ? 1.32 : 0)),
        dt * (yielding ? 4.1 : fleeing ? 3.5 : 2.1),
      );
      if (step > 0) {
        p.pos.x += (step * dx) / d;
        p.pos.z += (step * dz) / d;
      }
      model.visible = dist < 42;
      p.marker.visible = (fleeing || dist < 26) && !!task(i);
      p.marker.material = rough || thief ? red : amber;
      p.marker.position.copy(p.pos);
      p.marker.position.y = 2.22 + 0.063 * Math.sin(t * 3);
      p.marker.rotation.y = t;
      if (!model.visible) continue;
      model.position.copy(p.pos);
      if (!p.actor) {
        model.position.y += 0.8;
        continue;
      }
      const walking = step > 0.0001;
      const yaw = walking
        ? Math.atan2(dx, dz)
        : Math.atan2(local.x - p.pos.x, local.z - p.pos.z);
      p.yaw +=
        Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) *
        Math.min(1, dt * 10);
      model.rotation.y = p.yaw;
      const b = p.parts;
      p.phase += (step * Math.PI) / (fleeing ? 0.96 : 0.68);
      const run = fleeing && walking ? 1 : 0;
      b.Spine.rotation.x = run * 0.19 + 0.018 * Math.sin(t + i);
      for (const side of [-1, 1]) {
        const k = side > 0 ? 'R' : 'L';
        const [sweep, lift] = cycle(p.phase + (side > 0 ? Math.PI : 0), run);
        const { hip, knee, roll } = solveLeg(
          0.82 - (walking ? lift * (0.11 + 0.15 * run) : 0),
          side * 0.015,
          walking ? sweep * 0.31 : 0,
        );
        b[k + 'Hip'].rotation.set(hip, 0, roll);
        b[k + 'Knee'].rotation.x = knee;
        b[k + 'Ankle'].rotation.x = -hip - knee;
        const swing = armSwing(p.phase, side, walking ? 1 : 0, run, 1);
        b[k + 'Shoulder'].rotation.set(
          hot ? -0.69 : swing.shoulder,
          0,
          side * (hot ? 0.7 : 0.12),
        );
        b[k + 'Elbow'].rotation.x = hot
          ? -0.7
          : -0.24 + swing.elbow - 0.57 * run;
      }
    }
  }
  return {
    update,
    prompt() {
      return task(nearest()) || null;
    },
    interact,
    dispose() {
      disposed = true;
      off();
      forget();
      for (const p of people) {
        p.marker.removeFromParent();
        p.stand.removeFromParent();
        p.actor?.removeFromParent();
        p.actor?.geometry.dispose();
        p.actor?.skeleton.dispose();
      }
      for (const m of [token, silhouette, neutral, amber, red, mat])
        m?.dispose();
    },
  };
}
