import * as T from 'three';

// Fit the existing rig in bind space. Bone offsets carry the glove, bracelet
// and forearm together. The knees retain the original leg length for IK.
export function fitRunner(parts) {
  const { position: p, skinIndex: j } = parts.Canvas.geometry.attributes;
  const bones = parts.Canvas.skeleton.bones;
  const smooth = T.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    const name = bones[j.getX(i)].name;
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (name === 'Spine' || name === 'Pelvis') {
      const waist = smooth(y, 0.79, 1.13) * (1 - smooth(y, 1.13, 1.42));
      const shoulder = smooth(y, 0.82, 1.34);
      x *= 0.91 - 0.075 * shoulder - 0.1 * waist;
      z *= 0.96 - 0.04 * shoulder - 0.075 * waist;
      // Crop the front to the belt while retaining the two long rear tails.
      const front = smooth(z, -0.035, 0.052);
      const loose = 1 - smooth(y, 0.79, 1.075);
      y +=
        0.034 * shoulder +
        loose * (front * (0.946 - y) * 0.83 - (1 - front) * 0.048);
    } else if (name.endsWith('Shoulder') || name.endsWith('Elbow')) {
      const radius = name.endsWith('Shoulder') ? 0.78 : 0.84;
      const centre = Math.sign(x) * 0.17;
      x = centre + (x - centre) * radius;
      z *= radius;
      y -= 0.048 * smooth(y, 1.1, 1.16) * (1 - smooth(y, 1.18, 1.38));
    } else if (name.endsWith('Hip') || name.endsWith('Knee')) {
      const centre = Math.sign(x) * 0.1;
      x = centre + (x - centre) * (0.94 - 0.1 * smooth(y, 0.58, 0.9));
      z *= 0.92;
    }
    p.setXYZ(i, x, y, z);
  }
  p.needsUpdate = true;
  // Meshopt normals use signed bytes. Accumulate face normals in float so
  // the shared-vertex sums cannot saturate before normalization.
  parts.Canvas.geometry.deleteAttribute('normal');
  parts.Canvas.geometry.computeVertexNormals();
  parts.Skull.position.y += 0.03;
  parts.Skull.scale.set(0.91, 0.96, 0.94);
  for (const side of ['L', 'R']) {
    const shoulder = parts[side + 'Shoulder'];
    shoulder.position.x *= 0.91;
    shoulder.position.y += 0.01;
  }
}

// Raw-edged strips tied to the turned cuffs. Use actual moving geometry
// so their silhouettes follow the same folds in the shadow pass.
export function mantle(ctx, parts) {
  const pair = [-1, 1].map((side) => cuff(ctx, parts, side));
  return (...args) => {
    for (const update of pair) update(...args);
  };
}

function cuff(ctx, parts, side) {
  const geom = new T.BufferGeometry(),
    idx = [],
    colors = [],
    coords = [];
  const n = 26,
    m = 6;
  const ink = 0x151519,
    vermilion = 0x303038,
    tangerine = 0x67616a,
    bone = 0xd8cab4;
  for (let panel = 0; panel < 2; panel++) {
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= m; j++) {
        const k = coords.length;
        coords.push([panel, i / n, j / m]);
        const stripe = i === 4 || i === 6 || i === 18 || i === 19 || i === 23;
        const c =
          j === 0 || j === m
            ? ink
            : stripe && j > 1 && j < m - 1
              ? bone
              : panel === 1
                ? j === 2
                  ? tangerine
                  : ink
                : j === 1
                  ? tangerine
                  : vermilion;
        colors.push(...new T.Color(c).toArray());
        if (i && j) idx.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1);
      }
    }
  }
  const pos = new T.BufferAttribute(new Float32Array(colors.length), 3);
  pos.setUsage(T.DynamicDrawUsage);
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geom.setAttribute('position', pos);
  geom.setIndex(idx);
  const mat = ctx.patchMaterial(
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.12,
    }),
  );
  const cloth = new T.Mesh(geom, mat);
  cloth.name = 'Quay pennants';
  cloth.layers.set(ctx.layers.DYNAMIC);
  cloth.castShadow = cloth.receiveShadow = true;
  cloth.frustumCulled = false;
  const elbow = parts[side < 0 ? 'LElbow' : 'RElbow'];
  elbow.add(cloth);
  const sleeve = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.044, -0.274],
        [0.048, -0.26],
        [0.046, -0.243],
        [0.067, -0.217],
        [0.059, -0.201],
        [0.075, -0.17],
        [0.071, -0.146],
        [0.078, -0.113],
        [0.072, -0.09],
        [0.08, -0.065],
        [0.074, -0.039],
        [0.061, 0.014],
        [0.047, 0.056],
      ].map(([x, y]) => new T.Vector2(x, y)),
      16,
    ),
    ctx.patchMaterial(
      new T.MeshStandardMaterial({
        color: 0x212126,
        roughness: 0.93,
        side: T.DoubleSide,
      }),
    ),
  );
  sleeve.position.x = -side * 0.011;
  sleeve.castShadow = sleeve.receiveShadow = true;
  sleeve.layers.set(ctx.layers.DYNAMIC);
  elbow.add(sleeve);
  let lag = 0,
    whip = 0;
  return function flow(t, dt, p, fp) {
    cloth.visible = !fp && !p.swimming;
    sleeve.visible = !fp;
    if (!cloth.visible) return;
    const beat = ctx.state.route?.combo;
    const drive = beat?.beat ? Math.sin(Math.PI * beat.phase) : 0;
    whip += (drive - whip) * -Math.expm1(-dt * (drive > whip ? 20 : 6));
    const target = Math.min(1, p.speed / 7 + 0.06 * Math.abs(p.vel.y) + whip);
    lag += (target - lag) * -Math.expm1(-8 * dt);
    for (let k = 0; k < coords.length; k++) {
      const [panel, u, v] = coords[k];
      const r = v - 0.5,
        wave = 7 * t - 8 * u + side + 0.6 * panel;
      const length = (panel ? 0.284 : 0.405) + side * 0.046;
      const edge = u * (length + 0.043 * r);
      const x =
        side * (0.04 + 0.032 * u + 0.013 * panel + 0.23 * whip * u) +
        (0.016 + 0.045 * lag) * u * Math.sin(wave) +
        r * (panel ? 0.046 : 0.074);
      const y =
        -0.195 -
        edge * (0.95 - 0.54 * lag) +
        u * (0.016 + 0.056 * lag) * Math.sin(wave + 0.4);
      const z =
        -0.013 -
        0.029 * panel -
        edge * (0.16 + 0.72 * lag) +
        0.011 * Math.sin(v * 6.28 + u * 4) -
        0.031 * Math.sin(wave * 0.75) * u;
      pos.setXYZ(k, x, y, z);
    }
    pos.needsUpdate = true;
    geom.computeVertexNormals();
  };
}
