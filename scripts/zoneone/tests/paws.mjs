import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../../public/zoneone/vendor/three.module.min.js';
import { MeshoptDecoder } from '../../../public/zoneone/vendor/addons/libs/meshopt_decoder.module.js';
import {
  legs,
  cycleSpeed,
} from '../../../public/zoneone/js/features/maya/paws.js';

// Load the vendored engine's real browser modules without installing an npm three.
const base = new URL('../../../public/zoneone/', import.meta.url);
const url = (path) => new URL(path, base);
function addon(path) {
  let source = readFileSync(url('vendor/addons/' + path), 'utf8');
  source = source.replaceAll(
    "'three'",
    "'" + url('vendor/three.module.min.js') + "'",
  );
  source = source.replace(
    /'\.\.\/utils\/(\w+.js)'/g,
    (_, name) => "'" + addon('utils/' + name) + "'",
  );
  return (
    'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
  );
}
const { GLTFLoader } = await import(addon('loaders/GLTFLoader.js'));
const { groom } = await import(addon('../../js/features/maya/fur.js'));
const data = readFileSync(url('assets/maya/maya.glb'));
for (const [pose, speed] of [
  ['walk', 1.08],
  ['trot', 2.15],
])
  for (const hz of [20, 60]) {
    test('Maya planted paws ' + pose + ' at ' + hz + ' Hz', async () => {
      const g = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(Uint8Array.from(data).buffer, '');
      const model = g.scene,
        dog = new T.Group();
      dog.add(model);
      dog.position.y = 0.008;
      model.scale.setScalar(0.52);
      const procedural = [];
      const solve = legs(model, procedural, T);
      const mixer = new T.AnimationMixer(model);
      const action = mixer
        .clipAction(g.animations.find((c) => c.name === pose))
        .play();
      const paws = [
        'front_leg_foot_l',
        'front_leg_foot_r',
        'back_leg_toe_l',
        'back_leg_toe_r',
      ].map((n) => model.getObjectByName(n));
      const body = model.getObjectByName('Sable');
      body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.82, 0), 2.7);
      groom(body);
      const pts = body.geometry.attributes.position;
      // Sample every 45th vertex of each sole, using the same bind-space
      // selection at both tick rates. Measure the visible pad separately.
      const feet = paws.map((_, j) =>
        Array.from({ length: pts.count }, (_, i) => i)
          .filter(
            (i) =>
              pts.getY(i) < 0.05 &&
              pts.getX(i) > 0 === (j % 2 === 0) &&
              pts.getZ(i) > 0 === j < 2,
          )
          .filter((_, i) => i % 45 === 0),
      );
      let vmin = 1,
        vmax = -1,
        drift = 0;
      const centers = paws.map(() => new T.Vector3());
      const last = paws.map(() => new T.Vector3());
      const samples = [],
        height = [];
      for (let i = 0; i < hz * 4; i++) {
        dog.position.z += speed / hz;
        for (const bone of procedural)
          if (bone.userData.saved) bone.quaternion.copy(bone.userData.saved);
        action.timeScale = cycleSpeed(action, speed);
        mixer.update(1 / hz);
        for (const bone of procedural)
          bone.userData.saved = bone.quaternion.clone();
        solve(0, true, action);
        model.updateMatrixWorld(true);
        paws.forEach((paw, index) => {
          const v = paw.getWorldPosition(new T.Vector3()),
            prev = last[index];
          let low = Infinity;
          const mean = new T.Vector3(),
            point = new T.Vector3();
          for (const k of feet[index]) {
            body.getVertexPosition(k, point).applyMatrix4(body.matrixWorld);
            low = Math.min(low, point.y);
            mean.add(point);
          }
          mean.divideScalar(feet[index].length);
          if (i >= hz && v.y <= 0.036 && prev.y <= 0.036) {
            vmin = Math.min(vmin, low);
            vmax = Math.max(vmax, low);
            drift +=
              Math.hypot(mean.x - centers[index].x, mean.z - centers[index].z) *
              hz;
            samples.push(Math.hypot(v.x - prev.x, v.z - prev.z) * hz);
            height.push(v.y);
          }
          centers[index].copy(mean);
          prev.copy(v);
        });
      }
      const slip = samples.reduce((a, b) => a + b, 0) / samples.length;
      console.log(
        pose,
        hz,
        'lowest sampled pad range',
        vmin,
        vmax,
        'sole speed',
        drift / samples.length,
        'joint speed',
        slip.toFixed(3),
        'p95',
        samples
          .sort((a, b) => a - b)
          [Math.floor(samples.length * 0.95)]?.toFixed(3),
        'stance',
        samples.length / (12 * hz),
        'min',
        Math.min(...height),
      );
      assert.ok(samples.length > 3 * hz);
      assert.ok(slip < 0.1, 'planted joint slip');
      assert.ok(drift / samples.length < 0.1, 'skinned pad slip');
      assert.ok(vmin > -0.008, 'sole intersecting floor');
      assert.ok(vmax < 0.028, 'sole floating');
    });
  }
