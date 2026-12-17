import * as T from 'three';

// The final crossing plate leads into the Lens offices.
export function entrance(ctx, end, yaw) {
  const door = new T.Group();
  door.name = 'Lens · west reception';
  door.position.copy(end);
  door.rotation.y = yaw;
  const black = [0.037, 0.051, 0.062],
    gold = [0.62, 0.33, 0.119],
    bronze = [0.19, 0.12, 0.07],
    amber = [3.4, 1.54, 0.43],
    white = [3.7, 3.05, 2.2];
  const parts = [],
    o = new T.Object3D(),
    cube = new T.BoxGeometry();
  function box(x, y, z, w, h, d, color, rz = 0, rx = 0) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, 0, rz);
    o.updateMatrix();
    parts.push([o.matrix.clone(), new T.Color(...color)]);
  }
  function batch(parent, material) {
    const mesh = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    parent.add(mesh);
    parts.length = 0;
  }
  function panel(parent, x, y, z, w, h, back = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const pen = canvas.getContext('2d'),
      map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, color: new T.Color(2, 2, 2) }),
    );
    mesh.position.set(x, y, z);
    if (back) mesh.rotation.y = Math.PI;
    parent.add(mesh);
    return (header, title, sub, accent = '#efc27f') => {
      pen.fillStyle = '#06111a';
      pen.fillRect(0, 0, 1024, 384);
      pen.fillStyle = accent;
      pen.fillRect(0, 0, 12, 384);
      pen.fillRect(48, 105, 924, 3);
      pen.font = 'bold 40px monospace';
      pen.fillText(header, 48, 73);
      pen.font = 'bold 98px sans-serif';
      pen.fillStyle = '#f5efe4';
      pen.fillText(title, 43, 227, 914);
      pen.fillStyle = accent;
      pen.font = 'bold 46px monospace';
      pen.fillText(sub, 48, 328, 910);
      for (let i = 0; i < 28; i++)
        pen.fillRect(770 + i * 7, 42, 2 + (i % 4), 30);
      map.needsUpdate = true;
    };
  }
  function portal(parent, z, sign) {
    box(0, 3, z, 8, 6, 0.35, black);
    for (const d of [-1, 1]) {
      box(1.02 * d, 1.8, z + sign * 0.21, 2, 3.6, 0.13, bronze);
      for (let j = 0; j < 18; j++)
        box(
          (2.09 + j * 0.102) * d,
          2.9,
          z + sign * 0.24,
          0.041,
          5.8,
          0.25,
          j % 4 ? gold : bronze,
        );
      box(2.12 * d, 1.8, z + sign * 0.41, 0.052, 3.6, 0.05, amber);
      box(0.056 * d, 1.8, z + sign * 0.28, 0.025, 3.6, 0.02, gold);
    }
    box(0, 3.63, z + sign * 0.31, 4.28, 0.045, 0.08, white);
    panel(
      parent,
      0,
      4.62,
      z + sign * 0.31,
      4,
      1.5,
      sign < 0,
    )(
      '01    /    THE VOICE',
      sign > 0 ? 'THE LENS' : 'WEST EXIT',
      sign > 0 ? 'WEST RECEPTION' : 'RETURN TO CROSSING',
    );
  }
  portal(door, -0.48, 1);
  batch(door, new T.MeshBasicMaterial());

  door.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  ctx.scene.add(door);
  return {
    door,
    dispose() {
      door.removeFromParent();
      door.traverse((m) => {
        if (!m.isMesh) return;
        if (m.isInstancedMesh) m.dispose();
        m.material.map?.dispose();
        m.geometry.dispose();
        m.material.dispose();
      });
    },
  };
}
