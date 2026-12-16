import * as T from 'three';

// Standing-seam zinc over the stair core. The raised skin sits clear of the
// plaster and slab ends. All detailing shares a single instanced draw.
export function sunhouse(ctx, root) {
  const parts = [],
    o = new T.Object3D();
  function plate(c, x, y, z, w, h, d, angle = 0) {
    o.position.set(x, y + 0.04, z);
    o.scale.set(w, h, d);
    o.rotation.z = angle;
    o.updateMatrix();
    parts.push([o.matrix.clone(), new T.Color(c)]);
  }
  const dark = 0x242635,
    jade = 0x427173,
    brass = 0xce8553;
  const amber = new T.Color(5, 1.22, 0.21),
    ice = new T.Color(0.1, 2.6, 3.5);
  plate(jade, 5.05, 2.91, -1.9, 3.37, 5.88, 3.49);
  plate(jade, 5.05, 4.31, 0.24, 3.37, 3.12, 0.81);
  for (let i = 0; i < 21; i++) {
    const x = 3.45 + i * 0.16;
    plate(i % 5 === 0 ? brass : dark, x, 2.93, -3.676, 0.029, 5.86, 0.065);
  }
  for (const x of [3.33, 6.77]) {
    for (let i = 0; i < 9; i++)
      plate(dark, x, 3, -3.55 + i * 0.395, 0.065, 5.75, 0.056);
    plate(brass, x, 2.94, -3.7, 0.085, 5.88, 0.13);
    plate(ice, x, 4.32, -3.78, 0.026, 2.52, 0.018);
  }
  for (const y of [0.16, 2.69, 5.76])
    plate(dark, 5.05, y, -3.72, 3.53, 0.16, 0.18);
  // Closed service shutter, vents and a deep rain hood.
  plate(dark, 5.05, 1.21, -3.73, 2.14, 2.42, 0.12);
  for (let i = 0; i < 17; i++)
    plate(
      i % 2 ? 0x58514e : 0x494449,
      5.05,
      0.12 + i * 0.125,
      -3.81,
      1.94,
      0.115,
      0.072,
    );
  plate(brass, 5.05, 2.48, -3.94, 3.73, 0.09, 0.87);
  plate(amber, 5.05, 2.4, -4.09, 2.34, 0.036, 0.045);
  for (const x of [3.65, 6.45]) {
    plate(dark, x, 1.37, -3.78, 0.32, 0.64, 0.14);
    for (let i = 0; i < 5; i++)
      plate(
        i === 1 ? amber : brass,
        x,
        1.13 + i * 0.11,
        -3.86,
        0.25,
        0.04,
        0.02,
      );
  }
  // Split solar dial with a second, offset arc and a pointed gnomon.
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    if (i % 12 === 0) continue;
    const radius = i % 4 === 0 ? 1.16 : 1.1;
    plate(
      i % 4 === 0 ? brass : amber,
      5.05 + radius * Math.sin(a),
      4.23 + radius * Math.cos(a),
      -3.84,
      0.078,
      i % 4 === 0 ? 0.31 : 0.12,
      0.06,
      -a,
    );
    if (i < 31)
      plate(
        ice,
        5.05 + 0.79 * Math.sin(a),
        4.23 + 0.79 * Math.cos(a),
        -3.83,
        0.114,
        0.033,
        0.04,
        -a,
      );
  }
  for (const side of [-1, 1])
    plate(
      amber,
      5.05 + side * 0.115,
      4.23,
      -3.88,
      0.065,
      1.19,
      0.07,
      -side * 0.22,
    );
  plate(dark, 5.05, 5.92, -1.55, 3.83, 0.13, 4.77);
  for (const x of [1.52, 9.98]) {
    plate(dark, x, 2.95, -0.37, x < 3 ? 3.66 : 6.5, 0.45, 0.16);
    for (let i = -5; i <= 5; i++)
      plate(brass, x + i * 0.267, 2.94, -0.47, 0.09, 0.34, 0.06, 0.42);
  }
  // Carry the folded zinc around each parapet, leaving the west exit open.
  for (const z of [-0.15, 9.15]) {
    plate(0x546068, 6.5, 3.225, z, 13.68, 0.995, 0.368);
    plate(brass, 6.5, 3.74, z, 13.79, 0.066, 0.45);
    for (let i = 0; i < 17; i++)
      plate(dark, 0.14 + i * 0.8, 3.46, z, 0.04, 0.45, 0.39);
  }
  for (const [x, z, d] of [
    [-0.15, 2.9, 5.8],
    [-0.15, 8.7, 0.6],
    [13.15, 4.5, 9],
  ]) {
    plate(0x546068, x, 3.225, z, 0.368, 0.995, d + 0.02);
    plate(brass, x, 3.74, z, 0.45, 0.06, d);
  }
  // Riveted header tank and gauge.
  plate(0x925539, 8.75, 4.85, 1.8, 2.57, 1.66, 1.66);
  for (const x of [7.68, 8.17, 8.66, 9.15, 9.64])
    plate(dark, x, 4.84, 0.946, 0.05, 1.64, 0.054);
  for (let i = 0; i < 6; i++)
    plate(i < 4 ? ice : dark, 7.94, 4.48 + i * 0.13, 0.934, 0.2, 0.049, 0.04);
  for (const [x, w] of [
    [1.52, 2.8],
    [11, 2.48],
    [8, 0.99],
  ]) {
    plate(dark, x, 2.27, -0.48, w, 0.082, 0.55);
    plate(new T.Color(1.1, 0.42, 0.13), x, 2.21, -0.66, w * 0.72, 0.034, 0.037);
    for (const side of [-1, 1])
      plate(brass, x + side * w * 0.42, 2.09, -0.35, 0.06, 0.33, 0.21);
  }
  for (const x of [7.64, 9.87]) plate(dark, x, 3.87, 1.8, 0.105, 2.26, 1.54);
  for (const y of [4.18, 5.43]) plate(brass, 8.75, y, 1.8, 2.62, 0.114, 1.7);
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      uniforms: { metal: { value: ctx.mats.rust.map } },
      vertexShader: `
      varying vec3 vP,vC,vN;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        vP=p.xyz;vC=instanceColor;vN=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
      fragmentShader: `
      uniform sampler2D metal;
      varying vec3 vP,vC,vN;
      void main(){
        vec2 uv=vec2(abs(vN.x)>.5?vP.z:vP.x,abs(vN.y)>.5?vP.z:vP.y);
        vec3 patina=texture2D(metal,uv*.47).rgb;
        vec3 c=vC*(.52+1.65*patina)*(.68+.3*vN.y+.18*vN.x);
        c+=vec3(.09,.024,.006)*exp(-1.7*distance(vP,vec3(5.,2.4,-3.9)));
        c+=vec3(.014,.044,.07)*exp(-2.*abs(length(vP.xy-vec2(5.05,4.23))-1.));
        if(max(vC.r,vC.g)>1.)c=vC;
        gl_FragColor=vec4(c,1.);
      }`,
    }),
    parts.length,
  );
  parts.forEach(([m, c], i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c);
  });
  mesh.name = 'Kilima · Sun clock';
  root.add(mesh);
  return () => {
    mesh.removeFromParent();
    mesh.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  };
}
