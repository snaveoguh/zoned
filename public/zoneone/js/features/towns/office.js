import * as T from 'three';
import { points, briefs } from './stops.js';
import { tailor, streetMaterial } from '../lens-lobby/commuters.js';

export function office(ctx, stop) {
  const root = new T.Group(),
    b = briefs[stop.id];
  root.name = stop.name + ' · Zone administration';
  ctx.scene.add(root);
  const dark = 0x242636,
    brass = 0xb77c45;
  const body = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.56, metalness: 0.27 }),
    196,
  );
  const pen = new T.Object3D();
  body.count = 0;
  function box(x, y, z, w, h, d, c, r = 0, yaw = 0) {
    pen.position.set(x, y, z);
    pen.scale.set(w, h, d);
    pen.rotation.set(0, yaw, r);
    pen.updateMatrix();
    body.setMatrixAt(body.count, pen.matrix);
    body.setColorAt(body.count++, new T.Color(c));
  }
  root.add(body);
  body.castShadow = true;
  body.receiveShadow = true;
  // A reclaimed station kiosk and its pair of metering pillars.
  for (const s of [-1, 1]) {
    box(10 + s * 2, 1.52, 23, 0.12, 3.04, 0.12, brass);
    box(10 + s * 2, 0.38, 25, 0.12, 0.76, 0.12, dark);
  }
  box(10, 1.4, 22.87, 4, 2.8, 0.11, dark);
  for (let j = 0; j <= 24; j++)
    box(8 + j / 6, 1.47, 22.99, 0.04, 2.9, 0.08, brass);
  box(10, 0.45, 24.6, 3.7, 0.9, 0.46, dark);
  box(10, 0.93, 24.6, 4, 0.074, 0.62, brass);
  box(10, 0.83, 24.84, 3.74, 0.04, 0.05, b.tint);
  box(10, 2.94, 24, 5, 0.16, 3.2, dark);
  for (let j = -7; j <= 7; j++) {
    const n = Math.abs(j);
    if (stop.id === 0)
      box(
        10 + j * 0.34,
        3.07 + 0.023 * n,
        24,
        0.35,
        0.11,
        3.6,
        j % 2 ? 0xe5d0a2 : b.tint,
      );
    if (stop.id === 1)
      box(
        10 + j * 0.32,
        3.25,
        24,
        0.24,
        1.1 + 0.4 * Math.cos(j),
        3.3,
        b.tint,
        -0.08 * j,
      );
    if (stop.id === 2)
      box(10 + j * 0.32, 3.3, 24, 0.036, 1.2 + Math.sin(j), 0.4, b.tint);
  }
  for (let i = 1; i <= 2; i++) {
    const [x, z] = points[i];
    box(x, 0.96, z, 0.7, 1.9, 0.64, dark);
    box(x, 1.24, z + 0.32, 0.56, 0.43, 0.05, b.tint);
    box(x - 0.24, 1.8, z, 0.07, 2.3, 0.06, brass);
    for (let k = 0; k < 6; k++)
      box(x, 0.38 + k * 0.08, z + 0.32, 0.53, 0.036, 0.06, brass);
    for (let k = 0; k < 3; k++)
      box(x, 1.83 + k * 0.08, z, 0.8, 0.055, 0.72, b.tint);
  }
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 128;
  const g = sheet.getContext('2d');
  g.fillStyle = '#15131f';
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#' + b.tint.toString(16);
  g.font = 'bold 62px monospace';
  g.textAlign = 'center';
  g.fillText(stop.name.toUpperCase() + '  /  ZONE WORK', 512, 85, 980);
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(4.66, 0.58),
    new T.MeshBasicMaterial({ map }),
  );
  sign.position.set(10, 2.64, 25.84);
  root.add(sign);
  const beacon = new T.Mesh(
    new T.OctahedronGeometry(0.21),
    new T.MeshBasicMaterial({ color: new T.Color(b.tint).multiplyScalar(4) }),
  );
  root.add(beacon);
  root.traverse((o) => o.layers.set(ctx.layers.EXTERIOR));
  let person,
    disposed = false;
  async function hire() {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ]);
    const { scene } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync('./assets/player/worker.glb');
    if (disposed) return;
    person = tailor(scene, null, b.staff, streetMaterial(ctx));
    const { actor } = person;
    actor.name = b.name;
    actor.position.set(10, 0, 23.95);
    actor.scale.setScalar(1);
    actor.layers.set(ctx.layers.EXTERIOR);
    root.add(actor);
  }
  hire().catch((e) => console.warn('Zone clerk unavailable', e));
  return {
    root,
    animate(phase, t) {
      beacon.visible = phase !== 4;
      const [x, z] = points[phase] || points[0];
      beacon.position.set(
        x,
        (phase === 0 || phase === 3 ? 3.98 : 2.6) + 0.12 * Math.sin(3 * t),
        z,
      );
      beacon.rotation.y = t * 2;
      if (person) {
        person.parts.Skull.rotation.y = Math.sin(t * 0.84) * 0.25;
        person.parts.Spine.rotation.x = 0.04 + 0.02 * Math.cos(2 * t);
        person.parts.RElbow.rotation.x = -0.7 + 0.08 * Math.sin(3 * t);
      }
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      map.dispose();
      body.dispose();
      person?.actor.skeleton.dispose();
      root.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
      });
    },
  };
}
