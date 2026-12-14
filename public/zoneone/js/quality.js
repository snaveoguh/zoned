// ZONE ONE · quality tiers, the auto-detect and the dynamic-resolution controller.
//
// STATUS (2026-12-14, paused): written, NOT wired in yet. Nothing imports this file; the game runs as before.
// docs/zoneone/core.md "Work in progress" says what is left to wire it up.
//
// Pure logic: no three, no DOM at module level, so node can test it (scripts/zoneone/tests/quality.mjs).
// main.js resolves ONE tier at boot (URL > settings > auto-detect) and hands the numbers to the renderer,
// the post chain (post.js) and the light bake. docs/zoneone/core.md has the measured cost of each tier.
//
// `high` is exactly the pipeline the demo shipped with (dpr cap 1.5, 4x MSAA, 4096 shadows, 40 fog steps,
// 546 probes): nothing changes for a machine that could already run it.

export const TIER_IDS = ['low', 'medium', 'high', 'ultra'];

// dpr       cap on devicePixelRatio          scale    render scale (internal pixels per canvas pixel, each axis)
// minScale  the dynamic resolution's floor   msaa     samples of the HDR scene target
// shadow    the sun's shadow map (px)        shadowEvery  redraw the sun's shadow map every Nth frame
// aniso     anisotropic filtering            fogSteps / fogDiv  volumetric ray steps / resolution divisor
// bloom     bloom mip levels                 ca       lens fringe: 0 off, 1 cheap (5 reads), 2 full (9 reads)
// sunDepth  the light shafts' depth map      envSize  the flat's reflection cube
// torch     the torch's shadow map (0 = the torch casts no shadows)
// gi        probe spacing (m), probe cube size (px), bounces
// tex       'full' = the 1k scans, 'half' = the 512 px set (a quarter of the memory and the download)
export const TIERS = {
  low: { label: 'LOW', dpr: 1, scale: 0.7, minScale: 0.5, msaa: 0, shadow: 1024, shadowEvery: 2, aniso: 2, fogSteps: 12, fogDiv: 3, bloom: 4, ca: 0, sunDepth: 1024, envSize: 128, torch: 0, gi: { spacing: [1.5, 1.25, 1.5], cube: 12, bounces: 2 }, tex: 'half' },
  medium: { label: 'MEDIUM', dpr: 1, scale: 0.85, minScale: 0.6, msaa: 2, shadow: 2048, shadowEvery: 1, aniso: 4, fogSteps: 20, fogDiv: 2, bloom: 5, ca: 1, sunDepth: 2048, envSize: 256, torch: 512, gi: { spacing: [1.2, 1.0, 1.2], cube: 16, bounces: 3 }, tex: 'full' },
  high: { label: 'HIGH', dpr: 1.5, scale: 1, minScale: 0.7, msaa: 4, shadow: 4096, shadowEvery: 1, aniso: 16, fogSteps: 40, fogDiv: 2, bloom: 6, ca: 2, sunDepth: 2048, envSize: 256, torch: 512, gi: { spacing: [0.95, 0.85, 0.95], cube: 20, bounces: 3 }, tex: 'full' },
  ultra: { label: 'ULTRA', dpr: 2, scale: 1, minScale: 0.8, msaa: 4, shadow: 4096, shadowEvery: 1, aniso: 16, fogSteps: 64, fogDiv: 2, bloom: 6, ca: 2, sunDepth: 4096, envSize: 512, torch: 1024, gi: { spacing: [0.8, 0.75, 0.8], cube: 24, bounces: 4 }, tex: 'full' },
};
// ?gi=fast (every test and screenshot script uses it): a coarse one-bounce bake, whatever the tier
export const GI_FAST = { spacing: [2.2, 1.7, 2.2], cube: 10, bounces: 1 };

// The GPU's name -> a tier. `s` is WEBGL_debug_renderer_info's unmasked renderer string (ANGLE wraps it:
// "ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)"). A guess that errs low:
// the dynamic resolution then finds the real headroom, and Settings > Graphics overrides it.
export function detectTier(s, { mobile = false } = {}) {
  const r = String(s || '').toLowerCase();
  const out = (tier, why) => ({ tier, why });
  if (!r) return out(mobile ? 'low' : 'medium', 'unknown GPU');
  if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(r)) return out('low', 'software rendering');
  if (mobile || /adreno|mali|powervr|videocore|apple gpu|apple a\d/.test(r)) return out(/apple/.test(r) ? 'medium' : 'low', 'mobile GPU');
  if (/apple m\d/.test(r)) return out(/ (max|ultra)\b/.test(r) ? 'ultra' : 'high', 'Apple silicon');
  let m;
  if ((m = r.match(/(rtx|gtx|gt|mx|quadro|titan)\s*([a-z]*)\s*(\d{3,4})?/)) && /nvidia|geforce|quadro|titan/.test(r)) {
    const fam = m[1], n = +(m[3] || 0);
    if (fam === 'rtx') return out(n >= 3070 || (n >= 2080 && n < 3000) || /rtx a[456]\d{3}/.test(r) ? 'ultra' : 'high', 'NVIDIA RTX');
    if (fam === 'titan') return out('ultra', 'NVIDIA Titan');
    if (fam === 'gtx') return out(n >= 1050 || (n >= 970 && n < 1000) ? 'high' : 'medium', 'NVIDIA GTX');
    if (fam === 'quadro') return out('medium', 'NVIDIA Quadro');
    return out(n >= 450 && fam === 'mx' ? 'medium' : 'low', 'NVIDIA entry level');
  }
  if (/nvidia|geforce/.test(r)) return out('medium', 'NVIDIA');
  if (/radeon|amd|ati /.test(r)) {
    if ((m = r.match(/rx\s*(\d{3,4})/))) { const n = +m[1]; return out(n >= 6700 || (n >= 5700 && n < 6000) ? 'ultra' : n >= 470 ? 'high' : 'medium', 'AMD Radeon RX'); }
    if (/radeon pro|firepro/.test(r)) return out('medium', 'AMD Radeon Pro');
    if (/(6[0-9]0m|7[0-9]0m|8[0-9]0m)/.test(r)) return out('medium', 'AMD integrated');
    if (/vega|radeon\(tm\) graphics|radeon graphics/.test(r)) return out('low', 'AMD integrated');
    return out('medium', 'AMD');
  }
  if (/intel/.test(r)) {
    if (/arc/.test(r)) return out('high', 'Intel Arc');
    if (/iris.*xe|iris\(r\) xe|iris plus|iris pro|uhd graphics 7[0-9]{2}/.test(r)) return out('medium', 'Intel Iris / UHD 7xx');
    return out('low', 'Intel integrated');
  }
  return out('medium', 'unknown GPU');
}

const num = (v, lo, hi) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : null);

// The tier and its numbers for this page view.
//   q        ?q= from the URL: 'low' | 'medium' | 'high' | 'ultra' | 'auto' | null
//   fast     ?gi=fast
//   dpr      ?dpr= (a number) or null
//   get      (id) => the player's setting, or undefined (settings.js)
//   gpu      the unmasked renderer string
//   robot    navigator.webdriver: a test or a screenshot script. Auto then means `high`, the reference
//            pipeline, and the resolution never moves by itself, so a headless shot is what it always was.
export function resolveQuality({ q = null, fast = false, dpr = null, get = () => undefined, gpu = '', mobile = false, robot = false } = {}) {
  let tier, why, auto = false;
  const preset = get('gfx.preset');
  if (TIERS[q]) { tier = q; why = '?q=' + q; }
  else if (q !== 'auto' && TIERS[preset]) { tier = preset; why = 'settings'; }
  else if (robot && q !== 'auto') { tier = 'high'; why = 'automation (the reference pipeline)'; auto = true; }
  else { ({ tier, why } = detectTier(gpu, { mobile })); auto = true; }
  const t = TIERS[tier];
  const out = { tier, why, auto, gpu, ...t, gi: fast ? { ...GI_FAST } : { ...t.gi, spacing: [...t.gi.spacing] }, fast, low: tier === 'low' };
  // the player's own overrides (Settings > Graphics). 'preset' / undefined = what the tier says.
  const pick = (id, ok) => { const v = get(id); return v != null && v !== 'preset' && ok(v) ? v : undefined; };
  const msaa = pick('gfx.msaa', (v) => [0, 2, 4].includes(+v)); if (msaa != null) out.msaa = +msaa;
  const shadow = pick('gfx.shadow', (v) => [1024, 2048, 4096].includes(+v)); if (shadow != null) out.shadow = +shadow;
  const fog = pick('gfx.fog', (v) => !!TIERS[v]); if (fog != null) { out.fogSteps = TIERS[fog].fogSteps; out.fogDiv = TIERS[fog].fogDiv; }
  const scale = num(pick('gfx.scale', (v) => +v > 0), 0.5, 1); if (scale != null) out.scale = scale;
  if (dpr != null && Number.isFinite(+dpr) && +dpr > 0) out.dpr = +dpr;
  // Dynamic resolution: on unless the player turned it off, a test is driving, or the scale was pinned.
  const dyn = get('gfx.dynres');
  out.dynres = !robot && dyn !== false && scale == null;
  out.minScale = Math.min(out.scale, t.minScale);
  return out;
}

// Dynamic resolution: feed it every frame's wall time (ms); it answers a new render scale when the scale
// should change, else null. Steps of 0.1, judged over half-second windows, with a cool-down, so the render
// targets are rebuilt a few times a minute at most (never per frame).
//   * over budget -> one step down (two when far over).
//   * comfortably under budget (a 120 Hz screen shows it) -> a step up after 3 s.
//   * exactly on budget for 4 s (a 60 Hz screen at vsync: no headroom is visible) -> try a step up; if that
//     misses, come straight back and wait twice as long before the next try (up to a minute).
export function makeDynRes({ min = 0.5, max = 1, scale = max, target = 60, step = 0.1 } = {}) {
  let acc = 0, n = 0, under = 0, stable = 0, probing = 0, wait = 8, hold = 0;
  const budget = 1000 / target;
  const clampS = (s) => Math.min(max, Math.max(min, Math.round(s * 100) / 100));
  const d = {
    get scale() { return scale; },
    get min() { return min; },
    get max() { return max; },
    get target() { return target; },
    reset(s = scale) { scale = clampS(s); acc = n = under = stable = probing = hold = 0; },
    sample(ms) {
      if (!(ms > 0) || ms > 1000) return null;          // a hitch (a tab switch, a bake slice): not the GPU's doing
      acc += ms; n++;
      if (acc < 500) return null;
      const avg = acc / n; acc = 0; n = 0;
      if (hold > 0) { hold--; return null; }            // just changed: let it settle
      const set = (s) => { const v = clampS(s); if (v === scale) return null; scale = v; hold = 1; return v; };
      if (avg > budget * 1.12) {
        under = 0; stable = 0;
        if (probing > 0) { probing = 0; wait = Math.min(120, wait * 2); }   // the try missed: back off
        return set(scale - (avg > budget * 1.6 ? step * 2 : step));
      }
      if (probing > 0) { if (--probing === 0) wait = 8; }                     // the try held: it's the new normal
      if (avg < budget * 0.82) { stable = 0; if (++under >= 6) { under = 0; return set(scale + step); } return null; }
      under = 0;
      if (scale < max && ++stable >= wait) { stable = 0; probing = 3; return set(scale + step); }
      return null;
    },
  };
  return d;
}

// "1344 x 756" for a canvas of w x h device pixels at a render scale
export function internalSize(w, h, scale) { return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))]; }
