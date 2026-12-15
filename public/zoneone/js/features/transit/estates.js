import * as T from 'three';

// Retrofits in world metres. All supports terminate in an existing floor or
// roof slab. Leave the 32 m railway, 71 m link and sight line to the Lens open.
export function estates(ctx, group) {
  const frames = [],
    drums = [];
  const pose = new T.Object3D();
  const iron = 0x394043,
    salt = 0x89908a,
    tar = 0x171e21,
    copper = 0x9f5130;
  const amber = new T.Color(1.55, 0.37, 0.045),
    neon = new T.Color(0.31, 1.22, 1.45);
  let seed = 2731;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function solid(batch, x, y, z, w, h, d, paint, rx = 0, rz = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(rx, 0, rz);
    pose.updateMatrix();
    const color = paint.isColor
      ? paint
      : new T.Color(paint).multiplyScalar(0.58 + rand() * 0.57);
    batch.push([pose.matrix.clone(), color]);
  }
  const box = (...args) => solid(frames, ...args);
  const stack = (x, y, z, r, h, c) => solid(drums, x, y, z, r, h, r, c);

  // Round fan cassettes have inset shrouds, grilles and a central hub.
  // The rotating axis is local Y, aligned with the wall's outward X normal.
  function intake(x, y, z, r, side) {
    const barrel = (offset, radius, len, mat) =>
      solid(
        drums,
        x + side * offset,
        y,
        z,
        r * radius,
        len,
        r * radius,
        mat,
        0,
        Math.PI / 2,
      );
    barrel(0, 1, 0.94, salt);
    barrel(0.48, 0.94, 0.11, iron);
    barrel(0.555, 0.82, 0.08, tar);
    barrel(0.68, 0.19, 0.32, copper);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3;
      box(
        x + side * 0.6,
        y + Math.cos(a) * r * 0.46,
        z + Math.sin(a) * r * 0.46,
        0.075,
        r * 0.67,
        r * 0.125,
        iron,
        a + 0.3,
      );
    }
    for (let i = -2; i <= 2; i++)
      box(
        x + side * 0.66,
        y + i * r * 0.31,
        z,
        0.074,
        0.064,
        r * (1.7 - 0.14 * Math.abs(i)),
        salt,
      );
  }

  // Vesper, east face x = -62. Staggered pressure halls between the
  // horizontal galleries. The return to the right of the sign stays bare.
  for (const [y, z, r] of [
    [48, -28, 3.35],
    [69, -32, 4.3],
    [94, -30, 3.65],
  ]) {
    const width = 2 * r + 3;
    box(-61, y, z, 4.9, width, width, iron);
    box(-58.55, y, z, 0.27, width - 0.8, width - 0.8, tar);
    intake(-58.22, y, z, r, 1);
    for (const s of [-1, 1]) {
      box(-59.9, y, z + s * (r + 1), 3.85, width + 0.8, 0.41, salt);
      box(-60.3, y + s * width * 0.5, z, 6.1, 0.4, width + 1.2, iron);
      box(-58.15, y + s * width * 0.5, z, 1.84, 0.16, width + 0.6, copper);
      box(
        -58.02,
        y + width * 0.42,
        z + s * r * 0.7,
        0.28,
        0.12,
        r * 0.6,
        amber,
      );
      box(
        -60.45,
        y - width * 0.5 - 1.24,
        z + s * r,
        0.52,
        4.54,
        0.47,
        iron,
        0,
        -0.87,
      );
    }
  }
  // Vacuum mains and insulated collars along the right corner from the flat.
  for (let j = 0; j < 3; j++) {
    const z = -45 + j * 1.015,
      yTop = 113 - j * 9;
    stack(-61.3, yTop / 2, z, 0.46, yTop, j === 0 ? copper : salt);
    for (let y = 7; y < yTop; y += 11.76) stack(-61.3, y, z, 0.53, 0.35, tar);
    box(-62, yTop, z, 2.45, 0.95, 0.93, iron);
  }

  // Oriel has two cantilevered upper workshops above a stepped concrete
  // support. Deep fascia under the slit lights reads in silhouette.
  function loft(x, y, z, w, h, d, side, light) {
    box(x, y, z, w, h, d, iron);
    const fx = x + side * w * 0.5;
    for (const s of [-1, 1]) {
      box(
        x,
        y + s * h * 0.45,
        z,
        w + 1.65,
        0.62,
        d + 1.36,
        s === 1 ? salt : tar,
      );
      box(fx, y, z + s * (d * 0.5 - 0.5), 1.5, h + 0.42, 0.7, copper);
      box(x, y + 0.65, z + s * d * 0.5, w + 0.02, 1.8, 0.21, tar);
      for (let j = 0; j < 5; j++)
        box(
          x + (0.5 - (j + 0.5) / 5) * w,
          y + 0.65,
          z + s * (d * 0.5 + 0.14),
          w * 0.16,
          1.3,
          0.14,
          rand() > 0.66 ? light : iron,
        );
    }
    box(fx, y + 0.65, z, 0.43, 2.35, d - 2.1, tar);
    for (let j = 0; j < 9; j++) {
      const pz = z + ((j + 0.5) / 9 - 0.5) * (d - 2.1);
      box(
        fx + side * 0.26,
        y + 0.65,
        pz,
        0.12,
        1.6,
        (d - 2.1) * 0.09,
        rand() > 0.45 ? light : iron,
      );
      if (j % 3 === 0) box(fx + side * 0.36, y, pz, 1.14, h + 0.2, 0.38, salt);
    }
    for (let j = 0; j < 4; j++)
      box(fx + side * 0.21, y - 1.1 - j * 0.41, z, 0.54, 0.15, d - 2.4, tar);
  }
  box(-65.9, 41, 100, 8, 82, 7.5, iron);
  for (const z of [96.2, 104.1]) box(-61.8, 41, z, 0.77, 82, 0.52, salt);
  for (let y = 6; y < 82; y += 5.88) {
    box(-61.91, y, 100, 0.78, 0.3, 7.88, tar);
    box(-61.7, y + 0.48, 101, 0.44, 0.15, 1.72, y < 41 ? amber : neon);
  }
  // Diagonal tension truss on the freight core, pale alternating safety panels.
  for (let i = 0; i < 12; i++) {
    const y = 8.94 + i * 5.88;
    box(
      -61.34,
      y,
      100,
      0.31,
      9.41,
      0.28,
      i % 4 ? iron : copper,
      i % 2 ? 0.89 : -0.89,
    );
    if (i % 3 === 2) box(-61.29, y - 2.94, 98.5, 0.22, 0.47, 4.7, salt);
  }
  loft(-63, 85, 99, 14, 9, 29, 1, neon);
  loft(-67, 95, 105, 12, 8, 19, 1, amber);
  for (const z of [87, 91, 106, 111])
    box(-59.7, 77.9, z, 1.19, 9.54, 0.9, iron, 0, -0.74);

  // Ribbed discharge towers. The dark recessed tops have pale rain lips.
  function flue(x, y, z, r, h) {
    stack(x, y + h * 0.5, z, r, h, iron);
    stack(x, y + h * 0.73, z, r * 0.86, h * 0.68, salt);
    for (const t of [0.18, 0.64, 0.955])
      stack(x, y + h * t, z, r * 1.066, 0.42, copper);
    stack(x, y + h * 1.07, z, r * 0.94, 0.36, salt);
    stack(x, y + h * 1.07 + 0.18, z, r * 0.77, 0.18, tar);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      box(
        x + Math.sin(a) * r,
        y + h * 0.52,
        z + Math.cos(a) * r,
        0.18,
        h * 0.86,
        0.18,
        salt,
      );
    }
  }
  // The three roof tiers are the pump works, the nearer low block and
  // Oriel's service court. Offsets keep clear of the suspended crane hook.
  flue(-117, 47, 7, 3.1, 10);
  flue(-110, 47, 6, 2.1, 6);
  flue(-83, 21, 10, 3.2, 11);
  flue(-90, 21, 10, 2.2, 9);
  flue(-101, 29, 50, 2.05, 8.5);
  flue(-87, 91, 105, 4.7, 18);
  flue(-87, 91, 91, 3.8, 12);
  flue(-87, 91, 80, 3.8, 9);
  // Maintenance ribs on the smaller roofs, sporadic illuminated access hatches.
  for (const [x, y, z, width] of [
    [-95, 29, 52, 18],
    [-88, 21, 6, 35],
    [-127, 47, -6, 42],
  ]) {
    for (let j = 0; j < 4; j++) {
      const xx = x - width * 0.35 + j * width * 0.2;
      box(xx, y + 0.88, z - 4, width * 0.22, 1.5, 4.2, iron);
      box(xx, y + 1.66, z - 4, width * 0.23, 0.24, 4.45, tar);
      for (let i = 0; i < 4; i++)
        box(
          xx,
          y + 1.84,
          z - 5.5 + i * 0.88,
          width * 0.17,
          0.18,
          0.2,
          i === 0 && j === 2 ? amber : salt,
        );
    }
  }
  // Larger landmarks. The shoulders are grounded directly against the
  // return wall. Alternating fins carry up past each roof at different heights.
  for (const [x, z, w, d, h, side] of [
    [-184, 17, 31, 54, 102, 1],
    [-224, 163, 48, 56, 147, 1],
    [-331, 236, 75, 71, 263, 1],
    [-476, 54, 78, 60, 336, 1],
    [86, 32, 28, 30, 94, -1],
    [35, -82, 24, 21, 74, -1],
  ]) {
    const f = x + (side * w) / 2;
    const outer = z + Math.sign(z) * d * 0.28;
    for (let j = 0; j < 3; j++) {
      const ht = h * (1.11 - j * 0.07),
        pz = outer + j * d * 0.08;
      box(f, ht * 0.5, pz, w * 0.26, ht, d * 0.075, iron);
      box(
        f + side * w * 0.126,
        ht * 0.5,
        pz,
        w * 0.029,
        ht + 0.2,
        d * 0.039,
        j === 0 ? salt : copper,
      );
      box(f + side * w * 0.15, ht - 0.7, pz, w * 0.023, 0.38, d * 0.06, amber);
    }
    if (h > 170) {
      // Tall district exchangers have a stepped, forked aerial crown.
      for (let k = 0; k < 2; k++) {
        const pz = outer + k * d * 0.16;
        const top = h * (1.11 - 0.14 * k);
        stack(f, top + 6, pz, 1.29, 13, iron);
        stack(f, top + 14, pz, 0.46, 19, salt);
        stack(f, top + 24, pz, 0.68, 1.22, amber);
      }
      loft(f, h * 0.63, outer, w * 0.32, 14, d * 0.51, side, neon);
    } else if (h > 90) {
      loft(f, h * 0.79, outer, w * 0.36, 11, d * 0.55, side, amber);
    }
    for (let j = 0; j < 4; j++)
      box(
        f + side * w * 0.1,
        h * 0.34 + j * 3,
        outer,
        w * 0.1,
        0.67,
        d * 0.36,
        tar,
      );
  }

  // One shared material. The green L0 coefficient follows the city presets.
  // Use the existing, engine-owned concrete sampler for salt and washed streaks.
  const material = new T.ShaderMaterial({
    uniforms: {
      wall: { value: ctx.mats.facade.map },
      sky: { value: ctx.GI.giSky.value[0] },
    },
    vertexShader: `
      varying vec3 p,n,tint;
      void main(){
        vec4 world=instanceMatrix*vec4(position,1.);
        p=world.xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        tint=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 p,n,tint;
      uniform sampler2D wall;
      uniform vec3 sky;
      void main(){
        if(max(tint.r,max(tint.g,tint.b))>1.){
          gl_FragColor=vec4(tint,1.); return;
        }
        vec2 uv=vec2(p.x+p.z,p.y);
        if(abs(n.y)>.8)uv=p.xz;
        float grain=texture2D(wall,uv*.21).r;
        float streak=texture2D(wall,uv*vec2(.54,.028)).r;
        float light=.18+.48*max(0.,n.y)+.32*max(0.,dot(n,vec3(-.84,.28,.36)));
        float wet=pow(clamp(1.-abs(dot(n,normalize(cameraPosition-p))),0.,1.),4.);
        vec3 c=tint*(.29+1.7*grain+streak)*light;
        c+=vec3(.067,.094,.11)*(wet+.21)*(.15+streak);
        gl_FragColor=vec4(c*max(.04,sky.y*.56),1.);
      }`,
  });
  for (const [list, geo, name] of [
    [frames, new T.BoxGeometry(), 'Service courts'],
    [drums, new T.CylinderGeometry(1, 1, 1, 12), 'Intakes'],
  ]) {
    const mesh = new T.InstancedMesh(geo, material, list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.name = name;
    group.add(mesh);
  }
}
