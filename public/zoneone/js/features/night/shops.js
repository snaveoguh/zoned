import * as T from 'three';
// Parcel edges and actual entrance coordinates, ordered along each quay.
export const bays = [];
for (const side of [-1, 1]) {
  const rows =
    side < 0
      ? [
          [0, 7, 1.5],
          [7, 15, 11],
          [15, 22, 20.5],
          [22, 30, 25],
          [30, 34, 32.9],
          [38, 47, 39.4],
          [47, 58, 56.6],
          [58, 64, 59.3],
          [64, 70, 68.6],
          [74, 80, 75.2],
          [80, 87, 85.6],
          [87, 94, 91.92],
          [94, 102, 95.6],
          [102, 108, 106.7],
        ]
      : [
          [0, 9, 7.6],
          [9, 18.2, 16.72],
          [18.2, 25, 19.6],
          [25, 34, 32.5],
          [38, 44, 39.3],
          [44, 54, 52.23],
          [54, 63, 55.4],
          [63, 70, 68.5],
          [74, 84, 75.3],
          [84, 93, 91.32],
          [93, 99, 94.4],
          [99, 108, 106.5],
        ];
  for (const [start, end, x] of rows) bays.push({ start, end, x, side });
}
export const names = [
  'DUST CLUB',
  'BLUE TIDE',
  'SALT RADIO',
  'MOTH',
  'NIGHT BUS',
  'LOW WATER',
  'GHOST INK',
  'DAWN',
  'PULSE',
  'WELL 09',
  'APHELION',
  'DIVER',
  'ALMANAC',
  'SILO',
  'RARE EARTH',
  'DRY DOCK',
  'BLOOD ORANGE',
  'NOVA',
  'GASLIGHT',
  'MAGNET',
  'THIRD EYE',
  'ORBIT',
  'CORAL',
  'PEARL',
  'HIVE',
  'LAST LIGHT',
];
function marquees() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const b = canvas.getContext('2d');
  names.forEach((name, i) => {
    const x = (i % 4) * 512,
      y = Math.floor(i / 4) * 128;
    b.save();
    b.translate(x, y);
    const c = ['#ff984c', '#abffff', '#ff446c', '#ffd67f', '#91e2ff'][i % 5];
    b.fillStyle = i % 4 === 1 ? c : '#0e1320';
    b.fillRect(0, 0, 512, 128);
    b.strokeStyle = b.fillStyle = i % 4 === 1 ? '#110e1a' : c;
    b.lineWidth = 3;
    b.strokeRect(7, 7, 498, 114);
    b.lineWidth = 5;
    for (let j = 0; j < 3; j++) {
      b.beginPath();
      b.arc(61, 64, 18 + 8 * j, -1 + j, 4 + j);
      b.stroke();
    }
    b.font = i % 3 === 0 ? 'italic 900 58px serif' : '900 58px sans-serif';
    b.fillText(name, 114, 75, 370);
    b.font = 'bold 19px monospace';
    b.fillText(
      '05   /   ' +
        ['AFTER HOURS', 'NIGHT MARKET', 'FERRY TERMINAL', 'SALT HOUSE'][i % 4] +
        '     ' +
        (i + 11),
      118,
      104,
    );
    b.restore();
  });
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}
export function shops(ctx, root) {
  const map = marquees();
  const uniforms = {
    atlas: { value: map },
    clock: { value: 0 },
    rust: { value: ctx.mats.rust.map },
    plaster: { value: ctx.mats.wallPaint.map },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
 varying vec3 p,n,c,eye; varying vec2 st;
 void main(){
 vec4 v=instanceMatrix*vec4(position,1.);
 p=v.xyz; c=instanceColor; st=uv;
 n=normalize(mat3(instanceMatrix)*normal);
 eye=cameraPosition-(modelMatrix*v).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*v;
 }`,
    fragmentShader: `
 varying vec3 p,n,c,eye; varying vec2 st;
 uniform sampler2D rust,plaster,atlas; uniform float clock;
 void main(){
 vec3 N=normalize(n);
 vec3 E=normalize(eye);
 vec2 uv=abs(N.y)>.65?p.xz:vec2(p.x+p.z,p.y);
 float grain=texture2D(rust,uv*vec2(.34,.6)).g;
 float grit=texture2D(plaster,.27*uv).r;
 vec3 spill=p.z<0.?vec3(.01,.72,1.):vec3(1.,.014,.13);
 float d=abs(p.z);
 vec3 L=vec3(.092,.116,.184)+spill*(.36+.19*sin(p.x*1.56));
 float source=dot(N,normalize(vec3(.17,1.,-sign(p.z)*.44)));
 float lamp=max(0.,.4+.6*cos(3.2*p.x));
 L+=vec3(3.4,1.5,.6)*(.33+.67*lamp)*(.3+.7*max(source,0.))/(.47+pow(abs(p.y-2.42),2.)+pow(abs(d-5.8),2.));
 L+=spill*(.34+.66*max(source,0.))*exp(-abs(p.y-3.25)*2.);
 float occlusion=smoothstep(0.,.36,p.y)*.8+.2;
 float fres=pow(1.-clamp(dot(N,E),0.,1.),4.);
 vec3 rgb=c*(L*(.21+1.3*grain+.66*grit))*occlusion;
 rgb+=spill*fres*(.14+.43*grain)*occlusion;
 // A strip of reflected neon sweeps the smoked door panes as the camera turns.
 if(c.b<0. && abs(N.z)>.9){
 vec3 R=reflect(-E,N);
 float streak=abs(fract((R.x+.12*R.y)*2.7+.17*p.y+grain*.021)-.5);
 float grille=smoothstep(.38,.43,abs(fract(uv.y*6.)-.5));
 rgb=.016+spill*(.03+.18*fres+.28*exp(-streak*43.))*(1.-grille*.65);
 }else if(c.r<0.){
 float i=floor(.5-c.r-1.);
 vec2 t=(vec2(mod(i,4.),7.-floor(i*.25))+mix(vec2(.004),vec2(.996),st))/vec2(4.,8.);
 vec3 ink=texture2D(atlas,t).rgb;
 rgb=ink*ink*(1.6+.24*sin(clock*3.+i)+.06*sin(st.y*193.));
 }else if(max(max(c.r,c.g),c.b)>1.)rgb=c;
 gl_FragColor=vec4(mix(rgb,vec3(.06,.052,.104),.55*smoothstep(30.,115.,length(eye))),1.);
 }`,
  });
  const rows = [[], [], []],
    meshes = [];
  let seed = 73;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ink = 0x24202d,
    concrete = 0x605960,
    brass = 0xb57846,
    steel = 0x485264,
    black = 0x11151a;
  const warm = new T.Color(3.7, 1.65, 0.46);
  for (const [i, { side: s, start, end, x }] of bays.entries()) {
    const neon =
      s < 0 ? new T.Color(0.07, 2.6, 4.1) : new T.Color(4.4, 0.028, 0.51);
    const tone = [0x493d34, 0x214d53, 0x673044, 0x474859, 0x483748][i % 5];
    function b(a, y, z, w, h, d, color, t = 0, rx = 0, rz = 0) {
      const m = new T.Matrix4().makeRotationFromEuler(
        new T.Euler(rx * s, 0, rz),
      );
      m.scale(new T.Vector3(w, h, d));
      m.setPosition(a, y, z * s);
      rows[t].push([m, new T.Color(color)]);
    }
    const mid = (start + end) * 0.5,
      w = end - start;
    b(mid, 2.2, 7.8, w, 4.4, 0.2, concrete);
    b(mid, 0.09, 6.71, w, 0.18, 2.05, ink);
    b(mid, 4.12, 6.7, w, 0.75, 2.16, steel);
    b(mid, 3.23, 6.72, w, 1.05, 2, tone);
    b(mid, 4.43, 5.52, w, 0.12, 0.42, ink);
    b(mid, 3.81, 5.57, w, 0.08, 0.28, brass);
    b(mid, 2.72, 5.87, w, 0.1, 0.52, black);
    for (const a of [start + 0.11, end - 0.11]) {
      b(a, 1.99, 6.7, 0.22, 3.98, 2.12, ink);
      b(a, 1.1, 5.54, 0.136, 2.16, 0.09, steel, 1);
      for (const y of [0.24, 1.27, 1.89])
        b(a, y, 5.54, 0.165, 0.046, 0.16, brass, 1);
    }
    const dir = x - start < end - x ? 1 : -1;
    const edge = dir > 0 ? end : start;
    const left = x + dir * 1.14;
    const width = Math.abs(edge - left) - 0.35;
    const center = (edge + left) / 2;
    for (const j of [-1, 1]) {
      const endcap = j < 0 ? start : end;
      const sideW = Math.abs(endcap - x) - 1;
      if (j !== dir)
        b(endcap - (j * sideW) / 2, 1.37, 6.12, sideW, 2.74, 0.26, tone);
      b(x + j * 0.91, 1.37, 6.82, 0.25, 2.74, 2.16, ink);
      b(x + j * 0.83, 1.3, 5.68, 0.049, 2.55, 0.065, neon);
      b(x + j * 0.39, 1.31, 5.92, 0.77, 2.59, 0.1, steel);
      b(
        x + j * 0.39,
        1.63,
        5.846,
        0.64,
        1.43,
        0.046,
        new T.Color(0.01, 0.01, -0.01),
      );
      b(x + j * 0.14, 1.16, 5.79, 0.045, 0.47, 0.064, brass);
      for (let k = 0; k < 5; k++)
        b(x + j * 0.39, 0.34 + k * 0.082, 5.845, 0.61, 0.043, 0.045, ink);
    }
    b(x, 2.58, 5.72, 1.81, 0.061, 0.16, neon);
    b(x, 0.21, 5.65, 1.62, 0.028, 0.12, warm);
    // Face the street on both sides, preserving lettering.
    const banner = new T.Matrix4().makeRotationY(s < 0 ? 0 : Math.PI);
    banner.scale(new T.Vector3(Math.min(4.32, w - 0.42), 0.89, 1));
    banner.setPosition(mid, 3.27, 5.52 * s);
    rows[2].push([banner, new T.Color(-1 - i, 0, 0)]);
    if (width < 0.8) continue;
    const shutter = i % 7 === 3;
    if (shutter) {
      for (let k = 0; k < 31; k++)
        b(center, 0.22 + k * 0.08, 5.95, width, 0.074, 0.14, steel, 0, 0.14);
      for (let k = 0; k < 6; k++)
        b(
          center - width * 0.3 + k * 0.14,
          0.61,
          5.84,
          0.076,
          0.57,
          0.025,
          k % 2 ? brass : ink,
          0,
          0,
          -0.48,
        );
      continue;
    }
    b(center, 0.58, 6.08, width, 0.96, 0.85, tone);
    b(center, 1.04, 6.12, width + 0.12, 0.09, 0.94, brass);
    b(center, 0.91, 5.64, width, 0.029, 0.07, neon);
    const n = Math.floor(width * 3.2);
    for (let k = 0; k < n; k++)
      b(
        center + ((k + 0.5) / n - 0.5) * width,
        0.55,
        5.63,
        0.13,
        0.64,
        0.05,
        ink,
      );
    for (let j = 0; j < 3; j++) {
      const y = 0.9 + j * 0.53;
      b(center, y, 7.38, width, 0.061, 0.62, ink);
      b(
        center,
        y - 0.05,
        7.31,
        width * 0.94,
        0.019,
        0.23,
        j === 2 ? warm : steel,
      );
      for (let k = 0; k < n; k++) {
        if (r() < 0.15) continue;
        const a = center + ((k + 0.5) / n - 0.5) * width;
        const color = [
          0xc86543, 0xe3af60, 0x58403e, 0x416374, 0xaaadb5, 0x527952,
        ][Math.floor(r() * 6)];
        const h = 0.12 + r() * 0.31;
        b(a, y + h * 0.5 + 0.05, 7.36, 0.22, h, 0.21, color, i % 2);
        b(a, y + 0.11, 7.24, 0.13, 0.047, 0.017, 0xe2cfa2);
      }
    }
    for (let k = 0; k < Math.floor(width / 1.43); k++) {
      const a = center - width * 0.5 + 0.77 + k * 1.43;
      b(a, 2.51, 5.98, 0.012, 0.38, 0.012, ink);
      b(a, 2.29, 5.98, 0.29, 0.38, 0.29, i % 3 === 1 ? neon : warm, 1);
      for (let l = -2; l <= 2; l++)
        b(a, 2.29 + l * 0.077, 5.98, 0.31, 0.017, 0.31, ink, 1);
    }
    // Aproned traders with wrap, goggles, cuffs, sleeve patches.
    const clerk = center + width * (r() - 0.5) * 0.36;
    const skin = [0x88553f, 0x9b6a40, 0xd79668][i % 3];
    b(clerk, 1.23, 6.77, 0.51, 0.63, 0.32, steel, 1);
    b(clerk, 1.24, 6.58, 0.38, 0.51, 0.045, tone);
    b(clerk, 1.68, 6.75, 0.246, 0.32, 0.245, skin, 1);
    b(clerk, 1.77, 6.77, 0.305, 0.168, 0.312, ink, 1);
    b(clerk, 1.728, 6.62, 0.239, 0.07, 0.061, black);
    b(clerk, 1.74, 6.58, 0.17, 0.011, 0.013, neon);
    b(clerk, 1.59, 6.67, 0.225, 0.133, 0.158, ink, 1);
    for (const v of [-1, 1]) {
      b(
        clerk + v * 0.29,
        1.31,
        6.71,
        0.149,
        0.34,
        0.17,
        tone,
        1,
        0.45,
        0.13 * v,
      );
      b(clerk + v * 0.29, 1.171, 6.49, 0.122, 0.36, 0.14, ink, 1, 1.42);
      b(clerk + v * 0.29, 1.138, 6.3, 0.105, 0.092, 0.153, skin, 1);
    }
    for (let k = 0; k < Math.floor(width * 2); k++) {
      const a = center - width * 0.5 + 0.26 + 0.5 * k;
      if (Math.abs(a - clerk) < 0.57) continue;
      const h = 0.1 + r() * 0.19;
      b(a, 1.09 + h * 0.5, 5.99, 0.28, h, 0.28, i % 2 ? steel : 0xb77141, 1);
      b(a, 1.1 + h, 5.99, 0.31, 0.036, 0.31, black, 1);
    }
    if (i % 3 !== 1) {
      b(center, 2.87, 5.22, width + 0.3, 0.12, 1.68, tone, 0, -0.24);
      b(center, 2.63, 4.42, width + 0.3, 0.19, 0.09, ink);
      b(center, 2.51, 4.42, width + 0.2, 0.03, 0.095, i % 2 ? warm : neon);
      for (let k = 0; k < 4; k++)
        b(
          center + width * (k / 3 - 0.5),
          2.8,
          5.22,
          0.04,
          0.07,
          1.68,
          steel,
          0,
          -0.24,
        );
    }
  }
  const geometries = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 10),
    new T.PlaneGeometry(),
  ];
  rows.forEach((list, i) => {
    const mesh = new T.InstancedMesh(geometries[i], material, list.length);
    list.forEach(([m, c], j) => {
      mesh.setMatrixAt(j, m);
      mesh.setColorAt(j, c);
    });
    mesh.layers.set(ctx.layers.EXTERIOR);
    root.add(mesh);
    meshes.push(mesh);
  });
  return {
    update(time) {
      uniforms.clock.value = time;
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
      map.dispose();
    },
  };
}
