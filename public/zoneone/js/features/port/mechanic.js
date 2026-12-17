// A Salt Quay engineer. Reuse the worker GLB's joints, face, mask and hands.
// Tailor the overalls in bind space, replacing the street outfit entirely.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { portPoint } from './path.js';

const indigo = 0x233846,
  jacket = 0xc35621,
  seam = 0x773621,
  stripe = 0xe3d6aa,
  leather = 0x332521,
  iron = 0x545055,
  brass = 0xc99955;
function overalls(skeleton) {
  const pieces = [];
  function add(bone, g, c) {
    const joint = skeleton.bones.findIndex((b) => b.name === bone);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3),
      joints = new Uint16Array(count * 4),
      weights = new Float32Array(count * 4);
    const tint = new T.Color(c);
    for (let i = 0; i < count; i++) {
      tint.toArray(colors, 3 * i);
      joints[i * 4] = joint;
      weights[i * 4] = 1;
    }
    g.deleteAttribute('uv');
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
    pieces.push(g);
  }
  function panel(b, x, y, z, w, h, d, c, a = 0) {
    add(b, new T.BoxGeometry(w, h, d).rotateZ(a).translate(x, y, z), c);
  }
  function cloth(b, x, c, profile) {
    const rings = new T.LatheGeometry(
      profile.map(([y, w]) => new T.Vector2(w, y)),
      32,
    );
    const p = rings.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [y, w, d, z = 0] = profile[i % profile.length],
        a = (Math.floor(i / profile.length) * Math.PI) / 16;
      const crease =
        0.0024 * Math.sin(7 * a + y * 33) + 0.0015 * Math.cos(12 * a - y * 27);
      p.setXYZ(
        i,
        x + (w + crease) * Math.sin(a),
        y,
        z + (d + crease) * Math.cos(a),
      );
    }
    rings.computeVertexNormals();
    add(b, rings, c);
  }
  cloth('Pelvis', 0, indigo, [
    [0.811, 0.169, 0.092],
    [0.846, 0.193, 0.12],
    [0.919, 0.185, 0.117],
    [1.046, 0.166, 0.11],
  ]);
  cloth('Spine', 0, jacket, [
    [0.946, 0.193, 0.137],
    [0.99, 0.201, 0.144],
    [1.022, 0.185, 0.124],
    [1.055, 0.182, 0.118],
    [1.069, 0.193, 0.123],
    [1.124, 0.177, 0.116],
    [1.295, 0.202, 0.129],
    [1.361, 0.219, 0.137],
    [1.429, 0.216, 0.119],
    [1.461, 0.205, 0.102],
    [1.495, 0.113, 0.08],
    [1.51, 0.058, 0.076],
  ]);
  cloth('Spine', 0, seam, [
    [1.465, 0.13, 0.103],
    [1.48, 0.124, 0.11],
    [1.518, 0.105, 0.098],
  ]);
  cloth('Pelvis', 0, leather, [
    [0.928, 0.198, 0.142],
    [0.984, 0.195, 0.143],
  ]);
  panel('Pelvis', 0, 0.958, 0.145, 0.078, 0.047, 0.012, brass);
  panel('Spine', 0, 1.263, 0.136, 0.019, 0.438, 0.012, seam);
  panel('Spine', 0, 1.262, 0.145, 0.006, 0.434, 0.012, iron);
  panel('Spine', 0, 1.41, 0.157, 0.018, 0.039, 0.009, brass);
  for (const d of [-1, 1]) {
    const k = d > 0 ? 'R' : 'L',
      x = 0.1 * d,
      a = 0.207 * d;
    panel('Spine', 0.105 * d, 1.262, 0.115, 0.119, 0.115, 0.021, seam);
    panel('Spine', 0.105 * d, 1.306, 0.132, 0.124, 0.037, 0.018, jacket);
    panel('Spine', 0.105 * d, 1.3, 0.143, 0.013, 0.013, 0.006, brass);
    panel(
      'Spine',
      0.114 * d,
      1.393,
      0.111,
      0.067,
      0.134,
      0.015,
      indigo,
      -0.12 * d,
    );
    panel('Spine', 0.108 * d, 1.366, 0.124, 0.062, 0.048, 0.016, brass);
    panel('Spine', 0.108 * d, 1.366, 0.134, 0.045, 0.029, 0.012, leather);
    panel(
      'Spine',
      0.114 * d,
      1.446,
      0.119,
      0.042,
      0.047,
      0.01,
      stripe,
      -0.12 * d,
    );
    panel('Pelvis', 0.135 * d, 0.905, 0.119, 0.102, 0.14, 0.066, leather);
    panel('Pelvis', 0.135 * d, 0.944, 0.155, 0.109, 0.048, 0.013, seam);
    panel('Pelvis', 0.135 * d, 0.929, 0.166, 0.026, 0.019, 0.009, brass);
    cloth(k + 'Hip', x, indigo, [
      [0.437, 0.078, 0.085],
      [0.505, 0.083, 0.086],
      [0.525, 0.08, 0.08],
      [0.732, 0.091, 0.112],
      [0.823, 0.096, 0.114],
      [0.926, 0.09, 0.106],
    ]);
    cloth(k + 'Knee', x, indigo, [
      [0.164, 0.074, 0.079],
      [0.201, 0.076, 0.081],
      [0.22, 0.069, 0.075],
      [0.325, 0.073, 0.079],
      [0.449, 0.079, 0.084],
      [0.525, 0.072, 0.08],
    ]);
    panel(k + 'Knee', x, 0.44, 0.085, 0.123, 0.117, 0.033, leather);
    cloth(k + 'Ankle', x, leather, [
      [0.029, 0.069, 0.132, 0.042],
      [0.088, 0.073, 0.142, 0.042],
      [0.12, 0.069, 0.115, 0.018],
      [0.141, 0.068, 0.085],
      [0.194, 0.076, 0.084],
    ]);
    panel(k + 'Ankle', x, 0.032, 0.054, 0.14, 0.058, 0.268, 0x1b1a19);
    cloth(k + 'Shoulder', a, jacket, [
      [1.102, 0.071, 0.072],
      [1.154, 0.078, 0.078],
      [1.195, 0.067, 0.073],
      [1.24, 0.078, 0.078],
      [1.299, 0.082, 0.079],
      [1.401, 0.084, 0.089],
      [1.448, 0.072, 0.081],
      [1.476, 0.053, 0.061],
      [1.487, 0.008, 0.009],
    ]);
    cloth(k + 'Shoulder', a, stripe, [
      [1.219, 0.082, 0.081],
      [1.247, 0.086, 0.085],
    ]);
    cloth(k + 'Shoulder', a, indigo, [
      [1.25, 0.084, 0.084],
      [1.262, 0.086, 0.085],
    ]);
    cloth(k + 'Elbow', a, jacket, [
      [1.015, 0.068, 0.068],
      [1.042, 0.077, 0.075],
      [1.075, 0.067, 0.069],
      [1.134, 0.073, 0.074],
      [1.165, 0.068, 0.064],
    ]);
    cloth(k + 'Elbow', a, seam, [
      [1.024, 0.075, 0.076],
      [1.051, 0.078, 0.078],
      [1.075, 0.073, 0.073],
    ]);
    cloth(k + 'Wrist', a, leather, [
      [0.802, 0.043, 0.054],
      [0.865, 0.05, 0.051],
      [0.914, 0.047, 0.051],
    ]);
    cloth(k + 'Wrist', a, stripe, [
      [0.893, 0.051, 0.055],
      [0.902, 0.051, 0.055],
    ]);
    // Brass ear guards and the temple arms of an eye shield.
    add(
      'Skull',
      new T.CylinderGeometry(0.054, 0.054, 0.038, 24)
        .rotateZ(Math.PI / 2)
        .translate(0.1 * d, 1.68, 0.004),
      seam,
    );
    add(
      'Skull',
      new T.CylinderGeometry(0.037, 0.037, 0.012, 24)
        .rotateZ(Math.PI / 2)
        .translate(0.122 * d, 1.68, 0.004),
      brass,
    );
    panel('Skull', 0.087 * d, 1.689, 0.076, 0.009, 0.013, 0.111, brass);
    add(
      'Skull',
      new T.TorusGeometry(0.036, 0.0038, 6, 28)
        .scale(1, 0.755, 1)
        .translate(0.041 * d, 1.684, 0.14),
      brass,
    );
  }
  panel('Skull', 0, 1.687, 0.14, 0.012, 0.009, 0.006, iron);
  return mergeGeometries(pieces);
}

function ratchet() {
  const chrome = new T.MeshStandardMaterial({
    color: 0x938979,
    roughness: 0.33,
    metalness: 0.28,
    emissive: 0x686360,
  });
  const g = mergeGeometries([
    new T.CylinderGeometry(0.026, 0.024, 0.079, 16).translate(0, 0.044, 0),
    new T.CylinderGeometry(0.041, 0.041, 0.03, 24).translate(0, 0.091, 0),
    new T.CylinderGeometry(0.014, 0.013, 0.22, 12)
      .rotateX(Math.PI / 2)
      .translate(0, 0.09, -0.126),
    new T.CylinderGeometry(0.024, 0.025, 0.121, 12)
      .rotateX(Math.PI / 2)
      .translate(0, 0.09, -0.21),
  ]);
  const tool = new T.Mesh(g, chrome);
  tool.position.set(0.36, 1.48, 0.67);
  tool.castShadow = tool.receiveShadow = true;
  return tool;
}

// Solve the wrist against a moving point on the ratchet. The elbow's pole
// stays low and outside the bench even as the shoulder crosses the torso.
const down = new T.Vector3(0, -1, 0);
function reach(b, side, target, rest) {
  const upper = b[side + 'Shoulder'],
    lower = b[side + 'Elbow'],
    hand = b[side + 'Wrist'];
  const shoulder = upper.position
    .clone()
    .applyQuaternion(b.Spine.quaternion)
    .add(b.Spine.position)
    .add(b.Pelvis.position);
  const direction = target.clone().sub(shoulder);
  const distance = T.MathUtils.clamp(direction.length(), 0.08, 0.579);
  direction.normalize();
  const normal = new T.Vector3(side === 'R' ? 0.447 : -0.447, -1, -0.25);
  normal.addScaledVector(direction, -normal.dot(direction)).normalize();
  const along = (0.301 ** 2 - 0.28 ** 2 + distance ** 2) / (2 * distance);
  const elbow = direction
    .clone()
    .multiplyScalar(along)
    .addScaledVector(normal, Math.sqrt(0.301 ** 2 - along ** 2));
  const upperQ = new T.Quaternion().setFromUnitVectors(
    down,
    elbow.clone().normalize(),
  );
  const lowerQ = new T.Quaternion().setFromUnitVectors(
    down,
    direction.multiplyScalar(distance).sub(elbow).normalize(),
  );
  upper.quaternion.copy(b.Spine.quaternion).invert().multiply(upperQ);
  lower.quaternion.copy(upperQ).invert().multiply(lowerQ);
  hand.quaternion
    .copy(lowerQ)
    .invert()
    .multiply(new T.Quaternion().setFromUnitVectors(down, rest.normalize()));
}

function workwear(ctx) {
  const m = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.76,
      envMapIntensity: 0.035,
    }),
    { boxProj: false },
  );
  const patch = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'salt-works-1';
  m.onBeforeCompile = function (shader, renderer) {
    patch.call(this, shader, renderer);
    shader.vertexShader =
      'varying vec3 cutPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncutPoint=position;',
      );
    shader.fragmentShader =
      'varying vec3 cutPoint;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   float grime=vnoise(cutPoint.xy*28.+cutPoint.z*15.);
   diffuseColor.rgb*=.7+.49*grime+.058*sin(cutPoint.y*733.);
   `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
   vec3 Nshop=inverseTransformDirection(geometryNormal,viewMatrix);
   float edgeShop=1.-clamp(dot(geometryNormal,geometryViewDir),0.,1.);
   irradiance+=vec3(.83,.85,.94)+vec3(2.48,1.71,.91)*max(dot(Nshop,normalize(vec3(.65,1.,-.3))),0.);
   #include <lights_fragment_end>
   reflectedLight.indirectSpecular+=vec3(.062,.135,.15)*edgeShop*edgeShop;
   `,
        );
  };
  return m;
}

export function mechanic(ctx, group) {
  const mount = new T.Group();
  mount.name = 'Quay engineer';
  mount.position.copy(portPoint(24, 8.93));
  mount.lookAt(portPoint(24, 8.22));
  // Stand to the left of the casing so the player can see the engineer at the counter.
  mount.translateX(-0.48);
  group.add(mount);
  let loading = false,
    disposed = false,
    model,
    tool,
    bones,
    fabric,
    interest = 0,
    greet = 0,
    elapsed = 0;
  let greeting = ctx.state.portMarket?.greeting || 0;
  const eye = new T.Vector3();
  function release(scene) {
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.material !== fabric) o.material.dispose();
      o.skeleton?.dispose();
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
    bones = {};
    fabric = workwear(ctx);
    scene.traverse((o) => {
      if (o.isBone) bones[o.name] = o;
      if (!o.isMesh) return;
      o.layers.set(ctx.layers.EXTERIOR);
      o.castShadow = o.receiveShadow = true;
      o.material.dispose();
      o.material = fabric;
      if (o.name === 'Canvas') {
        o.geometry.dispose();
        o.geometry = overalls(o.skeleton);
      } else {
        const { position: p, color: c } = o.geometry.attributes;
        const tint = new T.Color();
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          tint.fromBufferAttribute(c, i);
          if (o.name === 'Hands' && y < 0.858) tint.multiplyScalar(0.195);
          if (o.name === 'Face') {
            if (y > 1.74 || (y > 1.704 && p.getZ(i) > 0.14))
              tint
                .set(0x28545a)
                .multiplyScalar(0.78 + 0.27 * Math.sin(y * 899));
            else if (y < 1.653) tint.multiply(new T.Color(0.76, 1.39, 1.64));
          }
          c.setXYZ(i, tint.r, tint.g, tint.b);
        }
      }
      o.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0.2), 1.39);
    });
    tool = ratchet();
    tool.layers.set(ctx.layers.EXTERIOR);
    model = scene;
    mount.add(model, tool);
  }
  return {
    update(dt, time, s) {
      mount.visible =
        Math.abs(s - 24) < 30 &&
        ctx.player.pos.distanceToSquared(mount.position) < 30 ** 2;
      if (!mount.visible || disposed) return;
      if (!loading)
        load().catch((e) => console.warn('Mechanic unavailable', e));
      if (!model) return;
      elapsed += dt;
      const close = ctx.player.pos.distanceToSquared(mount.position) < 11;
      if (!close && elapsed < 1 / 24) return;
      const ledger = ctx.state.portMarket;
      if (ledger?.greeting !== undefined && ledger.greeting !== greeting) {
        greeting = ledger.greeting;
        greet = 2.46;
      }
      greet = Math.max(0, greet - elapsed);
      const talk = Math.min(1, (2.46 - greet) * 5, greet * 2.5);
      interest += ((close ? 1 : 0) - interest) * (1 - Math.exp(-elapsed * 4.2));
      elapsed = 0;
      const work = Math.sin(time * 3.71 + 0.52 * Math.sin(time * 1.54));
      const breath = Math.sin(time * 1.94);
      const nod = Math.sin(greet * 8) * talk;
      const b = bones;
      eye
        .copy(ctx.player.pos)
        .sub(mount.position)
        .applyQuaternion(mount.quaternion.clone().invert());
      const look = T.MathUtils.clamp(Math.atan2(eye.x, eye.z), -0.86, 0.86);
      b.Pelvis.position.set(0.025 * Math.sin(time * 0.9), 0.908, 0);
      b.Spine.rotation.set(
        0.26 - 0.187 * interest + 0.021 * breath,
        0.145 * look * interest + 0.065 * work * (1 - interest),
        -0.039 - 0.029 * work,
      );
      b.Skull.rotation.set(
        0.39 - 0.49 * interest + 0.122 * nod + 0.047 * breath,
        0.193 * (1 - interest) + look * 0.87 * interest,
        0.086 * talk + 0.034 * Math.cos(time * 1.48),
      );
      for (const d of [-1, 1]) {
        const side = d > 0 ? 'R' : 'L';
        b[side + 'Hip'].rotation.set(-0.164 + d * 0.045, 0, d * 0.092);
        b[side + 'Knee'].rotation.x = 0.311;
        b[side + 'Ankle'].rotation.set(-0.15 - d * 0.045, d * 0.13, -d * 0.092);
      }
      tool.rotation.y = -0.64 + 0.38 * work * (1 - interest) - 0.25 * interest;
      const grip = new T.Vector3(0, 0.09, -0.208)
        .applyQuaternion(tool.quaternion)
        .add(tool.position);
      const hold = new T.Vector3(0.015, -0.025, 0.081);
      reach(b, 'R', grip.sub(hold), hold);
      const wave = ledger?.repair === 3 ? 0.39 : 0.28;
      const lift = talk * wave;
      const wrist = new T.Vector3(
        -0.192 - 0.187 * talk + 0.061 * nod,
        1.346 + lift,
        0.432 - 0.211 * talk,
      );
      reach(
        b,
        'L',
        wrist,
        new T.Vector3(0.052 * talk, -0.52 + 1.33 * talk, 0.85 - 0.69 * talk),
      );
    },
    dispose() {
      disposed = true;
      mount.removeFromParent();
      release(mount);
      fabric?.dispose();
    },
  };
}
