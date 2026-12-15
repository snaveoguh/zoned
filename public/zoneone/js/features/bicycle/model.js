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
  const body = assembly(root, material);
  const rear = [0, 0.349, -0.48],
    hub = [0, 0.307, 0.018],
    post = [0, 0.783, -0.105],
    head = [0, 0.78, 0.495];
  body.bar(hub, head, 0.047, paint, 0.036);
  body.bar(post, head, 0.029, paint, 0.024);
  body.bar(hub, post, 0.031, paint, 0.023);
  body.bar(post, [0, 0.91, -0.132], 0.017, chrome);
  body.bar([-0.175, 0.307, 0.018], [0.175, 0.307, 0.018], 0.032, graphite);
  body.box([0, 0.908, -0.134], [0.17, 0.044, 0.166], leather);
  body.box([0, 0.905, -0.018], [0.072, 0.038, 0.104], leather);
  body.bar(head, [0, 0.53, 0.532], 0.041, graphite);
  body.bar([0, 0.55, 0.528], [0, 0.59, 0.521], 0.042, ochre);
  for (const d of [-1, 1]) {
    const axle = [d * 0.068, rear[1], rear[2]];
    body.bar(axle, [d * 0.018, 0.748, -0.108], 0.014, paint);
    body.bar(axle, [d * 0.046, 0.307, 0.018], 0.018, paint);
    body.bar(axle, [d * 0.07, 0.755, -0.625], 0.008, graphite);
    body.bar(
      [d * 0.07, 0.755, -0.625],
      [d * 0.07, 0.755, -0.115],
      0.01,
      graphite,
    );
    body.bar([d * 0.026, 0.752, -0.1], [d * 0.03, 0.751, 0.434], 0.005, chrome);
    body.bar([d * 0.03, 0.751, 0.434], [d * 0.168, 0.96, 0.465], 0.004, tire);
  }
  body.box([0, 0.764, -0.491], [0.192, 0.016, 0.31], graphite);
  body.box([0, 0.854, -0.497], [0.206, 0.161, 0.236], paint);
  for (const z of [-0.561, -0.429])
    body.box([0, 0.857, z], [0.217, 0.171, 0.025], tire);
  body.box([0, 0.837, -0.619], [0.142, 0.02, 0.008], ochre);
  body.box([0, 0.758, -0.659], [0.115, 0.036, 0.027], 0xce1708);
  body.bar([0, 0.386, 0.118], [0, 0.616, 0.338], 0.043, leather);
  body.bar([0, 0.58, 0.306], [0, 0.626, 0.351], 0.045, chrome);
  body.hoop([0.081, 0.307, 0.018], 0.091, 0.012, graphite);
  body.hoop([0.081, 0.349, -0.48], 0.043, 0.008, chrome);
  for (const d of [-1, 1])
    body.bar(
      [0.081, 0.307 + d * 0.091, 0.018],
      [0.081, 0.349 + d * 0.043, -0.48],
      0.005,
      tire,
    );
  body.finish();
  const fork = new T.Group();
  fork.position.set(0, 0, 0.575);
  root.add(fork);
  const front = assembly(fork, material);
  for (const d of [-1, 1]) {
    front.bar(
      [d * 0.062, 0.349, 0],
      [d * 0.052, 0.64, -0.061],
      0.021,
      graphite,
    );
    front.bar(
      [d * 0.052, 0.64, -0.061],
      [d * 0.042, 0.72, -0.071],
      0.015,
      chrome,
    );
    front.bar([0, 1.02, -0.063], [d * 0.285, 1.054, -0.114], 0.014, chrome);
    front.bar(
      [d * 0.203, 1.043, -0.1],
      [d * 0.334, 1.058, -0.126],
      0.023,
      tire,
    );
    front.bar(
      [d * 0.193, 1.045, -0.088],
      [d * 0.28, 1.023, -0.061],
      0.007,
      chrome,
    );
  }
  front.bar([-0.062, 0.71, -0.07], [0.062, 0.71, -0.07], 0.025, graphite);
  front.bar([0, 0.706, -0.07], [0, 0.968, -0.112], 0.025, paint);
  front.bar([0, 0.968, -0.112], [0, 1.02, -0.063], 0.022, tire);
  front.bar([0, 0.9, -0.102], [0, 0.9, 0.02], 0.054, graphite);
  front.bar([0, 0.9, 0.02], [0, 0.9, 0.03], 0.049, 0xffdfa2);
  front.finish();
  const wheels = [];
  for (const d of [-1, 1]) {
    const wheel = assembly(d > 0 ? fork : root, material);
    wheel.hoop([0, 0, 0], 0.317, 0.032, tire);
    wheel.hoop([0, 0, 0], 0.286, 0.012, chrome);
    wheel.hoop([-0.058, 0, 0], 0.084, 0.008, chrome);
    wheel.bar([-0.076, 0, 0], [0.076, 0, 0], 0.026, graphite);
    for (let i = 0; i < 28; i++) {
      const t = (Math.PI * i) / 14;
      wheel.bar(
        [i % 2 ? 0.043 : -0.043, 0, 0],
        [0, 0.283 * Math.cos(t), 0.283 * Math.sin(t)],
        0.0017,
        chrome,
      );
      if (i % 7 === 0)
        wheel.box(
          [0, 0.24 * Math.cos(t), 0.24 * Math.sin(t)],
          [0.017, 0.036, 0.025],
          ochre,
        );
    }
    const mesh = wheel.finish();
    mesh.position.set(0, 0.349, d > 0 ? 0 : -0.48);
    wheels.push(mesh);
  }
  const crank = assembly(root, material);
  const pedals = [];
  for (const d of [-1, 1]) {
    crank.bar([d * 0.093, 0, 0], [d * 0.093, 0.164 * d, 0], 0.013, chrome);
    const pedal = assembly(root, material);
    pedal.box([0, 0, 0], [0.105, 0.017, 0.083], graphite);
    pedal.box([0, 0, -0.041], [0.09, 0.012, 0.004], ochre);
    pedals.push(pedal.finish());
  }
  const chain = crank.finish();
  chain.position.set(...hub);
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
  shadow.scale.set(0.33, 1, 1.05);
  root.add(shadow);
  root.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
  ctx.scene.add(root);
  return {
    root,
    draw(b, p) {
      root.position.copy(p.pos);
      root.rotation.set(0, b.heading + Math.PI, b.roll, 'YXZ');
      shadow.rotation.z = -b.roll;
      fork.rotation.y = b.steer;
      for (const wheel of wheels) wheel.rotation.x = b.spin;
      chain.rotation.x = b.phase;
      for (let i = 0; i < 2; i++) {
        const d = i * 2 - 1;
        pedals[i].position.set(
          0.136 * d,
          0.307 + 0.164 * d * Math.cos(b.phase),
          0.018 + 0.164 * d * Math.sin(b.phase),
        );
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
