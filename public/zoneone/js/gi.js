// ZONE ONE probe GI.
//
// A grid of irradiance probes fills the flat. Each probe renders a small HDR
// cube of the lit scene (sun + sky through the openings + whatever the probes
// already hold), and a GPU pass projects that cube to L1 spherical harmonics,
// written into one column of an atlas texture (4 rows: L0, L1y, L1z, L1x;
// row 0's alpha = probe validity). Repeat for N bounces, ping-ponging two
// atlases. Every patched material reads the atlas (materials.js giIrradiance).
//
// Baked once at load (the building and the sun don't move); everything that
// moves (the sun's shadows, you, the torch, reflections of you) is real-time.
import * as THREE from 'three';
import { GI } from './materials.js';

const PROJ_FS = /* glsl */`
precision highp float;
layout(location = 0) out highp vec4 outC;
uniform samplerCube cube; uniform float valid; uniform int N;

void main() {
  vec3 L0 = vec3(0.), Ly = vec3(0.), Lz = vec3(0.), Lx = vec3(0.);
  float inv = 1.0 / float(N);
  for (int f = 0; f < 6; f++) {
    for (int j = 0; j < 32; j++) { if (j >= N) break;
      for (int i = 0; i < 32; i++) { if (i >= N) break;
        float u = (float(i) + 0.5) * inv * 2.0 - 1.0, v = (float(j) + 0.5) * inv * 2.0 - 1.0;
        vec3 d = f == 0 ? vec3(1., v, -u) : f == 1 ? vec3(-1., v, u) : f == 2 ? vec3(u, 1., -v)
               : f == 3 ? vec3(u, -1., v) : f == 4 ? vec3(u, v, 1.) : vec3(-u, v, -1.);
        float r2 = 1.0 + u * u + v * v;
        float dw = 4.0 * inv * inv / (r2 * sqrt(r2));
        d = normalize(d);
        vec3 c = min(texture(cube, d).rgb, vec3(64.0));   // firefly clamp
        L0 += c * 0.282095 * dw;
        Ly += c * 0.488603 * d.y * dw; Lz += c * 0.488603 * d.z * dw; Lx += c * 0.488603 * d.x * dw;
      }
    }
  }
  int row = int(gl_FragCoord.y);
  outC = row == 0 ? vec4(L0, valid) : row == 1 ? vec4(Ly, 1.) : row == 2 ? vec4(Lz, 1.) : vec4(Lx, 1.);
}`;

export class ProbeGI {
  constructor(renderer, scene, { min, max, spacing, cubeSize = 24, colliders = [] }) {
    this.r = renderer; this.scene = scene; this.cubeSize = cubeSize;
    const dims = new THREE.Vector3(
      Math.max(2, Math.round((max.x - min.x) / spacing.x) + 1),
      Math.max(2, Math.round((max.y - min.y) / spacing.y) + 1),
      Math.max(2, Math.round((max.z - min.z) / spacing.z) + 1));
    const step = new THREE.Vector3((max.x - min.x) / (dims.x - 1), (max.y - min.y) / (dims.y - 1), (max.z - min.z) / (dims.z - 1));
    this.dims = dims; this.step = step; this.min = min.clone();
    this.count = dims.x * dims.y * dims.z;
    this.probes = [];
    for (let z = 0; z < dims.z; z++) for (let y = 0; y < dims.y; y++) for (let x = 0; x < dims.x; x++) {
      const p = new THREE.Vector3(min.x + x * step.x, min.y + y * step.y, min.z + z * step.z);
      const inWall = colliders.some((b) => b.containsPoint(p) || b.distanceToPoint(p) < 0.04);
      this.probes.push({ p, valid: inWall ? 0 : 1 });
    }
    const mk = () => {
      const t = new THREE.WebGLRenderTarget(this.count, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat,
        minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
      return t;
    };
    this.read = mk(); this.write = mk();
    this.cubeRT = new THREE.WebGLCubeRenderTarget(cubeSize, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cubeCam = new THREE.CubeCamera(0.03, 400, this.cubeRT);
    this.cubeCam.layers.set(0);
    for (const c of this.cubeCam.children) c.layers.set(0);
    this.projMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: { cube: { value: this.cubeRT.texture }, valid: { value: 1 }, N: { value: cubeSize } },
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: PROJ_FS, depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.projMat);
    this.quad.frustumCulled = false;
    this.qScene = new THREE.Scene(); this.qScene.add(this.quad);
    this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // wire uniforms
    GI.giMin.value.copy(this.min); GI.giStep.value.copy(step); GI.giDims.value.copy(dims);
    GI.giTex.value = this.read.texture;
    this.clear(this.read); this.clear(this.write);
  }
  clear(rt) { const r = this.r; r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.setRenderTarget(null); }

  // generator: yields progress 0..1, does `batch` probes per step
  *bake(bounces = 3, batch = 12, onBounce) {
    const r = this.r;
    const prevShadow = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    const total = bounces * this.count; let done = 0;
    for (let b = 0; b < bounces; b++) {
      GI.giOn.value = b === 0 ? 0 : 1;
      GI.giTex.value = this.read.texture;
      this.clear(this.write);
      for (let i = 0; i < this.count; i++) {
        const pr = this.probes[i];
        if (pr.valid) {
          this.cubeCam.position.copy(pr.p);
          this.cubeCam.update(r, this.scene);
          const ac = r.autoClear; r.autoClear = false;
          this.projMat.uniforms.valid.value = 1;
          this.write.viewport.set(i, 0, 1, 4); this.write.scissor.set(i, 0, 1, 4); this.write.scissorTest = true;
          r.setRenderTarget(this.write); r.render(this.qScene, this.qCam);
          this.write.scissorTest = false; this.write.viewport.set(0, 0, this.count, 4);
          r.setRenderTarget(null); r.autoClear = ac;
        }
        done++;
        if (done % batch === 0) yield done / total;
      }
      [this.read, this.write] = [this.write, this.read];
      GI.giTex.value = this.read.texture;
      GI.giOn.value = 1;
      onBounce && onBounce(b);
    }
    r.shadowMap.autoUpdate = prevShadow;
    yield 1;
  }
}

// ---- sky: find the sun in the HDRI, rotate it to where we want it, strip it out
// of the copy used for GI/reflections, measure sun vs sky light, project sky to L1 SH.
export function prepareSky(hdr, wantAzimuthDir) {
  const { width: W, height: H, data } = hdr.image;   // Float32 RGBA, row 0 = zenith
  // 1. sun = brightest texel
  let best = 0, bi = 0;
  for (let i = 0; i < W * H; i++) {
    const l = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722;
    if (l > best) { best = l; bi = i; }
  }
  const sr = Math.floor(bi / W), sc = bi % W;
  // 2. rotate columns so the sun sits at the wanted azimuth
  const want = Math.atan2(wantAzimuthDir.z, wantAzimuthDir.x);
  const wantC = Math.round((want / (Math.PI * 2) + 0.5) * W);
  const shift = ((wantC - sc) % W + W) % W;
  const rot = new Float32Array(data.length);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const s = (r * W + c) * 4, d = (r * W + ((c + shift) % W)) * 4;
    rot[d] = data[s]; rot[d + 1] = data[s + 1]; rot[d + 2] = data[s + 2]; rot[d + 3] = 1;
  }
  const elev = Math.asin(Math.sin((0.5 - (sr + 0.5) / H) * Math.PI));
  // 3. median-ish sky level, clamp the sun out, sum its energy and colour
  const lums = [];
  for (let i = 0; i < W * H / 2; i += 37) lums.push(rot[i * 4] * .2126 + rot[i * 4 + 1] * .7152 + rot[i * 4 + 2] * .0722);
  lums.sort((a, b) => a - b);
  const p95 = lums[Math.floor(lums.length * 0.95)];
  const clampL = p95 * 2.5;
  const env = new Float32Array(rot.length);
  const sunE = new THREE.Vector3();
  const sh = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tmp = new THREE.Vector3(), d = new THREE.Vector3();
  let horizon = new THREE.Vector3();
  for (let r = 0; r < H; r++) {
    const th = (0.5 - (r + 0.5) / H) * Math.PI;          // elevation
    const dw = (2 * Math.PI / W) * (Math.PI / H) * Math.cos(th);
    for (let c = 0; c < W; c++) {
      const i = (r * W + c) * 4;
      const ph = ((c + 0.5) / W - 0.5) * Math.PI * 2;
      d.set(Math.cos(ph) * Math.cos(th), Math.sin(th), Math.sin(ph) * Math.cos(th));
      let R = rot[i], G = rot[i + 1], B = rot[i + 2];
      const l = R * .2126 + G * .7152 + B * .0722;
      if (l > clampL) {
        const k = clampL / l;
        sunE.x += (R - R * k) * dw; sunE.y += (G - G * k) * dw; sunE.z += (B - B * k) * dw;
        R *= k; G *= k; B *= k;
      }
      if (th < 0) { // below the horizon: puresky is empty there; fill with a dim, warm ground/water bounce
        if (r === Math.floor(H / 2)) horizon.set(R, G, B);
        R = horizon.x * 0.22 + 0.01; G = horizon.y * 0.2 + 0.01; B = horizon.z * 0.19 + 0.012;
      }
      env[i] = R; env[i + 1] = G; env[i + 2] = B; env[i + 3] = 1;
      tmp.set(R, G, B).multiplyScalar(dw);
      sh[0].addScaledVector(tmp, 0.282095);
      sh[1].addScaledVector(tmp, 0.488603 * d.y);
      sh[2].addScaledVector(tmp, 0.488603 * d.z);
      sh[3].addScaledVector(tmp, 0.488603 * d.x);
    }
  }
  // Keep the visible solar disc within half-float render target range.
  // Sky irradiance and the sun were measured above from the full signal.
  for (let i = 0; i < rot.length; i += 4) {
    const gain = 8000 / Math.max(8000, rot[i], rot[i + 1], rot[i + 2]);
    rot[i] *= gain; rot[i + 1] *= gain; rot[i + 2] *= gain;
  }
  const mkTex = (arr) => {
    const t = new THREE.DataTexture(arr, W, H, THREE.RGBAFormat, THREE.FloatType);
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
    t.flipY = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  };
  const sunDir = new THREE.Vector3(Math.cos(want) * Math.cos(elev), Math.sin(elev), Math.sin(want) * Math.cos(elev)).normalize();
  const skyUp = 0.886227 * sh[0].y + 1.023328 * sh[1].y;   // horizontal irradiance (green)
  const sunMag = Math.max(sunE.x, sunE.y, sunE.z) || 1;
  return {
    background: mkTex(rot), env: mkTex(env), sunDir, elev,
    sunColor: new THREE.Color(sunE.x / sunMag, sunE.y / sunMag, sunE.z / sunMag),
    sunIrr: sunMag, skyIrr: skyUp, sh,
  };
}
