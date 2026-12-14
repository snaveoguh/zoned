// Offline only. Run in Node 22 with three@0.183.1 to emit sentinel.glb.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const root = new T.Group(),
  surface = new T.MeshStandardMaterial({ vertexColors: true });
const black = 0x181c20,
  steel = 0x6f7676,
  rubber = 0x101216,
  ivory = 0xbab7a6,
  red = 0xce4219,
  light = 0xd0c7ac;
const half = Math.PI / 2;
let list = [];
function part(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (geo.index) geo = geo.toNonIndexed();
  geo.rotateX(rx);
  geo.rotateY(ry);
  geo.rotateZ(rz);
  geo.translate(x, y, z);
  const tones = [],
    c = new T.Color(color);
  for (let i = 0; i < geo.attributes.position.count; i++) tones.push(c.r, c.g, c.b);
  geo.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  geo.deleteAttribute('uv');
  list.push(geo);
}
function plate(c, x, y, z, w, h, d, r = 0, rx = 0, ry = 0, rz = 0) {
  part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
}
function pin(c, x, y, z, r, h, axis = 'x', n = 16) {
  part(new T.CylinderGeometry(r, r, h, n), c, x, y, z, axis === 'z' ? half : 0, 0, axis === 'x' ? half : 0);
}
function finish(name) {
  const mesh = new T.Mesh(mergeGeometries(list), surface);
  mesh.name = name;
  root.add(mesh);
  list = [];
}
function gear(x, y, z, r) {
  pin(rubber, x, y, z, r, 0.108);
  pin(steel, x, y, z, r * 0.88, 0.115);
  pin(black, x, y, z, r * 0.78, 0.12);
  pin(ivory, x, y, z, r * 0.58, 0.125);
  pin(black, x, y, z, r * 0.38, 0.129, 'x', 8);
  pin(steel, x, y, z, r * 0.15, 0.13, 'x', 6);
  for (let j = 0; j < 6; j++)
    pin(
      black,
      x,
      y + r * 0.485 * Math.cos((j * Math.PI) / 3),
      z + r * 0.485 * Math.sin((j * Math.PI) / 3),
      0.005,
      0.128,
      'x',
      6,
    );
}
plate(black, 0, 0.008, 0, 0.362, 0.246, 0.93, 0.069);
plate(rubber, 0, -0.096, -0.076, 0.31, 0.135, 0.58, 0.04);
plate(steel, 0, 0.104, 0.016, 0.362, 0.093, 0.788, 0.028);
plate(ivory, 0, 0.135, 0.262, 0.389, 0.107, 0.33, 0.044, -0.11);
plate(ivory, 0, 0.135, -0.199, 0.39, 0.111, 0.46, 0.041, 0.08);
plate(black, 0, 0.172, -0.14, 0.236, 0.044, 0.411, 0.018);
for (let i = 0; i < 11; i++) plate(steel, 0, 0.197, -0.3 + i * 0.029, 0.194, 0.015, 0.01, 0, 0.35);
for (const s of [-1, 1]) {
  for (const e of [-1, 1]) {
    pin(steel, s * 0.19, 0, e * 0.32, 0.111, 0.091);
    pin(black, s * 0.215, 0, e * 0.32, 0.099, 0.074);
    plate(black, s * 0.158, 0.181, 0.323 * e, 0.044, 0.047, 0.218, 0.014);
    for (const dz of [-0.065, 0.065]) pin(steel, s * 0.158, 0.204, 0.323 * e + dz, 0.009, 0.007, 'y', 6);
  }
  plate(ivory, s * 0.176, 0.015, 0, 0.053, 0.192, 0.355, 0.021);
  plate(red, s * 0.203, 0.055, -0.101, 0.005, 0.096, 0.094, 0, -0.35);
  for (let i = 0; i < 7; i++) plate(black, s * 0.204, 0.03, 0.005 + i * 0.022, 0.006, 0.098, 0.012, 0, -0.23);
  for (const y of [-0.035, -0.059]) pin(steel, s * 0.211, y, 0.004, 0.009, 0.34, 'z', 8);
  for (const z of [-0.136, 0.132]) plate(black, s * 0.219, -0.045, z, 0.012, 0.051, 0.024);
  for (const z of [-0.39, -0.353]) pin(black, s * 0.117, 0.286, z, 0.009, 0.197, 'y', 8);
  plate(red, s * 0.118, 0.053, -0.459, 0.077, 0.032, 0.023, 0.008);
}
pin(black, 0, 0.176, 0.362, 0.14, 0.119, 'y');
pin(steel, 0, 0.236, 0.362, 0.129, 0.021, 'y');
finish('Keel');

plate(black, 0, 0, 0.041, 0.329, 0.235, 0.36, 0.059);
plate(steel, 0, 0.004, 0.179, 0.303, 0.198, 0.134, 0.035);
plate(rubber, 0, 0.003, 0.21, 0.289, 0.177, 0.088, 0.03);
plate(ivory, 0, 0.103, 0.053, 0.364, 0.074, 0.411, 0.034, -0.056);
plate(red, 0, 0.14, 0.079, 0.044, 0.004, 0.283, 0, -0.056);
for (const s of [-1, 1]) {
  plate(ivory, s * 0.162, 0.019, 0.071, 0.051, 0.166, 0.239, 0.024);
  plate(black, s * 0.17, 0.149, -0.012, 0.033, 0.139, 0.049, 0.012, -0.32, 0, -0.13 * s);
  for (let i = 0; i < 4; i++) plate(black, s * 0.189, 0.026, 0.044 + i * 0.031, 0.006, 0.081, 0.013, 0, -0.37);
  pin(steel, s * 0.17, -0.038, -0.059, 0.044, 0.057);
  pin(black, s * 0.19, -0.038, -0.059, 0.034, 0.023);
}
for (const [x, y, r] of [
  [-0.033, 0, 0.079],
  [0.086, 0.032, 0.032],
  [0.086, -0.04, 0.024],
]) {
  pin(steel, x, y, 0.266, r, 0.028, 'z', 24);
  pin(black, x, y, 0.278, r * 0.9, 0.035, 'z', 24);
  pin(0x364044, x, y, 0.297, r * 0.76, 0.009, 'z', 24);
  pin(rubber, x, y, 0.304, r * 0.62, 0.008, 'z', 24);
}
finish('Scanner');

gear(0, 0, 0, 0.104);
plate(black, 0, -0.187, 0, 0.086, 0.342, 0.133, 0.038);
plate(ivory, 0, -0.187, -0.007, 0.101, 0.215, 0.151, 0.026);
plate(red, 0, -0.244, -0.007, 0.103, 0.044, 0.153, 0.006);
for (let i = 0; i < 4; i++) plate(black, 0, -0.115 - i * 0.021, -0.021, 0.104, 0.009, 0.078, 0, -0.15);
for (const s of [-1, 1]) {
  pin(steel, s * 0.033, -0.18, 0.082, 0.011, 0.179, 'y', 8);
  pin(black, s * 0.033, -0.26, 0.082, 0.016, 0.111, 'y', 8);
}
gear(0, -0.38, 0, 0.076);
finish('Femur');

plate(black, 0, -0.183, -0.011, 0.054, 0.351, 0.068, 0.019);
plate(steel, 0, -0.106, -0.036, 0.069, 0.155, 0.052, 0.013);
pin(steel, 0, -0.192, 0.048, 0.016, 0.271, 'y');
pin(black, 0, -0.108, 0.048, 0.026, 0.146, 'y');
for (let i = 0; i < 8; i++) pin(rubber, 0, -0.215 + i * 0.009, 0.048, 0.024, 0.005, 'y', 10);
plate(ivory, 0, -0.292, 0.009, 0.073, 0.092, 0.102, 0.018);
plate(red, 0, -0.313, 0.009, 0.074, 0.013, 0.104);
pin(black, 0, -0.38, 0, 0.044, 0.082);
pin(steel, 0, -0.38, 0, 0.023, 0.089, 'x', 8);
finish('Tibia');

plate(rubber, 0, -0.029, 0.016, 0.126, 0.068, 0.19, 0.026);
plate(steel, 0, 0.001, 0.043, 0.092, 0.038, 0.132, 0.012);
for (let i = 0; i < 4; i++) plate(black, 0, -0.056, -0.044 + i * 0.044, 0.132, 0.015, 0.021);
finish('Sole');
writeFileSync('sentinel.glb', new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true })));
