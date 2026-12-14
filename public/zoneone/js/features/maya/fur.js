import * as T from 'three';

// Shape the guard coat in bind space. Keep the flanks, legs and ears separate
// so added volume doesn't change the contact points of the paws.
export function groom(mesh) {
  const src = mesh.geometry.attributes,
    original = src.position;
  const p = new T.Vector3(),
    n = p.clone(),
    side = p.clone();
  let seed = 37;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out = { position: [], normal: [], skinIndex: [], skinWeight: [] };
  const ramp = T.MathUtils.smoothstep;
  for (let i = 0; i < original.count; i++) {
    p.fromBufferAttribute(original, i);
    n.fromBufferAttribute(src.normal, i);
    const { y, z } = p;
    const neck =
      ramp(z, 0.4, 0.83) *
      (1 - ramp(z, 1, 1.19)) *
      ramp(y, 0.66, 0.95) *
      (1 - ramp(y, 1.22, 1.43));
    const cheek =
      ramp(z, 0.88, 1) *
      (1 - ramp(z, 1.12, 1.24)) *
      ramp(y, 1, 1.13) *
      (1 - ramp(y, 1.28, 1.4));
    const head = ramp(z, 0.88, 1.09);
    const tail = ramp(-z, 0.91, 1.21);
    p.x *= 1.13 + 0.26 * head + 0.25 * neck + 0.28 * cheek + 0.68 * tail;
    p.y += (p.y - 1.04) * tail * 0.68;
    if (y < 0.75) p.addScaledVector(n, 0.016 * ramp(y, 0.03, 0.21));
    p.z += neck * 0.045 * n.z;
    if (z > 1.26) p.z -= 0.043 * ramp(z, 1.26, 1.47);
    original.setXYZ(i, p.x, p.y, p.z);
    if (y < 0.15 || z > 1.21 || rand() > 0.81) continue;
    side
      .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .cross(n)
      .normalize()
      .multiplyScalar(0.003 + 0.004 * rand());
    const len =
      (0.018 + rand() * 0.026) *
      (1 - 0.66 * head + 0.8 * neck + 0.53 * tail + cheek);
    for (const s of [-1, 1, 0]) {
      if (s)
        out.position.push(p.x + side.x * s, p.y + side.y * s, p.z + side.z * s);
      else
        out.position.push(
          p.x + n.x * len * 0.54,
          p.y + (n.y * 0.5 - 0.76) * len,
          p.z + (n.z * 0.54 - 0.74) * len,
        );
      out.normal.push(n.x, n.y, n.z);
      for (const key of ['skinIndex', 'skinWeight'])
        for (let j = 0; j < 4; j++) out[key].push(src[key].getComponent(i, j));
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, values] of Object.entries(out))
    geo.setAttribute(
      key,
      new T.BufferAttribute(
        key === 'skinIndex'
          ? new Uint16Array(values)
          : new Float32Array(values),
        src[key].itemSize,
      ),
    );
  const tufts = new T.SkinnedMesh(geo, mesh.material);
  tufts.bind(mesh.skeleton, mesh.bindMatrix);
  tufts.boundingSphere = mesh.boundingSphere.clone();
  tufts.layers.mask = mesh.layers.mask;
  tufts.receiveShadow = true;
  mesh.parent.add(tufts);
  return tufts;
}
