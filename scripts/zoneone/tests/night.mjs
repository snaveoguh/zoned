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
const { mirror } =
  await import('../../../public/zoneone/js/features/night/mirror.js');
const { bays, names } =
  await import('../../../public/zoneone/js/features/night/shops.js');
test('Street reflection reprojects the road in both directions and restores the renderer', () => {
  const scene = new T.Group();
  scene.position.set(5100, 3, 5100);
  const camera = new T.PerspectiveCamera(72, 16 / 9, 0.05, 1500);
  const original = {},
    renderer = {
      target: original,
      autoClear: false,
      color: new T.Color(0xff3000),
      alpha: 0.5,
      getRenderTarget() {
        return this.target;
      },
      setRenderTarget(t) {
        this.target = t;
      },
      getClearAlpha() {
        return this.alpha;
      },
      getClearColor(c) {
        return c.copy(this.color);
      },
      setClearColor(c, a) {
        this.color.set(c);
        this.alpha = a;
      },
      render(root, cam) {
        assert.equal(root, scene);
        assert.ok(cam.position.y < 3);
      },
    };
  const pass = mirror({ renderer, camera, quality: { low: true } }, scene);
  for (const dir of [-1, 1]) {
    camera.position.set(5108, 4.7, 5101);
    camera.lookAt(5108 + dir * 12, 4.9, 5100);
    camera.updateMatrixWorld();
    pass.draw();
    const p = new T.Vector3(5108 + dir * 6, 3.025, 5100);
    const uv = p.clone().applyMatrix4(pass.matrix);
    const screen = p.clone().project(camera);
    // Reflecting the camera up vector reverses horizontal handedness in the target.
    assert.ok(Math.abs(uv.x - (1 - screen.x) * 0.5) < 1e-6);
    assert.ok(Math.abs(uv.y - (screen.y + 1) * 0.5) < 1e-6);
  }
  renderer.render = () => {
    throw Error('interrupt');
  };
  assert.throws(() => pass.draw(), /interrupt/);
  assert.equal(renderer.target, original);
  assert.equal(renderer.alpha, 0.5);
  assert.equal(renderer.autoClear, false);
  assert.equal(renderer.color.getHex(), 0xff3000);
  pass.dispose();
});
test('Both cross streets are left open and each shop has a distinct entrance', () => {
  assert.equal(bays.length, 26);
  assert.equal(new Set(names).size, bays.length);
  for (const { x, start, end } of bays) {
    assert.ok(x > start + 1 && x < end - 1);
    for (const lane of [36, 72])
      assert.ok(end <= lane - 2 || start >= lane + 2);
  }
});
