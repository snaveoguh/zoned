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
    pieces.push([pose.matrix.clone(), typeof tint === 'number' ? new T.Color(tint) : new T.Color(...tint)]);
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
        float wear(vec2 uv) {
          vec2 i=floor(uv), f=fract(uv);
          f=f*f*(3.-2.*f);
          return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
                     mix(rand(i+vec2(0,1)),rand(i+vec2(1)),f.x),f.y);
        }
        void main(){
          // In vehicle space so the oxide layer stays attached as the train moves.
          vec2 uv=abs(n.y)>.65 ? p.zx : vec2(p.z+p.x,p.y);
          float wash=wear(uv*vec2(4.5,.48));
          float pitting=wear(uv*8.7);
          float run=wear(uv*vec2(17.,1.3));
          vec3 col=c;
          if(c.r<0.) {
            col.r=-c.r;
            col*=.58+.28*wash+.14*run;
          }
          else {
            float peeling=smoothstep(.5,.69,.49*wash+.3*pitting+.21*run);
            float dirt=(.36+.68*run)*(.65+.4*pitting);
            vec3 rust=mix(vec3(.036,.012,.007),vec3(.47,.122,.028),pitting);
            col=mix(c,rust,peeling*.91);
            float sky=.28+.38*n.y+.3*abs(n.x)+.2*abs(n.z);
            col=(col*dirt*max(.08,sky)+vec3(.018,.031,.042)*max(0.,n.y)*wash)*exposure;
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
  for (const y of [52.55, 53.31]) p(-22.1, y, 13.5, 0.078, 0.074, 157, iron);
  for (let i = 0; i <= 78; i++) {
    const z = -64.5 + i * 2;
    const damage = (i * 31 + i * i * 7) % 43;
    p(-22.1, 54.15, z, 0.071, 2, 0.072, damage < 18 ? oxide : iron, damage === 6 ? 0.15 : 0);
    if (i < 78) {
      // Replace the worst railing bays with overlapping sheets of salvage.
      p(-22.1, 55.09, z + 1, 0.082, 0.081, 2, damage < 11 ? oxide : iron);
      if (damage < 11) {
        p(-22.04, 54.5, z + 1, 0.057, 0.88, 1.96, damage < 6 ? 0x9a482b : 0x6a7265, 0.046);
        for (let j = 0; j < 7; j++) p(-22, 54.47, z + 0.21 + 0.26 * j, 0.052, 0.86, 0.066, iron, 0.046);
      } else if (damage > 14) p(-22.1, 54.55, z + 1, 0.078, 0.074, 2, iron);
      else p(-22.1, 54.38, z + 0.7, 0.087, 0.081, 1.43, oxide, 0.23);
      if (damage < 24) p(-23.51, 54.001, z + 0.85, 2.43, 0.007, 1.49, damage < 10 ? 0x433a33 : 0x666057);
      if (damage > 27) p(-22.07, 53.73, z + 0.93, 0.1, 0.42, 1.85, damage > 36 ? oxide : 0x605542, 0.035);
    }
    // Slipped cable trays and service loops below the deck.
    if (i % 4 === 0 && i < 76) {
      const drop = 0.7 + damage * 0.054;
      for (let j = 0; j < 8; j++) {
        const a = drop * Math.sin((j * Math.PI) / 8),
          b = drop * Math.sin(((j + 1) * Math.PI) / 8);
        p(
          -21.85,
          53.45 - (a + b) / 2,
          z + j + 0.5,
          0.095,
          0.088,
          Math.hypot(1, b - a) + 0.02,
          0x130f0c,
          Math.atan(b - a),
        );
      }
      if (damage < 21) p(-21.85, 53.43 - drop - 0.53, z + 4, 0.065, 1.22, 0.088, oxide, 0.087);
    }
    p(-22.15, 52.92, z, 0.26, 1.03, 0.09, ink, Math.PI * 0.41 * (i % 2 ? 1 : -1));
    p(-23.72, 53.29, z, 3.1, 0.24, 0.19, ink);
    if (i % 4 === 1) {
      p(-21.99, 53.6, z, 0.15, 0.21, 2.73, ink);
      for (let k = 0; k < 4; k++) {
        if ((damage + 7 * k) % 13 < 4 || i === 37) continue;
        p(-21.9, 53.6, z - 0.99 + 0.66 * k, 0.077, 0.13, 0.63, i % 12 === 1 ? amber : blue);
      }
      p(-22.21, 55.32, z, 0.099, 2.72, 0.1, iron);
      p(-22.65, 56.67, z, 0.99, 0.081, 0.23, iron);
      p(-22.77, 56.6, z, 0.65, 0.063, 0.18, damage < 15 ? ink : [-1.6, 1.15, 0.59]);
    }
    if (i % 13 === 0) {
      p(-25, 25.5, z, 1.86, 53, 0.99, stone);
      for (let level = 0; level < 6; level++) {
        const y = 7 + level * 7.8 + Math.sin(level + i);
        p(-25, y, z, 2.48, 0.41, 1.37, level % 2 ? oxide : iron);
        if ((level + i) % 3 === 1) p(-23.85, y + 1.38, z, 0.25, 2.54, 0.98, oxide, 0.036);
      }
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
    for (let j = 0; j < 15; j++) p(-21, 10 + j * 3.4, z, 0.15, 0.33, 4, j % 4 ? ink : amber);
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
      for (let k = 0; k < 6; k++) b(0, 3.118, z + j * 1.41 + k * 0.17 - 0.43, 1.39, 0.04, 0.064, iron);
    }
    for (const s of [-1, 1]) {
      b(s * 1.364, 2.58, z, 0.38, 0.11, 9.17, enamel, 0, -s * 0.82);
      b(s * 1.46, 0.65, z, 0.07, 0.85, 9.16, enamel);
      b(s * 1.48, 0.93, z, 0.05, 0.19, 9.15, oxide);
      b(s * 1.46, 2.33, z, 0.056, 0.23, 9.17, oxide);
      // Stolen strip lights, mismatched bodywork and boarded windows.
      for (let k = -4; k <= 4; k++) {
        const wear = (car * 13 + 51 + k * 7) % 11;
        if (wear > 3) b(s * 1.48, 2.4, z + k, 0.055, 0.046, 0.97, amber);
        if (wear < 6) {
          b(
            s * 1.512,
            0.635,
            z + k,
            0.068,
            0.79,
            0.97,
            [oxide, iron, 0x536966, 0x8f8368, 0x542918, 0x61574d][wear],
            0.04,
          );
          b(s * 1.55, 0.39, z + k, 0.021, 0.07, 0.88, ink, 0.04);
        }
      }
      for (let j = -4; j <= 4; j++) {
        const door = Math.abs(j) === 3;
        const pane = (car * 11 + 56 + j * 5) % 17;
        const dark = pane < 4;
        if (!door && pane < 2) {
          b(s * 1.52, 1.68, z + j, 0.08, 0.94, 0.97, iron);
          b(s * 1.58, 1.68, z + j, 0.058, 0.18, 1.29, 0xb07b4c, 0.78);
          b(s * 1.59, 1.68, z + j, 0.061, 0.15, 1.29, oxide, -0.78);
          continue;
        }
        if (door) b(s * 1.51, 1.29, z + j, 0.06, 2.28, 1, iron);
        b(
          s * (door ? 1.55 : 1.48),
          1.69,
          z + j,
          0.032,
          door ? 0.74 : 0.96,
          door ? 0.74 : 0.91,
          dark
            ? 0x253139
            : pane === 5
              ? [-0.256, 0.087, 0.036]
              : car === 0
                ? [-0.145, 0.4, 0.5]
                : [-0.47, 0.26, 0.112],
        );
        b(s * 1.55, 2.13, z + j, 0.044, 0.052, 0.82, dark ? ink : car === 0 ? blue : [-1.4, 0.9, 0.52]);
        if (door) b(s * 1.59, 1.27, z + j, 0.04, 2.16, 0.046, ink);
        else if ((car + j) % 3 !== 0) {
          const q = z + j + 0.14 * Math.sin(12 * j + car);
          b(s * 1.52, 1.37, q, 0.044, 0.35, 0.36, ink);
          b(s * 1.52, 1.64, q, 0.05, 0.23, 0.205, ink);
        }
      }
      if (car) {
        b(s * 0.99, 1, z + car * 4.67, 0.48, 0.17, 0.15, car === 1 ? blue : red);
        b(s * 0.61, 1.76, z + car * 4.61, 1.12, 0.99, 0.12, 0x304757, -car * 0.19);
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
