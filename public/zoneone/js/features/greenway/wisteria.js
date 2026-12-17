import * as T from 'three';

// The old flood tree. Branch points and blossom sprays use garden coordinates.
// All the bark is one indexed mesh. Each trailing curtain shares one map.
export const tree = { x: 6, z: 6, h: 16, ancient: true };
const V = (x, y, z) => new T.Vector3(x, y, z);
export function wisteria(group, bark, time, sun, random, sheet, textures) {
  const pos = [],
    uv = [],
    faces = [],
    tips = [];
  function bough(way, base, tip) {
    const curve = new T.CatmullRomCurve3(way);
    const steps = way.length * 3,
      n = base > 0.4 ? 13 : 6;
    const rings = curve.computeFrenetFrames(steps, false);
    const first = pos.length / 3;
    const len = curve.getLength();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        center = curve.getPointAt(t);
      for (let j = 0; j <= n; j++) {
        const a = (2 * Math.PI * j) / n;
        const r =
          (tip + (base - tip) * (1 - t) ** 1.3) *
          (1 + 0.14 * Math.sin(5 * a + t * 5) + 0.07 * Math.sin(3 * a - 7 * t));
        const point = center
          .clone()
          .addScaledVector(rings.normals[i], Math.cos(a) * r)
          .addScaledVector(rings.binormals[i], Math.sin(a) * r);
        pos.push(...point.toArray());
        uv.push((j / n) * Math.max(1, base * 5), t * len * 0.86);
        const k = first + i * (n + 1) + j;
        if (i && j) faces.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    }
  }
  const path = [
    V(6, -0.5, 6),
    V(5.87, 1.2, 6.1),
    V(6.38, 3.4, 6),
    V(5.23, 5.8, 5.6),
    V(3.56, 7.1, 6),
    V(4, 9.8, 6.4),
    V(2.1, 12.4, 6.9),
    V(1.5, 14.5, 7),
  ];
  bough(path, 1.45, 0.14);
  for (let i = 0; i < 9; i++) {
    const a = (2 * Math.PI * i) / 9;
    const root = (r, h) => V(6 + Math.cos(a) * r, h, 6 + Math.sin(a) * r);
    bough(
      [
        path[2],
        root(0.88, 1.25),
        root(1.34, 0.48),
        root(2.4, 0.11),
        root(3, -0.2),
      ],
      0.32,
      0.08,
    );
  }
  for (let i = 0; i < 19; i++) {
    const a = i * 2.399,
      k = 3 + Math.floor(i / 5),
      radius = (13 - k) * (0.8 + random() * 0.27);
    const end = V(
      1 + radius * Math.cos(a),
      path[k].y + 1.5 + random() * 2,
      6 + radius * Math.sin(a),
    );
    const fork = path[k].clone().lerp(end, 0.47);
    fork.y += random() * 2 - 0.7;
    fork.x += random() - 0.7;
    bough(
      [
        path[k],
        fork,
        end
          .clone()
          .lerp(fork, 0.34)
          .add(V(-0.85, -0.67, 0.18)),
        end,
      ],
      0.5 - i * 0.014,
      0.052,
    );
    for (let j = 0; j < 7; j++) {
      const t = 0.26 + 0.73 * random();
      const twig = fork.clone().lerp(end, t);
      const bud = twig
        .clone()
        .add(V(random() * 5 - 3, 0.45 + random() * 2.1, 5 * random() - 2.5));
      const elbow = twig.clone().lerp(bud, 0.6);
      elbow.y -= random() * 0.7;
      bough([fork, twig, elbow, bud], 0.102, 0.018);
      tips.push(bud);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(faces);
  geom.computeVertexNormals();
  group.add(
    new T.Mesh(
      geom,
      new T.MeshStandardMaterial({
        map: bark,
        color: 0xad8497,
        roughness: 0.91,
        side: T.DoubleSide,
      }),
    ),
  );

  const [c, map] = sheet(512, 1024);
  // The upper cloud is cut into lobes. Racemes hang in uneven, tapering chains.
  for (let i = 0; i < 62; i++) {
    const a = i * 2.4,
      r = 205 * Math.sqrt(random());
    const x = 256 + r * Math.sin(a),
      y = 169 + r * 0.54 * Math.cos(a);
    const drop = 130 + random() ** 2 * 580;
    c.lineWidth = 1.7;
    c.strokeStyle = '#705788';
    c.beginPath();
    c.moveTo(256, 190);
    c.lineTo(x, y);
    c.lineTo(x, y + drop);
    c.stroke();
    for (let j = 0; j < 135; j++) {
      const f = j / 135;
      const w = 46 * Math.max(0, 1 - f * 5) + 12 * (1 - f);
      const u = x + w * (random() - 0.5) * 2 + 6 * Math.sin(6 * f + a);
      const v = y + drop * f + random() * 25 - 13;
      const l = 32 + random() * 24 + f * 34 + 10 * Math.sin(a);
      c.fillStyle =
        'hsl(' + (268 + 23 * Math.cos(a) - f * 17) + ',74%,' + l + '%)';
      c.beginPath();
      c.ellipse(
        u,
        v,
        3 + random() * 6,
        3 + random() * 4,
        0.6 * Math.sin(a) + f,
        0,
        7,
      );
      c.fill();
    }
  }
  map.colorSpace = T.SRGBColorSpace;
  textures.add(map);
  const sprays = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 2, 7),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { time, sun, blossoms: { value: map } },
      vertexShader: `uniform float time; varying vec2 tex; varying vec3 dye;
    void main(){
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 root=instanceMatrix[3].xyz;
      float drift=sin(time*1.1+root.x*.48+root.z*.62);
      p.x+=drift*(.13+.47*pow(1.-uv.y,2.));
      p.z+=.17*cos(drift+time*.73);
      dye=instanceColor*(1.+.14*drift);
      tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `uniform sampler2D blossoms; uniform float sun; varying vec2 tex; varying vec3 dye;
    void main(){
      vec4 petals=texture2D(blossoms,tex);
      if(petals.a<.38)discard;
      vec3 hue=petals.rgb*dye*(.51+.55*sun+1.25*(1.-tex.y));
      gl_FragColor=vec4(hue,1.);
    }`,
    }),
    tips.length * 2,
  );
  const pose = new T.Object3D();
  tips.forEach((bud, i) => {
    const w = 2.55 + random() * 2.55;
    const h = Math.min(bud.y - 3.45, 3.4 + random() * 4.8);
    for (let j = 0; j < 2; j++) {
      pose.rotation.set(
        j === 0 ? -0.22 : -1.24,
        random() * 2.7 - 1.35,
        0.16 * random() - 0.08,
        'YXZ',
      );
      pose.position.copy(bud);
      pose.position.y -= j === 0 ? h * 0.33 : 0;
      pose.scale.set(w, j === 0 ? h : w * 1.56, 1);
      pose.updateMatrix();
      sprays.setMatrixAt(i * 2 + j, pose.matrix);
      const light = 0.56 + random() * 0.44;
      sprays.setColorAt(
        i * 2 + j,
        new T.Color((0.52 + random() * 0.9) * light, light, light),
      );
    }
  });
  sprays.name = 'Rain Gardens · violet cascade';
  group.add(sprays);
  const stars = [];
  for (let i = 0; i < 1300; i++)
    stars.push(random() * 19 - 8, 0.45 + random() ** 2 * 11, random() * 20 - 5);
  const swarm = new T.BufferGeometry();
  swarm.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  group.add(
    new T.Points(
      swarm,
      new T.ShaderMaterial({
        uniforms: { time },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float time; varying float flash;
      void main(){
        vec3 p=position;float a=p.x*9.+p.y*7.+time*.73;
        p+=vec3(.76*cos(a),.35*sin(a*1.8),.95*sin(a));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        flash=.035+pow(.5+.5*sin(a*2.3+p.z),4.);
        gl_PointSize=clamp(108./max(-mv.z,1.),2.,21.);
        gl_Position=projectionMatrix*mv;
      }`,
        fragmentShader: `varying float flash;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float f=dot(d,d);
        gl_FragColor=vec4(vec3(2.9,1.73,.61)*flash*(exp(-f*86.)+.16*exp(-f*13.)),1.);
      }`,
      }),
    ),
  );
}
