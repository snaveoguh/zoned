// Outside: our tower, the drowned estate 60 m below, neighbouring blocks, the
// city in its rings toward the low sun with Zone 1 at the centre, and the
// drones laying the Haze. All on layer 2: never in the GI bake, always drawn.
import * as THREE from 'three';
import { patchMaterial } from './materials.js';
import { FLOOR_Y, FLAT } from './build.js';

const L = 2;
let s = 99;
const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
export const CITY_CENTRE = new THREE.Vector3(-3100, 0, 1150);   // WSW, under the sun
export const WATER_Y = 1.4;

function onLayer(o) { o.traverse((c) => c.layers.set(L)); return o; }

function waterNormals() {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), id = g.createImageData(N, N);
  const h = (x, y) => {
    let v = 0;
    for (let k = 0; k < 6; k++) { const f = 2 + k * 3, a = k * 1.7; v += Math.sin((x * Math.cos(a) + y * Math.sin(a)) * f * 2 * Math.PI / N + k) / f; }
    return v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
    const n = new THREE.Vector3(-dx * 6, -dy * 6, 1).normalize();
    const i = (y * N + x) * 4;
    id.data[i] = (n.x * 0.5 + 0.5) * 255; id.data[i + 1] = (n.y * 0.5 + 0.5) * 255; id.data[i + 2] = (n.z * 0.5 + 0.5) * 255; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return t;
}

function windowField(towers, mats) {
  // one instanced mesh of dark recessed panes for every tower face
  const list = [];
  for (const t of towers) {
    const floors = Math.floor(t.h / 2.9);
    for (const side of [0, 1, 2, 3]) {
      const along = side < 2 ? t.w : t.d;
      const n = Math.max(1, Math.floor(along / 3.1));
      for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) {
        if (t.skipTop && f >= floors - 1) continue;
        const a = -along / 2 + (i + 0.5) * (along / n);
        const y = t.y0 + f * 2.9 + 1.4;
        let x, z, ry;
        if (side === 0) { x = t.x + a; z = t.z - t.d / 2 - 0.02; ry = Math.PI; }
        else if (side === 1) { x = t.x + a; z = t.z + t.d / 2 + 0.02; ry = 0; }
        else if (side === 2) { x = t.x - t.w / 2 - 0.02; z = t.z + a; ry = -Math.PI / 2; }
        else { x = t.x + t.w / 2 + 0.02; z = t.z + a; ry = Math.PI / 2; }
        list.push({ x, y, z, ry, k: rnd() });
      }
    }
  }
  const geo = new THREE.PlaneGeometry(1.7, 1.35);
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.0 }), { boxProj: false });
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const d = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((w, i) => {
    d.position.set(w.x, w.y, w.z); d.rotation.set(0, w.ry, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    if (w.k < 0.18) c.setRGB(0.32, 0.25, 0.18);          // boarded with ply
    else if (w.k < 0.3) c.setRGB(0.012, 0.012, 0.012);   // glass gone, black room
    else c.setRGB(0.06 + w.k * 0.05, 0.075 + w.k * 0.05, 0.085 + w.k * 0.05);
    im.setColorAt(i, c);
  });
  im.receiveShadow = true;
  return im;
}

export function buildExterior(scene, mats, envTex) {
  const root = new THREE.Group();
  const towers = [];
  // our own tower, below and around the flat
  towers.push({ x: FLAT.x1 / 2, z: FLAT.z1 / 2, w: FLAT.x1 + 0.6, d: FLAT.z1 + 0.6, h: FLOOR_Y - 0.3, y0: 0, skipTop: false });
  // the rest of Holloway Heights and the next estate over
  const spots = [[-70, -30, 18, 24, 66], [-150, 60, 20, 20, 72], [40, -110, 16, 28, 54], [-60, 140, 22, 18, 60],
    [120, 70, 18, 18, 48], [-230, -90, 24, 30, 81], [-300, 160, 18, 26, 63], [-170, 300, 30, 16, 45], [210, -40, 26, 20, 57], [-420, 40, 20, 20, 90]];
  for (const [x, z, w, d, h] of spots) towers.push({ x, z, w, d, h, y0: 0, skipTop: false });
  const towerMat = mats.facade;
  for (const t of towers) {
    const g = new THREE.BoxGeometry(t.w, t.h, t.d);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i) + t.x, Y = p.getY(i) + t.h / 2 + t.y0, Z = p.getZ(i) + t.z;
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      uv.setXY(i, (ay > 0.5 ? X : ax > 0.5 ? Z : X) / 3.2, (ay > 0.5 ? Z : Y) / 3.2);
    }
    g.translate(t.x, t.y0 + t.h / 2, t.z);
    const m = new THREE.Mesh(g, towerMat); m.receiveShadow = true; m.castShadow = false;
    if (t !== towers[0]) m.name = "estate"; root.add(m);
  }
  const estate = windowField(towers.slice(1), mats); estate.name = "estate"; root.add(estate);
  // our tower's windows below us, and the stairwell core rising above the roof
  root.add(windowField([{ ...towers[0], h: FLOOR_Y - 3 }], mats));

  // the water: flooded estate, still, oily, reflecting the sky
  const nrm = waterNormals(); nrm.repeat.set(730, 730);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000),
    new THREE.MeshStandardMaterial({ color: 0x1a2220, roughness: 0.05, metalness: 0.0, normalMap: nrm, normalScale: new THREE.Vector2(0.25, 0.25), envMap: envTex, envMapIntensity: 1.0 }));
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; water.receiveShadow = true;
  root.add(water);
  // drowned low-rise: maisonette roofs, a playground frame, cars, lamp posts poking out
  const lowMat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x5b5048, roughness: 0.9 }), { boxProj: false });
  const roofMat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x2f2c2b, roughness: 0.85 }), { boxProj: false });
  const lowGeo = new THREE.BoxGeometry(1, 1, 1);
  const lows = new THREE.InstancedMesh(lowGeo, lowMat, 70), roofs = new THREE.InstancedMesh(lowGeo, roofMat, 70);
  const d = new THREE.Object3D();
  for (let i = 0; i < 70; i++) {
    let x, z; do { x = (rnd() - 0.6) * 520; z = (rnd() - 0.5) * 520; } while (Math.hypot(x - 6, z - 4) < 30);
    const w = 8 + rnd() * 22, dd = 6 + rnd() * 6, h = 2.5 + rnd() * 4.5, ry = rnd() > 0.5 ? 0 : Math.PI / 2;
    d.position.set(x, h / 2, z); d.rotation.set(0, ry, 0); d.scale.set(w, h, dd); d.updateMatrix(); lows.setMatrixAt(i, d.matrix);
    d.position.set(x, h + 0.25, z); d.scale.set(w + 0.4, 0.5, dd + 0.4); d.updateMatrix(); roofs.setMatrixAt(i, d.matrix);
  }
  root.add(lows, roofs);
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 7, 6), mats.darkFrame, 60);
  for (let i = 0; i < 60; i++) {
    d.position.set((rnd() - 0.6) * 420, 2.8, (rnd() - 0.5) * 420); d.rotation.set((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25); d.scale.set(1, 1, 1);
    d.updateMatrix(); pole.setMatrixAt(i, d.matrix);
  }
  root.add(pole);
  const car = new THREE.InstancedMesh(new THREE.BoxGeometry(4.2, 1.3, 1.8), patchMaterial(new THREE.MeshStandardMaterial({ color: 0x3a3f44, roughness: 0.35, metalness: 0.6 }), { boxProj: false }), 25);
  for (let i = 0; i < 25; i++) {
    d.position.set((rnd() - 0.5) * 220, WATER_Y - 0.6 + rnd() * 0.4, (rnd() - 0.5) * 220); d.rotation.set((rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .3);
    d.updateMatrix(); car.setMatrixAt(i, d.matrix);
  }
  root.add(car);

  // ---- the city: concentric rings toward the sun, walls between them, Zone 1 white at the core
  const cityMat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x8f8a84, roughness: 0.7 }), { boxProj: false });
  const coreMat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xf2f1ee, roughness: 0.25, metalness: 0.2, emissive: 0x1d2430, emissiveIntensity: 0.25 }), { boxProj: false });
  const C = CITY_CENTRE;
  // Reserve the route and its market stalls before instancing distant towers.
  const outward = new THREE.Vector3(-.3-C.x, 0, 7-C.z).normalize();
  const blocks = [];
  for (let ring = 5; ring >= 2; ring--) {
    const r0 = ring * 520, r1 = r0 + 480;
    const count = 180 + ring * 40;
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, r = r0 + rnd() * (r1 - r0);
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
      if (Math.hypot(x, z) < 650) continue;          // keep our estate clear
      const h = (6 - ring) * 28 + rnd() * (6 - ring) * 45 + 12;
      const block = [x, z, 18 + rnd() * 40, 18 + rnd() * 40, h, rnd() * 3];
      if ((x-C.x)*outward.x+(z-C.z)*outward.z > 0 &&
          Math.abs((x-C.x)*outward.z-(z-C.z)*outward.x) < 39 + Math.hypot(block[2],block[3])*.5) continue;
      blocks.push(block);
    }
  }
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, blocks.length);
  blocks.forEach(([x, z, w, dd, h, ry], i) => { d.position.set(x, h / 2, z); d.rotation.set(0, ry, 0); d.scale.set(w, h, dd); d.updateMatrix(); bm.setMatrixAt(i, d.matrix); });
  root.add(bm);
  // ring walls
  for (let ring = 1; ring <= 5; ring++) {
    const r = ring * 520 - 20, h = 30 + (6 - ring) * 14;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 160, 1, true, Math.atan2(outward.x, outward.z)+7/r, 2*Math.PI-14/r), patchMaterial(new THREE.MeshStandardMaterial({ color: 0x6c6862, roughness: 0.8, side: THREE.DoubleSide }), { boxProj: false }));
    wall.position.set(C.x, h / 2, C.z); root.add(wall);
  }
  // Zone 1: white towers, the Lens
  const core = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), coreMat, 46);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.28, r = 60 + rnd() * 380, h = 220 + rnd() * 380, w = 22 + rnd() * 24;
    d.position.set(C.x + Math.cos(a) * r, h / 2, C.z + Math.sin(a) * r);
    const across=(d.position.x-C.x)*outward.z-(d.position.z-C.z)*outward.x;
    if(Math.abs(across)<40+w) d.position.addScaledVector(new THREE.Vector3(outward.z,0,-outward.x),Math.sign(across||1)*(40+w)-across);
    d.rotation.set(0, rnd(), 0); d.scale.set(w, h, w);
    d.updateMatrix(); core.setMatrixAt(i, d.matrix);
  }
  root.add(core);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(6, 60, 980, 8), coreMat);
  spire.position.set(C.x, 490, C.z); root.add(spire);
  const lens = new THREE.Mesh(new THREE.TorusGeometry(140, 7, 8, 64), coreMat);
  lens.position.set(C.x, 900, C.z); lens.rotation.x = Math.PI / 2 - 0.25; root.add(lens);

  onLayer(root);
  scene.add(root);
  return { root, water, nrm, blocks: bm, roofs, lows };
}

// ---- drones laying the Haze: slow arcs over the estates, plumes sinking into the sun
export class Drones {
  constructor(scene) {
    this.list = [];
    const body = new THREE.Group();
    const dm = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.5, metalness: 0.4 });
    const add = (g, x, y, z) => { const m = new THREE.Mesh(g, dm); m.position.set(x, y, z); body.add(m); };
    add(new THREE.BoxGeometry(2.4, 0.5, 1.2), 0, 0, 0);
    for (const [x, z] of [[1.6, 1.2], [-1.6, 1.2], [1.6, -1.2], [-1.6, -1.2]]) { add(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16), x, 0.3, z); add(new THREE.BoxGeometry(0.1, 0.1, 2.4), x * 0.5, 0.1, z * 0.5); }
    add(new THREE.CylinderGeometry(0.25, 0.35, 1.2, 8), 0, -0.7, 0);  // the tank
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(40, 2, 1) }));
    lamp.position.y = -0.4; body.add(lamp); body.userData.lamp = lamp;
    for (let i = 0; i < 9; i++) {
      const b = body.clone(true); b.children.forEach((c, k) => { if (c.material?.isMeshBasicMaterial) c.material = c.material.clone(); });
      b.scale.setScalar(1.6);
      const path = { cx: (rnd() - 0.7) * 900, cz: (rnd() - 0.4) * 900, r: 250 + rnd() * 500, y: 110 + rnd() * 120, w: (rnd() > 0.5 ? 1 : -1) * (0.012 + rnd() * 0.012), p: rnd() * 6 };
      this.list.push({ b, path });
      scene.add(onLayer(b));
    }
    // haze particles
    this.N = 5000;
    const pos = new Float32Array(this.N * 3), age = new Float32Array(this.N), seedA = new Float32Array(this.N);
    for (let i = 0; i < this.N; i++) { age[i] = 1e9; seedA[i] = rnd(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('age', new THREE.BufferAttribute(age, 1));
    g.setAttribute('seed', new THREE.BufferAttribute(seedA, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { sunCol: { value: new THREE.Vector3(1, .7, .45) }, sunDir: { value: new THREE.Vector3() }, scale: { value: 800 } },
      vertexShader: `attribute float age; attribute float seed; varying float vA; varying float vS; uniform float scale; varying vec3 vWp;
        void main(){ if(age>=40.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;} vA = age; vS = seed; vec4 mv = modelViewMatrix * vec4(position,1.); vWp = position;
          gl_PointSize = clamp((3.0 + age * 0.9) * scale / -mv.z, 1.0, 220.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying float vS; uniform vec3 sunCol; uniform vec3 sunDir; varying vec3 vWp;
        void main(){ vec2 q = gl_PointCoord - .5; float r = dot(q,q) * 4.0; if (r > 1.) discard;
          float life = clamp(1.0 - vA / 40.0, 0., 1.);
          float a = (1.0 - r) * (1.0 - r) * life * smoothstep(0., 1.5, vA) * 0.11;
          vec3 v = normalize(vWp - cameraPosition); float fw = pow(max(dot(v, sunDir), 0.), 6.0);
          vec3 c = mix(vec3(0.55,0.6,0.62), vec3(0.95,0.9,0.75), 0.4) * (1.4 + fw * 20.0) * sunCol;
          gl_FragColor = vec4(c, a); }`,
      transparent: true, depthWrite: false,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false;
    scene.add(onLayer(this.pts));
    this.i = 0; this.acc = 0; this.vel = new Float32Array(this.N * 3);
  }
  update(dt, t) {
    const pos = this.pts.geometry.attributes.position.array, age = this.pts.geometry.attributes.age.array;
    for (const { b, path } of this.list) {
      const a = path.p + t * path.w;
      b.position.set(path.cx + Math.cos(a) * path.r, path.y + Math.sin(t * 0.3 + path.p) * 3, path.cz + Math.sin(a) * path.r);
      b.rotation.y = -a + (path.w > 0 ? 0 : Math.PI);
      b.userData.lamp && (b.userData.lamp.visible = Math.sin(t * 6 + path.p * 9) > 0.6);
      b.children.forEach((c) => { if (c.material?.isMeshBasicMaterial) c.visible = Math.sin(t * 6 + path.p * 9) > 0.6; });
      // emit
      for (let k = 0; k < 3; k++) {
        const i = this.i; this.i = (this.i + 1) % this.N;
        pos[i * 3] = b.position.x + (Math.random() - .5) * 2; pos[i * 3 + 1] = b.position.y - 1.5; pos[i * 3 + 2] = b.position.z + (Math.random() - .5) * 2;
        this.vel[i * 3] = (Math.random() - .5) * 0.8 + 1.1; this.vel[i * 3 + 1] = -0.6 - Math.random() * 0.8; this.vel[i * 3 + 2] = (Math.random() - .5) * 0.8 + 0.4;
        age[i] = 0;
      }
    }
    for (let i = 0; i < this.N; i++) {
      if (age[i] > 60) continue;
      age[i] += dt;
      pos[i * 3] += this.vel[i * 3] * dt; pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.age.needsUpdate = true;
  }
}
