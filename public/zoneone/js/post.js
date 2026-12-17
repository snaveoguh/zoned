import { contours, scenery } from './ink.js';
// ZONE ONE post pipeline (all HDR until the last pass):
//   scene -> hdr (half float, MSAA, depth)
//   volumetrics: raymarch the sun's own depth map through dusty air -> half-res, blurred
//   bloom: 6-level dual filter on the whole image (no threshold, energy conserving)
//   exposure: log-average luminance reduced on the GPU, adapted over time (bodycam AE)
//   final: fog composite, bloom, exposure, AgX, then the bodycam lens: barrel
//          distortion, chromatic fringe, vignette, sensor grain.
//
// Quality (js/quality.js picks the numbers; post.configure() applies them, any time):
//   scale        render scale: every HDR target is scale x the canvas, the final pass resamples to the canvas
//   samples      MSAA of the scene target            fogSteps / fogDiv   ray steps / resolution of the volumetrics
//   bloomLevels  4..6 mips                           ca                  lens fringe: 0 off, 1 cheap, 2 full
//   motionBlur   0..1, camera motion blur from depth reprojection (an extra pass; 0 = the pass doesn't exist)
// post.w / post.h are the INTERNAL size (the HDR targets); post.ow / post.oh the canvas.
// The lens look is post.lens (distort, ca, vig, grain) x post.lensK (the player's "bodycam lens" setting):
// change post.lens.* and call post.applyLens(), don't write those four uniforms yourself.
import * as THREE from 'three';

const VS = 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quadGeo = new THREE.PlaneGeometry(2, 2);
function pass(fs, uniforms, defines) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: 'precision highp float; in vec2 vUv;\nlayout(location = 0) out highp vec4 o;\n' + fs, uniforms, depthTest: false, depthWrite: false });
  if (defines) m.defines = defines;
  const mesh = new THREE.Mesh(quadGeo, m); mesh.frustumCulled = false;
  const s = new THREE.Scene(); s.add(mesh);
  return { m, s, u: m.uniforms };
}
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

const FOG_FS = /* glsl */`
#ifndef STEPS
#define STEPS 40
#endif
uniform sampler2D tDepth, tSun; uniform mat4 invProj, camWorld, sunVP;
uniform vec3 camPos, sunDir, sunCol, ambCol, boxMin, boxMax; uniform float frame, near, far, time, haze;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float dens(vec3 p) {
  bool inside = all(greaterThan(p, boxMin)) && all(lessThan(p, boxMax));
  if (inside) {
    float n = n3(p * 1.7 + vec3(0., time * 0.05, time * 0.03)) * 0.65 + n3(p * 5.3 - time * 0.04) * 0.35;
    return 0.022 * (0.35 + n * 1.3);                // dust hanging in a sealed room
  }
  return haze * exp(-max(p.y, 0.0) / 140.0);   // estate haze, thicker low over the water
}
float hg(float c, float g) { float g2 = g * g; return (1. - g2) / (4. * 3.14159 * pow(1. + g2 - 2. * g * c, 1.5)); }
void main() {
  float d = texture(tDepth, vUv).x;
  vec4 v = invProj * vec4(vUv * 2. - 1., d * 2. - 1., 1.); v /= v.w;
  vec3 wp = (camWorld * v).xyz;
  vec3 rd = normalize(wp - camPos);
  float dist = d >= 1.0 ? 5000.0 : length(wp - camPos);
  float L = min(dist, 34.0);
  float dt = L / float(STEPS);
  float j = ign(gl_FragCoord.xy + frame * 5.588238);
  vec3 S = vec3(0.); float T = 1.0;
  float ph = hg(dot(rd, sunDir), 0.62) * 0.75 + hg(dot(rd, sunDir), -0.2) * 0.25;
  for (int i = 0; i < STEPS; i++) {
    vec3 p = camPos + rd * (float(i) + j) * dt;
    vec4 sp = sunVP * vec4(p, 1.); vec3 s = sp.xyz / sp.w * 0.5 + 0.5;
    float vis = 1.0;
    if (all(greaterThan(s, vec3(0.))) && all(lessThan(s, vec3(1.)))) vis = step(s.z - 0.0015, texture(tSun, s.xy).x);
    float k = dens(p);
    // Low, drifting vapour. The wind shears upper layers while the gate
    // lights colour the haze along the raised streets.
    if(p.y>62.7 && p.y<71. && p.x< -1. && camPos.y>62.7 && camPos.y<71.){
      float plume = n3(p*vec3(.23,.48,.24)+vec3(time*.19,-time*.14,time*.09));
      float mist = .015*smoothstep(.48,.83,plume)*exp(-1.85*(p.y-62.7))*smoothstep(3.,11.,float(i)*dt);
      vec3 tint = mix(vec3(.094,.32,.46),vec3(.68,.19,.082),smoothstep(-.7,.7,sin(.28*p.x+.19*p.z)));
      S += T * tint * mist * dt;
      T *= exp(-mist*dt);
    }
    S += T * k * (vis * sunCol * ph + ambCol) * dt;
    T *= exp(-k * dt);
  }
  if (dist > L) { // the rest of the ray, analytically: distant haze across the estate and the city
    float rest = min(dist, 6000.0) - L;
    float yAvg = camPos.y + rd.y * (L + rest * 0.5);
    float k = haze * exp(-max(yAvg, 0.0) / 140.0) + haze * 0.3;
    // Sample a thin drifting inversion and a second, higher layer of spray.
    // Integrate these separately from the smooth analytic tail.
    float spray = 0.;
    float span = min(rest, 750.);
    for (int i=0; i<5; i++) {
      vec3 p = camPos + rd * (L + span * (float(i) + .5) * .2);
      float belt = exp(-abs(p.y-22.)*.07) + .55*exp(-abs(p.y-102.)*.065);
      spray += belt * n3(p*vec3(.012,.064,.012) + vec3(time*.012,0.,0.));
    }
    float t2 = exp(-k * rest - spray * span * haze * .85);
    S += T * (1. - t2) * (sunCol * ph * 0.9 + ambCol / max(k, 1e-5) * k);
    T *= t2;
  }
  o = vec4(S, T);
}`;

const BLUR_FS = /* glsl */`
uniform sampler2D t; uniform vec2 dir;
void main() { vec4 c = texture(t, vUv) * 0.2270270;
  c += (texture(t, vUv + dir * 1.3846153) + texture(t, vUv - dir * 1.3846153)) * 0.3162162;
  c += (texture(t, vUv + dir * 3.2307692) + texture(t, vUv - dir * 3.2307692)) * 0.0702702;
  o = c; }`;

// One invalid HDR texel can otherwise reach an entire bloom pyramid and
// poison auto-exposure across subsequent frames on floating-point hardware.
const FINITE = /* glsl */`
vec3 finiteLight(vec3 c) {
  if (any(isnan(c)) || any(isinf(c))) return vec3(0.);
  return clamp(c, vec3(0.), vec3(60000.));
}
`;
const DOWN_FS = FINITE + /* glsl */`
uniform sampler2D t; uniform vec2 px; uniform float first;
vec3 s(vec2 uv) { vec3 c = texture(t, uv).rgb; return first > .5 ? min(finiteLight(c), vec3(400.)) : c; }
void main() {
  vec3 c = s(vUv) * 4.0 + s(vUv + vec2(-px.x, -px.y)) + s(vUv + vec2(px.x, -px.y)) + s(vUv + vec2(-px.x, px.y)) + s(vUv + px);
  o = vec4(c / 8.0, texture(t,vUv).a); }`;
const UP_FS = /* glsl */`
uniform sampler2D t, prev; uniform vec2 px;
void main() {
  vec3 c = texture(t, vUv + vec2(-px.x * 2., 0.)).rgb + texture(t, vUv + vec2(px.x * 2., 0.)).rgb
         + texture(t, vUv + vec2(0., -px.y * 2.)).rgb + texture(t, vUv + vec2(0., px.y * 2.)).rgb
         + (texture(t, vUv + vec2(-px.x, px.y)).rgb + texture(t, vUv + px).rgb
         + texture(t, vUv + vec2(px.x, -px.y)).rgb + texture(t, vUv - px).rgb) * 2.0;
  o = vec4(c / 12.0 + texture(prev, vUv).rgb, 1.); }`;

const LUM_FS = FINITE + /* glsl */`
uniform sampler2D t; uniform sampler2D fog; uniform float first;
void main() {
  if (first > .5) { // 64x64 log luminance of the fogged frame, centre weighted (bodycam metering)
    vec3 c = texture(t, vUv).rgb; vec4 f = texture(fog, vUv); c = c * f.a + f.rgb;
    float l = dot(finiteLight(c), vec3(.2126, .7152, .0722));
    float w = 1.0 - smoothstep(0.15, 0.75, length(vUv - .5));
    o = vec4(log(max(l, 1e-4)) * (0.3 + w), 0.3 + w, 0., 1.);
  } else {
    vec2 px = 1.0 / vec2(textureSize(t, 0));
    vec4 a = vec4(0.);
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) a += texture(t, vUv + (vec2(x, y) - 1.5) * px);
    o = a / 16.0;
  }
}`;
const ADAPT_FS = /* glsl */`
uniform sampler2D avg, prev; uniform float dt, ev, speed, init;
void main() {
  vec4 a = texture(avg, vec2(.5));
  float lum = exp(a.x / max(a.y, 1e-4));
  float target = clamp(0.16 / lum * exp2(ev), 0.0002, 60.0);
  float p = texture(prev, vec2(.5)).x;
  float e = init > .5 || isnan(p) || isinf(p) || p <= 0. ? target : exp(mix(log(p), log(target), 1.0 - exp(-dt * speed)));
  o = vec4(e, lum, 0., 1.); }`;

const FINAL_FS = FINITE + /* glsl */`
${contours}
uniform sampler2D tHdr, tFog, tBloom, tExp; uniform float bloomK, time, grain, distort, ca, vig, fade, thirst, hit;
uniform vec2 res;
uniform sampler2D streetDepth;
uniform mat4 streetProj, streetInv;
uniform mat3 streetWorld;
uniform vec3 streetEye;
uniform float streetWet, nightStock, illustrated;
${scenery}
// Split-tone after AgX. Shift blue fluorescents toward verdigris, keep
// sodium lamps and stop lights warm, let the hottest whites go neutral.
vec3 nightPrint(vec3 rgb){
  float y=dot(rgb,vec3(.26,.62,.12));
  float warm=smoothstep(.025,.26,rgb.r-max(rgb.g,rgb.b));
  float paper=smoothstep(.35,.98,y);
  vec3 tint=mix(vec3(.56,1.04,.88),vec3(.81,1.08,.79),smoothstep(.02,.32,y));
  vec3 silver=mix(rgb,vec3(y),.55-.18*warm);
  silver.g+=.27*max(0.,rgb.b-rgb.g)+.17*max(0.,rgb.r-rgb.g);
  silver.b-=.32*max(0.,rgb.b-rgb.g);
  silver*=mix(tint,vec3(1.02,.94,.63),warm);
  return mix(silver*(.77+.27*smoothstep(.006,.23,y)),rgb,paper);
}
// Reconstruct the flat deck in view space. March reflected rays only over
// nearby wet pavement, rejecting foreground silhouettes and screen edges.
float wetNoise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 h=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1031+vec4(i.y,i.y,i.y+1.,i.y+1.)*.1977);
  h=fract((h+19.19)*h*93.13);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
vec3 street(vec2 uv, vec3 base){
  float depth=texture(streetDepth,uv).r;
  vec4 vp=streetInv*vec4(uv*2.-1.,depth*2.-1.,1.);
  vec3 v=vp.xyz/max(vp.w,.00001);
  vec3 pos=streetWorld*v+streetEye;
  float along=dot(pos.xz-vec2(-.3,7.),vec2(-.938,.346));
  if(abs(pos.y-62.75)>.044 || v.z< -32. || along<1. || (along>1360.&&along<1640.))return base;
  float film=wetNoise(pos.xz*.67)+.43*wetNoise(pos.xz*2.4);
  float gloss=smoothstep(.27,.92,film);
  if(gloss<.04)return base;
  vec2 micro=vec2(wetNoise(pos.xz*vec2(29.,9.)),wetNoise(pos.zx*vec2(18.,52.)))-.5;
  vec3 normal=transpose(streetWorld)*normalize(vec3(micro.x*.041,1.,micro.y*.026));
  vec3 dir=reflect(normalize(v),normal);
  float t=.08, last=.045;
  for(int i=0;i<16;i++){
    t=t*1.29+.056;
    vec3 q=v+dir*t;
    vec4 clip=streetProj*vec4(q,1.);
    vec2 u=clip.xy/max(clip.w,.01)*.5+.5;
    vec2 edge=min(u,1.-u);
    if(min(edge.x,edge.y)<.002 || clip.w<.04)break;
    float z=texture(streetDepth,u).r;
    float rz=streetProj[3].z/(2.*z-1.+streetProj[2].z);
    float gap=clip.w-rz;
    if(gap>0. && gap<.14+(t-last)*1.3){
      float fade=smoothstep(.002,.09,min(edge.x,edge.y))*(1.-smoothstep(9.,22.,t));
      float f=1.-clamp(dot(normalize(-v),normal),0.,1.);
      vec3 light=finiteLight(texture(tHdr,u).rgb);
      return mix(base,min(light,vec3(4.)),fade*gloss*(.11+.39*f*f)*streetWet);
    }
    last=t;
  }
  return base;
}
vec3 agx(vec3 c) {
  const mat3 inM = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 outM = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  const float mn = -12.47393, mx = 4.026069;
  c = inM * c; c = clamp(log2(max(c, 1e-10)), mn, mx); c = (c - mn) / (mx - mn);
  vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
  { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = pow(max(c, 0.), vec3(1.28)); l = pow(max(l, 0.), 1.28); c = l + 1.22 * (c - l); }  // a punchier look
  c = outM * c; c = pow(max(vec3(0.), c), vec3(2.2));
  return c;
}
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(0.0031308, c)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 scene(vec2 uv) {
  vec3 c = texture(tHdr, uv).rgb; vec4 f = texture(tFog, uv);
  c = c * f.a + f.rgb;
  c += texture(tBloom, uv).rgb * bloomK;
  return c;
}
void main() {
  vec2 p = vUv * 2. - 1.; float asp = res.x / res.y;
  // Normalize to the longer edge. Limit zoom to the distortion at the
  // shorter edge so the full frame stays in bounds on wide screens.
  vec2 axes = vec2(asp, 1.) / max(asp, 1.);
  vec2 q = p * axes; float r2 = dot(q, q);
  float zoom = min(.6, min(axes.x, axes.y) * min(axes.x, axes.y));
  vec2 uv = (p * (1.0 - distort * r2) * (1.0 + distort * zoom)) * 0.5 + 0.5;   // barrel
  vec2 dir = (uv - .5) * (1.-illustrated) * ca * r2 * (1.-.75*nightStock);
#if CA == 2
  vec3 c = vec3(scene(uv + dir).r, scene(uv).g, scene(uv - dir).b);
#elif CA == 1
  // the cheap fringe: only the sharp image is read three times (fog and bloom are too soft to show one)
  vec4 fg = texture(tFog, uv);
  vec3 c = vec3(texture(tHdr, uv + dir).r, texture(tHdr, uv).g, texture(tHdr, uv - dir).b) * fg.a + fg.rgb + texture(tBloom, uv).rgb * bloomK;
#else
  vec3 c = scene(uv);
#endif
  if(streetWet>0.) c=street(uv,c);
  float e = texture(tExp, vec2(.5)).x;
  c = finiteLight(c) * e;
  // sensor: slight lift in shadows, cooler blacks (cheap CMOS)
  c = agx(c);
  c = mix(c, c * vec3(0.96, 1.0, 1.04), 0.4);
  if(nightStock>0.) c=mix(c,nightPrint(c),nightStock*(1.-.28*illustrated));
  if(illustrated>.5 && texture(tHdr,uv).a>=0.) c=paintedWorld(uv,c);
  c=inkLine(tHdr,uv,c);
  float vg = 1. - smoothstep(0.25, 1.25, length(p * vec2(1., 1.15)));
  c *= mix(1.0, vg, vig);
  // thirst: the edges of your vision going grey and soft
  c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), thirst * (1.0 - vg) * 0.8);
  c *= 1.0 - hit;
  vec3 g = vec3(hash(vUv * res + time * 61.0), hash(vUv * res + time * 47.0 + 3.1), hash(vUv * res - time * 53.0)) - 0.5;
  float lumg = dot(c, vec3(.3, .6, .1));
  // Bound grain in display space. Linear noise used to clip individual
  // shadow channels to black before the sRGB transfer amplified the rest.
  c = srgb(clamp(c, 0., 1.));
  c += mix(vec3(g.x), g, .22) * grain * (1.-.76*illustrated) * (1.-.56*nightStock) * (0.35 + 0.65 * (1.0 - lumg));
  c = clamp(c, 0., 1.) * (1.0 - fade);
  o = vec4(c, 1.);
}`;

// camera motion blur: where each pixel was last frame (its depth, reprojected), blurred along the way there
const MBLUR_FS = /* glsl */`
uniform sampler2D t, tDepth; uniform mat4 invProj, camWorld, prevVP; uniform float k, frame;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  float d = texture(tDepth, vUv).x;
  vec4 v = invProj * vec4(vUv * 2. - 1., d * 2. - 1., 1.); v /= v.w;
  vec4 pc = prevVP * (camWorld * v);
  vec2 vel = (vUv - (pc.xy / pc.w * .5 + .5)) * k;
  if (pc.w <= 0.) vel = vec2(0.);
  float len = length(vel);
  vel *= min(1., 0.045 / max(len, 1e-6));          // never more than 4.5% of the screen
  float j = ign(gl_FragCoord.xy + frame * 3.71);
  vec3 c = vec3(0.);
  for (int i = 0; i < 8; i++) c += texture(t, vUv - vel * ((float(i) + j) / 8.0 - 0.5)).rgb;
  o = vec4(c / 8.0, texture(t,vUv).a);
}`;

export class Post {
  constructor(renderer, { samples = 4, scale = 1, fogSteps = 40, fogDiv = 2, bloomLevels = 6, ca = 2, motionBlur = 0 } = {}) {
    this.r = renderer; this.samples = samples;
    this.scale = scale; this.fogSteps = fogSteps; this.fogDiv = fogDiv; this.levels = bloomLevels; this.ca = ca; this.motionBlur = motionBlur;
    this.lens = { distort: 0.11, ca: 0.006, vig: 0.55, grain: 0.035 }; this.lensK = 1;
    this.evBias = 0;                 // the player's brightness setting + photo mode, on top of post.ev
    this.prof = null;                // { start(), mark(name) }: the perf overlay times each stage through it
    this.stats = { sceneCalls: 0, sceneTris: 0 };
    this.prevVP = new THREE.Matrix4(); this.hasPrev = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fog = pass(FOG_FS, {
      tDepth: { value: null }, tSun: { value: null }, invProj: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() },
      sunVP: { value: new THREE.Matrix4() }, camPos: { value: new THREE.Vector3() }, sunDir: { value: new THREE.Vector3() },
      sunCol: { value: new THREE.Vector3() }, ambCol: { value: new THREE.Vector3() }, boxMin: { value: new THREE.Vector3() },
      boxMax: { value: new THREE.Vector3() }, frame: { value: 0 }, near: { value: 0.05 }, far: { value: 6000 }, time: { value: 0 }, haze: { value: 0.00028 },
    }, { STEPS: fogSteps });
    this.blur = pass(BLUR_FS, { t: { value: null }, dir: { value: new THREE.Vector2() } });
    this.down = pass(DOWN_FS, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = pass(UP_FS, { t: { value: null }, prev: { value: null }, px: { value: new THREE.Vector2() } });
    this.lum = pass(LUM_FS, { t: { value: null }, fog: { value: null }, first: { value: 0 } });
    this.adapt = pass(ADAPT_FS, { avg: { value: null }, prev: { value: null }, dt: { value: 0 }, ev: { value: 0 }, speed: { value: 1.4 }, init: { value: 1 } });
    this.final = pass(FINAL_FS, {
      illustrated: { value: new URLSearchParams(globalThis.location?.search).get("style") === "classic" ? 0 : 1 },
      streetDepth: { value: null }, streetEye: {value:new THREE.Vector3()}, streetWorld:{value:new THREE.Matrix3()},
      streetProj:{value:new THREE.Matrix4()}, streetInv:{value:new THREE.Matrix4()}, streetWet:{value:0}, nightStock:{value:0},
      tHdr: { value: null }, tFog: { value: null }, tBloom: { value: null }, tExp: { value: null }, bloomK: { value: 0.03 },
      time: { value: 0 }, grain: { value: 0.035 }, distort: { value: 0.11 }, ca: { value: 0.006 }, vig: { value: 0.55 },
      fade: { value: 0 }, thirst: { value: 0 }, hit: { value: 0 }, res: { value: new THREE.Vector2() },
    }, { CA: ca });
    this.mblur = pass(MBLUR_FS, { t: { value: null }, tDepth: { value: null }, invProj: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() },
      prevVP: { value: new THREE.Matrix4() }, k: { value: 0 }, frame: { value: 0 } });
    this.lumRTs = [rt(64, 64), rt(16, 16), rt(4, 4), rt(1, 1)];
    this.expRT = [rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })];
    this.expI = 0; this.frame = 0; this.ev = 0;
  }
  // w, h: the canvas (drawing buffer) in pixels. The HDR targets are `scale` times that.
  setSize(w, h) {
    this.ow = w; this.oh = h;
    w = this.w = Math.max(1, Math.round(w * this.scale)); h = this.h = Math.max(1, Math.round(h * this.scale));
    this.hdr?.dispose();
    const depth = new THREE.DepthTexture(w, h); depth.type = THREE.FloatType;
    this.hdr = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.samples, depthTexture: depth, minFilter: THREE.LinearFilter });
    const hw = Math.max(1, Math.floor(w / this.fogDiv)), hh = Math.max(1, Math.floor(h / this.fogDiv));
    this.fogA?.dispose(); this.fogB?.dispose();
    this.fogA = rt(hw, hh); this.fogB = rt(hw, hh);
    this.bloomD?.forEach((t) => t.dispose()); this.bloomU?.forEach((t) => t.dispose());
    this.bloomD = []; this.bloomU = [];
    let bw = w, bh = h;
    for (let i = 0; i < this.levels; i++) { bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); this.bloomD.push(rt(bw, bh)); this.bloomU.push(rt(bw, bh)); }
    this.mbRT?.dispose(); this.mbRT = this.motionBlur > 0 ? rt(w, h) : null;
    this.final.u.res.value.set(this.ow, this.oh);
    this.hasPrev = false;
  }
  // Change the quality at run time. Only what differs is rebuilt (targets on a size / sample change, a
  // shader on a step-count / fringe change). Returns true if the render targets were rebuilt.
  configure({ samples, scale, fogSteps, fogDiv, bloomLevels, ca, motionBlur } = {}) {
    let size = false;
    if (samples != null && samples !== this.samples) { this.samples = samples; size = true; }
    if (scale != null && Math.abs(scale - this.scale) > 1e-4) { this.scale = scale; size = true; }
    if (fogDiv != null && fogDiv !== this.fogDiv) { this.fogDiv = fogDiv; size = true; }
    if (bloomLevels != null && bloomLevels !== this.levels) { this.levels = Math.max(2, Math.min(6, bloomLevels)); size = true; }
    if (motionBlur != null && motionBlur !== this.motionBlur) { if ((motionBlur > 0) !== (this.motionBlur > 0)) size = true; this.motionBlur = motionBlur; }
    if (fogSteps != null && fogSteps !== this.fogSteps) { this.fogSteps = fogSteps; this.fog.m.defines.STEPS = fogSteps; this.fog.m.needsUpdate = true; }
    if (ca != null && ca !== this.ca) { this.ca = ca; this.final.m.defines.CA = ca; this.final.m.needsUpdate = true; }
    if (size && this.ow) this.setSize(this.ow, this.oh);
    return size;
  }
  setScale(scale) { return this.configure({ scale }); }
  // the bodycam lens: post.lens x post.lensK (0 = a clean lens)
  applyLens() {
    const u = this.final.u, l = this.lens, k = this.lensK;
    u.distort.value = l.distort * k; u.ca.value = l.ca * k; u.vig.value = l.vig * Math.min(1.25, 0.35 + 0.65 * k) * (k > 0 ? 1 : 0); u.grain.value = l.grain * k;
  }
  _draw(p, target) { this.r.setRenderTarget(target); this.r.render(p.s, this.cam); }

  render(scene, camera, sun, dt, time) {
    const r = this.r, P = this.prof;
    P && P.start();
    r.setRenderTarget(this.hdr); r.render(scene, camera);
    this.stats.sceneCalls = r.info.render.calls; this.stats.sceneTris = r.info.render.triangles;
    P && P.mark('scene');
    // camera motion blur (only when it is switched on)
    let hdrTex = this.hdr.texture;
    if (this.mbRT) {
      const m = this.mblur.u;
      if (this.hasPrev && dt > 0) {
        m.t.value = this.hdr.texture; m.tDepth.value = this.hdr.depthTexture; m.invProj.value.copy(camera.projectionMatrixInverse);
        m.camWorld.value.copy(camera.matrixWorld); m.prevVP.value.copy(this.prevVP); m.frame.value = this.frame;
        m.k.value = this.motionBlur * Math.min(1, 0.0167 / dt) * 0.9;      // a fixed shutter: at low frame rates the blur doesn't grow
        this._draw(this.mblur, this.mbRT); hdrTex = this.mbRT.texture;
      }
      this.prevVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.hasPrev = true;
      P && P.mark('motion blur');
    }
    // volumetrics
    const f = this.fog.u;
    f.tDepth.value = this.hdr.depthTexture; f.tSun.value = sun.depthTex;
    f.invProj.value.copy(camera.projectionMatrixInverse); f.camWorld.value.copy(camera.matrixWorld);
    f.sunVP.value.copy(sun.vp); f.camPos.value.copy(camera.position); f.sunDir.value.copy(sun.dir);
    f.sunCol.value.copy(sun.fogCol); f.ambCol.value.copy(sun.ambCol); f.frame.value = this.frame++; f.time.value = time;
    this._draw(this.fog, this.fogA);
    P && P.mark('fog');
    this.blur.u.t.value = this.fogA.texture; this.blur.u.dir.value.set(1 / this.fogA.width, 0); this._draw(this.blur, this.fogB);
    this.blur.u.t.value = this.fogB.texture; this.blur.u.dir.value.set(0, 1 / this.fogA.height); this._draw(this.blur, this.fogA);
    P && P.mark('fog blur');
    // bloom
    const n = this.levels;
    let src = hdrTex, sw = this.w, shh = this.h;
    for (let i = 0; i < n; i++) {
      this.down.u.t.value = src; this.down.u.px.value.set(1 / sw, 1 / shh); this.down.u.first.value = i === 0 ? 1 : 0;
      this._draw(this.down, this.bloomD[i]); src = this.bloomD[i].texture; sw = this.bloomD[i].width; shh = this.bloomD[i].height;
    }
    let prev = this.bloomD[n - 1].texture;
    for (let i = n - 2; i >= 0; i--) {
      this.up.u.t.value = prev; this.up.u.prev.value = this.bloomD[i].texture;
      this.up.u.px.value.set(1 / this.bloomD[i + 1].width, 1 / this.bloomD[i + 1].height);
      this._draw(this.up, this.bloomU[i]); prev = this.bloomU[i].texture;
    }
    P && P.mark('bloom');
    // exposure
    this.lum.u.first.value = 1; this.lum.u.t.value = hdrTex; this.lum.u.fog.value = this.fogA.texture;
    this._draw(this.lum, this.lumRTs[0]);
    this.lum.u.first.value = 0;
    for (let i = 1; i < 4; i++) { this.lum.u.t.value = this.lumRTs[i - 1].texture; this._draw(this.lum, this.lumRTs[i]); }
    const a = this.adapt.u, pi = this.expI, ni = 1 - pi;
    a.avg.value = this.lumRTs[3].texture; a.prev.value = this.expRT[pi].texture; a.dt.value = dt; a.ev.value = this.ev + this.evBias + (this.quay || 0) * (-2.06 - this.ev);
    this._draw(this.adapt, this.expRT[ni]); a.init.value = 0; this.expI = ni;
    P && P.mark('exposure');
    // final
    const u = this.final.u;
    u.nightStock.value = this.nightStock || 0;
    u.streetDepth.value = this.hdr.depthTexture;
    u.streetEye.value.copy(camera.position);
    u.streetWorld.value.setFromMatrix4(camera.matrixWorld);
    u.streetProj.value.copy(camera.projectionMatrix);
    u.streetInv.value.copy(camera.projectionMatrixInverse);
    u.streetWet.value = camera.position.x < -.3 && camera.position.y>62.77 && camera.position.y<69 && this.reflections!==false ? 1 : 0;
    u.tHdr.value = hdrTex; u.tFog.value = this.fogA.texture; u.tBloom.value = this.bloomU[0].texture;
    u.tExp.value = this.expRT[ni].texture; u.time.value = time;
    this._draw(this.final, null);
    P && P.mark('final');
  }
}
