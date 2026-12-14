// Materials: photo-scanned PBR sets (Poly Haven, CC0) + one shader patch that
// replaces three's indirect light with ZONE ONE's own:
//   * diffuse GI from the probe grid (gi.js), with DDGI-style normal bias and
//     back-face weighting so light doesn't leak through walls,
//   * specular from a box-projected reflection cube (windows reflect where they are),
//   * "wet" surfaces: puddles + drip ripples that turn tiles into mirrors.
import * as THREE from 'three';

const TEX = './tex/';
const loader = new THREE.TextureLoader();
let anisotropy = 8;
export function setAnisotropy(a) { anisotropy = a; }

const cache = new Map();
function tex(name, srgb) {
  const key = name + (srgb ? ':s' : '');
  if (cache.has(key)) return cache.get(key);
  const t = loader.load(TEX + name + '.jpg');
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  cache.set(key, t);
  return t;
}
export function texturePromises() {
  return [...cache.values()].map((t) => new Promise((res) => {
    if (t.image && t.image.complete !== false && t.image.width) return res();
    const iv = setInterval(() => { if (t.image && t.image.width) { clearInterval(iv); res(); } }, 50);
  }));
}

// ---- shared GI uniforms (one object for every patched material) ----
export const GI = {
  giTex: { value: null },
  giMin: { value: new THREE.Vector3() },
  giStep: { value: new THREE.Vector3(1, 1, 1) },
  giDims: { value: new THREE.Vector3(1, 1, 1) },
  giBoxMin: { value: new THREE.Vector3() },
  giBoxMax: { value: new THREE.Vector3() },
  giOn: { value: 0 },
  giSky: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
  giSkyOn: { value: 1 },
  giGain: { value: 1 },
  envBoxMin: { value: new THREE.Vector3() },
  envBoxMax: { value: new THREE.Vector3() },
  envPos: { value: new THREE.Vector3() },
  uTime: { value: 0 },
  uDrips: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uPuddles: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
};

const GLSL_COMMON = /* glsl */`
uniform sampler2D giTex; uniform vec3 giMin; uniform vec3 giStep; uniform vec3 giDims;
uniform vec3 giBoxMin; uniform vec3 giBoxMax; uniform float giOn; uniform vec3 giSky[4];
uniform float giSkyOn; uniform float giGain; uniform float envBoxOn;
uniform vec3 envBoxMin; uniform vec3 envBoxMax; uniform vec3 envPos;
uniform float uTime; uniform vec4 uDrips[4]; uniform vec3 uPuddles[3]; uniform float wetAmount;
varying vec3 vGIPos;

vec3 shIrr(vec3 L0, vec3 Ly, vec3 Lz, vec3 Lx, vec3 n) {
  return max(vec3(0.), 0.886227 * L0 + 1.023328 * (Ly * n.y + Lz * n.z + Lx * n.x));
}
vec3 giIrradiance(vec3 p, vec3 n) {
  vec3 sky = shIrr(giSky[0], giSky[1], giSky[2], giSky[3], n) * giSkyOn;
  bool inside = all(greaterThanEqual(p, giBoxMin)) && all(lessThanEqual(p, giBoxMax));
  if (!inside) return sky;
  if (giOn < 0.5) return vec3(0.);
  vec3 pb = p + n * 0.22;                    // normal bias (keeps walls from sampling their own back side)
  vec3 q = (pb - giMin) / giStep;
  ivec3 dims = ivec3(giDims);
  ivec3 b = ivec3(floor(q));
  vec3 f = clamp(q - vec3(b), 0.0, 1.0);
  vec3 a0 = vec3(0.), a1 = vec3(0.), a2 = vec3(0.), a3 = vec3(0.);
  float ws = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 o = ivec3(i & 1, (i >> 1) & 1, (i >> 2) & 1);
    ivec3 c = clamp(b + o, ivec3(0), dims - 1);
    int idx = c.x + c.y * dims.x + c.z * dims.x * dims.y;
    vec4 r0 = texelFetch(giTex, ivec2(idx, 0), 0);
    vec3 tri = mix(1.0 - f, f, vec3(o));
    float w = tri.x * tri.y * tri.z;
    vec3 toP = (giMin + vec3(c) * giStep) - p;
    float bf = (dot(normalize(toP + 1e-4), n) + 1.0) * 0.5;
    w *= bf * bf + 0.12;
    w *= r0.a;                                // probe validity (0 inside walls)
    a0 += r0.rgb * w;
    a1 += texelFetch(giTex, ivec2(idx, 1), 0).rgb * w;
    a2 += texelFetch(giTex, ivec2(idx, 2), 0).rgb * w;
    a3 += texelFetch(giTex, ivec2(idx, 3), 0).rgb * w;
    ws += w;
  }
  if (ws < 1e-5) return sky * 0.15;
  return shIrr(a0 / ws, a1 / ws, a2 / ws, a3 / ws, n) * giGain;
}
vec3 boxProj(vec3 dir, vec3 p) {
  if (envBoxOn < 0.5) return dir;
  vec3 r1 = (envBoxMax - p) / dir; vec3 r2 = (envBoxMin - p) / dir;
  vec3 r = max(r1, r2);
  float t = min(min(r.x, r.y), r.z);
  return normalize(p + dir * t - envPos);
}
// ---- wet floors ----
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float wetMask(vec3 p) {
  float n = vnoise(p.xz * 0.9) * 0.6 + vnoise(p.xz * 2.7) * 0.3 + vnoise(p.xz * 9.0) * 0.1;
  float m = smoothstep(0.62 - wetAmount * 0.45, 0.70 - wetAmount * 0.45, n);
  for (int i = 0; i < 3; i++) { vec3 q = uPuddles[i]; if (q.z <= 0.) continue;
    float r = length(p.xz - q.xy) / q.z + (n - 0.5) * 0.7;
    m = max(m, smoothstep(1.0, 0.55, r)); }
  return m * step(0.0001, wetAmount);
}
vec2 rippleGrad(vec3 p) {
  vec2 g = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec4 d = uDrips[i];
    if (d.w <= 0.) continue;
    vec2 dv = p.xz - d.xz; float r = length(dv);
    float age = uTime - d.w;
    float front = age * 0.45;
    float env = exp(-age * 1.6) * exp(-abs(r - front) * 18.0) * step(r, front + 0.15);
    g += dv / max(r, 1e-3) * cos((r - front) * 70.0) * env * 0.6;
  }
  return g;
}
`;

export function patchMaterial(mat, opts = {}) {
  const local = {
    envBoxOn: { value: opts.boxProj ? 1 : 0 },
    wetAmount: { value: opts.wet || 0 },
  };
  mat.userData.local = local;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, GI, local);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGIPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vGIPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vGIPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    let fs = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON);
    if (opts.wet) {
      fs = fs
        .replace('#include <map_fragment>', '#include <map_fragment>\nfloat zWet = wetMask(vGIPos);\ndiffuseColor.rgb *= mix(1.0, 0.5, zWet);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.035, zWet);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 upV = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
            vec2 rg = rippleGrad(vGIPos);
            vec3 rw = normalize(vec3(-rg.x, 1.0, -rg.y));
            vec3 rv = normalize((viewMatrix * vec4(rw, 0.)).xyz);
            normal = normalize(mix(normal, rv, zWet)); }`);
    }
    fs = fs.replace('#include <lights_fragment_maps>', /* glsl */`
      #if defined( RE_IndirectDiffuse )
        irradiance += giIrradiance(vGIPos, inverseTransformDirection(geometryNormal, viewMatrix));
      #endif
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        {
          vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix);
          vec3 wv = normalize(vGIPos - cameraPosition);
          vec3 rv = reflect(wv, wn);
          rv = normalize(mix(rv, wn, material.roughness * material.roughness));
          rv = boxProj(rv, vGIPos);
          radiance += textureCubeUV(envMap, envMapRotation * rv, material.roughness).rgb * envMapIntensity;
        }
      #endif`);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => 'z1:' + (opts.wet ? 'w' : '') + (opts.boxProj ? 'b' : '');
  return mat;
}

// A PBR set from Poly Haven names, world-scaled (uv = metres / scale).
function pbr(name, o = {}) {
  const m = new THREE.MeshStandardMaterial({
    map: tex(name + '_diff', true),
    normalMap: tex(name + '_nor_gl'),
    roughnessMap: tex(name + '_rough'),
    color: o.tint ?? 0xffffff,
    roughness: o.rough ?? 1,
    metalness: o.metal ?? 0,
    normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1),
    side: o.side ?? THREE.FrontSide,
  });
  return patchMaterial(m, { wet: o.wet, boxProj: o.boxProj ?? true });
}

export function plain(color, rough = 0.8, metal = 0, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
  return patchMaterial(m, { boxProj: true });
}

// Every material the scene uses, by key. Texture scale (metres per tile) lives in SCALE.
export function makeMaterials() {
  return {
    floorTile: pbr('dirty_tiles', { wet: 0.75, tint: 0xd8d4cc }),
    floorConc: pbr('concrete_floor_worn_001', { wet: 0.35, tint: 0xc9c2b8 }),
    floorWood: pbr('old_wooden_floor_02', { wet: 0.15, tint: 0xb8a690 }),
    wallPaint: pbr('peeling_painted_wall', { tint: 0xe2dccf }),
    wallPaper: pbr('decrepit_wallpaper', { tint: 0xd9cdb6 }),
    wallTile: pbr('interior_tiles', { tint: 0xe8e6e0, rough: 0.9 }),
    wallPlaster: pbr('damaged_plaster', { tint: 0xd6d0c6 }),
    ceiling: pbr('ceiling_interior', { tint: 0xcfc9be }),
    facade: pbr('concrete_panels', { boxProj: false, tint: 0xbab3a9 }),
    rust: pbr('rusty_metal_02', { rough: 1, metal: 0.4 }),
    frame: plain(0xd8d4c8, 0.55),             // uPVC window frames, yellowed
    darkFrame: plain(0x2b2a28, 0.6, 0.3),
    steel: plain(0xb9bcbf, 0.32, 1.0),
    counter: plain(0x8c8273, 0.6),
    cupboard: pbr('old_wooden_floor_02', { tint: 0x9a8f80 }),
    fabric: plain(0x4d5560, 0.95),
    mattress: plain(0x9e9383, 0.95),
    blanket: plain(0x6b3f33, 0.98),
    card: plain(0x9a7c55, 0.9),
    can: plain(0xa4a8aa, 0.35, 0.9),
    debris: pbr('damaged_plaster', { tint: 0xa8a197 }),
    black: plain(0x111111, 0.9),
  };
}

export const SCALE = {
  floorTile: 1.2, floorConc: 2.0, floorWood: 1.6, wallPaint: 2.2, wallPaper: 1.6, wallTile: 1.0,
  wallPlaster: 2.0, ceiling: 2.0, facade: 3.2, rust: 1.5, cupboard: 1.2, debris: 0.8,
};
