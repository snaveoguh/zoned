// The clerk, potter and tide reader on the tree settlement's high walk.
// All public positions stay in deck coordinates for the interaction system.
import * as T from 'three';
import { character } from '../catalog/people.js';
import { streetMaterial, tailor } from '../lens-lobby/commuters.js';
import { armSwing, cycle, solveLeg } from '../player/gait.js';

function fit(scene, entry, i, mat, container, layer) {
  const c = entry.character;
  const { actor, parts } = tailor(scene, null, c.id, mat);
  actor.name = c.name;
  actor.scale.set(c.width, c.height, 0.98);
  actor.layers.set(layer);
  const { skinIndex, skinWeight, position, color } = actor.geometry.attributes;
  const pants = new T.Color(c.trousers);
  for (let j = 0; j < color.count; j++) {
    const joint = actor.skeleton.bones[skinIndex.getX(j)];
    // Transfer the lower hem to the corresponding thigh so the walking
    // stride pulls the cloth with it rather than passing through the skirt.
    if (i > 0 && joint.name === 'Spine' && position.getY(j) < 0.94) {
      const x = position.getX(j);
      const w =
        0.93 *
        T.MathUtils.smoothstep(Math.abs(x), 0, 0.096) *
        T.MathUtils.smoothstep(0.94 - position.getY(j), 0, 0.125);
      skinIndex.setY(
        j,
        actor.skeleton.bones.indexOf(parts[x > 0 ? 'RHip' : 'LHip']),
      );
      skinWeight.setXY(j, 1 - w, w);
    }
    if (joint.name.endsWith('Hip') || joint.name.endsWith('Knee'))
      color.setXYZ(j, pants.r, pants.g, pants.b);
  }
  parts.Skull.scale.x = c.face === 'angular' ? 0.93 : 1.049;
  actor.position.copy(entry.position);
  container.add(actor);
  entry.actor = actor;
  entry.parts = parts;
}
function pose(entry, i, time, dt, viewer) {
  const { actor, parts: b, position: p, character: c } = entry;
  const near = viewer.distanceToSquared(p) < 7.84;
  entry.attention = T.MathUtils.damp(entry.attention, near ? 1 : 0, 5, dt);
  entry.ack = Math.max(0, entry.ack - dt);
  const talk = Math.sin(entry.ack * 8) * Math.min(1, entry.ack * 3);
  const focus = entry.attention;
  const breath = Math.sin(time * 1.57 + c.id);
  const move = i === 2 ? 1 - focus : 0;
  let yaw = i === 0 ? Math.PI : -1.88;
  if (i === 2) {
    const distance = dt * move * c.stride;
    entry.angle += distance / 4.78;
    entry.phase = (entry.phase + (distance * Math.PI) / 0.62) % (Math.PI * 2);
    p.set(4.78 * Math.cos(entry.angle), 24, 4.78 * Math.sin(entry.angle));
    yaw = -entry.angle;
  }
  const a = entry.phase;
  const rel = Math.atan2(viewer.x - p.x, viewer.z - p.z) - yaw;
  const glance = Math.atan2(Math.sin(rel), Math.cos(rel));
  const gaze = focus * T.MathUtils.clamp(glance, -1.24, 1.24);
  actor.position.copy(p);
  actor.rotation.y = yaw + 0.21 * gaze;
  b.Spine.rotation.set(
    (i === 0 ? 0.171 : 0.05) + 0.021 * breath,
    0.127 * gaze + 0.072 * move * Math.sin(a),
    0.021 * breath,
  );
  b.Skull.rotation.set(
    (i === 2 ? 0.048 : 0.286) * (1 - focus) +
      0.083 * talk +
      0.03 * breath -
      (i === 0 ? 0.29 * focus : 0),
    0.65 * gaze + 0.127 * Math.sin(time * 0.733 + i),
    0.029 * talk,
  );
  const height =
    i === 0 ? 0.46 / c.height + 0.092 : 0.917 - 0.039 * move * Math.sin(a) ** 2;
  b.Pelvis.position.set(0.016 * move * Math.cos(a), height, 0);
  for (const side of [-1, 1]) {
    const k = side < 0 ? 'L' : 'R';
    const [reach, lift] = cycle(a + (side === 1 ? 0 : Math.PI), 0);
    const { hip, knee, roll } = solveLeg(
      height - 0.074 - 0.078 * move * lift,
      side * (i === 0 ? 0.056 : 0.016),
      i === 0 ? 0.463 : 0.31 * reach * move,
    );
    b[k + 'Hip'].rotation.set(hip, 0, roll);
    b[k + 'Knee'].rotation.x = knee;
    b[k + 'Ankle'].rotation.x = -hip - knee;
    const walk = armSwing(a, side, move, 0, 1);
    b[k + 'Shoulder'].rotation.set(
      i === 2 ? walk.shoulder * 0.86 : -0.18,
      0,
      i === 2 ? 0.12 * side : (i === 1 ? -0.147 : -0.084) * side,
    );
    b[k + 'Elbow'].rotation.x = i === 2 ? -0.215 + walk.elbow : -1.228;
    b[k + 'Wrist'].rotation.set(
      i === 2 ? 0 : -0.292,
      i === 2 ? 0 : -side * 0.56,
      0,
    );
  }
}

export function residents(ctx, root) {
  const group = new T.Group();
  group.name = 'Tree walk residents';
  root.add(group);
  const people = [
    [-4, 6.1],
    [4.8, 3.7],
    [0, -4.78],
  ].map(([x, z], i) => ({
    position: new T.Vector3(x, 24, z),
    character: character(361 + i),
    angle: -Math.PI / 2,
    phase: 0,
    ack: 0,
    attention: 0,
    greet() {
      this.ack = 1.57;
    },
  }));
  const mat = streetMaterial(ctx);
  const floor = new T.InstancedMesh(
    new T.CircleGeometry(0.38, 24).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 q;
        void main(){
         q=uv*2.-1.;
         gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `varying vec2 q;
        void main(){gl_FragColor=vec4(.008,.007,.004,.6*(1.-smoothstep(.28,1.,length(q))));}`,
      transparent: true,

      depthWrite: false,
    }),
    3,
  );
  floor.layers.set(ctx.layers.EXTERIOR);
  floor.frustumCulled = false;
  floor.count = 0;
  group.add(floor);
  const eye = new T.Vector3(),
    matrix = new T.Matrix4();
  let loading = false,
    disposed = false,
    scene,
    count = 0;
  function release(worker) {
    worker.traverse((m) => {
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
    const asset = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (disposed) {
      release(asset.scene);
      return;
    }
    scene = asset.scene;
  }
  return {
    people,
    update(dt, time) {
      root.worldToLocal(eye.copy(ctx.player.pos));
      group.visible = eye.y > 6 && Math.hypot(eye.x, eye.z) < 27;
      if (disposed || !group.visible) return;
      if (!loading)
        load().catch((error) =>
          console.warn('Tree residents unavailable', error),
        );
      if (scene && count < people.length) {
        fit(scene, people[count], count, mat, group, ctx.layers.EXTERIOR);
        count++;
        if (count === people.length) {
          release(scene);
          scene = null;
        }
      }
      for (let i = 0; i < count; i++) {
        pose(people[i], i, time, dt, eye);
        const p = people[i].position;
        floor.setMatrixAt(
          i,
          matrix
            .makeScale(1, 0.8, 0.69)
            .setPosition(p.x, 24.015, p.z - (i === 0 ? 0.4 : 0)),
        );
      }
      floor.count = count;
      floor.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      group.removeFromParent();
      if (scene) release(scene);
      for (const person of people) {
        person.actor?.geometry.dispose();
        person.actor?.skeleton.dispose();
      }
      floor.geometry.dispose();
      floor.material.dispose();
      floor.dispose();
      mat.dispose();
    },
  };
}
