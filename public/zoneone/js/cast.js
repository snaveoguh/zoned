import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { characters } from './features/catalog/people.js';
import { tailor, streetMaterial } from './features/lens-lobby/commuters.js';
import { cycle, solveLeg } from './features/player/gait.js';
const $ = (s) => document.querySelector(s);
async function studio() {
  const canvas = $('canvas'),
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const { scene: worker } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('./assets/player/worker.glb');
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(25, 1, 0.01, 50);
  scene.background = new T.Color(0xe6dfcd);
  scene.add(new T.HemisphereLight(0xfff5ea, 0xe5ccb9, 1.3));
  const key = new T.DirectionalLight(0xffeee3, 2.2);
  key.position.set(-2, 4, 3);
  scene.add(key);
  const mat = streetMaterial({ patchMaterial: (m) => m });
  const cast = characters.slice(0, 4).map((p) => {
    const a = tailor(worker, null, p.id, mat);
    a.actor.scale.setScalar([0.97, 1, 0.99, 1.04][p.id]);
    const shadow = new T.Mesh(
      new T.CircleGeometry(1, 48),
      new T.MeshBasicMaterial({
        color: 0x62554b,
        transparent: true,
        opacity: 0.23,
      }),
    );
    shadow.scale.set(0.38, 0.21, 1);
    shadow.rotation.x = -Math.PI / 2;
    scene.add(a.actor, shadow);
    return { ...a, shadow };
  });
  let selected = canvas.clientWidth < 650 ? 0 : -1,
    angle = 0.19,
    walking = false,
    spin = false,
    t = 0.45;
  const buttons = [
    'All',
    ...characters.slice(0, 4).map((p) => p.name.split(' ')[0]),
  ].map((name, i) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => {
      selected = i - 1;
      angle = 0.19;
      layout();
    };
    $('nav').appendChild(b);
    return b;
  });
  function layout() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const span = Math.max(2.18, (selected === -1 ? 4.3 : 1.1) / camera.aspect);
    camera.position.set(0, 0.88, span / Math.tan((25 * Math.PI) / 360) / 2);
    camera.lookAt(0, 0.96, 0);
    camera.updateProjectionMatrix();
    cast.forEach(({ actor, shadow }, i) => {
      actor.visible = shadow.visible = selected === -1 || selected === i;
      actor.position.x = shadow.position.x =
        selected === -1 ? (i - 1.5) * 1.02 : 0;
      buttons[i + 1].setAttribute('aria-pressed', i === selected);
    });
    buttons[0].setAttribute('aria-pressed', selected === -1);
    $('#visit').href =
      './?tour=person&save=0&gi=fast&wake=0&id=' + Math.max(0, selected);
  }
  new ResizeObserver(layout).observe(canvas);
  layout();
  $('#walk').onclick = () =>
    $('#walk').setAttribute('aria-pressed', (walking = !walking));
  $('#spin').onclick = () =>
    $('#spin').setAttribute('aria-pressed', (spin = !spin));
  let prev = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    prev = e.clientX;
    spin = false;
    $('#spin').setAttribute('aria-pressed', false);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      angle += (e.clientX - prev) * 0.012;
      prev = e.clientX;
    }
  };
  $('#status').hidden = true;
  let last = performance.now(),
    move = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.06, (now - last) * 0.001);
    last = now;
    t += dt;
    if (spin) angle += dt * 0.78;
    move += (Number(walking) - move) * (1 - Math.exp(-dt * 9));
    cast.forEach(({ actor, parts: b }, i) => {
      if (!actor.visible) return;
      const phase = t * 5.6 + i * 1.7,
        swing = Math.sin(phase) * move,
        pose = 1 - move;
      actor.rotation.y = angle + (selected < 0 ? (1.5 - i) * 0.12 : 0);
      b.Spine.rotation.set(
        0.017,
        0.13 * swing,
        0.045 * pose * (i % 2 ? 1 : -1),
      );
      b.Skull.rotation.set(
        -0.05 + 0.022 * Math.sin(2 * t + i),
        -0.16 * swing - 0.15 * pose,
        0.03 * Math.cos(t + i),
      );
      // Lower the hips as the legs separate. A fixed standing height would
      // overextend the knee and lift the planted shoe at both stride limits.
      const reach = cycle(phase, 0)[0] * 0.281 * move;
      const drop = Math.sqrt(0.84 ** 2 - reach ** 2);
      b.Pelvis.position.y = 0.071 + drop;
      for (const s of [-1, 1]) {
        const k = s > 0 ? 'R' : 'L';
        const [travel, lift] = cycle(phase + (s < 0 ? Math.PI : 0), 0);
        const { hip, knee } = solveLeg(
          drop - 0.058 * lift * move,
          0,
          0.281 * travel * move + 0.078 * pose * s,
        );
        b[k + 'Hip'].rotation.set(hip, 0, s * (0.031 + 0.074 * pose));
        b[k + 'Knee'].rotation.x = knee;
        b[k + 'Ankle'].rotation.x = -hip - knee;
        b[k + 'Shoulder'].rotation.set(
          0.36 * s * swing - 0.04,
          0.03,
          0.163 * s,
        );
        b[k + 'Elbow'].rotation.x =
          -0.25 - 0.13 * s * swing - (i % 2 === 0 && s > 0 ? 0.34 * pose : 0);
      }
    });
    renderer.render(scene, camera);
  });
}
studio().catch((e) => {
  $('#status').textContent = 'Could not open the 3D studio.';
  console.error(e);
});
