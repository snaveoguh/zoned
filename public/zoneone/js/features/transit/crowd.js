import * as T from 'three';

// Distant platform silhouettes. All distances in metres, local +Z is forward.
export function crowd(ctx, group) {
  let seed = 8053;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const coats = [0x333937, 0x574936, 0x9f5420, 0x26272b, 0x642e28, 0x827157, 0x39392a, 0x313c42];
  const people = [];
  function add(x, z, yaw, speed, umbrella) {
    people.push({
      x,
      z,
      yaw,
      speed,
      umbrella,
      coat: pick(coats),
      trousers: pick([0x20222a, 0x413e38, 0x293840]),
      skin: pick([0x724331, 0xb27e60, 0xdeab87, 0x956750]),
      hood: rand() < 0.6,
      pack: rand() < 0.42,
      height: 0.91 + rand() * 0.18,
      hem: 0.65 + rand() * 0.27,
      phase: rand() * 6.28,
      repair: people.length % 3 ? 0x40372d : 0x9f744a,
      width: 0.88 + rand() * 0.29,
    });
  }
  for (const [z, size] of [
    [-41, 2],
    [-21, 1],
    [-5, 3],
    [1, 2],
    [5, 3],
    [12, 1],
    [16, 2],
    [23, 3],
    [32, 2],
    [55, 2],
    [77, 1],
  ]) {
    for (let i = 0; i < size; i++) {
      const turn = size === 2 ? (i ? -0.92 : 0.92) : rand() * 0.8 - 0.4;
      add(
        -24.79 + rand() * 0.26,
        z + i * 1.09,
        -Math.PI / 2 + turn,
        0,
        i === 0 && rand() < 0.55 ? pick([0x26333e, 0x922f24, 0x986d37]) : null,
      );
    }
  }
  // Same speed within a lane keeps pairs together and prevents overtaking.
  for (const z of [-58, -32, -13, -2, -0.7, 9, 22, 40, 61, 84]) add(-23.64, z, 0, 1.31, null);
  for (const z of [-48, -24, -7, 3, 14, 26, 27.35, 46, 69])
    add(-22.72, z, Math.PI, 1.06, rand() < 0.34 ? 0x374552 : null);

  const batches = [];
  function batch(geometry, capacity, material) {
    const mesh = new T.InstancedMesh(geometry, material, capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(new T.Vector3(-23.7, 55, 13.5), 80);
    mesh.castShadow = mesh.receiveShadow = !material.transparent;
    group.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const fabric = ctx.patchMaterial(new T.MeshStandardMaterial({ roughness: 0.94 }));
  const profile = [
    [0, -0.5],
    [0.43, -0.43],
    [0.5, 0.24],
    [0.42, 0.42],
    [0, 0.5],
  ].map(([x, y]) => new T.Vector2(x, y));
  const body = batch(new T.LatheGeometry(profile, 7), people.length * 21, fabric);
  const rain = batch(
    new T.SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, 1.25),
    people.length,
    ctx.patchMaterial(
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.78, vertexColors: true }),
    ),
  );
  // Faded replacement panels and a torn skirt on the canopy.
  const verts = rain.geometry.attributes.position;
  const dye = [];
  for (let i = 0; i < verts.count; i++) {
    const rib = i % 13;
    const patched = rib === 3 || rib === 4 || rib === 10;
    dye.push(...(patched ? [1.52, 1.08, 0.69] : [0.52, 0.56, 0.54]));
    if (i >= 52 && (rib === 7 || rib === 3)) verts.setY(i, verts.getY(i) - 0.34);
  }
  rain.geometry.setAttribute('color', new T.Float32BufferAttribute(dye, 3));
  rain.geometry.computeVertexNormals();
  // Transparent edge on a radial fan. No texture upload or secondary shadow camera.
  const disc = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const rgba = new Float32Array(disc.attributes.position.count * 4);
  rgba[3] = 0.65;
  disc.setAttribute('color', new T.BufferAttribute(rgba, 4));
  const shade = batch(
    disc,
    people.length * 3,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
    }),
  );

  body.name = 'Line 5 · commuters';
  rain.name = 'Line 5 · umbrellas';
  shade.name = 'Line 5 · contact shadows';
  const root = new T.Matrix4(),
    local = new T.Matrix4(),
    color = new T.Color();
  let first = true;
  function part(mesh, tint, x, y, z, w, h, d, tilt = 0) {
    local.makeRotationX(tilt);
    const e = local.elements;
    e[0] *= w;
    e[5] *= h;
    e[6] *= h;
    e[9] *= d;
    e[10] *= d;
    local.setPosition(x, y, z).premultiply(root);
    if (first && tint !== null) mesh.setColorAt(mesh.count, color.setHex(tint));
    mesh.setMatrixAt(mesh.count++, local);
  }
  function segment(tint, x, y, z, y2, z2, width) {
    part(
      body,
      tint,
      x,
      (y + y2) / 2,
      (z + z2) / 2,
      width,
      Math.hypot(y - y2, z - z2) + 0.075,
      width,
      Math.atan2(z - z2, y - y2),
    );
  }

  function update(t) {
    for (const b of batches) b.count = 0;
    for (const p of people) {
      const { x, yaw, speed, height: s, coat, skin, phase, umbrella } = p;
      const z = speed ? T.MathUtils.euclideanModulo(p.z + 64 + Math.cos(yaw) * speed * t, 155) - 64 : p.z;
      const idle = Math.sin(t * 1.58 + phase);
      root.makeRotationY(yaw + (speed ? 0 : 0.14 * idle)).multiplyScalar(s);
      root.elements[15] = 1;
      root.setPosition(x, 54, z);
      const cycle = phase + (t * speed) / (1.33 * s);
      const bounce = speed ? 0.024 * Math.cos(4 * Math.PI * cycle) : 0.006 * idle;
      const shoulder = 1.43 + bounce;
      const hip = 0.9 + bounce;
      const lean = (speed ? 0.069 : 0.02 * idle) + (p.pack ? 0.049 : 0.017);
      part(shade, null, 0, 0.009, 0, 0.55, 1, 0.47);
      part(
        body,
        coat,
        0,
        (shoulder + p.hem) / 2,
        lean * 0.5,
        0.468 * p.width,
        shoulder - p.hem + 0.18,
        0.324,
        0.08,
      );
      part(body, p.pack ? p.repair : coat, 0, shoulder - 0.04, lean, 0.505 * p.width, 0.245, 0.32);
      part(body, p.hood ? coat : 0x241e1d, 0, shoulder + 0.164, lean, p.hood ? 0.277 : 0.22, 0.326, 0.273);
      part(body, skin, 0, shoulder + 0.126, lean + 0.064, 0.192, 0.206, 0.194);
      if (p.pack) part(body, 0x242629, 0, shoulder - 0.161, lean - 0.205, 0.338, 0.478, 0.193, 0.07);
      for (const side of [-1, 1]) {
        // Linear foot travel cancels root motion for the planted half cycle.
        const u = (cycle + (side + 1) * 0.25) % 1;
        const swing = Math.max(0, 2 * u - 1);
        const foot = speed ? 1.33 * (0.25 - u + swing * swing * (3 - 2 * swing)) : side * 0.069;
        const lift = speed ? 0.126 * Math.sin(Math.PI * swing) ** 2 : 0;
        const knee = foot * 0.49 + 0.075 + lift * 0.91;
        const leg = side * 0.108;
        segment(p.trousers, leg, hip, 0, 0.51, knee, 0.167);
        segment(p.trousers, leg, 0.51, knee, 0.11 + lift, foot, 0.137);
        part(body, 0x1b1918, leg, 0.055 + lift, foot + 0.055, 0.145, 0.11, 0.283);
        part(shade, null, leg, 0.011, foot + 0.055, 0.184, 1, 0.25);
        const holding = umbrella && side === 1;
        const arm = side * 0.231 * p.width;
        const elbow = lean - 0.052 - foot * 0.34;
        const hand = holding ? 0.243 : 0.07 - foot * 0.71;
        const wrist = holding ? shoulder - 0.186 : shoulder - 0.51 + Math.abs(foot) * 0.2;
        segment(coat, arm, shoulder, lean, shoulder - 0.285, elbow, 0.144);
        segment(
          side === 1 && p.phase < 3 ? p.repair : coat,
          arm,
          shoulder - 0.285,
          elbow,
          wrist,
          hand,
          0.125,
        );
        part(body, skin, arm, wrist - 0.041, hand, 0.092, 0.143, 0.103);
        if (side === -1 && p.phase > 4 && !p.pack) {
          // Patched shopping sack carried below the wrist.
          part(body, p.repair, arm - 0.038, wrist - 0.269, hand, 0.196, 0.433, 0.325, -foot * 0.28);
          part(body, 0x26221d, arm - 0.038, wrist - 0.19, hand, 0.204, 0.066, 0.333, -foot * 0.28);
        }
        if (holding) {
          part(body, 0x272424, arm, shoulder + 0.092, hand, 0.025, 0.915, 0.025);
          part(rain, umbrella, arm, shoulder + 0.368, hand, 0.637, 0.256, 0.637, 0.072);
        }
      }
    }
    for (const b of batches) b.instanceMatrix.needsUpdate = true;
    first = false;
  }
  update(0);
  return update;
}
