// SPDX-License-Identifier: CC0-1.0
// Original Salt courier bicycle geometry and folding assembly.
import * as T from 'three';

// Bake each rigid assembly into one coloured buffer. All dimensions in metres.
function assembly(parent, material) {
  const pos = [],
    nrm = [],
    rgb = [],
    uv = [];
  function add(g, color, at, rotation) {
    const c = new T.Color(color);
    if (rotation) g.applyQuaternion(rotation);
    g.translate(...at);
    const a = g.attributes;
    for (let i = 0; i < (g.index ? g.index.count : a.position.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      for (const [key, v] of [
        ['position', pos],
        ['normal', nrm],
      ]) {
        v.push(a[key].getX(j), a[key].getY(j), a[key].getZ(j));
      }
      rgb.push(c.r, c.g, c.b);
      uv.push(0, 0);
    }
    g.dispose();
  }
  return {
    bar(a, b, r, c, r2 = r) {
      const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
      const mid = new T.Vector3(...a).addScaledVector(axis, 0.5);
      const q = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        axis.clone().normalize(),
      );
      add(
        new T.CylinderGeometry(r2, r, axis.length(), r < 0.004 ? 4 : 10),
        c,
        mid.toArray(),
        q,
      );
    },
    box(at, size, c) {
      add(new T.BoxGeometry(...size), c, at);
    },
    hoop(at, r, w, c) {
      add(new T.TorusGeometry(r, w, 8, 44).rotateY(Math.PI / 2), c, at);
    },
    finish() {
      const g = new T.BufferGeometry();
      for (const [key, v] of [
        ['position', pos],
        ['normal', nrm],
        ['color', rgb],
        ['uv', uv],
      ])
        g.setAttribute(
          key,
          new T.Float32BufferAttribute(v, key === 'uv' ? 2 : 3),
        );
      const mesh = new T.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
  };
}
const tire = 0x15181a,
  graphite = 0x34363b,
  chrome = 0x959997,
  ochre = 0xc34e1b,
  paint = 0x406358,
  leather = 0x55372a;
export function bicycleModel(ctx) {
  const root = new T.Group();
  root.name = 'Salt courier';
  const material = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.32,
      envMapIntensity: 0.42,
    }),
    { boxProj: false },
  );
  // A pair of offset pivots stack the two wheels to either side of the rack.
  function pivot(parent, name, x, y, z) {
    const g = new T.Group();
    g.name = name;
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  const rear = pivot(root, 'Rear swing arm', 0, 0.24, -0.185);
  const hinge = pivot(root, 'Frame hinge', 0.077, 0.48, 0.286);
  const fork = pivot(hinge, 'Fork', -0.077, -0.48, 0.289);
  const column = pivot(fork, 'Sliding stem', 0, 0.56, -0.072);
  const bar = pivot(column, 'Folding grips', 0, 0.46, 0.009);
  const saddle = pivot(root, 'Seat clamp', 0, 0, 0);
  const hub = [0, 0.307, 0.018];
  const body = assembly(root, material);
  const orange = 0xef6326;
  body.bar(hub, [0, 0.563, -0.045], 0.03, paint);
  body.bar([0, 0.37, 0.004], [0, 0.48, 0.286], 0.038, orange, 0.032);
  body.bar([0, 0.36, -0.006], [0, 0.24, -0.185], 0.022, paint);
  body.bar([0, 0.521, -0.038], [0, 0.403, 0.081], 0.012, chrome);
  body.bar([0, 0.527, -0.038], [0, 0.563, -0.046], 0.033, graphite);
  body.bar([0, 0.56, -0.043], [0.06, 0.571, -0.036], 0.008, chrome);
  body.bar([-0.056, 0.24, -0.185], [0.056, 0.24, -0.185], 0.036, graphite);
  body.bar([-0.107, 0.307, 0.018], [0.107, 0.307, 0.018], 0.029, graphite);
  body.box([0.03, 0.48, 0.286], [0.105, 0.085, 0.055], graphite);
  body.bar([0.077, 0.424, 0.286], [0.077, 0.536, 0.286], 0.014, chrome);
  body.box([-0.032, 0.48, 0.248], [0.013, 0.026, 0.086], chrome);
  for (let j = 0; j < 3; j++)
    body.bar(
      [0, 0.404 + j * 0.008, 0.091 + j * 0.02],
      [0, 0.408 + j * 0.008, 0.101 + j * 0.02],
      0.038,
      0xe6d6aa,
    );
  body.hoop([0.081, 0.307, 0.018], 0.089, 0.011, graphite);
  body.hoop([0.081, 0.307, 0.018], 0.096, 0.004, chrome);
  body.finish();
  const seat = assembly(saddle, material);
  seat.bar([0, 0.524, -0.034], [0, 0.91, -0.132], 0.018, chrome);
  seat.box([0, 0.905, -0.138], [0.168, 0.045, 0.174], leather);
  seat.box([0, 0.906, -0.028], [0.075, 0.037, 0.093], leather);
  seat.box([0, 0.874, -0.196], [0.081, 0.027, 0.021], 0xd92514);
  for (const d of [-1, 1])
    seat.bar([0, 0.865, -0.117], [d * 0.058, 0.884, -0.176], 0.006, chrome);
  seat.finish();
  const frame = assembly(hinge, material);
  frame.bar([-0.077, 0, 0], [-0.077, 0.034, 0.217], 0.032, orange, 0.026);
  frame.bar([-0.077, -0.04, 0.232], [-0.077, 0.112, 0.21], 0.032, paint);
  frame.bar([-0.077, 0.04, 0.221], [-0.077, 0.059, 0.218], 0.034, chrome);
  frame.finish();
  const stays = assembly(rear, material);
  const front = assembly(fork, material);
  const grips = assembly(bar, material);
  for (const d of [-1, 1]) {
    const axle = [d * 0.057, -0.027, -0.252];
    stays.bar([d * 0.027, 0, 0], axle, 0.013, paint);
    stays.bar(axle, [d * 0.057, 0.22, -0.176], 0.009, graphite);
    stays.bar([d * 0.057, 0.22, -0.176], [d * 0.025, 0, 0], 0.012, orange);
    stays.bar(
      [d * 0.057, 0.22, -0.176],
      [d * 0.065, 0.22, -0.371],
      0.009,
      chrome,
    );
    stays.bar([d * 0.065, 0.22, -0.371], axle, 0.007, chrome);
    stays.bar(
      [0.081, -0.027 + d * 0.039, -0.252],
      [0.081, 0.067 + d * 0.087, 0.203],
      0.004,
      tire,
    );
    front.bar([d * 0.055, 0.213, 0], [d * 0.041, 0.467, -0.058], 0.017, paint);
    grips.bar([0, 0, 0], [d * 0.285, 0.034, -0.051], 0.013, chrome);
    grips.bar(
      [d * 0.203, 0.023, -0.037],
      [d * 0.334, 0.038, -0.063],
      0.022,
      tire,
    );
    grips.bar(
      [d * 0.189, 0.025, -0.025],
      [d * 0.28, 0.003, 0.002],
      0.007,
      chrome,
    );
    grips.bar(
      [d * 0.187, 0.02, -0.034],
      [d * 0.2, 0.023, -0.036],
      0.018,
      orange,
    );
  }
  stays.box([0, 0.221, -0.266], [0.135, 0.021, 0.216], graphite);
  stays.hoop([0.081, -0.027, -0.252], 0.039, 0.007, chrome);
  stays.finish();
  front.bar([-0.052, 0.467, -0.058], [0.052, 0.467, -0.058], 0.022, graphite);
  front.bar([0, 0.454, -0.056], [0, 0.613, -0.073], 0.024, graphite);
  front.bar([0, 0.589, -0.073], [0, 0.616, -0.073], 0.026, orange);
  front.bar([0, 0.539, -0.058], [0, 0.539, 0.037], 0.043, graphite);
  front.bar([0, 0.539, 0.037], [0, 0.539, 0.045], 0.038, 0xffedbd);
  front.finish();
  grips.finish();
  const stem = assembly(column, material);
  stem.bar([0, 0.036, 0], [0, 0.46, 0.009], 0.016, chrome);
  stem.bar([0, 0.428, 0.008], [0, 0.451, 0.009], 0.023, graphite);
  stem.finish();
  const wheels = [];
  for (const d of [-1, 1]) {
    const wheel = assembly(d > 0 ? fork : rear, material);
    wheel.hoop([0, 0, 0], 0.189, 0.024, tire);
    wheel.hoop([0, 0, 0], 0.164, 0.009, chrome);
    for (const side of [-1, 1])
      wheel.hoop([side * 0.021, 0, 0], 0.184, 0.004, 0xbca579);
    wheel.hoop([-0.036, 0, 0], 0.067, 0.006, chrome);
    wheel.bar([-0.065, 0, 0], [0.065, 0, 0], 0.018, graphite);
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * i) / 12;
      wheel.bar(
        [i % 2 ? 0.033 : -0.033, 0, 0],
        [0, 0.164 * Math.cos(a), 0.164 * Math.sin(a)],
        0.0017,
        chrome,
      );
      if (i % 12 === 0)
        wheel.box(
          [0, 0.143 * Math.cos(a), 0.143 * Math.sin(a)],
          [0.013, 0.029, 0.019],
          ochre,
        );
    }
    const mesh = wheel.finish();
    mesh.name = d > 0 ? 'Front wheel' : 'Rear wheel';
    mesh.position.set(0, d > 0 ? 0.213 : -0.027, d > 0 ? 0 : -0.252);
    wheels.push(mesh);
  }
  const crank = assembly(root, material),
    pedals = [];
  for (const d of [-1, 1]) {
    crank.bar([d * 0.093, 0, 0], [d * 0.093, 0.164 * d, 0], 0.013, chrome);
    const pedal = assembly(root, material);
    pedal.box([0, 0, 0], [0.105, 0.017, 0.083], graphite);
    pedal.box([0, 0, -0.041], [0.09, 0.012, 0.004], orange);
    const shoe = pedal.finish();
    shoe.name = d < 0 ? 'Left pedal' : 'Right pedal';
    pedals.push(shoe);
  }
  const chain = crank.finish();
  chain.position.set(...hub);
  chain.name = 'Crank';
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x0b0808,
      transparent: true,
      opacity: 0.39,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.025;
  shadow.scale.set(0.33, 1, 0.867);
  root.add(shadow);
  root.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
  ctx.scene.add(root);
  const smooth = T.MathUtils.smoothstep,
    carry = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(0, 1, 0),
      Math.PI / 2,
    );
  const road = new T.Euler(), local = new T.Vector3(),
    heading = new T.Quaternion(),
    tmp = new T.Quaternion();
  return {
    root,
    draw(b, p, spine) {
      const t = b.progress ?? 1;
      const unpack = smooth(t, 0, 0.33),
        rearOpen = smooth(t, 0.29, 0.58),
        mainOpen = smooth(t, 0.38, 0.64),
        rise = smooth(t, 0.53, 0.73),
        sit = smooth(t, 0.72, 1);
      const onBack = t <= 0;
      root.scale.setScalar(0.5 + 0.5 * unpack);
      const close = ctx.camera && ctx.camera.position.distanceTo(p.pos) < 2.14;
      root.visible = (!onBack || p.mode === 'tp') && !(onBack && close);
      if (onBack && spine) {
        if (root.parent !== spine) spine.add(root);
        root.position.set(0, 0.016, -0.317);
        root.quaternion.copy(carry);
      } else {
        if (root.parent !== ctx.scene) ctx.scene.add(root);
        root.rotation.set((b.pitch || 0) - (b.nose || 0), b.heading + Math.PI, b.roll, 'YXZ');
        heading.copy(root.quaternion);
        const arc = Math.sin(Math.PI * unpack);
        local.set(
          0.43 * (1 - sit) + 0.26 * arc,
          0.15 * Math.sin(Math.PI * mainOpen) + 0.21 * arc,
          0,
        );
        root.position.copy(p.pos).add(local.applyQuaternion(heading));
        root.position.y += b.lift || 0;
        if (unpack < 1 && spine) {
          local.set(0, 0.016, -0.317);
          spine.localToWorld(local);
          root.position.lerp(local, 1 - unpack);
          root.quaternion.slerp(
            spine.getWorldQuaternion(tmp).multiply(carry),
            1 - unpack,
          );
        }
      }
      shadow.visible = t > 0.63;
      shadow.scale.set(t > 0.63 ? 0.33 : 0, 1, t > 0.63 ? 0.867 : 0);
      // Leave the contact patch on the road during the airborne arc.
      if (shadow.visible) {
        tmp.copy(root.quaternion).invert();
        shadow.position.set(0, 0.025 - (b.lift || 0), 0).applyQuaternion(tmp);
        shadow.quaternion.copy(tmp).multiply(heading.setFromEuler(
          road.set(b.pitch || 0, b.heading + Math.PI, 0, 'YXZ')));
        shadow.material.opacity = 0.39 / (1 + 3 * (b.lift || 0));
      }
      fork.rotation.y = b.steer * sit;
      rear.rotation.x = Math.PI * (1 - rearOpen);
      hinge.rotation.y = Math.PI * (1 - mainOpen);
      column.position.y = 0.56 - 0.411 * (1 - rise);
      bar.rotation.y = ((1 - rise) * Math.PI) / 2;
      saddle.position.set(0, -0.343 * (1 - rise), 0.089 * (1 - rise));
      for (const wheel of wheels) wheel.rotation.x = b.spin;
      chain.rotation.x = b.phase;
      for (let i = 0; i < 2; i++) {
        const d = i * 2 - 1;
        pedals[i].position.set(
          0.136 * d,
          0.307 + 0.164 * d * Math.cos(b.phase),
          0.018 + 0.164 * d * Math.sin(b.phase),
        );
        pedals[i].rotation.z = ((1 - rise) * d * Math.PI) / 2;
      }
    },
    dispose() {
      root.removeFromParent();
      root.traverse((o) => o.geometry?.dispose());
      shadow.material.dispose();
      material.dispose();
    },
  };
}
