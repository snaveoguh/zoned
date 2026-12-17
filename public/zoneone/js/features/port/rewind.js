import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { portPoint } from './path.js';

function workSlips() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  const lines = [
    ['FERRY   03', 'salt in hub', 'rewind x 18', 'due at dawn'],
    ['M / 179', 'seal split', 'no spare', 'ask at pier 6'],
  ];
  for (const rows of lines) {
    c.fillStyle = '#ecd5a2';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#b36742';
    c.fillRect(22, 24, 468, 8);
    c.fillStyle = '#454b42';
    c.font = 'bold 32px monospace';
    c.fillText('Q   /   NIGHT SHIFT', 28, 78);
    c.translate(21, 0);
    c.transform(1, -0.024, -0.07, 1, 0, 0);
    rows.forEach((line, i) => {
      c.fillStyle = '#a4997f';
      c.fillRect(22, 185 + i * 94, 452, 2);
      c.fillStyle = i === 3 ? '#963123' : '#1c3640';
      c.font = 'italic bold 66px cursive';
      let x = 35;
      for (const ch of line) {
        c.fillText(ch, x, 178 + i * 94 + Math.sin(x * 4) * 3);
        x += c.measureText(ch).width * 0.95;
      }
    });
    c.setTransform(1, 0, 0, 1, 512, 0);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// A single draw for the whole bench. Bake its small mechanical fittings in
// local coordinates so that the shaft and the copper loops retain precision.
export function rewind(ctx, parent) {
  const parts = [],
    pose = new T.Object3D();
  const brass = 0xe3aa59,
    enamel = 0x207876,
    copper = 0xe16c32,
    steel = 0xaeb9b8,
    iron = 0x293032,
    rubber = 0x191b18,
    orange = 0xef532b,
    yellow = 0xefbb33;
  const half = Math.PI / 2,
    tau = 2 * Math.PI;
  function stamp(
    g,
    c,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    finish = 0,
  ) {
    pose.position.set(x, y, z);
    pose.rotation.set(rx, ry, rz);
    pose.updateMatrix();
    g.applyMatrix4(pose.matrix);
    const n = g.attributes.position.count,
      color = new T.Color(c);
    const paint = new T.Float32BufferAttribute(new Float32Array(n * 4), 4);
    for (let i = 0; i < n; i++)
      paint.setXYZW(i, color.r, color.g, color.b, finish);
    g.setAttribute('paint', paint);
    parts.push(g);
  }
  function box(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, f = 0) {
    stamp(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz, f);
  }
  function bar(c, x, y, z, r, h, rz = 0, sides = 16, rx = 0) {
    stamp(new T.CylinderGeometry(r, r, h, sides), c, x, y, z, rx, 0, rz);
  }
  function ring(c, x, y, z, r, t, ry = half, arc = tau) {
    stamp(new T.TorusGeometry(r, t, 7, 32, arc), c, x, y, z, 0, ry);
  }
  function cable(c, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    stamp(new T.TubeGeometry(path, points.length * 4, r, 6, false), c);
  }
  // Oil-darkened drip tray, split case, exposed laminated core.
  box(steel, 0, 0.891, 0, 5.16, 0.064, 0.86, 0, 0, 0, 1);
  box(iron, 0, 0.939, 0, 1.27, 0.033, 0.72);
  for (const x of [-0.28, 0.28]) box(enamel, x, 1.012, 0, 0.14, 0.12, 0.46);
  const y = 1.24;
  bar(iron, 0, y, 0, 0.193, 0.88, half, 40);
  bar(steel, -0.54, y, 0, 0.057, 0.32, half, 24);
  bar(iron, -0.708, y, 0, 0.028, 0.018, half);
  bar(enamel, 0.296, y, 0, 0.259, 0.33, half, 48);
  bar(brass, 0.429, y, 0, 0.268, 0.029, half, 48);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      u = Math.cos(a),
      v = Math.sin(a);
    box(enamel, 0.29, y + 0.266 * u, 0.266 * v, 0.251, 0.026, 0.015, a);
    box(steel, -0.15, y + 0.197 * u, 0.197 * v, 0.47, 0.022, 0.028, a);
    // Individual lacquered bundles run the length of the open stator.
    const on = (x, r, off) => [
      x,
      y + r * Math.cos(a + off),
      r * Math.sin(a + off),
    ];
    for (const j of [0, 1]) {
      const r = 0.222 + j * 0.016;
      cable(
        j ? copper : 0xa84c21,
        0.008,
        on(0.11, r, -0.077),
        on(-0.24, r, -0.077),
        on(-0.328, r, -0.06),
        on(-0.373, r, 0),
        on(-0.328, r, 0.06),
        on(-0.24, r, 0.077),
        on(0.11, r, 0.077),
      );
    }
    if (i % 2 === 0) {
      bar(steel, -0.461, y + 0.226 * u, 0.226 * v, 0.017, 0.043, half, 6);
      bar(iron, -0.489, y + 0.226 * u, 0.226 * v, 0.007, 0.023, half, 6);
    }
  }
  for (const x of [-0.432, 0.116]) {
    ring(enamel, x, y, 0, 0.235, 0.038);
    ring(steel, x - 0.02, y, 0, 0.216, 0.012);
    ring(brass, x, y, 0, 0.268, 0.01);
  }
  for (let i = 0; i < 7; i++)
    ring(
      i % 2 ? iron : brass,
      -0.465 - i * 0.011,
      y,
      0,
      0.132 - i * 0.011,
      0.009,
    );
  for (const x of [-0.18, 0.18]) {
    box(iron, x, 1.482, 0, 0.096, 0.033, 0.099);
    bar(steel, x, 1.506, 0, 0.031, 0.028, 0, 6);
  }
  // A coiled lead and a loose harness slipping over the near edge.
  for (let j = 0; j < 3; j++) {
    const dx = 0.076 * j;
    cable(
      [yellow, orange, rubber][j],
      0.012,
      [0.18 + dx, 1.37, -0.19],
      [0.48 + dx, 1.36, -0.26],
      [0.61 + dx, 0.98, -0.31],
      [0.75 + dx, 0.93, -0.44],
      [0.84 + dx, 0.71 - j * 0.093, -0.51],
      [1.18 + dx, 0.66, -0.48],
      [1.38 + dx, 0.94, -0.39],
      [1.64, 0.95, 0.05],
    );
    ring(rubber, 1.65, 1.112, 0.06 + j * 0.031, 0.167, 0.016, 0);
  }
  // Peg boards and task light. Keep the central gap for the mechanic.
  for (const side of [-1, 1]) {
    const x = side * 1.684;
    box(iron, x, 1.632, 0.368, 1.59, 1.44, 0.062);
    for (let j = 0; j < 12; j++)
      box(enamel, x - 0.736 + j * 0.133, 1.633, 0.323, 0.123, 1.389, 0.021);
    box(brass, x, 2.21, 0.275, 1.604, 0.025, 0.019);
    box(iron, x, 2.29, 0.056, 1.578, 0.084, 0.28);
    box(0xffe9ae, x, 2.246, 0.054, 1.441, 0.025, 0.066, 0, 0, 0, 2);
    for (let i = 0; i < 6; i++) {
      const u = x + side * (0.014 + 0.124 * i),
        h = 0.25 + 0.044 * i;
      bar(brass, u, 2.104, 0.254, 0.014, 0.151, 0, 10, half);
      ring(steel, u, 2.099, 0.212, 0.035, 0.011, 0);
      box(steel, u, 2.073 - h * 0.5, 0.21, 0.033, h, 0.028);
      box(iron, u, 2.073 - h * 0.5, 0.194, 0.013, h * 0.69, 0.004);
      for (const d of [-1, 1])
        box(
          steel,
          u + d * 0.034,
          2.077 - h,
          0.21,
          0.029,
          0.094,
          0.034,
          0,
          0,
          d * 0.52,
        );
      const r = 0.052 + i * 0.002;
      bar(i % 2 ? orange : iron, u, 1.079, 0.092, r, 0.28);
      bar(steel, u, 1.218, 0.092, r + 0.003, 0.014);
      bar(brass, u, 1.242, 0.092, 0.021, 0.044);
    }
    const u = x - side * 0.409;
    stamp(
      new T.PlaneGeometry(0.475, 0.506),
      0xffffff,
      u,
      1.817,
      0.243,
      0,
      Math.PI,
      side * 0.102,
      side < 0 ? 3 : 4,
    );
    bar(orange, u, 2.046, 0.232, 0.024, 0.034, 0, 12, half);
  }
  // The removed cover with its seal and drilled flange.
  bar(enamel, -1.023, 1.011, -0.044, 0.243, 0.158, 0, 32);
  bar(iron, -1.023, 1.093, -0.044, 0.203, 0.013, 0, 32);
  bar(brass, -1.023, 1.111, -0.044, 0.055, 0.063);
  for (let i = 0; i < 12; i++)
    bar(
      steel,
      -1.023 + 0.225 * Math.sin((tau * i) / 12),
      1.097,
      -0.044 + 0.225 * Math.cos((tau * i) / 12),
      0.014,
      0.018,
      0,
      6,
    );
  const geometry = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  const tickets = workSlips();
  const material = new T.ShaderMaterial({
    uniforms: {
      rust: { value: ctx.mats?.rust?.map },
      lime: { value: ctx.mats?.wallPaint?.map },
      tickets: { value: tickets },
      eye: { value: new T.Vector3() },
    },
    vertexShader: `
      attribute vec4 paint; varying vec4 tint; varying vec3 p,n; varying vec2 st;
      void main(){
        tint=paint;p=position;n=normal;st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D rust,lime,tickets;uniform vec3 eye;
      varying vec4 tint;varying vec3 p,n;varying vec2 st;
      void main(){
        vec3 N=normalize(n),V=normalize(eye-p);
        vec2 q=p.xy+p.z*vec2(.63,1.11);
        float dirt=texture2D(rust,q*.83).r;
        float salt=texture2D(lime,q*2.9).g;
        vec3 c=tint.rgb*(.68+salt*.62);
        c=mix(c,vec3(.21,.063,.024),.48*smoothstep(.29,.68,dirt));
        c+=.175*smoothstep(.5,.76,salt)*(.32+abs(N.y));
        if(tint.a>2.5)c=texture2D(tickets,vec2((st.x+tint.a-3.)*.5,st.y)).rgb*(.87+.23*dirt);
        vec3 L=normalize(vec3(-.36,.87,-.49));
        vec3 lit=c*(vec3(.42,.53,.62)+vec3(1.46,1.22,.83)*max(0.,dot(L,N)));
        float sheen=pow(max(0.,dot(normalize(L+V),N)),36.);
        lit+=vec3(.86,.77,.63)*sheen*(.64+salt);
        if(tint.a>.5&&tint.a<1.5){
          // Broken task-light reflections and the motor's contact shadow.
          vec2 mirror=p.xz-V.xz*1.32/max(.05,V.y);
          float stripe=abs(mirror.y-.06)+abs(salt-.4)*.18;
          lit*=.48+.38*dirt;
          lit+=vec3(1.,.7,.39)*exp(-8.*stripe)*smoothstep(.81,1.,abs(mirror.x));
          lit*=.34+.66*smoothstep(.17,.63,length(p.xz*vec2(.67,1.)));
        }
        if(tint.a>1.5&&tint.a<2.5)lit=tint.rgb*3.;
        gl_FragColor=vec4(lit,1.);
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Salt Quay · night shift';
  mesh.position.copy(portPoint(24, 8.22));
  mesh.rotation.y = -half - 24 / 360;
  mesh.layers.set(ctx.layers.EXTERIOR);
  parent.add(mesh);
  mesh.onBeforeRender = (_, scene, camera) =>
    mesh.worldToLocal(camera.getWorldPosition(material.uniforms.eye.value));
  return () => {
    mesh.removeFromParent();
    tickets?.dispose();
    material.dispose();
    geometry.dispose();
  };
}
