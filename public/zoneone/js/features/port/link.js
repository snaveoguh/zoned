import * as T from 'three';

// Box girder, iron lattice pylons and fan stays. Deck surfacing is stitched
// directly into the quay's existing material and vertex grid in path.js.
export function harbourSpan(group) {
  const iron = [0.026, 0.053, 0.058],
    oxide = [0.21, 0.092, 0.044],
    zinc = [0.21, 0.26, 0.25],
    lamp = [1.05, 2.32, 1.78],
    ember = [3.6, 1.23, 0.16];
  const obj = new T.Object3D(),
    rows = [];
  function add(x, y, z, w, h, d, color, angle = 0) {
    obj.position.set(x, 3 + y, 650 + z);
    obj.rotation.z = angle;
    obj.scale.set(w, h, d);
    obj.updateMatrix();
    rows.push([obj.matrix.clone(), new T.Color(...color)]);
  }
  add(1095, -0.63, 0, 170, 0.9, 11.96, iron);
  for (const dir of [-1, 1]) {
    const z = dir * 5.72;
    add(1095, 0.14, z, 170, 0.28, 0.5, oxide);
    for (const h of [0.45, 0.77, 1.08]) add(1095, h, z, 170, 0.07, 0.09, zinc);
    for (let x = 1011; x < 1180; x += 3) {
      add(x, 0.58, z, 0.12, 1.16, 0.13, iron);
      add(x, 1.18, z, 0.15, 0.09, 0.16, ember);
    }
    for (let x = 1016; x < 1179; x += 12) {
      add(x, -2, z, 0.64, 5, 0.6, iron);
      add(x, 0.8, z, 0.33, 0.95, 0.36, oxide);
      add(x, 1.44, z, 0.24, 0.37, 0.23, lamp);
      add(x, 1.65, z, 0.43, 0.09, 0.47, zinc);
    }
    for (const x of [1054, 1136]) {
      add(x, 7.7, z, 1.35, 25, 0.94, iron);
      add(x, 20.4, z, 0.25, 0.45, 0.3, ember);
      add(x, 11.8, z - dir * 0.48, 0.19, 16, 0.04, lamp);
      for (const side of [-1, 1]) {
        add(x + side * 0.68, 9, z, 0.17, 21, 1.12, oxide);
        for (let k = 1; k <= 6; k++) {
          const dx = side * k * 6,
            dy = 10 + k * 1.46;
          add(
            x + dx / 2,
            0.28 + dy / 2,
            z,
            Math.hypot(dx, dy),
            0.094,
            0.09,
            zinc,
            Math.atan2(-dy, dx),
          );
        }
      }
    }
  }
  for (const x of [1054, 1136]) {
    for (const h of [8.5, 18.5]) {
      add(x, h, 0, 1, 0.73, 11.55, iron);
      add(x, h - 0.38, 0, 0.41, 0.063, 9.8, lamp);
    }
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    rows.length,
  );
  mesh.name = 'Salt Quay · eastern stays';
  rows.forEach(([matrix, color], i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color);
  });
  group.add(mesh);
  return () => {
    mesh.removeFromParent();
    mesh.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  };
}
