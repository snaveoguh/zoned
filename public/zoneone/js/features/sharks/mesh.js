import * as T from 'three';

// Local origin is the tip of the snout. Each station is distance aft,
// half-beam, vertical radius and centreline height, in metres.
const sections = [
  [0, .015, .009, .016], [.05, .16, .053, .012], [.15, .26, .09, .018],
  [.28, .315, .15, .016], [.45, .36, .21, .01], [.74, .405, .32, .01],
  [1.1, .436, .396, 0], [1.35, .433, .405, 0], [1.66, .389, .378, .005],
  [2, .32, .326, .018], [2.5, .214, .242, .02], [2.95, .136, .153, .04],
  [3.25, .082, .093, .052], [3.48, .066, .097, .077], [3.64, .008, .01, .1],
];
export function reefShark(ctx) {
  const root = new T.Group();
  root.name = 'Flood reef shark';
  const xyz = [], rgb = [], faces = [];
  const dark = new T.Color(0x314957), flank = new T.Color(0x87989a);
  const belly = new T.Color(0xe3e4d6), black = new T.Color(0x10181c);
  const tint = new T.Color();
  function vertex(x, y, z, color) {
    xyz.push(x, y, z);
    rgb.push(color.r, color.g, color.b);
    return xyz.length / 3 - 1;
  }
  const sides = 32;
  sections.forEach(([d, w, h, y], i) => {
    for (let j = 0; j < sides; j++) {
      const a = j * 2 * Math.PI / sides;
      const c = Math.cos(a);
      tint.copy(flank).lerp(dark, Math.max(0, c)).lerp(belly, T.MathUtils.smoothstep(-c, .12, .32));
      tint.multiplyScalar(.95 + .05 * Math.sin(43 * i + 29 * j));
      const v = vertex(w * Math.sin(a), y + c * h, -d, tint);
      const next = v + 1 - (j === sides - 1 ? sides : 0);
      if (i) faces.push(v - sides, next - sides, v, v, next - sides, next);
    }
  });
  // Each fin has a swept leading edge and a raised spine on both sides.
  function fin(points, center, thickness, color = dark) {
    const start = xyz.length / 3;
    for (const p of points) vertex(...p, color);
    for (const sign of [-1, 1]) {
      const hub = vertex(...center.map((v, i) => v + sign * thickness[i]), color);
      for (let i = 0; i < points.length; i++) {
        const a = start + i, b = start + (i + 1) % points.length;
        if (sign === 1) faces.push(a, b, hub);
        else faces.push(b, a, hub);
      }
    }
  }
  fin([[0,.31,-1.17],[0,.62,-1.37],[0,.93,-1.67],[0,.97,-1.75],
    [0,.64,-1.69],[0,.45,-1.79],[0,.29,-1.98]], [0,.51,-1.54], [.069,0,0]);
  fin([[0,.14,-2.76],[0,.35,-3.01],[0,.11,-3.1]], [0,.2,-2.96], [.029,0,0]);
  fin([[0,.12,-3.34],[0,.68,-3.95],[0,.89,-4.24],[0,.66,-4.13],
    [0,.61,-4.17],[0,.13,-3.8],[0,-.01,-3.72],[0,-.48,-4.04],
    [0,-.38,-3.82],[0,-.05,-3.4]], [0,.1,-3.56], [.062,0,0]);
  for (const side of [-1, 1]) {
    fin([[.26*side,-.14,-.85],[.75*side,-.24,-1.11],[1.24*side,-.42,-1.72],
      [.66*side,-.24,-1.48],[.29*side,-.17,-1.61]], [.55*side,-.21,-1.25], [0,.041,0]);
    fin([[.12*side,-.15,-2.24],[.46*side,-.23,-2.69],[.1*side,-.16,-2.64]],
      [.24*side,-.169,-2.48], [0,.027,0]);
    for (let i = 0; i < 5; i++) {
      const d = .69 + i * .062, w = (.405 + .005 * i) * side;
      fin([[w*.94,.125,-d],[w,.014,-d+.029],[w*.923,-.137,-d],[w,.014,-d+.004]],
        [w,.015,-d+.01], [.003,0,0], black);
    }
    fin([[.145*side,-.084,-.18],[.317*side,-.1,-.38],[.358*side,-.059,-.53],
      [.314*side,-.13,-.4]], [.29*side,-.112,-.35], [0,.009,0], black);
  }
  const geo = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(faces);
  const skin = ctx.patchMaterial(new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .29,
  }));
  const body = new T.Mesh(geo, skin);
  body.receiveShadow = body.castShadow = true;
  root.add(body);
  const eye = new T.SphereGeometry(.043, 12, 8);
  const gloss = ctx.patchMaterial(new T.MeshStandardMaterial({ color: black, roughness: .09 }));
  for (const side of [-1, 1]) {
    const mesh = new T.Mesh(eye, gloss);
    mesh.position.set(side * .322, .064, -.345);
    root.add(mesh);
  }
  const wakeGeo = new T.RingGeometry(.94, 1, 41);
  wakeGeo.rotateX(-Math.PI / 2);
  const foam = new T.MeshBasicMaterial({color: 0xd2fafa, transparent: true, opacity: .37, depthWrite: false});
  const wake = new T.InstancedMesh(wakeGeo, foam, 12);
  const stamp = new T.Object3D();
  wake.frustumCulled = false;
  root.add(wake);
  root.traverse(o => o.layers.set(ctx.layers.DYNAMIC));
  ctx.scene.add(root);
  let phase = 0;
  function swim(dt, rushing, lift) {
    phase += dt * (rushing ? 11 : 5);
    for (let i = 0; i < pos.count; i++) {
      const d = -xyz[i*3+2];
      const wave = Math.sin(phase - 1.92 * d);
      pos.setX(i, xyz[i*3] + .044 * d * d * wave);
      pos.setY(i, xyz[i*3+1] + Math.abs(xyz[i*3]) ** 3 * .073 * Math.sin(phase));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    for (let i = 0; i < wake.count; i++) {
      const age = (i * .371 + phase * .12) % 1;
      stamp.position.set((i%2 ? 1 : -1) * (.14 + .85 * age), 1.47 - root.position.y, -.57 - 4.7 * age);
      stamp.scale.set(.055 + .22 * age, 1, .18 + .64 * age);
      stamp.rotation.y = i%2 ? -.2 : .2;
      stamp.updateMatrix();
      wake.setMatrixAt(i, stamp.matrix);
    }
    wake.instanceMatrix.needsUpdate = true;
    foam.opacity = T.MathUtils.clamp(.4 + lift, 0, .68);
  }
  return { root, swim, dispose() {
    root.removeFromParent();
    for (const res of [geo, skin, eye, gloss, wakeGeo, foam, wake]) res.dispose();
  } };
}
