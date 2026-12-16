// The Low Tide Alliance. A field crew works on two remote switches while
// the player operates the near terminals. All positions are parcel-local.
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { stops } from './towns/stops.js';
import { ledger, chapters } from './rebels/contracts.js';

const targets = [
  [24, 20],
  [30, 7],
  [23, 5],
];
const team = [
  [
    [24, 20],
    [26, 21],
  ],
  [
    [28, 9],
    [32, 9],
  ],
  [
    [22, 7],
    [25, 7],
  ],
  [
    [24, 20],
    [26, 21],
  ],
];

function camp(ctx) {
  const root = new T.Group(),
    actors = [];
  root.name = 'Low Tide Alliance';
  ctx.scene.add(root);
  root.visible = false;
  const unit = new T.BoxGeometry();
  const iron = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      color: 0x293337,
      metalness: 0.57,
      roughness: 0.44,
    }),
  );
  const brass = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      color: 0xb96630,
      metalness: 0.36,
      roughness: 0.53,
    }),
  );
  const glow = new T.MeshBasicMaterial({ color: new T.Color(2.5, 0.69, 0.04) });
  const done = new T.MeshBasicMaterial({ color: new T.Color(0.05, 1.2, 0.84) });
  const shape = (mat, x, y, z, w, h, d) => {
    const m = new T.Mesh(unit, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.layers.set(ctx.layers.EXTERIOR);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };
  // Two radio cabinets, weather hoods, cooling fins and paired status lights.
  const lamps = targets.slice(1).map(([x, z]) => {
    shape(iron, x, 0.69, z, 0.82, 1.38, 0.51);
    shape(brass, x, 1.4, z, 0.94, 0.07, 0.68);
    shape(brass, x + 0.28, 1.86, z - 0.12, 0.03, 0.91, 0.03);
    for (let i = 0; i < 4; i++)
      shape(brass, x, 0.24 + i * 0.087, z + 0.26, 0.58, 0.033, 0.07);
    shape(iron, x, 0.94, z + 0.275, 0.71, 0.44, 0.11);
    return shape(glow, x, 1.01, z + 0.34, 0.48, 0.105, 0.036);
  });
  shape(iron, 24, 1.76, 19, 0.06, 3.52, 0.06);
  shape(brass, 24.73, 3.13, 19, 1.45, 0.73, 0.048);
  for (const d of [-1, 1])
    shape(glow, 24.72 + d * 0.17, 3.13, 19, 0.39, 0.087, 0.068).rotation.z =
      d * 0.53;
  const marker = shape(glow, 24, 2.57, 20, 0.19, 0.19, 0.19);
  marker.rotation.z = Math.PI / 4;
  let disposed = false,
    material;
  async function load() {
    const [{ GLTFLoader }, { MeshoptDecoder }, { tailor, streetMaterial }] =
      await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
        import('./lens-lobby/commuters.js'),
      ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    try {
      if (disposed) return;
      material = streetMaterial(ctx);
      for (let i = 0; i < 2; i++) {
        const a = tailor(scene, null, i * 2, material);
        a.actor.name = ['Neema · Low Tide', 'Kito · Low Tide'][i];
        a.actor.layers.set(ctx.layers.EXTERIOR);
        root.add(a.actor);
        actors.push(a);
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
  load().catch((e) => console.warn('Low Tide crew unavailable', e));
  let current = -1;
  return {
    root,
    animate(id, stage, p, dt, t) {
      marker.visible = stage !== 3;
      const [x, z] = targets[stage % 3];
      marker.position.set(
        x,
        stage === 0 ? 2.3 : 2.15 + 0.09 * Math.sin(t * 3),
        z,
      );
      marker.rotation.y = t;
      lamps.forEach((m, i) => {
        m.material = stage > i + 1 ? done : glow;
      });
      let ready = actors.length === 2;
      for (let i = 0; i < actors.length; i++) {
        const { actor, parts: b } = actors[i],
          pos = actor.position;
        const [tx, tz] = team[stage][i];
        if (current !== id || !actor.userData.arrived) {
          pos.set(tx, 0, tz);
          actor.userData.arrived = true;
        }
        const dx = tx - pos.x,
          dz = tz - pos.z,
          d = Math.hypot(dx, dz);
        const walking = d > 0.04,
          working = !walking && stage > 0 && stage < 3;
        if (walking) {
          ready = false;
          const step = Math.min(1, (dt * (2.65 + i * 0.2)) / d);
          pos.x += dx * step;
          pos.z += dz * step;
        }
        const yaw = walking
          ? Math.atan2(dx, dz)
          : working
            ? Math.atan2(x - pos.x, z - pos.z)
            : Math.atan2(p.x - pos.x, p.z - pos.z);
        actor.rotation.y +=
          Math.atan2(
            Math.sin(yaw - actor.rotation.y),
            Math.cos(yaw - actor.rotation.y),
          ) * Math.min(1, dt * 12);
        b.Spine.rotation.x = working ? 0.28 : 0.025 * Math.sin(t + i);
        for (const s of [-1, 1]) {
          const k = s > 0 ? 'R' : 'L',
            stride = walking ? s * Math.sin(t * 10 + i) : 0;
          b[k + 'Hip'].rotation.x = 0.44 * stride;
          b[k + 'Knee'].rotation.x = Math.max(0, -stride) * 0.49;
          b[k + 'Shoulder'].rotation.x = working
            ? -0.79 + 0.15 * Math.sin(t * 4 + s)
            : -0.36 * stride;
          b[k + 'Elbow'].rotation.x = working ? -0.57 : -0.24;
        }
      }
      current = id;
      return ready;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const a of actors) {
        a.actor.geometry.dispose();
        a.actor.skeleton.dispose();
      }
      for (const m of [unit, iron, brass, glow, done, material]) m?.dispose();
    },
  };
}

registerSystem({
  id: 'rebels',
  init(ctx) {
    const { state, player, hud } = ctx;
    const { book, act, restore } = ledger();
    state.rebels = book;
    const panel = hud.addPanel(document.createElement('div'), { slot: 'tl' });
    panel.style.cssText =
      'background:#111a20df;color:#f2ddad;padding:8px 12px;border-left:3px solid #f39642;max-width:min(420px,75vw)';
    panel.hidden = true;
    let hub,
      prompt = null,
      id = -1,
      last = '';
    const local = new T.Vector3();
    const reset = ctx.events.on('run:started', () => {
      restore();
      id = -1;
      prompt = null;
      hub?.dispose();
      hub = null;
      panel.hidden = true;
      last = '';
    });
    const forget = ctx.run.persist('rebels', {
      get: () => ({ member: book.member, stages: book.stages.slice() }),
      set: restore,
    });
    this.update = (_, dt, t) => {
      const w = state.wilds;
      const station =
        w?.inside && stops.find((s) => s.x === w.x && s.z === w.z);
      prompt = null;
      if (!station) {
        if (hub) hub.root.visible = false;
        panel.hidden = true;
        id = -1;
        return;
      }
      id = station.id;
      hub ??= camp(ctx);
      hub.root.visible = true;
      hub.root.position.copy(w.base);
      local.copy(player.pos).sub(w.base);
      const n = book.stages[id],
        chapter = chapters[id],
        active = n === 1 || n === 2;
      const ready = hub.animate(id, n, local, dt, t);
      const [x, z] = targets[n % 3];
      const dist = Math.hypot(local.x - x, local.z - z, local.y);
      panel.hidden = (!active && dist > 14) || n === 3;
      const label =
        n === 0
          ? book.member
            ? 'TAKE JOB · ' + chapter[0]
            : 'JOIN THE LOW TIDE ALLIANCE'
          : chapter[n];
      if (!panel.hidden) {
        const text = active
          ? 'LOW TIDE · ' +
            chapter[0] +
            ' · ' +
            label +
            ' · ' +
            Math.ceil(dist) +
            ' m' +
            (ready ? '' : ' · Crew moving')
          : 'NEEMA · REBEL ALLIANCE · ' + Math.ceil(dist) + ' m';
        if (text !== last) {
          last = text;
          panel.textContent = text;
        }
      }
      if (
        n !== 3 &&
        dist < 2.35 &&
        ready &&
        !state.railway?.riding &&
        player.enabled &&
        player.grounded &&
        !player.vehicle &&
        !player.bicycle &&
        !player.skate &&
        ctx.run.active
      )
        prompt = label.toUpperCase();
    };
    this.prompt = () => prompt;
    this.onInteract = () => {
      if (!prompt || id < 0) return false;
      const n = book.stages[id],
        chapter = chapters[id];
      if (!act(id, n, true)) return false;
      prompt = null;
      if (n === 2) {
        state.money = (state.money || 0) + chapter[4];
        const count = book.stages.filter((v) => v === 3).length;
        hud.toast(
          chapter[3] +
            ' +' +
            chapter[4] +
            ' CR · ' +
            (count === 3 ? 'LOW TIDE · CREW LEAD' : count + '/3'),
          6000,
        );
      } else
        hud.toast(
          n === 0
            ? 'Neema · Follow us to the amber signal. We need three pairs of hands.'
            : 'Kito · First link live. Follow us to the second relay.',
          4200,
        );
      return true;
    };
    this.dispose = () => {
      reset();
      forget();
      panel.remove();
      hub?.dispose();
      delete state.rebels;
    };
  },
});
