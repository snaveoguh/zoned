// Hand-bent tubing diagrams. The fruit merchant's seed and the tavern's
// drowned sun each start a different connected run of fictional letterforms.
import * as T from 'three';

function tubing(pub) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 384;
  const p = canvas.getContext('2d');
  p.scale(1.5, 1.5);
  p.lineCap = 'round';
  p.lineJoin = 'round';
  const ink = pub ? '#ff1383' : '#00ecff',
    accent = pub ? '#ff913a' : '#b2ff42';
  function glow(d, c, w) {
    const path = new Path2D(d);
    p.shadowColor = c;
    for (const [sw, b, col] of [
      [w + 5, 36, c],
      [w + 3, 12, c],
      [w, 4, c],
      [w * 0.39, 0, '#fff8ed'],
    ]) {
      p.lineWidth = sw;
      p.strokeStyle = col;
      p.shadowBlur = b;
      p.stroke(path);
    }
  }
  glow(
    'M278 41H940Q984 41 984 84V127 M985 157Q985 210 944 210H281 M63 185L43 165V89L69 60',
    ink,
    3,
  );
  glow('M320 56H857 M906 56H939 M418 195H936', accent, 2);
  if (pub) {
    glow(
      'M85 142A82 82 0 1 1 242 145 M111 136A56 56 0 0 1 217 136 M65 151Q88 139 111 151T157 151T203 151T249 151 M81 175Q104 163 127 175T173 175T219 175 M111 196H208 M145 215H174',
      ink,
      7,
    );
    glow(
      'M126 115Q165 69 205 115Q165 149 126 115 M157 113L166 103L175 113L166 124Z M102 58L86 39 M164 31V13 M228 57L245 39',
      accent,
      5,
    );
    glow(
      'M279 161Q314 188 353 150L394 103L398 143Q403 172 433 149Q449 137 451 118L459 83L464 137Q468 165 493 151L545 122Q558 162 588 149L615 134L655 84L656 151L690 132Q708 171 744 140L770 113Q773 147 794 148Q834 149 856 100L868 143Q875 167 940 112 M318 142L347 109L318 89L299 116Z M508 119L549 84L571 101 M783 102L820 84',
      ink,
      9,
    );
    glow(
      'M368 170L392 166 M419 95L424 93 M526 171L549 165 M602 92L609 87 M678 98L686 94 M722 96L727 92 M889 92L898 86 M899 170L933 157',
      accent,
      5,
    );
  } else {
    glow(
      'M162 89C43 61 84 240 160 204C247 241 281 66 162 89 M120 134C117 172 151 183 154 179 M152 72Q114 67 113 39Q148 38 152 72 M164 81Q176 18 236 33Q215 79 164 81',
      ink,
      7,
    );
    glow(
      'M180 131Q206 141 183 163Q159 149 180 131 M74 117L72 144 M249 168L237 190 M189 60L219 42',
      accent,
      5,
    );
    glow(
      'M295 150Q339 120 341 85Q302 96 313 121Q338 175 395 144L447 89L435 150H481Q520 137 515 110Q506 82 480 110Q482 155 558 155Q592 155 612 121L626 87L629 145Q647 168 673 142L702 109L723 142Q749 173 796 128Q801 85 773 92Q754 116 784 134Q821 161 867 115L907 87Q927 125 900 151L848 167 M353 119L379 95 M565 126L582 97',
      ink,
      9,
    );
    glow(
      'M297 172L324 165 M377 166H417 M459 90L463 87 M541 109L545 105 M639 99L667 85 M709 91L717 87 M764 171L791 162 M833 100L841 90 M924 151L940 122',
      accent,
      5,
    );
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function neon(ctx, root) {
  const group = new T.Group();
  root.add(group);
  group.name = 'Night market electrical';
  const bars = [],
    tubes = [],
    o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  const dark = 0x211923,
    metal = 0x4b3440;
  function part(list, col, x, y, z, w, h, d) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    list.push([o.matrix.clone(), new T.Color(col)]);
  }
  function cable(a, b, d) {
    const v = b.clone().sub(a);
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(d, v.length() + 0.006, d);
    o.quaternion.setFromUnitVectors(up, v.normalize());
    o.updateMatrix();
    tubes.push([o.matrix.clone(), new T.Color(dark)]);
  }
  const signs = [];
  for (const [x, y, z, pub] of [
    [1.3, 3.16, -22.24, false],
    [9, 3.48, -20.92, true],
  ]) {
    const w = pub ? 4.51 : 3.86;
    part(bars, 0x0b101b, x, y, z, w, w * 0.221, 0.114);
    const gas = pub ? new T.Color(4, 0.03, 0.72) : new T.Color(0.02, 2.44, 3.7);
    for (const s of [-1, 1]) {
      part(
        bars,
        metal,
        x + s * w * 0.342,
        y - 0.295,
        z - 0.142,
        0.067,
        1.12,
        0.094,
      );
      part(bars, dark, x, y + s * w * 0.113, z, w + 0.084, 0.053, 0.172);
      part(
        bars,
        gas,
        x + s * w * 0.461,
        y - w * 0.115,
        z + 0.09,
        w * 0.064,
        0.023,
        0.026,
      );
      part(bars, gas, x + s * 1.55, 2.39, z - 0.12, 0.029, 0.45, 0.031);
    }
    const material = new T.MeshBasicMaterial({
      map: tubing(pub),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const sign = new T.Mesh(new T.PlaneGeometry(w * 1.06, w * 0.265), material);
    sign.position.set(x, y, z + 0.066);
    sign.layers.set(ctx.layers.DYNAMIC);
    group.add(sign);
    signs.push(sign);
  }
  const poles = [
    [-1, 5.72, -20.5],
    [11.53, 5.37, -20.4],
    [-0.82, 6.16, -36.4],
    [11.62, 6.03, -36.6],
  ];
  for (const [x, h, z] of poles) {
    part(tubes, metal, x, h * 0.5, z, 0.147, h, 0.147);
    part(tubes, dark, x, 0.55, z, 0.218, 1.1, 0.218);
    part(bars, dark, x, h - 0.17, z, 1.46, 0.103, 0.11);
    for (const j of [-1, 0, 1]) {
      part(tubes, metal, x + j * 0.58, h - 0.063, z, 0.087, 0.22, 0.087);
      part(tubes, 0x886c5d, x + j * 0.58, h, z, 0.132, 0.058, 0.132);
    }
  }
  function span(i, j, drop, offset, lights) {
    const p = new T.Vector3(...poles[i]),
      q = new T.Vector3(...poles[j]);
    let last;
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        v = p.clone().lerp(q, t);
      v.x += offset;
      v.y -= 4 * t * (1 - t) * drop;
      if (last) cable(last, v, 0.023);
      if (lights && k % 4 === 2) {
        const { x, y, z } = v;
        part(tubes, dark, x, y - 0.12, z, 0.018, 0.24, 0.018);
        part(
          tubes,
          k % 8 === 2 ? new T.Color(4, 1.03, 0.13) : new T.Color(3, 0.18, 0.1),
          x,
          y - 0.395,
          z,
          0.197,
          0.322,
          0.197,
        );
        for (const d of [-1, 1])
          part(tubes, dark, x, y - 0.395 + d * 0.151, z, 0.209, 0.036, 0.209);
        part(tubes, 0xba4922, x, y - 0.647, z, 0.039, 0.182, 0.039);
      }
      last = v;
    }
  }
  span(0, 1, 0.97, 0, true);
  span(0, 1, 0.64, 0.58, false);
  for (const j of [0, 1])
    for (const k of [-1, 0, 1])
      span(j, j + 2, 0.85 + 0.27 * k, k * 0.58, k === 0);
  const paint = new T.MeshBasicMaterial();
  const meshes = [bars, tubes].map((items, i) => {
    const mesh = new T.InstancedMesh(
      i ? new T.CylinderGeometry(0.5, 0.5, 1, 8) : new T.BoxGeometry(),
      paint,
      items.length,
    );
    items.forEach(([m, c], n) => {
      mesh.setMatrixAt(n, m);
      mesh.setColorAt(n, c);
    });
    mesh.layers.set(ctx.layers.DYNAMIC);
    group.add(mesh);
    return mesh;
  });
  function update(dt, time) {
    for (let i = 0; i < 2; i++)
      signs[i].material.color.setScalar(
        2.72 + 0.06 * Math.sin(time * 9 + i) + 0.15 * Math.sin(time * 1.27 + i),
      );
  }
  update(0, 0);
  return {
    update,
    dispose() {
      group.removeFromParent();
      paint.dispose();
      for (const m of meshes) {
        m.geometry.dispose();
        m.dispose();
      }
      for (const m of signs) {
        m.geometry.dispose();
        m.material.map.dispose();
        m.material.dispose();
      }
    },
  };
}
