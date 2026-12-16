import * as T from 'three';

// Six overlapping covers share a single draw. Capture each hinge transform
// once, then tumble outwards in roof space independently of the sinking body.
export function plates(ctx, unit, body) {
  const mat = ctx.patchMaterial(
    new T.MeshStandardMaterial({ metalness: 0.47, roughness: 0.38 }),
  );
  const geom = new T.BoxGeometry(0.065, 0.205, 0.44);
  const p = geom.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getY(i) * 0.59);
  geom.computeVertexNormals();
  const covers = new T.InstancedMesh(geom, mat, 6);
  covers.name = 'Rook · mantle';
  covers.castShadow = covers.receiveShadow = true;
  covers.frustumCulled = false;
  unit.add(covers);
  const dummy = new T.Object3D(),
    scale = new T.Vector3(),
    base = new T.Quaternion();
  const anchors = Array.from({ length: 6 }, (_, i) => {
    covers.setColorAt(i, new T.Color(i % 3 === 1 ? 0xd34520 : 0x535968));
    return new T.Vector3();
  });
  let detached = false;
  return (pose) => {
    if (detached && pose.time > 1.5) return;
    if (!detached || !pose.broken) {
      base.copy(body.quaternion);
      scale.copy(body.scale);
    }
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1,
        row = (i % 3) - 1,
        anchor = anchors[i];
      if (!detached || !pose.broken)
        anchor
          .set(side * 0.288, 0.072 + row * 0.012, row * 0.213)
          .multiply(scale)
          .applyQuaternion(base)
          .add(body.position);
      dummy.position.copy(anchor);
      dummy.quaternion.copy(base);
      const t = pose.broken ? Math.max(0, pose.time - 0.092) : 0;
      if (t) {
        const v = 1.32 + 0.54 * row;
        const land = (v + Math.sqrt(v * v + 19.62 * (anchor.y - 0.037))) / 9.81;
        const q = Math.min(land, t);
        dummy.translateX(side * (1.25 + row * 0.19) * q);
        dummy.translateZ(row * 0.81 * q);
        dummy.position.y = anchor.y + v * q - 4.905 * q * q;
        dummy.rotateX(row * q * 4);
        dummy.rotateZ(side * q * 9);
        if (t > land) {
          dummy.quaternion.setFromEuler(
            flat.set(0, row + 0.6 * side, (side * Math.PI) / 2, 'YXZ'),
          );
          dummy.position.y =
            0.037 + 0.08 * Math.sin(Math.min(Math.PI, (t - land) * 14));
        }
      } else dummy.rotateZ(side * 0.49);
      dummy.updateMatrix();
      covers.setMatrixAt(i, dummy.matrix);
    }
    detached = pose.broken;
    covers.instanceMatrix.needsUpdate = true;
  };
}
const flat = new T.Euler();
