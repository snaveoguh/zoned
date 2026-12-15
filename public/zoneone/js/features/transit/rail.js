import * as T from 'three';

// Cable shuttle. A short dwell at each end, with a slow roll through the market.
export function positionAt(time) {
  const cycle = ((time % 32) + 32) % 32;
  const u = Math.min(1, (cycle % 16) / 14);
  const t = (1 - Math.cos(Math.PI * u)) / 2;
  return -45 + 117 * (cycle >= 16 ? 1 - t : t);
}

// Components share a weathered zinc finish. Negative red marks an emissive panel.
function kit(root, name, exposure) {
  const pieces = [],
    pose = new T.Object3D();
  function plate(x, y, z, w, h, d, tint, angle = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(angle, 0, roll);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    pieces.push([
      pose.matrix.clone(),
      typeof tint === 'number' ? new T.Color(tint) : new T.Color(...tint),
    ]);
  }
  function finish() {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.ShaderMaterial({
        uniforms: { exposure },
        vertexShader: `
        varying vec3 p,n,c;
        void main(){
          vec4 v=instanceMatrix*vec4(position,1.);
          n=normalize(mat3(instanceMatrix)*normal);
          c=instanceColor;
          p=v.xyz;
          gl_Position=projectionMatrix*modelViewMatrix*v;
        }`,
        fragmentShader: `
        varying vec3 p,n,c;
        uniform float exposure;
        float rand(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
        void main(){
          vec3 col=c;
          if(c.r<0.)col.r=-c.r;
          else {
            vec2 uv=vec2(p.z+p.x,p.y+p.x*.5);
            float dirt=.68+.22*rand(floor(uv*vec2(9.,.62)))+.1*rand(floor(uv*32.));
            float sky=.28+.38*n.y+.3*abs(n.x)+.2*abs(n.z);
            col=(c*dirt*max(.08,sky)+vec3(.023,.051,.069)*max(0.,n.y))*exposure;
          }
          gl_FragColor=vec4(col,1.);
        }`,
      }),
      pieces.length,
    );
    pieces.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    mesh.name = name;
    root.add(mesh);
    return mesh;
  }
  return [plate, finish];
}

const ink = 0x192830,
  iron = 0x384249,
  oxide = 0x944331,
  stone = 0x80776b,
  enamel = 0xabb4ac,
  amber = [-2.9, 0.66, 0.075],
  blue = [-0.22, 1.1, 1.42],
  red = [-4, 0.025, 0.009];
export function rail(ctx, root) {
  const exposure = { value: 0.29 };
  const [p, build] = kit(root, 'Line 5 · viaduct', exposure);
  p(-23.7, 53.72, 13.5, 3.2, 0.56, 157, iron);
  p(-23.7, 53.97, 13.5, 3.1, 0.06, 157, stone);
  p(-25, 54.01, 13.5, 0.14, 0.015, 157, 0xe29832);
  p(-27, 53.15, 13.5, 0.94, 1.08, 157, iron);
  p(-27, 53.68, 13.5, 1.22, 0.11, 157, enamel);
  for (const y of [52.55, 53.31, 54.55, 55.09])
    p(-22.1, y, 13.5, 0.078, 0.074, 157, iron);
  for (let i = 0; i <= 78; i++) {
    const z = -64.5 + i * 2;
    p(-22.1, 54.15, z, 0.071, 2, 0.072, iron);
    p(
      -22.15,
      52.92,
      z,
      0.26,
      1.03,
      0.09,
      ink,
      Math.PI * 0.41 * (i % 2 ? 1 : -1),
    );
    p(-23.72, 53.29, z, 3.1, 0.24, 0.19, ink);
    if (i % 4 === 1) {
      p(-22.04, 53.6, z, 0.13, 0.14, 2.7, i % 12 === 1 ? amber : blue);
      p(-22.21, 55.32, z, 0.099, 2.72, 0.1, iron);
      p(-22.65, 56.67, z, 0.99, 0.081, 0.23, iron);
      p(-22.77, 56.6, z, 0.65, 0.063, 0.18, [-1.6, 1.15, 0.59]);
    }
    if (i % 13 === 0) {
      p(-25, 25.5, z, 1.86, 53, 0.99, stone);
      for (const s of [-1, 1]) {
        p(-25 + s * 0.97, 26, z, 0.22, 52, 1.1, iron);
        p(-25 + s * 1.37, 50.54, z, 0.65, 5.42, 0.9, iron, 0, -s * 0.49);
        p(-25, 51.5, z + s * 2.18, 0.55, 5.12, 0.48, iron, s * 1.03);
      }
      p(-25, 52.17, z, 6.25, 0.74, 1.18, iron);
      p(-25, 52.54, z, 6.35, 0.09, 1.19, oxide);
    }
  }
  // Enclosed terminal lift houses anchor both ends.
  for (const z of [-64, 91]) {
    p(-24, 30, z, 5.8, 60, 5.6, iron);
    p(-24, 60, z, 6.42, 0.48, 6.2, ink);
    for (let j = 0; j < 15; j++)
      p(-21, 10 + j * 3.4, z, 0.15, 0.33, 4, j % 4 ? ink : amber);
    for (const s of [-1, 1]) p(-21, 31, z + s * 2.38, 0.48, 56, 0.26, oxide);
    p(-24, 60.4, z, 0.36, 0.26, 0.36, red);
  }
  build();

  const [b, makeTrain] = kit(root, 'Line 5 · electric shuttle', exposure);
  for (let car = -1; car <= 1; car++) {
    const z = car * 9.5;
    b(0, 1.35, z, 2.92, 2.35, 9.18, ink);
    b(0, 2.66, z, 2.54, 0.29, 9.13, enamel);
    b(0, 2.86, z, 1.49, 0.18, 7.62, iron);
    b(0, -0.04, z, 1.77, 0.53, 8.85, iron);
    if (car !== 1) b(0, 1.23, z + 4.75, 2.28, 2.12, 0.34, iron);
    for (let j = -2; j <= 2; j++) {
      b(0, 3, z + j * 1.41, 1.55, 0.21, 1.34, ink);
      for (let k = 0; k < 6; k++)
        b(0, 3.118, z + j * 1.41 + k * 0.17 - 0.43, 1.39, 0.04, 0.064, iron);
    }
    for (const s of [-1, 1]) {
      b(s * 1.364, 2.58, z, 0.38, 0.11, 9.17, enamel, 0, -s * 0.82);
      b(s * 1.46, 0.65, z, 0.07, 0.85, 9.16, enamel);
      b(s * 1.48, 0.93, z, 0.05, 0.19, 9.15, oxide);
      b(s * 1.46, 2.33, z, 0.056, 0.23, 9.17, oxide);
      b(s * 1.48, 2.4, z, 0.055, 0.046, 9, amber);
      for (let j = -4; j <= 4; j++) {
        const door = Math.abs(j) === 3;
        if (door) b(s * 1.51, 1.29, z + j, 0.06, 2.28, 1, iron);
        b(
          s * (door ? 1.55 : 1.48),
          1.69,
          z + j,
          0.032,
          door ? 0.74 : 0.96,
          door ? 0.74 : 0.91,
          car === 0 ? [-0.145, 0.4, 0.5] : [-0.47, 0.26, 0.112],
        );
        b(
          s * 1.55,
          2.13,
          z + j,
          0.044,
          0.052,
          0.82,
          car === 0 ? blue : [-1.4, 0.9, 0.52],
        );
        if (door) b(s * 1.59, 1.27, z + j, 0.04, 2.16, 0.046, ink);
        else if ((car + j) % 3 !== 0) {
          const q = z + j + 0.14 * Math.sin(12 * j + car);
          b(s * 1.52, 1.37, q, 0.044, 0.35, 0.36, ink);
          b(s * 1.52, 1.64, q, 0.05, 0.23, 0.205, ink);
        }
      }
      if (car) {
        b(
          s * 0.99,
          1,
          z + car * 4.67,
          0.48,
          0.17,
          0.15,
          car === 1 ? blue : red,
        );
        b(
          s * 0.61,
          1.76,
          z + car * 4.61,
          1.12,
          0.99,
          0.12,
          0x304757,
          -car * 0.19,
        );
      }
    }
  }
  const train = makeTrain();
  train.position.set(-27, 54, 0);
  return (t) => {
    const slot = ctx.state.city.slot;
    exposure.value = slot === 'golden' ? 1.1 : slot === 'night' ? 0.1 : 0.29;
    train.position.z = positionAt(t + 6);
    return train.position.z;
  };
}
