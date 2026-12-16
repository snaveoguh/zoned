import * as T from 'three';

const ember = '#ff6129',
  sodium = '#eb9435',
  jade = '#42ffc0',
  patina = '#228579',
  gold = '#ff8121',
  ice = '#d4ffff',
  paper = '#ffe4be',
  ink = '#0c091d';

// The sign painter works on a single sheet. Leave generous gutters for mipmaps.
function paint() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const pen = sheet.getContext('2d'),
    art = [];
  function panel(x, y, w, h, col, draw) {
    pen.save();
    pen.translate(x, y);
    pen.beginPath();
    pen.rect(0, 0, w, h);
    pen.clip();
    pen.fillStyle = ink;
    pen.fillRect(0, 0, w, h);
    art.push({ x, y, w, h, col });
    pen.lineJoin = pen.lineCap = 'round';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    draw();
    pen.restore();
  }
  function path(d, c, width = 0) {
    const p = new Path2D(d);
    pen.lineWidth = width;
    if (width) {
      pen.strokeStyle = c;
      pen.stroke(p);
    } else {
      pen.fillStyle = c;
      pen.fill(p);
    }
  }
  function type(
    t,
    x,
    y,
    h,
    w,
    c,
    style = 'bold',
    f = 'sans-serif',
    outline = 0,
  ) {
    pen.font = style + ' ' + h + 'px ' + f;
    if (outline) {
      pen.lineWidth = outline;
      pen.strokeStyle = c;
      pen.strokeText(t, x, y, w);
    } else {
      pen.fillStyle = c;
      pen.fillText(t, x, y, w);
    }
  }
  function ring(x, y, r, c, line) {
    pen.beginPath();
    pen.arc(x, y, r, 0, 2 * Math.PI);
    if (line) {
      pen.strokeStyle = c;
      pen.lineWidth = line;
      pen.stroke();
    } else {
      pen.fillStyle = c;
      pen.fill();
    }
  }
  function glow(c, blur, fn) {
    pen.save();
    pen.shadowColor = c;
    pen.shadowBlur = blur;
    fn();
    pen.shadowBlur = blur * 0.26;
    fn();
    pen.restore();
  }
  panel(0, 0, 1024, 320, sodium, () => {
    // A diver with a swept-back mane, cut from five solid inks.
    path('M0 0H1024V320H0Z', '#0d3029');
    for (let i = 0; i < 14; i++)
      path(
        'M' + (440 + i * 53) + ' -10l-220 345',
        i % 2 ? '#255142' : '#15392e',
        13,
      );
    ring(281, 167, 150, sodium);
    path('M0 292Q210 180 207 77Q282 -52 434 74L509 3L450 135L330 320H0Z', patina);
    path(
      'M256 0 Q333 -20 430 68L366 89L369 134L398 166L366 173L357 189L344 193L352 202L336 229L287 220L252 320H130L214 190Z',
      ice,
    );
    path(
      'M309 216L245 201L266 240Z M353 177L334 189L351 190Z M380 161L355 162L366 168Z',
      patina,
    );
    path(
      'M0 119Q163 118 205 0H464L403 98L367 61L296 179L302 110Q254 247 105 259L157 205Q120 232 0 231L0 207Q165 205 220 47Q154 201 0 186Z',
      ink,
    );
    path(
      'M0 94Q206 146 244 -19M0 279Q201 268 286 72M0 303Q177 271 227 209',
      jade,
      7,
    );
    path('M267 92L430 100L389 151L255 137Z', ink);
    glow(ember, 15, () => path('M270 110L408 119L377 136L298 121', ember, 6));
    ring(253, 109, 54, ink);
    ring(253, 109, 41, jade, 6);
    ring(253, 109, 27, patina, 5);
    ring(253, 109, 12, ice);
    path('M24 333L232 237L253 273L320 252L379 337Z', ink);
    path('M185 287L224 268L244 307M249 307L316 277', sodium, 8);
    glow(sodium, 18, () => {
      type('NIGHT', 712, 103, 126, 448, sodium, 'italic 900');
      type('SWIM', 761, 210, 138, 435, '#dcffbc', 'italic 900');
    });
    type('深 夜 放 送    /    0 5    F M', 724, 291, 32, 444, ice);
    path('M486 160H985', ice, 3);
  });
  panel(1024, 0, 1024, 320, ember, () => {
    path('M8 290V20H1014V290ZM28 269V38H994V269Z', ember, 7);
    for (let i = 0; i < 10; i++) ring(57 + i * 101, 282, 6, paper);
    glow(ember, 22, () =>
      type('MOTEL', 524, 145, 212, 810, ember, '900', 'sans-serif', 8),
    );
    type('MOTEL', 524, 145, 212, 810, '#ffcc88', '900', 'sans-serif', 3);
    path('M324 230H782V291H324Z', ink);
    glow(jade, 11, () => type('V A C A N C Y', 550, 263, 49, 422, jade));
  });
  panel(0, 320, 1024, 320, jade, () => {
    for (let i = 0; i < 120; i++) path('M' + i * 9 + ' 0v320', '#102d44', 4);
    ring(166, 160, 133, patina);
    for (let i = 0; i < 5; i++)
      path('M65 ' + (107 + i * 29) + 'q51 -39 104 0t98 0', jade, 11);
    glow(jade, 23, () => type('潮  流  電  気', 660, 131, 149, 620, ice));
    type('T I D A L     E L E C T R I C', 660, 248, 38, 624, jade);
    path('M16 12H1010V308H16Z', jade, 6);
  });
  panel(1024, 320, 1024, 320, gold, () => {
    for (let i = 0; i < 10; i++)
      path('M' + i * 114 + ' 0l-230 320', '#301c13', 42);
    path('M10 28H1014M10 290H1014', ember, 8);
    glow(gold, 15, () =>
      type('LAST   FERRY', 512, 135, 173, 950, gold, 'italic 900'),
    );
    type(
      'PEARL   QUAY     •     23.40    →    05.00',
      512,
      249,
      48,
      900,
      paper,
    );
  });
  const icons = [
    'M40 126 Q131 34 220 126Q130 233 40 126ZM100 126a28 28 0 1 1 56 0a28 28 0 1 1 -56 0',
    'M35 129H221L175 185H82ZM92 105Q72 75 103 48M129 102Q106 74 138 45M165 102Q145 76 178 44',
    'M125 196C-54 72 69 26 125 94C183 26 306 72 125 196Z',
    'M68 66L193 188M102 53L201 149M58 100L156 197M55 143L112 199M149 52L201 105',
  ];
  for (let i = 0; i < 4; i++) {
    const c = [jade, gold, ember, jade][i];
    panel(i * 256, 640, 256, 256, c, () =>
      glow(c, 19, () => {
        ring(128, 128, 114, c, 6);
        path(icons[i], c, 11);
      }),
    );
  }
  [
    '夜行列車',
    '珊瑚旅館',
    '深夜食堂',
    '夜市',
    '夢遊病',
    '電脳街',
    '美容室',
    '港町',
  ].forEach((words, i) => {
    const c = [jade, sodium, gold, ember, jade, patina, ember, gold][i];
    panel(i * 256, 960, 256, 1024, c, () => {
      path('M12 16H244V1004H12Z', c, 5);
      for (let j = 0; j < 7; j++) ring(47 + j * 27, 948, 7, c);
      for (let j = 0; j < words.length; j++)
        glow(c, 12, () =>
          type(
            words[j],
            128,
            86 + (830 * (j + 0.5)) / words.length,
            174,
            198,
            c,
            'normal',
          ),
        );
      type('湾  /  0' + i, 128, 55, 39, 209, ice);
    });
  });
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, art };
}

export function neon(ctx, root) {
  const { tex, art } = paint();
  const group = new T.Group();
  group.name = 'Night Swim · illuminated marquees';
  root.add(group);
  const lights = [],
    supports = [];
  function batch(halo) {
    const position = [],
      uv = [],
      tint = [];
    for (const L of lights) {
      const { x, y, z, w, h, angle, id } = L,
        A = art[id],
        c = new T.Color(A.col);
      const m = new T.Matrix4().makeRotationY(angle);
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const p = new T.Vector3(
          (u - 0.5) * (w + (halo ? 4 : 0)),
          (v - 0.5) * (h + (halo ? 4 : 0)),
          halo ? 0.24 : 0.1175,
        ).applyMatrix4(m);
        position.push(p.x + x, p.y + y, p.z + z);
        if (halo) uv.push(u, v);
        else
          uv.push(
            (A.x + 3 + u * (A.w - 6)) / 2048,
            1 - (A.y + 3 + (1 - v) * (A.h - 6)) / 2048,
          );
        tint.push(c.r, c.g, c.b);
      }
    }
    const g = new T.BufferGeometry();
    for (const [k, v, n] of [
      ['position', position, 3],
      ['uv', uv, 2],
      ['tint', tint, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(v, n));
    const mat = new T.ShaderMaterial({
      uniforms: { atlas: { value: tex } },
      vertexShader: `attribute vec3 tint;
      varying vec2 v;varying vec3 col;
      void main(){v=uv;col=tint;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D atlas; varying vec2 v;varying vec3 col;
      void main(){
        ${
          halo
            ? `vec2 d=2.*v-1.;float fade=max(0.,1.-dot(d,d));
          gl_FragColor=vec4(col*.29*fade*fade,1.);`
            : `
          vec3 rgb=texture2D(atlas,v).rgb;
          // Suppress the phosphor grille before a row spans less than two
          // pixels. The reflected view hits this cutoff sooner than the main one.
          float row=v.y*3200.;
          float detail=1.-smoothstep(1.,3.14,fwidth(row));
          gl_FragColor=vec4(rgb*3.6*(1.-.09*detail*sin(row)),1.);`
        }
      }`,
      depthWrite: !halo,
      transparent: halo,
      blending: halo ? T.AdditiveBlending : T.NormalBlending,
    });
    group.add(new T.Mesh(g, mat));
  }
  function sign(x, y, z, w, h, id, wall = false) {
    const angle = wall ? (z > 0 ? Math.PI : 0) : -Math.PI / 2;
    lights.push(
      { x, y, z, w, h, angle, id },
      { x, y, z, w, h, angle: angle + Math.PI, id },
    );
    // A solid housing 4.5 mm behind the lit faces competed for depth at
    // the far end of the street. Frame both faces with open-backed rails.
    for (const dir of [-1, 1]) {
      const edge = dir * (w * 0.5 + 0.02);
      supports.push([
        x + edge * Math.cos(angle),
        y,
        z - edge * Math.sin(angle),
        0.04,
        h,
        0.235,
        angle,
        0x201e2a,
      ]);
      supports.push([
        x,
        y + dir * (h * 0.5 + 0.01),
        z,
        w + 0.08,
        0.02,
        0.235,
        angle,
        0x201e2a,
      ]);
      supports.push([
        x,
        y + dir * (h * 0.5 + 0.04),
        z,
        w + 0.16,
        0.045,
        0.265,
        angle,
        art[id].col,
      ]);
      if (z) {
        const s = Math.sign(z);
        supports.push([
          x,
          y + dir * h * 0.4,
          (z + s * 6.5) / 2,
          0.1,
          0.096,
          6.5 - Math.abs(z),
          0,
          0x342739,
        ]);
      }
    }
  }
  sign(9, 5.9, -4.12, 1.75, 1.75, 7);
  sign(12, 9.5, 4.25, 1.48, 5.92, 9);
  sign(8.7, 5.7, 4.73, 5.3, 1.65, 1, true);
  sign(18, 9, -4, 1.9, 7.6, 8);
  sign(16, 6.15, -4.8, 6, 1.9, 2, true);
  sign(19.5, 5.8, 4.3, 2.07, 2.07, 6);
  sign(27, 5.81, -4.22, 2, 2, 4);
  sign(28, 13.8, 4.05, 1.96, 7.84, 11);
  sign(33, 9.8, 0, 11.8, 3.5, 0);
  sign(39, 8, 4.3, 1.55, 6.2, 14);
  sign(45, 6.1, -4.68, 6.5, 2, 3, true);
  sign(48, 10, -4.15, 2.1, 8.4, 12);
  sign(53, 6.4, 4.05, 2.45, 2.45, 5);
  sign(59, 8.6, 4.25, 1.9, 7.6, 10);
  sign(66, 6.1, -4.05, 2.2, 2.2, 7);
  sign(72, 11.05, 0, 11.8, 3.5, 2);
  sign(79, 9.1, -4.17, 1.8, 7.2, 13);
  sign(84, 6.1, 4.72, 6.4, 2, 1, true);
  sign(89, 6, 4.13, 2.15, 2.15, 6);
  sign(98, 8.65, -4, 1.84, 7.36, 15);
  sign(103, 6.24, 4.15, 2.55, 2.55, 4);
  for (const [x, y] of [
    [33, 9.8],
    [72, 11.05],
  ])
    for (const s of [-1, 1]) {
      supports.push([x, y + s * 1.89, 0, 0.28, 0.18, 13.4, 0, 0x100919]);
      supports.push([x, y + 2.53, s * 4.77, 0.086, 1.43, 0.086, 0, 0x261b27]);
    }
  const boxes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    supports.length,
  );
  const stamp = new T.Object3D();
  supports.forEach(([x, y, z, w, h, d, a, c], i) => {
    stamp.position.set(x, y, z);
    stamp.scale.set(w, h, d);
    stamp.rotation.y = a;
    stamp.updateMatrix();
    boxes.setMatrixAt(i, stamp.matrix);
    boxes.setColorAt(i, new T.Color(c));
  });
  group.add(boxes);
  batch(false);
  batch(true);
  group.children.forEach((m) => m.layers.set(ctx.layers.EXTERIOR));
  return {
    update() {},
    dispose() {
      group.removeFromParent();
      tex.dispose();
      for (const obj of group.children) {
        obj.geometry.dispose();
        obj.material.dispose();
        obj.dispose?.();
      }
    },
  };
}
