// Three neighbours at the last call. Pose in the worker's spine coordinates
// so either seated guest can lift a cup while turning to listen.
import * as T from 'three';

const seats = [
  ['Rafi', 1, 7.55, -23.2, Math.PI - 0.55],
  ['Deka', 2, 10.45, -23.2, Math.PI + 0.62],
  ['Pili', 3, 9, -24.64, 0],
];
const rumours = [
  'Rafi · The Night Loom ferry came in empty. Someone kept the passenger list.',
  'Deka · Sal has a box of letters at the middle fork. She pays for a runner.',
  'Pili · Watch your purse past the well. Rook always takes the middle road.',
];

// The carbon copy was folded under the road-facing foot of the mill.
function transferSlip(layer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffe9ab';
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#88280f';
  g.fillRect(0, 0, 512, 55);
  g.fillStyle = '#fff3d0';
  g.font = 'bold 31px monospace';
  g.fillText('MIDNIGHT TRANSIT   07', 20, 38);
  g.fillStyle = '#241614';
  g.font = 'bold 52px monospace';
  g.fillText('NORA', 18, 119);
  g.font = 'bold 28px monospace';
  g.fillText('MIDWIFE  /  ZONE 1', 20, 159);
  g.fillText('2140.10.13', 20, 213);
  for (let j = 0; j < 22; j++)
    g.fillRect(370 + j * 6, 73, 1 + ((j * 7) % 5), 158);
  for (let j = 0; j < 16; j++) g.fillRect(353, 58 + j * 13, 2, 7);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const paper = new T.PlaneGeometry(0.36, 0.18, 6, 1);
  const v = paper.attributes.position;
  for (let i = 0; i < v.count; i++) v.setZ(i, Math.abs(v.getX(i)) * 0.12);
  const slip = new T.Mesh(
    paper,
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  slip.layers.set(layer);
  slip.position.set(-5.14, 0.032, -30.08);
  slip.rotation.set(-Math.PI / 2, 0, -0.57);
  slip.name = 'Night transit · carbon copy';
  return slip;
}

export function patrons(ctx, root) {
  const { player, state, hud } = ctx;
  const group = new T.Group();
  group.name = 'Kilima · Last call';
  root.add(group);
  let disposed = false,
    loading = false,
    material,
    cupMat,
    drinkMat;
  let round = 0;
  const local = new T.Vector3(),
    people = [];
  const slip = transferSlip(ctx.layers.DYNAMIC);
  group.add(slip);
  const setStub = (n) => {
    state.outback.stub = n;
    slip.visible = n === 1;
  };
  const forget = ctx.run.persist('outback-stub', {
    get: () => state.outback.stub,
    set: (n) => setStub(n === 1 || n === 2 ? n : 0),
  });
  const reset = () => {
    setStub(0);
    state.tipsy = 0;
    round = 0;
  };
  reset();
  const off = ctx.events.on('run:started', reset);
  const cupGeo = new T.CylinderGeometry(0.046, 0.033, 0.116, 18);
  const teaGeo = new T.CylinderGeometry(0.041, 0.041, 0.003, 18);
  const layer = ctx.layers.DYNAMIC;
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
      material = streetMaterial(ctx);
      cupMat = ctx.patchMaterial(
        new T.MeshStandardMaterial({
          color: 0xffd29b,
          metalness: 0.28,
          roughness: 0.33,
        }),
      );
      drinkMat = ctx.patchMaterial(
        new T.MeshStandardMaterial({ color: 0x733011, roughness: 0.18 }),
      );
      for (const [name, id, x, z, yaw] of seats) {
        if (disposed) break;
        const a = tailor(scene, null, id, material);
        const { actor, parts: b } = a;
        actor.name = name + ' · Last call';
        actor.layers.set(layer);
        actor.rotation.y = yaw;
        const seated = name !== 'Pili';
        actor.position.set(x, seated ? 0.837 - 0.925 * actor.scale.y : 0, z);
        if (seated) {
          for (const s of [-1, 1]) {
            const k = s > 0 ? 'R' : 'L';
            b[k + 'Hip'].rotation.set(-1.31, 0, s * 0.18);
            b[k + 'Knee'].rotation.x = 1.53;
            b[k + 'Ankle'].rotation.x = -0.14;
          }
          const cup = new T.Mesh(cupGeo, cupMat),
            drink = new T.Mesh(teaGeo, drinkMat);
          cup.layers.set(layer);
          drink.layers.set(layer);
          cup.castShadow = cup.receiveShadow = true;
          // Wrist's local -Y follows the fingers. Rotate the tumbler back
          // upright so the ceramic remains locked in the palm throughout.
          cup.position.set(-0.051, -0.073, 0);
          cup.rotation.x = Math.PI / 2;
          drink.position.y = 0.059;
          cup.add(drink);
          b.RWrist.add(cup);
        }
        people.push(a);
        group.add(actor);
        await new Promise((r) => requestAnimationFrame(r));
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

  const down = new T.Vector3(0, -1, 0),
    axis = new T.Vector3(),
    bend = new T.Vector3(),
    target = new T.Vector3(),
    offset = new T.Vector3();
  const grip = new T.Quaternion(),
    inverse = new T.Quaternion(),
    xAxis = new T.Vector3(1, 0, 0);
  function sip(b, raise, tilt) {
    // Inner rim touches the moving lower lip. Roll about this contact.
    const angle = -0.92 * tilt;
    grip.setFromAxisAngle(xAxis, angle);
    target
      .set(0, 0.041, 0.088)
      .applyQuaternion(b.Skull.quaternion)
      .add(b.Skull.position);
    target.sub(offset.set(0, 0.058, -0.046).applyQuaternion(grip));
    target.lerp(offset.set(0.17, 0.275, 0.329), 1 - raise);
    target.z += 0.104 * raise * (1 - raise) * 4;
    grip.setFromAxisAngle(xAxis, angle - Math.PI / 2);
    target
      .sub(offset.set(-0.051, -0.073, 0).applyQuaternion(grip))
      .sub(b.RShoulder.position);
    const a = b.RElbow.position.length(),
      c = b.RWrist.position.length();
    const d = T.MathUtils.clamp(
      target.length(),
      Math.abs(a - c) + 0.001,
      a + c - 0.001,
    );
    axis.copy(target).normalize();
    const projection = (d * d + a * a - c * c) / (2 * d);
    bend.set(0.74, -1, 0.22);
    bend
      .addScaledVector(axis, -bend.dot(axis))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, a * a - projection * projection)))
      .addScaledVector(axis, projection);
    b.RShoulder.quaternion.setFromUnitVectors(
      down,
      offset.copy(bend).normalize(),
    );
    inverse.copy(b.RShoulder.quaternion).invert();
    target.copy(axis).multiplyScalar(d).sub(bend).normalize();
    b.RElbow.quaternion.setFromUnitVectors(down, target).premultiply(inverse);
    b.RWrist.quaternion
      .setFromUnitVectors(down, target)
      .invert()
      .multiply(grip);
  }
  function pose({ parts: b }, i, t) {
    const u = t + i * 3.81;
    const phase = u % 8.6;
    const ease = T.MathUtils.smoothstep;
    const raise = ease(phase, 1, 2.32) * (1 - ease(phase, 3.61, 4.97));
    const tilt = ease(phase, 2.3, 2.75) * (1 - ease(phase, 3.12, 3.56));
    const talk = (1 - raise) * ease(Math.sin(u * 1.31), -0.15, 0.48);
    const glance =
      i === 2
        ? 0.57 * Math.sin(t * 0.83)
        : (i === 0 ? 1 : -1) * (0.31 - 0.74 * talk);
    b.Spine.rotation.set(
      (i === 2 ? 0.22 : 0.116) + 0.037 * Math.sin(u * 1.8) - 0.09 * raise,
      glance * 0.42,
      0.025 * Math.cos(u * 2),
    );
    b.Skull.rotation.set(
      -0.08 - 0.18 * tilt + 0.054 * talk * Math.sin(7 * u),
      glance * (1 - raise),
      0.062 * Math.sin(u),
    );
    b.LShoulder.rotation.set(-0.24 - 0.45 * talk, 0, -0.22 - 0.23 * talk);
    b.LElbow.rotation.x = -0.49 - 0.64 * talk - 0.2 * Math.sin(5 * u) * talk;
    if (i === 2) {
      b.RShoulder.rotation.set(-0.57, 0.18, 0.13);
      b.RElbow.rotation.x = -0.63 - 0.25 * Math.sin(u * 2.42);
    } else sip(b, raise, tilt);
  }
  function near(pump = false) {
    local.copy(player.pos).sub(root.position);
    return (
      root.visible &&
      player.enabled &&
      player.grounded &&
      !player.bicycle &&
      !player.skate &&
      !player.vehicle &&
      ctx.run.active &&
      (pump
        ? state.outback.stub === 1 &&
          local.distanceToSquared(slip.position) < 6.25
        : Math.hypot(local.x - 9, local.y, local.z + 23.25) < 1.65)
    );
  }
  return {
    update(dt, t) {
      state.tipsy =
        Number.isFinite(state.tipsy) && Number.isFinite(dt)
          ? T.MathUtils.clamp(state.tipsy - Math.max(0, dt), 0, 15)
          : 0;
      local.copy(player.pos).sub(root.position);
      group.visible = Math.hypot(local.x - 9, local.z + 24) < 44;
      if (!group.visible) return;
      if (slip.visible)
        slip.material.color.setScalar(1.8 + 0.64 * Math.sin(t * 3));
      if (!loading)
        load().catch((e) => console.warn('Bar staff unavailable', e));
      people.forEach((a, i) => pose(a, i, t));
    },
    prompt() {
      if (near(true)) return 'PICK UP TRANSIT STUB';
      if (!near()) return null;
      if (state.outback.stub === 1 && !state.tipsy)
        return 'ASK ABOUT THE WIND PUMP';
      return state.tipsy > 0
        ? 'LISTEN TO THE TABLE'
        : 'JOIN THE TABLE · HOUSE BREW';
    },
    interact() {
      if (near(true)) {
        setStub(2);
        hud.toast(
          'Night transit · NORA, MIDWIFE · Zone 1 · Last night. She was on that ferry.',
          6800,
        );
        return true;
      }
      if (!near()) return false;
      if (!state.outback.stub && state.tipsy > 0) {
        setStub(1);
        hud.toast(
          'Rafi · A midwife’s ferry stub blew under the wind pump across the road.',
          7600,
        );
        return true;
      }
      if (state.outback.stub === 1 && !state.tipsy) {
        hud.toast(
          'Rafi · Across the road, under the first wind pump toward the gate.',
          6200,
        );
        return true;
      }
      if (state.tipsy > 0) hud.toast(rumours[round++ % rumours.length], 4700);
      else {
        state.tipsy = 15;
        hud.toast(
          'Pili · First cup is on the house. Stay for the gossip.',
          3900,
        );
      }
      return true;
    },
    dispose() {
      disposed = true;
      off();
      forget();
      slip.geometry.dispose();
      slip.material.map.dispose();
      slip.material.dispose();
      reset();
      group.removeFromParent();
      for (const { actor } of people) {
        actor.geometry.dispose();
        actor.skeleton.dispose();
      }
      for (const a of [cupGeo, teaGeo, cupMat, drinkMat, material])
        a?.dispose();
    },
  };
}
