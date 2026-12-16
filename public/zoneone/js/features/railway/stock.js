// One brass-trimmed two-car electric, paired sliding doors and a short viaduct.
import * as T from 'three';

export function stock(ctx) {
  const root = new T.Group(),
    train = new T.Group();
  root.name = 'Night line';
  root.add(train);
  const solid = new T.MeshStandardMaterial({
      roughness: 0.48,
      metalness: 0.19,
    }),
    lamp = new T.MeshBasicMaterial(),
    geo = new T.BoxGeometry(),
    o = new T.Object3D();
  const brass = 0xe3a057,
    oil = 0x162430,
    red = 0x992e29,
    cream = 0xf5deb6,
    rubber = 0x0d131c;
  const hot = new T.Color(3.5, 1.55, 0.4),
    ice = new T.Color(0.21, 1.7, 2.4);
  function batch(parent, draw) {
    const all = [[], []];
    draw((x, y, z, w, h, d, c, a = 0) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.set(0, 0, a);
      o.updateMatrix();
      all[c.isColor ? 1 : 0].push([o.matrix.clone(), new T.Color(c)]);
    });
    all.forEach((items, i) => {
      if (!items.length) return;
      const m = new T.InstancedMesh(geo, i ? lamp : solid, items.length);
      items.forEach(([matrix, c], n) => {
        m.setMatrixAt(n, matrix);
        m.setColorAt(n, c);
      });
      m.layers.set(ctx.layers.EXTERIOR);
      m.receiveShadow = true;
      parent.add(m);
    });
  }
  batch(root, (b) => {
    for (const s of [-1, 1]) {
      b(0, -0.48, 0.86 * s, 66, 0.16, 0.15, oil);
      b(0, -0.565, 1.32 * s, 66, 0.055, 0.055, ice);
    }
    b(0, -0.74, 0, 66, 0.32, 2.8, oil);
    b(0, 0.018, -2.1, 14, 0.048, 1.2, oil);
    for (let j = -6; j <= 6; j++) b(j, 0.052, -2.22, 0.71, 0.02, 0.13, hot);
    for (let j = -30; j <= 30; j += 6) {
      b(j, -1.91, 0, 1, 2.2, 1.3, oil);
      b(j, -1, 0, 1.43, 0.35, 2.66, brass);
    }
    for (const s of [-1, 1]) {
      b(s * 3, 1.7, -1.94, 0.104, 3.4, 0.104, brass);
      b(s * 3, 2.3, -2.01, 0.08, 0.84, 0.064, ice);
    }
    b(0, 3.36, -1.89, 6.5, 0.12, 0.65, oil);
    b(0, 3.26, -2.03, 6.2, 0.08, 0.095, ice);
  });
  batch(train, (b) => {
    for (const k of [0, 10]) {
      b(k, -0.075, 0, 9.8, 0.24, 2.91, oil);
      b(k, 2.887, 0, 9.8, 0.23, 2.94, red);
      b(k, 3.03, 0, 9.36, 0.113, 2.35, cream);
      b(k, 2.73, 0, 8.88, 0.08, 0.22, hot);
      for (let j = -8; j < 9; j++)
        b(k + j * 0.23, 3.156, 0, 0.126, 0.17, 1.17, oil);
      for (const s of [-1, 1]) {
        b(k + s * 4.82, 1.4, 0, 0.18, 2.77, 2.82, red);
        b(k + s * 4.93, 1.81, 0, 0.06, 1.23, 2.69, oil);
        b(k + s * 4.96, 0.91, 0, 0.06, 0.17, 2.34, hot);
        b(k + s * 3.33, -0.28, 0, 1.84, 0.34, 2.26, rubber);
        b(k, 2.55, s * 1.42, 9.8, 0.43, 0.13, red);
        b(k, 2.7, s * 1.5, 9.8, 0.05, 0.028, brass);
        for (const t of [-1, 1]) {
          const x = k + t * 2.9;
          b(x, 0.59, s * 1.43, 4.02, 1.18, 0.15, red);
          b(x, 0.98, s * 1.51, 4.02, 0.108, 0.03, cream);
          for (let j = 0; j < 3; j++)
            b(x, 0.19 + j * 0.073, s * 1.51, 3.92, 0.035, 0.04, brass);
          b(x, 0.44, s * 0.99, 3.64, 0.23, 0.68, oil);
          b(x, 0.85, s * 1.294, 3.64, 0.65, 0.12, oil);
          for (let j = -2; j <= 2; j++) {
            b(x + j * 0.934, 1.74, s * 1.43, 0.092, 1.29, 0.14, oil);
            b(x + j * 0.934, 2.14, s * 0.82, 0.019, 0.29, 0.019, brass);
            b(x + j * 0.934, 1.99, s * 0.82, 0.164, 0.032, 0.04, brass);
          }
        }
        b(k, 2.45, s * 1.502, 1.8, 0.09, 0.026, ice);
        b(k, 2.284, s * 0.82, 8.14, 0.045, 0.045, brass);
        b(k, 0.78, s * 0.43, 0.045, 1.56, 0.045, brass);
      }
    }
  });
  const doors = [-1, 1].map((s) => {
    const d = new T.Group();
    train.add(d);
    batch(d, (b) => {
      for (const k of [0, 10])
        for (const side of [-1, 1]) {
          b(k + s * 0.442, 1.17, side * 1.396, 0.874, 2.34, 0.084, cream);
          b(k + s * 0.442, 1.68, side * 1.396, 0.67, 1.09, 0.105, oil);
          b(k + s * 0.064, 1.17, side * 1.396, 0.048, 2.34, 0.128, brass);
        }
    });
    return d;
  });
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const c = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(
    new T.PlaneGeometry(4.88, 0.61),
    new T.MeshBasicMaterial({ map }),
  );
  board.position.set(0, 2.89, -2.16);
  board.rotation.y = Math.PI;
  board.layers.set(ctx.layers.EXTERIOR);
  root.add(board);
  function label(name) {
    c.fillStyle = '#10191f';
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#ffcb78';
    c.font = 'bold 73px monospace';
    c.textAlign = 'center';
    c.fillText(name, 512, 89, 955);
    map.needsUpdate = true;
  }
  ctx.scene.add(root);
  return {
    root,
    train,
    label,
    open(amount) {
      doors[0].position.x = -amount * 0.87;
      doors[1].position.x = amount * 0.87;
    },
    dispose() {
      root.removeFromParent();
      root.traverse((a) => {
        if (a.isInstancedMesh) a.dispose();
      });
      for (const a of [map, board.material, board.geometry, geo, solid, lamp])
        a.dispose();
    },
  };
}
