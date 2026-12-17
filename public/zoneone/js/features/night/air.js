import * as T from 'three';

// Wiring looms, warm wet air and neon falling through the gaps.
export function air(ctx, root) {
  const clock = { value: 0 },
    items = [];
  let seed = 712;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function add(mesh, name) {
    mesh.name = 'Night market · ' + name;
    mesh.layers.set(ctx.layers.EXTERIOR);
    items.push(mesh);
    root.add(mesh);
    return mesh;
  }
  const pos = [],
    rgb = [],
    idx = [];
  // Sweep a six-sided jacket with raised coupling collars and an enamel
  // highlight. Local tangents keep the cross-section circular on the bends.
  function loom(start, end, sag, radius, tint, bow) {
    const p = new T.Vector3(),
      tangent = new T.Vector3(),
      u = new T.Vector3(),
      v = new T.Vector3();
    const samples = [0, 0.016, 0.018, 0.035, 0.037];
    for (let i = 1; i < 22; i++) samples.push(i / 22);
    samples.push(0.963, 0.965, 0.982, 0.984, 1);
    for (const [i, t] of samples.entries()) {
      p.lerpVectors(start, end, t);
      p.y -= 4 * sag * t * (1 - t);
      p.x += bow * Math.sin(t * Math.PI);
      tangent.subVectors(end, start);
      tangent.y -= 4 * sag * (1 - 2 * t);
      tangent.x += bow * Math.PI * Math.cos(t * Math.PI);
      tangent.normalize();
      u.set(tangent.z, 0, -tangent.x).normalize();
      v.crossVectors(tangent, u);
      const collar = (t >= 0.018 && t <= 0.035) || (t >= 0.965 && t <= 0.982);
      const r = radius * (collar ? 2.5 : 1);
      for (let j = 0; j < 6; j++) {
        const a = Math.cos((j * Math.PI) / 3),
          b = Math.sin((j * Math.PI) / 3);
        const k = pos.length / 3,
          next = k + (j === 5 ? -5 : 1);
        pos.push(
          p.x + r * (a * u.x + b * v.x),
          p.y + r * b * v.y,
          p.z + r * (a * u.z + b * v.z),
        );
        const glint = collar ? 0.28 : j === 2 ? 0.049 : 0.004;
        rgb.push(
          0.004 + glint * (tint ? 0.98 : 0.25),
          0.004 + glint * (tint ? 0.16 : 0.73),
          0.009 + glint * (tint ? 0.31 : 1),
        );
        if (i) idx.push(k - 6, next - 6, next, next, k, k - 6);
      }
    }
  }
  for (const x of [5, 14, 20, 30, 41, 49, 66, 74, 82, 95, 104]) {
    const y = 6.2 + rand() * 3,
      end = x + rand() * 6 - 3,
      h = 6.7 + rand() * 4;
    for (let j = 0; j < 5; j++) {
      const d = j * 0.098;
      loom(
        new T.Vector3(x + d, y + d, -6.2),
        new T.Vector3(end + d, h - d, 6.2),
        j < 3 ? 1.45 + j * 0.15 : 1.05 + rand() * 1.2,
        j === 0 ? 0.059 : 0.019 + rand() * 0.014,
        j % 2,
        rand() * 0.29,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 4; j++) {
        const z = s * (5.25 + j * 0.135);
        loom(
          new T.Vector3(i * 12, 5.7 + j * 0.1, z),
          new T.Vector3(i * 12 + 12, 5.7 + j * 0.1, z),
          0.68 + 0.45 * rand(),
          j === 0 ? 0.048 : 0.021,
          s > 0,
          0,
        );
      }
    }
  }
  const cable = new T.BufferGeometry();
  cable.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  cable.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  cable.setIndex(idx);
  add(
    new T.Mesh(
      cable,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
    'service lines',
  );

  // Periodic noise baked once. Two moving lookups in the fragment shader
  // carry the same pockets of steam upward so there is no temporal sparkle.
  const field = new Float32Array(256 * 256);
  for (let k = 4; k <= 128; k *= 2) {
    const knots = Float32Array.from({ length: k * k }, rand);
    const at = (x, y) => knots[(x % k) + k * (y % k)];
    const ease = (x) => x * x * (3 - 2 * x);
    for (let j = 0; j < 256; j++) {
      const y = (j * k) / 256,
        b = Math.floor(y),
        ty = ease(y - b);
      for (let i = 0; i < 256; i++) {
        const x = (i * k) / 256,
          a = Math.floor(x),
          tx = ease(x - a);
        const lo = at(a, b) * (1 - tx) + at(a + 1, b) * tx;
        const hi = at(a, b + 1) * (1 - tx) + at(a + 1, b + 1) * tx;
        field[j * 256 + i] += ((lo * (1 - ty) + hi * ty) * 1.4) / k ** 0.85;
      }
    }
  }
  const clouds = new T.DataTexture(
    Uint8Array.from(field, (n) => Math.min(255, n * 255)),
    256,
    256,
    T.RedFormat,
  );
  clouds.wrapS = clouds.wrapT = T.RepeatWrapping;
  clouds.magFilter = T.LinearFilter;
  clouds.minFilter = T.LinearMipmapLinearFilter;
  clouds.generateMipmaps = true;
  clouds.needsUpdate = true;
  const vents = [
    [6.4, 0.045, -3.61],
    [13, 0.045, 3.6],
    [18, 0.045, -3.5],
    [24, 0.045, 3.59],
    [31, 0.045, -3.65],
    [41, 0.045, 3.56],
    [50, 0.045, -3.62],
    [65, 0.045, 3.62],
    [73, 0.045, -3.61],
    [88, 0.045, 3.6],
    [99, 0.045, -3.55],
  ];
  const grates = add(
    new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshBasicMaterial(),
      vents.length * 16,
    ),
    'steam grates',
  );
  grates.count = 0;
  for (const [x, y, z] of vents) {
    for (let i = 0; i < 16; i++) {
      grates.setMatrixAt(
        grates.count,
        new T.Matrix4()
          .makeScale(i ? 0.031 : 0.8, i ? 0.024 : 0.008, 0.48)
          .setPosition(x + (i ? (i - 8) * 0.052 : 0), y, z),
      );
      grates.setColorAt(
        grates.count++,
        new T.Color(i ? 0x121823 : z > 0 ? 0xc84d72 : 0x4c8f9f),
      );
    }
  }
  for (const x of [9, 21, 26, 39, 47, 64, 71, 92, 104])
    vents.push([x, 5.4 + rand() * 4, rand() > 0.5 ? 4.9 : -4.9]);
  const jets = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry(1, 1, 1, 12),
  );
  jets.instanceCount = vents.length;
  jets.setAttribute(
    'source',
    new T.InstancedBufferAttribute(new Float32Array(vents.flat()), 3),
  );
  const steam = add(
    new T.Mesh(
      jets,
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { clock, clouds: { value: clouds } },
        vertexShader: `
    attribute vec3 source;
    uniform float clock;
    varying vec2 st;
    varying vec3 glow;
    varying float phase;
    void main(){
      phase=source.x;
      float t=uv.y;
      st=uv;
      float h=source.y>1.?5.8:3.3;
      vec3 p=source+vec3(.9*t*t,h*t,-sign(source.z)*t*(.58+.21*sin(phase+clock)));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.x+=position.x*(.9+t*h)+t*.19*sin(phase+t*5.-clock*1.3);
      glow=mix(vec3(.16,.40,.35),vec3(.45,.23,.17),step(0.,source.z));
      if(mod(phase,7.)<1.5)glow=vec3(.52,.40,.23);
      glow*=smoothstep(.8,2.9,-mv.z);
      gl_Position=projectionMatrix*mv;
    }`,
        fragmentShader: `
      varying vec2 st;
      varying vec3 glow;
      varying float phase;
      uniform float clock;
      uniform sampler2D clouds;
      void main(){
        vec2 q=st*vec2(.94,1.45)+vec2(phase,-clock*.25);
        float warp=texture2D(clouds,q*.42+vec2(.1*clock,0.)).r-.5;
        float f=texture2D(clouds,q+warp*.52).r;
        float width=1.-smoothstep(.025,.44,abs(st.x-.5+warp*.28));
        float a=width*(1.-smoothstep(.04,1.,st.y))*smoothstep(.28,.68,f);
        gl_FragColor=vec4(glow,a*.79);
      }`,
      }),
    ),
    'thermal plumes',
  );
  steam.frustumCulled = false;

  // Both endpoints share a wrapped phase. A drop cannot stretch across
  // the street on the frame in which it wraps to the top.
  const rainGeo = new T.BufferGeometry(),
    drops = [];
  for (let i = 0; i < 5700; i++) {
    const x = rand() * 108,
      y = rand() * 13,
      z = rand() * 10 - 5;
    drops.push(x, y, z, x, y, z);
  }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(drops, 3));
  const rain = add(
    new T.LineSegments(
      rainGeo,
      new T.ShaderMaterial({
        uniforms: { clock },
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
    uniform float clock;
    varying vec3 glow;
    void main(){
      float seed=fract(position.x*19.41);
      float top=float(gl_VertexID%2);
      float base=mod(position.y-clock*(7.+seed*4.),13.);
      float h=base+top*(.055+.096*seed);
      float envelope=smoothstep(0.,.72,base)*(1.-smoothstep(12.,13.,base));
      vec4 mv=modelViewMatrix*vec4(position.x+.16*h,h,position.z+.046*h,1.);
      vec3 light=mix(vec3(.42,.86,.73),vec3(.88,.58,.46),smoothstep(-2.,2.,position.z));
      glow=light*mix(.10,.005,top)*envelope*smoothstep(.5,1.5,-mv.z)*(1.-smoothstep(6.,28.,-mv.z));
      gl_Position=projectionMatrix*mv;
    }`,
        fragmentShader: `varying vec3 glow;void main(){gl_FragColor=vec4(glow,1.);}`,
      }),
    ),
    'drizzle',
  );
  rain.frustumCulled = false;
  return {
    update(time) {
      clock.value = time;
    },
    dispose() {
      for (const mesh of items) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose?.();
      }
      clouds.dispose();
    },
  };
}
