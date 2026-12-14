// Props, traces of people, graffiti, glass, the sink and its water, drips.
import * as THREE from 'three';
import { patchMaterial, GI } from './materials.js';
import { CEIL, ROOF_HOLES, SINK, MATTRESS, GLASS, FLAT } from './build.js';

let seed = 1234;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function buildProps(B) {
  // ---- kitchen: worktop under the west window, sink, cupboards, a cooker with no door
  B.box(0, 0, 0.15, 0.6, 0.86, 1.25, 'cupboard');
  B.box(0, 0, 2.05, 0.6, 0.86, 3.25, 'cupboard');
  B.box(0, 0.86, 0.12, 0.62, 0.9, 1.3, 'counter');            // worktop pieces either side of the basin
  B.box(0, 0.86, 2.0, 0.62, 0.9, 3.28, 'counter');
  B.box(0, 0.86, 1.3, 0.12, 0.9, 2.0, 'counter');
  B.box(0.5, 0.86, 1.3, 0.62, 0.9, 2.0, 'counter');
  // stainless basin, open top (walls + bottom), water left in it
  B.box(0.12, 0.66, 1.3, 0.5, 0.68, 2.0, 'steel', { collide: false });
  B.box(0.12, 0.66, 1.3, 0.14, 0.88, 2.0, 'steel', { collide: false });
  B.box(0.48, 0.66, 1.3, 0.5, 0.88, 2.0, 'steel', { collide: false });
  B.box(0.12, 0.66, 1.3, 0.5, 0.88, 1.32, 'steel', { collide: false });
  B.box(0.12, 0.66, 1.98, 0.5, 0.88, 2.0, 'steel', { collide: false });
  B.box(0.0, 0.0, 1.25, 0.6, 0.66, 2.05, 'cupboard');
  // tap
  B.cyl(0.07, 1.0, 1.65, 0.016, 0.22, 'steel');
  B.cyl(0.15, 1.1, 1.65, 0.013, 0.2, 'steel', { rz: Math.PI / 2 });
  B.cyl(0.07, 0.95, 1.55, 0.02, 0.04, 'steel');
  // cooker, door gone, rust inside
  B.box(0, 0, 3.28, 0.6, 0.88, 3.38, 'rust');
  // fridge on its side in the lobby
  B.obox(5.05, 0.33, 2.2, 1.7, 0.62, 0.64, 0.15, 'frame', { collide: true });

  // ---- living room: where someone slept
  const m = MATTRESS;
  B.obox(m.x, 0.09, m.z, 1.92, 0.18, 0.92, 0.25, 'mattress', { collide: true });
  B.obox(m.x - 0.25, 0.21, m.z + 0.05, 1.2, 0.09, 0.95, 0.4, 'blanket', { rz: 0.04 });
  B.obox(m.x + 0.75, 0.22, m.z - 0.18, 0.45, 0.1, 0.3, 0.3, 'fabric');
  // crates as a table; candle stubs; tins; bottles; a camping stove
  B.obox(3.25, 0.2, 7.9, 0.45, 0.4, 0.35, 0.1, 'card', { collide: true });
  B.obox(3.3, 0.42, 7.9, 0.5, 0.03, 0.4, 0.12, 'card');
  for (let i = 0; i < 5; i++) B.cyl(3.15 + i * 0.07, 0.47, 7.82 + (i % 2) * 0.12, 0.018, 0.05 + rnd() * 0.04, 'mattress', { seg: 10 });
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6, r = 0.4 + rnd() * 1.4;
    const up = rnd() > 0.5;
    B.cyl(3.6 + Math.cos(a) * r, up ? 0.055 : 0.035, 7.6 + Math.sin(a) * r * 0.6, 0.034, 0.11, 'can', { seg: 12, rx: up ? 0 : Math.PI / 2, rz: up ? 0 : a });
  }
  B.cyl(2.85, 0.05, 7.4, 0.09, 0.09, 'steel', { seg: 14 });
  B.cyl(2.85, 0.13, 7.4, 0.11, 0.02, 'darkFrame', { seg: 14 });
  // a chair by the window, facing out
  chair(B, 1.1, 5.2, -1.3);
  // cardboard taped over part of the south window
  B.box(0.9, 1.3, 8.98, 2.0, 2.15, 9.0, 'card', { collide: false });
  // carpet remnant
  B.obox(2.3, 0.006, 5.3, 2.6, 0.012, 1.9, 0.08, 'fabric');

  // ---- bedroom: stripped bed frame, clothes line, the rubble pile under the hole
  B.box(10.5, 0, 7.6, 12.6, 0.32, 8.9, 'cupboard', { collide: true });
  // ---- rubble under every roof hole
  for (const h of ROOF_HOLES) {
    const cx = (h[0] + h[1]) / 2, cz = (h[2] + h[3]) / 2;
    for (let i = 0; i < 60; i++) {
      const a = rnd() * 6.28, r = Math.pow(rnd(), 1.6) * 1.3;
      const s = 0.04 + rnd() * rnd() * 0.32;
      B.obox(cx + Math.cos(a) * r, s * 0.35, cz + Math.sin(a) * r, s * (1 + rnd()), s * 0.7, s * (1 + rnd()), rnd() * 6, rnd() > 0.4 ? 'debris' : 'ceiling', { rx: (rnd() - .5) * .6, rz: (rnd() - .5) * .6 });
    }
  }
  // scattered plaster, glass and paper everywhere else
  for (let i = 0; i < 160; i++) {
    const x = 0.3 + rnd() * 12.4, z = 0.3 + rnd() * 8.4;
    if (Math.abs(x - 0.3) < 0.7 && z < 3.3) continue;
    const s = 0.02 + rnd() * 0.06;
    B.obox(x, s * 0.2, z, s * 2, s * 0.4, s * 1.5, rnd() * 6, rnd() > 0.7 ? 'card' : 'debris');
  }
}

function chair(B, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const [px, pz] = at(dx, dz); B.obox(px, 0.22, pz, 0.035, 0.44, 0.035, ry, 'darkFrame'); }
  B.obox(x, 0.46, z, 0.46, 0.04, 0.46, ry, 'fabric', { collide: true });
  const [bx, bz] = at(0, 0.22); B.obox(bx, 0.75, bz, 0.46, 0.5, 0.04, ry, 'fabric', { rx: 0.12 });
}

// ------------------------------------------------------------ graffiti decals
function sprayCanvas(lines, { w = 1024, h = 512, color = '#f2efe8', font = 'Impact, "Arial Black", sans-serif', drips = true, marker = false } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, w, h);
  let y = h * 0.18;
  for (const L of lines) {
    const size = L.size * h;
    g.font = `${marker ? 600 : 900} ${size}px ${L.font || font}`;
    g.textBaseline = 'top';
    const tw = g.measureText(L.t).width;
    const x0 = (w - tw) / 2 + (L.dx || 0) * w;
    g.save();
    g.translate(x0, y); g.rotate(L.rot || 0);
    if (!marker) { // overspray halo, then the line itself, wobbling
      g.shadowColor = L.c || color; g.shadowBlur = size * 0.18; g.globalAlpha = 0.5;
      g.fillStyle = L.c || color; g.fillText(L.t, 0, 0);
      g.shadowBlur = size * 0.04; g.globalAlpha = 0.95;
    }
    g.fillStyle = L.c || color; g.fillText(L.t, 0, 0);
    if (L.outline) { g.lineWidth = size * 0.05; g.strokeStyle = L.outline; g.shadowBlur = 0; g.strokeText(L.t, 0, 0); }
    g.restore();
    if (drips && !marker) {
      g.strokeStyle = L.c || color; g.globalAlpha = 0.8;
      for (let i = 0; i < Math.round(tw / 40); i++) {
        const dx = x0 + rnd() * tw, len = size * (0.2 + rnd() * rnd() * 1.6);
        g.lineWidth = 2 + rnd() * 4;
        g.beginPath(); g.moveTo(dx, y + size * 0.85); g.lineTo(dx + (rnd() - 0.5) * 3, y + size * 0.85 + len); g.stroke();
        g.beginPath(); g.arc(dx, y + size * 0.85 + len, g.lineWidth * 0.8, 0, 6.28); g.fill();
      }
      g.globalAlpha = 1;
    }
    y += size * (L.gap ?? 1.15);
  }
  // spray grain
  const id = g.getImageData(0, 0, w, h);
  for (let i = 3; i < id.data.length; i += 4) if (id.data[i] > 0) id.data[i] = Math.max(0, id.data[i] - rnd() * 70);
  g.putImageData(id, 0, 0);
  return cv;
}

function ringsMap() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
  const g = cv.getContext('2d');
  g.strokeStyle = '#151515'; g.fillStyle = '#151515'; g.lineCap = 'round';
  const cx = 512, cy = 540;
  for (let i = 1; i <= 5; i++) {
    g.lineWidth = 7 + rnd() * 3; g.beginPath();
    for (let a = 0; a <= 6.3; a += 0.05) { const r = i * 82 + Math.sin(a * 3 + i) * 6; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.92; a === 0 ? g.moveTo(px, py) : g.lineTo(px, py); }
    g.stroke();
    g.font = '600 40px "Comic Sans MS", "Marker Felt", cursive'; g.fillText('Z' + i, cx + i * 82 - 30, cy - 12);
  }
  g.fillStyle = '#b01a12'; g.font = '700 58px "Marker Felt", "Comic Sans MS", cursive';
  g.fillText('NORA', cx - 70, cy - 30);
  g.beginPath(); g.lineWidth = 9; g.strokeStyle = '#b01a12'; g.arc(cx, cy - 5, 52, 0, 6.3); g.stroke();
  g.fillStyle = '#151515'; g.font = '600 46px "Marker Felt", "Comic Sans MS", cursive';
  g.fillText('X  US', cx + 395, cy + 130);
  g.fillText('TOLL £££ every ring', 120, 980);
  return cv;
}

function photoCanvas() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 300;
  const g = cv.getContext('2d');
  g.fillStyle = '#ece6d8'; g.fillRect(0, 0, 256, 300);
  const gr = g.createLinearGradient(0, 18, 0, 230); gr.addColorStop(0, '#87a6bd'); gr.addColorStop(1, '#d9b68a');
  g.fillStyle = gr; g.fillRect(18, 18, 220, 212);
  g.fillStyle = '#3a2b23'; // Nora in silhouette on a seafront rail, Maya at her feet, before
  g.beginPath(); g.arc(128, 105, 26, 0, 6.3); g.fill();
  g.fillRect(104, 125, 48, 70); g.fillRect(18, 195, 220, 8);
  g.beginPath(); g.moveTo(102, 92); g.quadraticCurveTo(70, 140, 92, 160); g.lineTo(108, 120); g.fill();
  // Maya: a German Shepherd sat beside her (body, chest, head, the two tall ears)
  g.fillRect(168, 168, 40, 27); g.beginPath(); g.ellipse(174, 160, 12, 18, -0.25, 0, 6.3); g.fill();
  g.beginPath(); g.ellipse(184, 138, 13, 10, 0.25, 0, 6.3); g.fill();
  g.beginPath(); g.moveTo(194, 140); g.lineTo(208, 146); g.lineTo(194, 148); g.fill();
  g.beginPath(); g.moveTo(176, 132); g.lineTo(180, 116); g.lineTo(186, 131); g.fill();
  g.beginPath(); g.moveTo(186, 131); g.lineTo(192, 116); g.lineTo(195, 133); g.fill();
  g.beginPath(); g.moveTo(206, 190); g.quadraticCurveTo(228, 186, 226, 170); g.lineTo(220, 172); g.quadraticCurveTo(220, 182, 206, 183); g.fill();
  g.fillStyle = '#2c2622'; g.font = 'italic 22px "Bradley Hand", "Segoe Script", cursive';
  g.fillText('Nora + Maya. Margate.', 22, 270);
  return cv;
}

function decal(scene, cv, { pos, normal, w, h, rough = 0.6, rot = 0, layer = 0 }) {
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: rough, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { boxProj: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.copy(pos); m.lookAt(pos.clone().add(normal)); m.rotateZ(rot);
  m.receiveShadow = true; m.layers.set(layer);
  scene.add(m);
  return m;
}

export function buildDecals(scene, O) {
  const V = (x, y, z) => new THREE.Vector3(O.x + x, O.y + y, O.z + z);
  const out = [];
  // living room east wall, in the low sun
  out.push(decal(scene, sprayCanvas([{ t: 'WHERE IS', size: 0.27, c: '#f1ece2' }, { t: 'NORA', size: 0.5, c: '#c41f17', outline: '#111' }]),
    { pos: V(5.94, 1.38, 7.1), normal: new THREE.Vector3(-1, 0, 0), w: 2.9, h: 1.45 }));
  // kitchen north wall: tally marks + the warning
  out.push(decal(scene, sprayCanvas([{ t: 'THE HAZE IS IN THE RAIN', size: 0.16, c: '#121212' }, { t: 'BOIL IT. FILTER IT. DONT TRUST IT', size: 0.09, c: '#121212', gap: 1.6 },
    { t: '||||  ||||  ||||  ||||  |||', size: 0.16, c: '#121212', font: 'Arial, sans-serif' }], { drips: false, marker: true }),
    { pos: V(2.1, 1.55, 0.06), normal: new THREE.Vector3(0, 0, 1), w: 2.2, h: 1.1 }));
  // hall: the propaganda, defaced
  out.push(decal(scene, sprayCanvas([{ t: 'AGENDA 33', size: 0.3, c: '#e7e3d9' }, { t: 'LIES', size: 0.42, c: '#e2b81f', outline: '#151515' }]),
    { pos: V(10.4, 1.35, 4.74), normal: new THREE.Vector3(0, 0, -1), w: 2.4, h: 1.2 }));
  out.push(decal(scene, sprayCanvas([{ t: 'THEY ARE NOT', size: 0.2, c: '#1b1b1b' }, { t: 'SAVING US', size: 0.3, c: '#1b1b1b' }], { drips: true }),
    { pos: V(7.4, 1.4, 3.46), normal: new THREE.Vector3(0, 0, 1), w: 1.4, h: 0.7, rot: 0.03 }));
  // bedroom 2 (north light only): the plan, drawn in marker on the wall
  out.push(decal(scene, ringsMap(), { pos: V(12.94, 1.35, 1.9), normal: new THREE.Vector3(-1, 0, 0), w: 1.25, h: 1.25, rough: 0.8 }));
  // the photo, taped above where someone slept
  const ph = decal(scene, photoCanvas(), { pos: V(5.93, 1.15, 8.2), normal: new THREE.Vector3(-1, 0, 0), w: 0.19, h: 0.22, rough: 0.35, rot: -0.06 });
  ph.material.transparent = false; ph.material.depthWrite = true;
  out.push(ph);
  return out;
}

// -------------------------------------------------- glass left in the frames
export function buildGlass(scene, O) {
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0xb8c2c0, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }), { boxProj: false });
  const g = new THREE.Group();
  for (const [ax, c, a0, a1, y0, y1] of GLASS) {
    const w = a1 - a0, h = y1 - y0;
    const shape = new THREE.Shape();
    // cracked: the pane is missing a jagged top corner
    shape.moveTo(0, 0); shape.lineTo(w, 0); shape.lineTo(w, h * (0.45 + rnd() * 0.4)); shape.lineTo(w * (0.4 + rnd() * 0.3), h * 0.7); shape.lineTo(w * 0.6, h); shape.lineTo(0, h);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
    if (ax === 'z') { m.position.set(O.x + c, O.y + y0, O.z + a1); m.rotation.y = Math.PI / 2; }
    else { m.position.set(O.x + a0, O.y + y0, O.z + c); }
    m.material.side = THREE.DoubleSide;
    g.add(m);
  }
  // shards on the floor, under the broken living window
  const sh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.03), mat, 80);
  const d = new THREE.Object3D();
  for (let i = 0; i < 80; i++) {
    d.position.set(O.x + 0.2 + rnd() * 1.4, O.y + 0.004, O.z + 4 + rnd() * 2.2);
    d.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); d.scale.set(1 + rnd() * 2, 0.15, 1 + rnd() * 2);
    d.updateMatrix(); sh.setMatrixAt(i, d.matrix);
  }
  g.add(sh);
  scene.add(g);
  return g;
}

// ----------------------------------------------------- the water in the sink
export function buildSinkWater(scene, O) {
  const mat = patchMaterial(new THREE.MeshStandardMaterial({ color: 0x2a3433, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.78 }), { boxProj: true });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.66), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(O.x + 0.31, O.y + 0.715, O.z + 1.65);
  scene.add(m);
  return m;
}

// ---------------------------------------------- drips from the kitchen roof hole
export class Drips {
  constructor(scene, O) {
    this.O = O;
    const h = ROOF_HOLES[0];
    this.src = new THREE.Vector3(O.x + (h[0] + h[1]) / 2 + 0.1, O.y + CEIL + 0.1, O.z + (h[2] + h[3]) / 2);
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.006, 6, 4), patchMaterial(new THREE.MeshStandardMaterial({ color: 0x9fb4bb, roughness: 0.02, transparent: true, opacity: 0.7 })), 6);
    this.drops = Array.from({ length: 6 }, (_, i) => ({ t: -i * 0.9, x: 0, z: 0 }));
    this.mesh.layers.set(1);
    scene.add(this.mesh);
    this.slot = 0; this.onHit = null;
    // puddles under every hole (world xz, radius)
    ROOF_HOLES.forEach((r, i) => GI.uPuddles.value[i].set(O.x + (r[0] + r[1]) / 2, O.z + (r[2] + r[3]) / 2, 0.9));
  }
  update(dt, time) {
    const d = new THREE.Object3D();
    this.drops.forEach((p, i) => {
      p.t += dt;
      if (p.t < 0) { d.scale.setScalar(0); }
      else {
        if (p.t === dt || p.x === 0) { p.x = (Math.random() - 0.5) * 0.25; p.z = (Math.random() - 0.5) * 0.25; }
        const y = this.src.y - 4.9 * p.t * p.t;
        if (y <= this.O.y + 0.003) {
          GI.uDrips.value[this.slot].set(this.src.x + p.x, 0, this.src.z + p.z, time);
          this.slot = (this.slot + 1) % 4;
          this.onHit && this.onHit(new THREE.Vector3(this.src.x + p.x, this.O.y, this.src.z + p.z));
          p.t = -(0.6 + Math.random() * 2.4); p.x = 0;
          d.scale.setScalar(0);
        } else { d.position.set(this.src.x + p.x, y, this.src.z + p.z); d.scale.set(1, 2.4, 1); }
      }
      d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export const FLAT_BOX = (O, pad = 0.05) => ({
  min: new THREE.Vector3(O.x - pad, O.y - pad, O.z - 3.5),
  max: new THREE.Vector3(O.x + FLAT.x1 + pad, O.y + CEIL + 0.31, O.z + FLAT.z1 + pad),
});
