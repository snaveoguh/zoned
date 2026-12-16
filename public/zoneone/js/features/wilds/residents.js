// The clerk, potter and tide reader on the tree settlement's high walk.
// All public positions stay in deck coordinates for the interaction system.
import * as T from 'three';
import { character } from '../catalog/people.js';
import { faceSurface, tailor } from '../lens-lobby/commuters.js';
import { armSwing, cycle, solveLeg } from '../player/gait.js';

function clothes(person, index) {
  const { cloth, trim, trousers, hair, skin, headwear } = person;
  const bronze = 0xae793e;
  return {
    palette: [cloth, trim, cloth, new T.Color(skin).r / 0.306, hair],
    finish({ attach, box, oval, cut }) {
      // A tailored outer layer follows the crest of the ribcage, folding
      // in over the shirt. The lined hem stops above the knees in stride.
      const fabric = index === 1 ? 0x884936 : cloth;
      const bottom = [0.92, 0.784, 0.73][index];
      cut(
        'Spine',
        0,
        [
          [bottom, 0.247, 0.188],
          [0.94, 0.227, 0.169],
          [1.088, 0.18, 0.143],
          [1.217, 0.188, 0.15],
          [1.333, 0.207, 0.164],
          [1.403, 0.223, 0.149],
          [1.461, 0.219, 0.142],
          [1.495, 0.128, 0.107],
        ],
        fabric,
      );
      cut(
        'Spine',
        0,
        [
          [bottom + 0.01, 0.249, 0.192],
          [bottom + 0.026, 0.249, 0.192],
        ],
        trim,
      );
      cut(
        'Spine',
        0,
        [
          [1.016, 0.21, 0.164],
          [1.059, 0.202, 0.16],
        ],
        trousers,
      );
      box('Spine', -0.037, 1.039, 0.166, 0.053, 0.034, 0.007, bronze);
      for (const d of [-1, 1]) {
        const limb = d < 0 ? 'L' : 'R';
        box(
          'Spine',
          d * 0.106,
          1.273,
          0.14,
          0.017,
          0.39,
          0.013,
          trim,
          -d * 0.11,
        );
        cut(
          limb + 'Elbow',
          d * 0.207,
          [
            [0.892, 0.052, 0.052],
            [0.931, 0.056, 0.053],
          ],
          trim,
        );
        cut(
          limb + 'Shoulder',
          d * 0.207,
          [
            [1.243, 0.072, 0.078],
            [1.253, 0.072, 0.078],
          ],
          trim,
        );
      }
      if (headwear === 'turban' || headwear === 'wrap') {
        const base = headwear === 'turban' ? trim : cloth;
        oval('Skull', 0, 1.779, -0.012, 0.127, 0.107, 0.146, base);
        for (let j = 0; j < 5; j++) {
          const tilt = (j % 2 ? 1 : -1) * (0.08 + j * 0.036);
          attach(
            'Skull',
            new T.TorusGeometry(0.105, 0.017, 7, 36)
              .scale(1, 1.22, 1)
              .rotateX(Math.PI / 2)
              .rotateZ(tilt)
              .translate(0, 1.743 + 0.019 * j, 0.004),
            new T.Color(base).multiplyScalar(0.64 + 0.08 * j),
          );
        }
        if (headwear === 'wrap')
          oval('Skull', -0.064, 1.778, -0.136, 0.068, 0.076, 0.067, base);
        box('Skull', 0, 1.787, 0.145, 0.019, 0.028, 0.006, bronze, 0.78);
      }
      if (index === 0) {
        // Folded timetable with a leather spine and gilt corner tabs.
        box('Spine', 0, 1.073, 0.373, 0.351, 0.203, 0.023, 0x633c24);
        box('Spine', 0, 1.075, 0.36, 0.342, 0.19, 0.024, 0xdfcfaa);
        box('Spine', 0, 1.073, 0.364, 0.023, 0.208, 0.046, trousers);
        for (const d of [-1, 1]) {
          box('Spine', d * 0.154, 1.157, 0.386, 0.031, 0.024, 0.004, bronze);
          for (let i = 0; i < 6; i++)
            box(
              'Spine',
              d * 0.086,
              1.138 - i * 0.022,
              0.347,
              0.118,
              0.005,
              0.003,
              0x574739,
            );
        }
        box('Spine', -0.078, 1.095, 0.386, 0.064, 0.046, 0.003, bronze);
      } else if (index === 1) {
        const clay = 0xca7043;
        cut(
          'Spine',
          0,
          [
            [1.016, 0.079, 0.079, 0.32],
            [1.046, 0.119, 0.119, 0.32],
            [1.111, 0.145, 0.145, 0.32],
            [1.152, 0.127, 0.127, 0.32],
            [1.189, 0.059, 0.059, 0.32],
            [1.224, 0.061, 0.061, 0.32],
            [1.232, 0.068, 0.068, 0.32],
            [1.233, 0.055, 0.055, 0.32],
            [1.188, 0.049, 0.049, 0.32],
          ],
          clay,
        );
        cut(
          'Spine',
          0,
          [
            [1.098, 0.144, 0.144, 0.32],
            [1.119, 0.145, 0.145, 0.32],
          ],
          0x244958,
        );
        cut(
          'Spine',
          0,
          [
            [1.175, 0.09, 0.09, 0.32],
            [1.18, 0.083, 0.083, 0.32],
          ],
          trim,
        );
        oval('Spine', 0, 1.186, 0.32, 0.06, 0.007, 0.06, 0x371c11);
      } else {
        // A loose shawl and a tide watch in a bronze bezel.
        cut(
          'Spine',
          0,
          [
            [1.373, 0.201, 0.173],
            [1.429, 0.239, 0.163],
            [1.489, 0.156, 0.122],
            [1.533, 0.103, 0.108],
          ],
          trim,
        );
        for (const d of [-1, 1])
          box(
            'Spine',
            d * 0.048,
            1.319,
            0.163,
            0.009,
            0.214,
            0.012,
            trousers,
            d * 0.41,
          );
        attach(
          'Spine',
          new T.TorusGeometry(0.044, 0.006, 6, 24).translate(0, 1.217, 0.166),
          bronze,
        );
        oval('Spine', 0, 1.217, 0.166, 0.043, 0.043, 0.005, 0x213342);
        box('Spine', 0, 1.217, 0.172, 0.004, 0.061, 0.004, trim, 0.6);
      }
    },
  };
}

function fit(scene, keep, entry, i, mat, container, layer) {
  const c = entry.character;
  const { actor, parts } = tailor(scene, keep, c.id, mat, clothes(c, i));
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
  const mat = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      envMapIntensity: 0.025,
    }),
    { boxProj: false },
  );
  const patch = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'tree-walk-cloth-1';
  mat.onBeforeCompile = function (sh, renderer) {
    patch.call(this, sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    vec3 canopyN=inverseTransformDirection(geometryNormal,viewMatrix);
    float canopyEdge=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.);
    irradiance+=vec3(.91,1.04,.98)+vec3(2.,1.64,1.25)*max(0.,dot(canopyN,normalize(vec3(.33,1.,.56))));
    #include <lights_fragment_end>
    reflectedLight.indirectSpecular+=vec3(.17,.16,.08)*pow(canopyEdge,3.);
   `,
    );
  };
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
    keep,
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
    keep = faceSurface(asset.scene.getObjectByName('Face').geometry);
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
        fit(scene, keep, people[count], count, mat, group, ctx.layers.EXTERIOR);
        count++;
        if (count === people.length) {
          release(scene);
          scene = keep = null;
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
