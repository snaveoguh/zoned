import * as T from 'three';
import { paths } from './trail.js';
import { bend, SCALE } from '../robodog/gait.js';

const tau = Math.PI * 2;
const down = new T.Vector3(0, -1, 0);

// A pair of patrols shares the original Sentinel GLB. Follow Kilima's lane
// curves instead of interpolating across the huts at the bends.
export function hounds(ctx, root) {
  const actors = [];
  const owned = new Set();
  const local = new T.Vector3(),
    axis = new T.Vector3(),
    hinge = new T.Vector3();
  const hip = new T.Vector3(),
    paw = new T.Vector3(),
    joint = new T.Vector3();
  const dummy = new T.Object3D();
  let disposed = false,
    grace = 0;
  function add(id, scene) {
    const unit = new T.Group();
    unit.name = 'Kilima hound ' + (id + 1);
    const paint = ctx.patchMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.53,
        metalness: 0.27,
        emissive: 0x130f18,
      }),
    );
    const glow = new T.MeshBasicMaterial();
    const body = new T.Mesh(scene.getObjectByName('Keel').geometry, paint);
    const head = new T.Mesh(scene.getObjectByName('Scanner').geometry, paint);
    body.scale.setScalar(SCALE);
    body.add(head);
    head.position.set(0, 0.29, 0.4);
    unit.add(body);
    const legs = ['Femur', 'Tibia', 'Sole'].map((name) => {
      const batch = new T.InstancedMesh(
        scene.getObjectByName(name).geometry,
        paint,
        4,
      );
      batch.frustumCulled = false;
      unit.add(batch);
      owned.add(batch);
      return batch;
    });
    const eye = new T.Mesh(new T.BoxGeometry(0.311, 0.043, 0.033), glow);
    eye.position.set(0, 0.019, 0.303);
    head.add(eye);
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.25, 2.75).rotateX(-Math.PI / 2),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `
        varying vec2 q;
        void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 q;
        void main(){gl_FragColor=vec4(.025,.019,.044,.54*exp(-15.*dot(q,q)));}`,
      }),
    );
    shadow.position.y = 0.027;
    unit.add(shadow);
    unit.traverse((o) => {
      o.layers.set(ctx.layers.DYNAMIC);
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = o.material === paint;
        owned.add(o.geometry);
        owned.add(o.material);
      }
    });
    root.add(unit);
    actors.push({ id, unit, body, head, legs, glow });
  }
  function reset() {
    grace = 0;
    for (const a of actors) {
      const s = a.id ? 154 : 26;
      Object.assign(a, {
        s,
        lane: a.id ? -0.66 : 0.6,
        dir: a.id ? 1 : -1,
        phase: 0,
        stun: 0,
        side: 1,
        retreat: 0,
      });
      a.unit.position.set(paths(s)[1] + a.lane, 0, -s);
      a.unit.rotation.y = a.id ? Math.PI : 0;
    }
  }
  const off = ctx.events.on('run:started', reset);
  import('three/addons/loaders/GLTFLoader.js')
    .then(({ GLTFLoader }) =>
      new GLTFLoader().loadAsync('./assets/robodog/sentinel.glb'),
    )
    .then(({ scene }) => {
      scene.traverse((o) => {
        if (o.isMesh) {
          o.material.dispose();
          if (disposed) o.geometry.dispose();
          else owned.add(o.geometry);
        }
      });
      if (disposed) return;
      add(0, scene);
      add(1, scene);
      reset();
      for (const a of actors) pose(a, 0);
    })
    .catch((error) => console.error('Kilima hounds', error));

  function pose(a, time) {
    const { body, head, phase, legs, glow } = a;
    const settle = Math.min(1, a.stun * 3);
    const kick = settle * Math.sin(a.stun * 14) * a.side;
    body.position.y =
      0.64 * SCALE + 0.036 * Math.sin(phase * 2) - 0.46 * settle;
    body.rotation.set(
      0.043 * Math.sin(phase) + 0.14 * settle,
      0,
      0.06 * Math.cos(phase) + 0.32 * kick,
    );
    head.rotation.set(
      0.21 + 0.35 * settle,
      Math.sin(2 * time + a.id) * 0.54,
      -kick * 0.3,
    );
    glow.color.setRGB(
      a.stun ? 0.16 : 5 + 2 * Math.sin(time * 5),
      a.stun ? 0.15 : a.id ? 1.7 : 0.19,
      0.045,
    );
    // Alternating diagonal pairs. The planted half of each step travels
    // backward by the chassis displacement while the swing clears the soil.
    dummy.scale.setScalar(SCALE);
    for (let i = 0; i < 4; i++) {
      const side = i & 1 ? 1 : -1,
        end = i < 2 ? 1 : -1;
      const t = (phase / tau + (side === end ? 0.5 : 0)) % 1;
      const u = Math.max(0, 2 * t - 1);
      const reach =
        t < 0.5 ? 0.5 - 2 * t : T.MathUtils.smoothstep(u, 0, 1) - 0.5;
      hip
        .set(side * 0.245 * SCALE, 0, end * 0.32 * SCALE)
        .applyQuaternion(body.quaternion)
        .add(body.position);
      paw.set(
        side * 0.47,
        0.063 * SCALE + 0.212 * Math.sin(Math.PI * u) ** 2 * (1 - settle),
        end * 0.54 + 0.79 * reach,
      );
      axis.subVectors(paw, hip);
      const h = bend(axis.length());
      axis.normalize();
      hinge.set(0, 0, -end);
      hinge.addScaledVector(axis, -hinge.dot(axis)).normalize();
      joint.lerpVectors(hip, paw, 0.5).addScaledVector(hinge, h);
      for (let link = 0; link < 3; link++) {
        dummy.position.copy(link === 0 ? hip : link === 1 ? joint : paw);
        if (link === 2) dummy.quaternion.identity();
        else
          dummy.quaternion.setFromUnitVectors(
            down,
            axis
              .subVectors(link === 0 ? joint : paw, dummy.position)
              .normalize(),
          );
        dummy.updateMatrix();
        legs[link].setMatrixAt(i, dummy.matrix);
      }
    }
    for (const batch of legs) batch.instanceMatrix.needsUpdate = true;
  }
  function player() {
    local.copy(ctx.player.pos).sub(root.position);
    return (
      ctx.run.active &&
      !ctx.run.dying &&
      ctx.player.enabled &&
      !ctx.player.vehicle &&
      ctx.state.outback?.active &&
      Math.abs(local.y) < 1.25
    );
  }
  function strike(beat = 1, style = 'straight') {
    if (!player()) return false;
    const a = actors.find(
      (a) => a.unit.position.distanceToSquared(local) < 2.45 ** 2,
    );
    if (!a) return false;
    a.stun = beat === 3 ? 3.85 : 1.95;
    a.side = style === 'left' ? -1 : 1;
    a.retreat = 1.2;
    grace = Math.max(grace, 3);
    ctx.sound.burst(130, 2, 0.15, 0.22);
    return true;
  }
  function update(dt, time) {
    const active = player();
    if (!ctx.run.active || !ctx.state.awake || ctx.state.hud?.paused) dt = 0;
    grace = Math.max(0, grace - dt);
    for (const a of actors) {
      const pos = a.unit.position;
      const near = Math.abs(local.z + a.s) < 7;
      a.stun = Math.max(0, a.stun - dt);
      if (!a.stun && dt > 0) {
        const ds =
          (dt * (near ? 3.4 : 2.55)) /
          Math.hypot(1, paths(a.s + 0.5)[1] - paths(a.s - 0.5)[1]);
        const lo = a.id ? 118 : 10,
          hi = a.id ? 254 : 135;
        if (a.retreat > 0) {
          a.dir = pos.z > local.z ? -1 : 1;
          a.retreat = Math.max(0, a.retreat - dt);
        }
        if (a.s <= lo) a.dir = 1;
        if (a.s >= hi) a.dir = -1;
        a.s += ds * a.dir;
        const center = paths(a.s)[1];
        // Peel away from traffic well before a fast car reaches the dog.
        // Hold at the lane edge while the driver takes the hairpin.
        const yielding = ctx.player.vehicle && Math.abs(local.z + a.s) < 38;
        const offset = yielding
          ? (a.id ? -1 : 1) * (a.s < 32 || a.s > 234 ? 1.86 : 3.4)
          : near && active && !grace
            ? T.MathUtils.clamp(local.x - center, -1.7, 1.7)
            : a.id
              ? -0.66
              : 0.6;
        a.lane += (offset - a.lane) * (1 - Math.exp(-3 * dt));
        const x = center + a.lane,
          z = -a.s;
        const turn = Math.atan2(x - pos.x, z - pos.z) - a.unit.rotation.y;
        a.unit.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
        a.phase =
          (a.phase + (tau * Math.hypot(x - pos.x, z - pos.z)) / 1.58) % tau;
        pos.set(x, 0, z);
        if (
          active &&
          !grace &&
          ctx.player.grounded &&
          pos.distanceToSquared(local) < 1.06 ** 2
        ) {
          grace = 6;
          a.retreat = 1.3;
          ctx.state.outback.trip();
        }
      }
      a.unit.visible = Math.abs(pos.z - local.z) < 89;
      if (a.unit.visible) pose(a, time);
    }
  }
  function dispose() {
    disposed = true;
    off();
    for (const a of actors) a.unit.removeFromParent();
    for (const item of owned) item.dispose();
    actors.length = 0;
  }
  return { actors, update, strike, dispose };
}
