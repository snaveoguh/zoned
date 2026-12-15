import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Mirror index.html's import map without installing another Three build.
const base = new URL('../../../public/zoneone/vendor/', import.meta.url).href;
register(
  'data:text/javascript,' +
    encodeURIComponent(`
  export function resolve(id,ctx,next){
    if(id==='three')return next('${base}three.module.min.js',ctx);
    if(id.startsWith('three/addons/'))return next('${base}'+id.slice(6),ctx);
    return next(id,ctx);
  }
`),
);
const T = await import('three');
const { point, coords, quarterClamp, gates, quarters } =
  await import('../../../public/zoneone/js/features/route/path.js');
const { targetAt, zipPoint } =
  await import('../../../public/zoneone/js/features/grapple.js');
const { getSystem } = await import('../../../public/zoneone/js/systems.js');
const { makeControls } = await import('../../../public/zoneone/js/ctx.js');
const up = new T.Vector3(0, 1, 0);
function line(s, x, bracket, c = 24) {
  const feet = point(s, x);
  const eye = feet.clone().addScaledVector(up, 1.66);
  const aim = point(s + (c === 24 ? 1 : -1) * 1.51, bracket).addScaledVector(
    up,
    3.72,
  );
  return { feet, eye, aim, look: aim.clone().sub(eye).normalize() };
}

test('All market arcades have a reversible, gate-local crossing inside the walkable deck', () => {
  for (const q of quarters)
    for (const c of [24, 46, 70]) {
      const s = q + c,
        paid = gates.filter((g) => g < s).length;
      for (const dir of [-1, 1])
        for (const [a, b, target] of [
          [0, 11.57, 14],
          [14, 25.52, 28],
          [28, 11.57, 14],
          [14, 4.46, 1.8],
        ]) {
          const { feet, eye, look } = line(s, dir * a, dir * b, c);
          const dest = targetAt(feet, eye, look, paid);
          assert.equal(dest?.lateral, target * dir);
          if (paid) assert.equal(targetAt(feet, eye, look, paid - 1), null);
          const from = coords(feet);
          for (let i = 0; i <= 20; i++) {
            const pos = zipPoint(from, dest, i / 20);
            const p = coords(pos),
              safe = quarterClamp(p.s, p.lateral);
            assert.ok(
              Math.abs(p.s - s) < 1e-6 &&
                Math.abs(p.lateral - safe.lateral) < 1e-6,
            );
            assert.ok(pos.y >= feet.y && pos.y <= feet.y + 1.001);
            if (i === 20)
              assert.ok(pos.distanceTo(point(s, dir * target)) < 1e-5);
          }
        }
    }
});

test('No targeting from a side room, gate, flood, exit, or away from markers', () => {
  for (const s of [0, 9, 21, 35, 58, 76, ...gates]) {
    const { feet, eye, look } = line(s, 0, 11.57);
    assert.equal(targetAt(feet, eye, look, 4), null);
  }
  const { feet, eye, look } = line(24, 0, 11.57);
  assert.equal(targetAt(feet, eye, up, 0), null);
  feet.y = 0.34;
  assert.equal(targetAt(feet, eye, look, 0), null);
});

test('The feature owns a temporary control lock, shows a tether and releases on landing or restart', () => {
  const { feet, eye, aim } = line(24, 0, 11.57);
  const events = {};
  const p = {
    pos: feet,
    mode: 'fp',
    grounded: true,
    vel: new T.Vector3(),
    yaw: 0,
  };
  const ctx = {
    player: p,
    controls: makeControls(p),
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(),
    layers: { EXTERIOR: 2 },
    state: { route: { paid: 0 } },
    hud: { toast() {}, addKeyHint() {} },
    run: { active: true },
    events: {
      on(key, cb) {
        events[key] = cb;
        return () => delete events[key];
      },
    },
  };
  ctx.camera.position.copy(eye);
  ctx.camera.lookAt(aim);
  ctx.controls._wake();
  const sys = getSystem('grapple');
  sys.init(ctx);
  sys.update(ctx, 0.016);
  assert.ok(ctx.state.grapple.ready);
  p.bicycle = {};
  assert.equal(sys.onKey(ctx, { code: 'KeyR' }), false);
  delete p.bicycle;
  assert.ok(sys.onKey(ctx, { code: 'KeyR' }));
  sys.update(ctx, 0.29);
  assert.ok(
    !p.enabled &&
      ctx.scene.getObjectByName('Arc tether').visible &&
      !p.grounded,
  );
  sys.update(ctx, 1.5);
  assert.ok(p.enabled && p.grounded && p.pos.distanceTo(point(24, 14)) < 1e-6);
  ctx.camera.lookAt(line(24, 14, 25.52).aim);
  assert.ok(sys.onKey(ctx, { code: 'Pad4' }));
  events['run:started']();
  assert.ok(p.enabled && !ctx.state.grapple.active);
  sys.dispose();
  assert.equal(ctx.scene.children.length, 0);
});
