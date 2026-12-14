import { transit } from './transit.js';
import * as T from 'three';

// Service viaducts, cable bundles, condensers and machinery share one draw.
// A second batch carries lamps, so the light stays readable down to a pixel.
export function works(root, estate, night, clock) {
  transit(root, clock);
  const metal = [],
    lights = [];
  const pose = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  let seed = 402;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rust = 0x4a362c,
    black = 0x191f22,
    grey = 0x484947,
    zinc = 0x707873;
  const amber = new T.Color(2.6, 0.69, 0.13),
    ice = new T.Color(0.54, 1.28, 1.56),
    red = new T.Color(3, 0.08, 0.01);
  function piece(pos, dims, col, rot) {
    pose.position.set(...pos);
    pose.scale.set(...dims);
    pose.quaternion.identity();
    if (rot) pose.quaternion.copy(rot);
    pose.updateMatrix();
    const lit = col.isColor;
    (lit ? lights : metal).push([
      pose.matrix.clone(),
      lit ? col : new T.Color(col).multiplyScalar(0.42 + rand() * 0.65),
    ]);
  }
  function beam(a, b, w, col, d = w) {
    const axis = new T.Vector3().subVectors(b, a);
    const L = axis.length();
    piece(
      a.clone().lerp(b, 0.5).toArray(),
      [w, L, d],
      col,
      new T.Quaternion().setFromUnitVectors(up, axis.normalize()),
    );
  }
  function span(a, b, dy, thickness, colour) {
    const distance = a.distanceTo(b),
      segments = Math.ceil(distance / 6);
    let prev = a;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments,
        p = a.clone().lerp(b, t);
      p.y -= 4 * t * (1 - t) * dy;
      beam(prev, p, thickness, colour);
      prev = p;
    }
  }
  function crossing(start, end, width, piers) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end);
    const normal = b.clone().sub(a).normalize().cross(up);
    const at = (t, h, side) =>
      a.clone().lerp(b, t).addScaledVector(up, h).addScaledVector(normal, side);
    const count = Math.ceil(b.distanceTo(a) / 5);
    // Align the road bed to the abutments even on oblique crossings.
    piece(
      a.clone().lerp(b, 0.5).toArray(),
      [width, 0.62, b.distanceTo(a)],
      grey,
      new T.Quaternion().setFromAxisAngle(up, Math.atan2(b.x - a.x, b.z - a.z)),
    );
    for (const side of [-1, 1]) {
      const s = side * width * 0.5;
      for (const y of [-1.55, -0.4, 0.8, 1.31])
        beam(at(0, y, s), at(1, y, s), y < 0 ? 0.23 : 0.09, black);
      for (let j = 0; j < count; j++) {
        const t = j / count,
          e = (j + 1) / count;
        beam(at(t, -1.55, s), at(e, -0.4, s), 0.16, rust);
        beam(at(t, -1.55, s), at(t, 1.31, s), 0.14, black);
        if (j % 3 === 0) {
          beam(at(t, 1, s), at(t, 3.95, s), 0.11, black);
          beam(at(t, 3.9, s), at(t, 3.9, s - side * 1.14), 0.16, grey);
          piece(
            at(t, 3.77, s - side * 0.93).toArray(),
            [0.5, 0.21, 0.58],
            j % 2 ? amber : ice,
          );
        }
        if (piers && j % 4 === 1) {
          const p = at(t, -1.5, s * 0.65);
          piece([p.x, p.y / 2 - 1, p.z], [1.16, p.y + 2, 1.16], grey);
          beam(at(t, -2, s * 0.65), at(t, -5, s * 0.65), 1.65, grey);
        }
      }
    }
    for (let j = 0; j < 3; j++)
      beam(
        at(0, -1.25, j * 0.72 - 1),
        at(1, -1.25, j * 0.72 - 1),
        0.56,
        j ? grey : rust,
      );
  }
  crossing([-72, 32, -35], [-79, 32, 94], 4.2, true);
  // Maintenance gantry over the pump house. Braced mast, stays and service cages.
  const A = (y, z, x = -130) => new T.Vector3(x, y, z);
  for (const x of [-131, -129]) {
    for (const z of [-11, -9]) beam(A(47, z, x), A(86, z, x), 0.32, rust);
    for (let j = 0; j < 13; j++) {
      const y = 47 + j * 3;
      beam(A(y, -11, x), A(y + 3, -9, x), 0.18, black);
      beam(A(y, -9, x), A(y + 3, -11, x), 0.18, grey);
    }
    for (const y of [74, 76]) beam(A(y, -20, x), A(y, 22, x), 0.26, rust);
    for (let j = 0; j < 21; j++)
      beam(A(74, -20 + j * 2, x), A(76, -18 + j * 2, x), 0.2, grey);
    for (const z of [-20, 5, 20]) beam(A(86, -10, x), A(76, z, x), 0.13, black);
    for (const z of [15, 16]) beam(A(74, z, x), A(61, z, x), 0.095, black);
  }
  piece([-130, 75, -18], [3.5, 4, 5], black);
  piece([-130, 73, -7], [3, 2.8, 3.5], grey);
  piece([-128.45, 73, -7], [0.18, 1, 3], amber);
  piece([-130, 61, 15.5], [2.5, 1, 1.8], rust);
  for (const [y, z] of [
    [86, -10],
    [76, 22],
    [76, -20],
  ])
    piece([-130, y, z], [0.56, 0.51, 0.51], red);
  // Projecting steel utility racks wrap the visible return walls.
  for (const [x, z, w, d, h] of estate.slice(0, 12)) {
    const sign = z > 5 ? -1 : 1;
    const edge = z + sign * d * 0.5;
    for (let j = 0; j < 5; j++) {
      const px = x - w * 0.4 + j * w * 0.19;
      const ht = h * (0.6 + rand() * 0.4);
      const width = j % 2 ? 0.54 : 1.2;
      piece(
        [px, ht * 0.5, edge + sign * 0.27],
        [width, ht, 0.88],
        j === 2 ? rust : black,
      );
      for (let y = 5; y < ht; y += 8.82) {
        piece([px, y, edge + sign * 0.51], [width + 0.31, 0.32, 1], grey);
        if (rand() > 0.46) {
          const len = 2 + rand() * 3;
          piece(
            [px + 1, y + 1.56, edge + sign * 0.7],
            [len, 2.67, 2.13],
            rand() > 0.65 ? rust : grey,
          );
          piece(
            [px + 1, y + 2, edge + sign * 1.79],
            [len * 0.8, 0.62, 0.06],
            rand() > 0.7 ? ice : black,
          );
          piece(
            [px + 1, y + 2.94, edge + sign * 0.8],
            [len + 0.4, 0.12, 2.65],
            black,
          );
        }
      }
    }
  }
  crossing([-127, 20, -6], [-116, 20, 142], 6, true);
  crossing([-224, 71, 163], [-184, 71, 17], 5, false);
  crossing([-331, 115, 236], [-476, 115, 54], 6, false);
  crossing([-44, 9, 136], [-38, 9, -123], 5.2, true);
  for (let j = 0; j < 7; j++) {
    const h = 76 + j * 0.64;
    span(
      new T.Vector3(-69, h, -22),
      new T.Vector3(-79, h + 2, 85),
      9 + rand() * 9,
      0.08 + rand() * 0.19,
      black,
    );
  }
  for (let j = 0; j < 3; j++)
    span(
      new T.Vector3(-69, 52 + j, -22),
      new T.Vector3(-127, 38 + j, 4),
      7 + j,
      0.19,
      black,
    );
  estate.forEach(([x, z, w, d, h], i) => {
    const r = Math.hypot(x, z);
    if (r > 310 && i > 8) return;
    const face = x + Math.sign(-x) * w * 0.5;
    // Tall access cores and an exposed riser, breaks in the galleries.
    const core = z - d * 0.31;
    piece([face, h * 0.5, core], [3.1, h + 2, d * 0.12], grey);
    for (let j = 0; j < 4; j++)
      piece(
        [face + Math.sign(-x) * 1.7, h * 0.49, core + (j - 1.5) * 0.64],
        [0.28, h, 0.34],
        j === 1 ? rust : black,
      );
    const top = h * (i % 3 !== 1 || i < 6 ? 1.12 : 1);
    const N = r < 195 ? 18 : 6;
    for (let j = 0; j < N; j++) {
      const px = x + w * (rand() - 0.5) * 0.85,
        pz = z + d * (rand() - 0.5) * 0.92;
      const ht = 1 + rand() ** 3 * 15;
      const mount =
        Math.abs(px - x - 0.16 * w) < 0.24 * w &&
        Math.abs(pz - z + 0.12 * d) < 0.3 * d
          ? top
          : h;
      piece(
        [px, mount + ht * 0.5 - 0.3, pz],
        [0.7 + rand() * 3, ht + 0.6, 0.7 + rand() * 4],
        j % 2 ? grey : black,
      );
      if (j % 4 === 0) {
        piece([px, mount + ht + 2, pz], [0.18, 5, 0.18], black);
        piece([px, mount + ht + 4.5, pz], [0.33, 0.26, 0.33], red);
      }
    }
    if (r > 196 && i > 8) return;
    for (let y = 7; y < h - 2; y += 12 + Math.floor(rand() * 4) * 3) {
      piece([face, y, z + d * 0.08], [2.6, 0.43, d * 0.75], black);
      piece([face, y + 1, z + d * 0.08], [2.6, 0.12, d * 0.75], zinc);
      for (let j = 0; j < 6; j++) {
        const pz = z + (rand() - 0.5) * d * 0.84;
        const ox = face + Math.sign(-x) * 1.06;
        piece(
          [ox, y + 0.73, pz],
          [0.79, 0.94, 1.31],
          rand() > 0.5 ? grey : zinc,
        );
        if (rand() > 0.6)
          piece(
            [ox + Math.sign(-x) * 0.5, y + 0.23, pz],
            [0.12, 0.09, 1.09],
            rand() > 0.3 ? amber : ice,
          );
      }
    }
  });
  function batch(records, material) {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      material,
      records.length,
    );
    records.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    root.add(mesh);
  }
  batch(
    metal,
    new T.MeshStandardMaterial({ metalness: 0.28, roughness: 0.39 }),
  );
  batch(lights, new T.MeshBasicMaterial());
  // Scatter a little light through spray around each working lamp.
  const glow = new T.BufferGeometry(),
    positions = [],
    rgb = [];
  for (const [m, c] of lights) {
    positions.push(...m.elements.slice(12, 15));
    rgb.push(c.r, c.g, c.b);
  }
  glow.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  glow.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const halos = new T.Points(
    glow,
    new T.ShaderMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { night },
      vertexShader: `varying vec3 lamp;void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      lamp=color*exp(mv.z*.004);
      gl_PointSize=clamp(3900./max(1.,-mv.z),1.,92.);
      gl_Position=projectionMatrix*mv;
    }`,
      fragmentShader: `varying vec3 lamp;uniform float night;
    void main(){float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(lamp,night*.38*exp(-14.*r));}`,
    }),
  );
  root.add(halos);
  // Slanting rain stays outside the building, follows the air over the canal.
  const g = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 3800; i++) {
    const x = -1 - rand() ** 2 * 49,
      y = rand() * 31,
      z = (rand() - 0.5) * 63;
    pts.push(x, y, z, x, y, z);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  const rain = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: { clock, night },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock; varying float a;void main(){
 vec3 p=position;
 float speed=8.+fract(float(gl_VertexID/2)*.328)*6.;
 p.y=mod(p.y-clock*speed,31.)+45.;
 if(gl_VertexID%2==1)p+=vec3(.021,-.2,.034);
 p.x+=sin(clock+position.z)*.5;
 a=smoothstep(0.,.5,min(p.y-45.,76.-p.y))*.46*smoothstep(0.,2.,-p.x)*exp(p.x*.055);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float night;varying float a;void main(){
 gl_FragColor=vec4(.18,.27,.34,a*smoothstep(.1,.65,night));}`,
    }),
  );
  rain.frustumCulled = false;
  root.add(rain);
}
