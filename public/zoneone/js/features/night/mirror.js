import * as T from 'three';

// Render just this block into a low resolution HDR buffer from below the road.
// The usual world, water, GI and screen passes never recurse into the reflection.
export function mirror(ctx, buildings) {
  const target = new T.WebGLRenderTarget(
    ctx.quality.low ? 448 : 768,
    ctx.quality.low ? 252 : 432,
    { type: T.HalfFloatType },
  );
  const cam = new T.PerspectiveCamera(),
    matrix = new T.Matrix4();
  const here = new T.Vector3(),
    look = new T.Vector3(),
    color = new T.Color();
  const r = ctx.renderer;
  return {
    matrix,
    map: target.texture,
    draw() {
      const src = ctx.camera;
      buildings.updateWorldMatrix(true, true);
      buildings.getWorldPosition(here);
      src.getWorldPosition(cam.position);
      cam.position.y = 2 * (here.y + 0.025) - cam.position.y;
      src.getWorldDirection(look);
      look.y *= -1;
      cam.up.set(0, 1, 0).applyQuaternion(src.quaternion);
      cam.up.y *= -1;
      cam.lookAt(look.add(cam.position));
      cam.layers.mask = src.layers.mask;
      cam.projectionMatrix.copy(src.projectionMatrix);
      cam.projectionMatrixInverse.copy(src.projectionMatrixInverse);
      cam.updateMatrixWorld();
      matrix
        .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(cam.projectionMatrix)
        .multiply(cam.matrixWorldInverse);
      const old = r.getRenderTarget(),
        alpha = r.getClearAlpha(),
        auto = r.autoClear;
      r.getClearColor(color);
      try {
        r.setRenderTarget(target);
        r.setClearColor(0x213449, 1);
        r.autoClear = true;
        r.render(buildings, cam);
      } finally {
        r.autoClear = auto;
        r.setClearColor(color, alpha);
        r.setRenderTarget(old);
      }
    },
    dispose() {
      target.dispose();
    },
  };
}
