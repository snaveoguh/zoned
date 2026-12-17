// One furnished room at a time. Box geometry and clay vessels share a local
// lighting model because the apartment probe volume does not extend here.
import * as T from 'three';
export function cottage(ctx, origin, id, side) {
  const root = new T.Group(),
    colliders = [];
  root.position.copy(origin);
  root.name = 'Kilima cottage ' + (id + 1);
  let seed = id * 781 + 12;
  const r = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const material = new T.ShaderMaterial({
    uniforms: {
      lime: { value: ctx.mats.wallPaint.map },
      grain: { value: ctx.mats.rust.map },
    },
    vertexShader: `
 varying vec3 c,n,p; varying vec2 st;
 void main(){
 vec4 pt=instanceMatrix*vec4(position,1.);
 c=instanceColor;p=pt.xyz;n=mat3(instanceMatrix)*normal;st=uv;
 gl_Position=projectionMatrix*modelViewMatrix*pt;
 }`,
    fragmentShader: `
 varying vec3 c,n,p; varying vec2 st;uniform sampler2D lime,grain;
 void main(){
 vec3 N=normalize(n);
 vec2 uv=abs(N.y)>.55?p.xz:vec2(p.x+p.z,p.y);
 vec3 d=vec3(0.,2.25,0.)-p;
 vec3 e=vec3(0.,1.84,-2.86)-p;
 vec3 light=vec3(.24,.21,.24)+vec3(3.7,1.77,.86)*max(.11,dot(N,normalize(d)))/(.52+dot(d,d));
 light+=vec3(1.2,2.3,3.45)*max(.05,dot(N,normalize(e)))/(1.+dot(e,e));
 float corner=min(3.2-abs(p.x),2.8-abs(p.z));
 light*=.68+.32*smoothstep(.0,.65,max(corner,.62*abs(N.x+N.z))*min(1.,.24+p.y));
 float worn=texture2D(lime,uv*.54).r;
 float patina=texture2D(grain,uv*vec2(.17,.83)).g;
 vec3 paint=c*(.77+.52*worn+.37*patina)*light;
 if(max(max(c.x,c.y),c.z)>1.)paint=c;
 gl_FragColor=vec4(paint,1.);
 }`,
  });
  const batch = [[], []],
    pen = new T.Object3D();
  function part(k, c, x, y, z, w, h, d, yaw = 0, tilt = 0) {
    pen.position.set(x, y, z);
    pen.scale.set(w, h, d);
    pen.rotation.set(0, yaw, tilt);
    pen.updateMatrix();
    batch[k].push([pen.matrix.clone(), new T.Color(c)]);
  }
  const box = (...args) => part(0, ...args);
  const pot = (c, x, y, z, d, h) => part(1, c, x, y, z, d, h, d);
  function solid(c, x, y, z, w, h, d) {
    box(c, x, y, z, w, h, d);
    colliders.push(
      new T.Box3().setFromCenterAndSize(
        new T.Vector3(x, y, z).add(origin),
        new T.Vector3(w, h, d),
      ),
    );
  }
  const wood = 0x774533,
    dark = 0x3b2525,
    ink = 0x161722,
    brass = 0xe6a04f,
    linen = 0xffdfa1;
  const shade = [0x07666e, 0x923b35, 0x476537, 0x263362, 0x783363, 0x994120][
    id % 6
  ];
  const plaster = [0xd79a69, 0xb7c0ac, 0xe6ca99, 0xd48863][id % 4];
  solid(wood, 0, -0.11, 0, 6.5, 0.22, 5.7);
  solid(dark, 0, 3.14, 0, 6.5, 0.28, 5.7);
  for (const s of [-1, 1]) {
    solid(plaster, 3.3 * s, 1.5, 0, 0.2, 3, 5.9);
    solid(plaster, 0, 1.5, s * 2.9, 6.4, 3, 0.2);
    for (const y of [0.14, 2.62]) {
      box(shade, 3.174 * s, y, 0, 0.06, 0.22, 5.6);
      box(shade, 0, y, 2.77 * s, 6.4, 0.22, 0.06);
      box(brass, 0, y + 0.078, 2.723 * s, 6.4, 0.02, 0.04);
    }
    for (const f of [-1, 1]) box(wood, 3.1 * s, 1.5, 2.71 * f, 0.19, 3, 0.18);
  }
  for (let i = -3; i <= 3; i++) box(wood, i * 0.91, 2.9, 0, 0.13, 0.19, 5.61);
  for (let i = -9; i <= 9; i++)
    box(dark, 0, 0.001, i * 0.29, 6.4, 0.003, 0.012);
  // Woven runner, wool borders and inset lozenges.
  box(shade, 0, 0.009, 0, 2.16, 0.012, 3.96);
  for (let i = -4; i <= 4; i++) {
    box(i % 2 ? brass : linen, 0, 0.018, i * 0.42, 0.31, 0.006, 0.31, 0.785);
    box(shade, 0, 0.022, i * 0.42, 0.19, 0.004, 0.19, 0.785);
  }
  for (const s of [-1, 1]) {
    box(linen, 0.934 * s, 0.017, 0, 0.041, 0.005, 3.96);
    for (let j = -12; j <= 12; j++)
      box(linen, 0.08 * j, 0.012, s * 2, 0.032, 0.004, 0.148);
  }
  // Painted entry and luminous transom.
  for (let i = -3; i <= 3; i++)
    box(i % 2 ? shade : 0x32454b, 0.176 * i, 1.13, 2.732, 0.166, 2.26, 0.095);
  for (const h of [0.32, 1.84, 2.31]) box(wood, 0, h, 2.63, 1.43, 0.099, 0.13);
  pot(brass, 0.44, 1.06, 2.606, 0.11, 0.146);
  box(new T.Color(2.5, 1.25, 0.36), 0, 2.44, 2.677, 1.33, 0.12, 0.062);
  box(new T.Color(1.28, 2.24, 2.88), 0, 1.73, -2.72, 2.48, 1.41, 0.051);
  for (let i = -4; i <= 4; i++)
    box(wood, i * 0.297, 1.73, -2.64, 0.042, 1.49, 0.062);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      box(
        i % 2 ? shade : dark,
        (0.97 + i * 0.093) * s,
        1.768,
        -2.54,
        0.109,
        1.66,
        0.13,
        0.08 * s,
        -0.064 * s,
      );
    box(wood, 0, 1.73 + 0.739 * s, -2.61, 2.85, 0.093, 0.16);
  }
  solid(dark, 0, 0.418, -2.36, 2.22, 0.836, 0.76);
  box(wood, 0, 0.867, -2.36, 2.32, 0.074, 0.86);
  for (let j = 0; j < 6; j++)
    box(
      linen,
      r() - 0.5,
      0.91 + 0.006 * j,
      -2.28,
      0.32,
      0.005,
      0.236,
      r() - 0.5,
    );
  pot(shade, -0.82, 1.071, -2.29, 0.28, 0.33);
  pot(brass, -0.82, 1.244, -2.29, 0.31, 0.035);
  // Lockbox on the low chest opposite the workshop.
  const x = -side * 2.58;
  solid(wood, x, 0.36, 0, 1.02, 0.72, 1.66);
  box(shade, x, 0.942, 0, 0.71, 0.44, 1.17);
  for (const s of [-1, 1]) box(brass, x, 0.948, 0.36 * s, 0.738, 0.47, 0.067);
  box(brass, x + 0.362 * side, 0.944, 0, 0.04, 0.145, 0.122);
  box(ink, x + 0.387 * side, 0.944, 0, 0.014, 0.056, 0.041);
  const u = 2.63 * side;
  solid(wood, u, 0.44, 0, 1.02, 0.88, 2.34);
  box(dark, u, 0.92, 0, 1.13, 0.09, 2.42);
  for (const y of [1.52, 2.14]) {
    box(wood, 2.96 * side, y, 0, 0.45, 0.046, 2.74);
    for (let j = -5; j <= 5; j++) {
      const h = 0.129 + r() * 0.29;
      const c = [shade, brass, linen, dark, 0xab5022][Math.floor(5 * r())];
      if (id % 3 === 0)
        pot(c, 2.92 * side, y + h * 0.5 + 0.024, j * 0.22, 0.16, h);
      else
        box(
          c,
          2.92 * side,
          y + h * 0.5 + 0.024,
          j * 0.22,
          0.32,
          h,
          0.076 + 0.12 * r(),
        );
    }
  }
  for (let j = -3; j <= 3; j++) {
    const z = j * 0.285,
      h = 0.14 + r() * 0.27;
    if (id % 3 === 0) {
      pot(j % 2 ? brass : shade, u, 1.15, z, 0.22, 0.37);
      for (const y of [0.988, 1.33]) pot(linen, u, y, z, 0.238, 0.024);
    } else if (id % 3 === 1) {
      for (let i = 0; i < 4; i++)
        box(
          i === 3 ? linen : wood,
          u,
          0.987 + i * 0.043,
          z,
          0.57,
          0.038,
          0.226,
          0.25 * r(),
        );
    } else {
      pot(shade, u, 0.963 + h / 2, z, 0.214, h);
      pot(brass, u, 0.983 + h, z, 0.23, 0.038);
    }
  }
  pot(ink, 0, 2.66, 0, 0.033, 0.71);
  pot(new T.Color(4, 1.55, 0.38), 0, 2.273, 0, 0.46, 0.46);
  for (const h of [2.04, 2.286, 2.51]) pot(brass, 0, h, 0, 0.49, 0.048);
  const meshes = batch.map((list, k) => {
    const geo = k
      ? new T.CylinderGeometry(0.48, 0.5, 1, 16)
      : new T.BoxGeometry();
    const mesh = new T.InstancedMesh(geo, material, list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.layers.set(ctx.layers.DYNAMIC);
    root.add(mesh);
    return mesh;
  });
  ctx.scene.add(root);
  return {
    colliders,
    dispose() {
      root.removeFromParent();
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
    },
  };
}
