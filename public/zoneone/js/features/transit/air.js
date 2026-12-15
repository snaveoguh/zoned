import * as T from 'three';

// Local +Z points forward. Bake the fairings, lights and passenger silhouettes
// into one vertex stream once, then instance the entire vehicle along the loop.
function skiff() {
  const xyz = [],
    rgb = [],
    kinds = [];
  const trap = 0x101a1e,
    zinc = 0x6b777a,
    paint = 0xffffff;
  function add(g, col, kind = 0) {
    const p = g.attributes.position,
      c = Array.isArray(col) ? new T.Color(...col) : new T.Color(col);
    for (let i = 0; i < (g.index?.count ?? p.count); i++) {
      const j = g.index ? g.index.getX(i) : i;
      xyz.push(p.getX(j), p.getY(j), p.getZ(j));
      rgb.push(c.r, c.g, c.b);
      kinds.push(kind);
    }
    g.dispose();
  }
  function box(x, y, z, w, h, d, col, kind = 0, tilt = 0) {
    add(new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), col, kind);
  }
  // Chamfered pressure cabin, canted split windscreen and tapered service bay.
  function loft(stations, col, kind) {
    let last;
    const v = [];
    for (const [z, w, y, h] of stations) {
      const ring = [
        [-0.77, -1],
        [0.77, -1],
        [1, -0.54],
        [1, 0.66],
        [0.72, 1],
        [-0.72, 1],
        [-1, 0.66],
        [-1, -0.54],
      ].map(([a, b]) => [a * w, y + b * h, z]);
      if (last)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          v.push(
            ...last[i],
            ...last[j],
            ...ring[j],
            ...last[i],
            ...ring[j],
            ...ring[i],
          );
        }
      last = ring;
    }
    add(
      new T.BufferGeometry().setAttribute(
        'position',
        new T.Float32BufferAttribute(v, 3),
      ),
      col,
      kind,
    );
  }
  loft(
    [
      [-3.7, 0, 0, 0],
      [-3.45, 0.74, 0, 0.54],
      [-2.25, 1, 0, 0.89],
      [1.78, 1, 0, 0.89],
      [3.39, 0.74, -0.32, 0.43],
      [3.66, 0, -0.34, 0],
    ],
    paint,
    1,
  );
  loft(
    [
      [1.54, 0.85, 0.46, 0.39],
      [1.86, 0.986, 0.4, 0.48],
      [3.38, 0.75, 0, 0.17],
      [3.41, 0, 0, 0],
    ],
    0x324753,
    4,
  );
  box(0, 0.46, 2.59, 0.07, 0.065, 1.78, zinc, 0, 0.455);
  box(0, -0.89, -0.26, 1.44, 0.27, 4.4, trap);
  box(0, 0.915, -0.73, 1.32, 0.13, 2.42, zinc);
  for (let i = 0; i < 9; i++)
    box(0, 1, -1.72 + 0.15 * i, 1.1, 0.04, 0.072, trap);
  box(0, 1.05, 0.26, 0.24, 0.13, 0.22, [5, 0.04, 0.008], 3);
  for (const s of [-1, 1]) {
    box(s * 1.01, -0.29, -0.22, 0.048, 0.11, 4.29, 0xe08732);
    box(s * 0.745, -0.98, 0.06, 0.114, 0.14, 4.7, zinc);
    box(s * 0.74, 0.58, -3.16, 0.1, 1.12, 0.65, paint, 1, -0.44);
    box(s * 0.74, 1.12, -3.41, 0.135, 0.065, 0.54, [3, 0.03, 0.007], 2);
    box(s * 0.63, -0.34, 3.422, 0.31, 0.13, 0.092, [5.4, 6, 6.8], 2);
    box(s * 0.56, -0.06, -3.48, 0.24, 0.17, 0.13, [4, 0.034, 0.003], 2);
    for (let k = 0; k < 5; k++) {
      const z = -1.76 + 0.739 * k;
      box(s * 1.008, 0.218, z, 0.03, 0.58, 0.69, trap);
      box(
        s * 1.027,
        0.23,
        z,
        0.014,
        0.494,
        0.604,
        k === 4 ? [0.21, 0.47, 0.52] : [0.82, 0.421, 0.136],
        2,
      );
      box(s * 1.043, 0.057, z - 0.09, 0.02, 0.17, 0.3, trap);
      if (k !== 2) box(s * 1.043, 0.202, z - 0.087, 0.02, 0.17, 0.155, trap);
    }
    for (const end of [-1, 1]) {
      const x = s * 1.97,
        z = end * 2.14;
      box(s * 1.29, -0.39, z, 0.93, 0.225, 0.58, zinc);
      // Annular ducts with guide vanes, central drive and lit belly rings.
      const rim = (r, t, y, c, k) =>
        add(
          new T.TorusGeometry(r, t, 5, 16)
            .rotateX(Math.PI / 2)
            .translate(x, y, z),
          c,
          k,
        );
      rim(0.88, 0.144, -0.33, paint, 1);
      rim(0.783, 0.045, -0.472, [0.18, 0.49, 0.61], 2);
      add(
        new T.CylinderGeometry(0.29, 0.197, 0.58, 10).translate(x, -0.35, z),
        trap,
      );
      for (let i = 0; i < 3; i++)
        add(
          new T.BoxGeometry(0.088, 0.064, 1.56)
            .rotateY((i * Math.PI) / 3)
            .translate(x, -0.28, z),
          zinc,
        );
      box(
        x + s * 0.98,
        -0.304,
        z,
        0.138,
        0.13,
        0.28,
        s > 0 ? [3, 0.023, 0.005] : [0.007, 2.52, 0.61],
        2,
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('tint', new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute('kind', new T.Float32BufferAttribute(kinds, 1));
  g.computeVertexNormals();
  return g;
}

const radius = 26,
  straight = 142,
  turn = radius * Math.PI,
  half = turn + straight;
export function air(ctx, group) {
  const material = new T.ShaderMaterial({
    uniforms: {
      sun: { value: ctx.sunInfo.dir },
      day: { value: 1 },
      clock: { value: 0 },
    },
    vertexShader: `
      attribute vec3 tint;attribute float kind;
      uniform vec3 sun;uniform float day,clock;
      varying vec3 lightOut;
      void main(){
        vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.);
        vec3 n=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
        vec3 eye=normalize(cameraPosition-wp.xyz);
        vec3 body=kind==1.?instanceColor:tint;
        vec3 key=mix(vec3(.14,.24,.32),vec3(1.2,.795,.48),day);
        lightOut=body*(vec3(.11,.17,.22)*(.7+.48*n.y)+key*max(dot(n,sun),0.));
        float edge=1.-clamp(dot(eye,n),0.,1.);
        lightOut+=edge*edge*vec3(.045,.071,.092)*(kind==4.?2.:.42);
        if(kind==2.)lightOut=tint;
        if(kind==3.)lightOut=tint*(.29+.71*smoothstep(.25,1.,cos(clock*4.+float(gl_InstanceID))));
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `varying vec3 lightOut;void main(){gl_FragColor=vec4(lightOut,1.);}`,
  });
  const paint = [0xec7835, 0x43777d, 0xdccdb0, 0x96382c, 0x859288, 0xbf9146];
  const fleet = new T.InstancedMesh(skiff(), material, paint.length);
  fleet.name = 'West cut · ring shuttles';
  fleet.instanceMatrix.setUsage(T.DynamicDrawUsage);
  fleet.boundingSphere = new T.Sphere(new T.Vector3(-22, 71, 3), 107);
  paint.forEach((color, i) => fleet.setColorAt(i, new T.Color(color)));
  group.add(fleet);
  const pose = new T.Object3D();
  function update(time) {
    material.uniforms.clock.value = time;
    material.uniforms.day.value = ctx.scene.backgroundIntensity;
    for (let i = 0; i < fleet.count; i++) {
      // Analytic stadium loop. Zero vertical velocity at each straight.
      const d = (time * 11 + 65 + (i * 2 * half) / fleet.count) % (2 * half);
      const s = d < half ? 1 : -1,
        u = d % half;
      const a = Math.max(0, u - straight) / radius;
      pose.position.set(
        -22 - s * radius * Math.cos(a),
        98 - s * 5 * Math.cos(a),
        3 + s * (Math.min(u, straight) - 71 + radius * Math.sin(a)),
      );
      pose.rotation.set(
        -Math.atan(((s * 5) / radius) * Math.sin(a)),
        a + (s < 0 ? Math.PI : 0),
        -0.32 * Math.sin(a),
        'YXZ',
      );
      pose.updateMatrix();
      fleet.setMatrixAt(i, pose.matrix);
    }
    fleet.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return update;
}
