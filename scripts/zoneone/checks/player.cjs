// Exercise both cameras and the real sink interaction on a fresh run.
module.exports = async ({ page, frames, expect, setView }) => {
  await page.waitForFunction(() => __z1.ctx.state.worker?.ready, null, {
    timeout: 90000,
  });
  // Inject invalid HDR channels into the live downsampler. Check that
  // the bad sample cannot poison a wider bloom level.
  expect(
    await page.evaluate(async () => {
      const T = await import('three');
      const { post, renderer } = __z1;
      const src = new T.DataTexture(
        new Float32Array([NaN, Infinity, -Infinity, 1]),
        1,
        1,
        T.RGBAFormat,
        T.FloatType,
      );
      src.needsUpdate = true;
      const target = new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthBuffer: false,
      });
      const u = post.down.u;
      const prev = [u.t.value, u.first.value, renderer.getRenderTarget()];
      const channels = new Uint16Array(4);
      try {
        u.t.value = src;
        u.first.value = 1;
        post._draw(post.down, target);
        renderer.readRenderTargetPixels(target, 0, 0, 1, 1, channels);
        return (
          channels[3] === 0x3c00 && channels.slice(0, 3).every((x) => x === 0)
        );
      } finally {
        u.t.value = prev[0];
        u.first.value = prev[1];
        renderer.setRenderTarget(prev[2]);
        src.dispose();
        target.dispose();
      }
    }),
    'Invalid HDR samples stay out of the bloom pyramid',
  );
  await page.keyboard.press('KeyV');
  await frames(3);
  expect(
    await page.evaluate(() => {
      const m = __z1.scene.getObjectByName('Worker');
      return (
        __z1.player.mode === 'tp' &&
        m.getObjectByName('Face').visible &&
        m.getObjectByName('Hands').isSkinnedMesh &&
        !__z1.player.body.g.visible
      );
    }),
    'A skinned body replaces the mannequin in third person',
  );
  expect(
    await page.evaluate(() => {
      const { geometry, skeleton } = __z1.scene.getObjectByName('Canvas');
      const { position, skinIndex, color } = geometry.attributes;
      const sleeves = new Set();
      const hem = new Set();
      for (let i = 0; i < position.count; i++) {
        const name = skeleton.bones[skinIndex.getX(i)].name;
        const x = position.getX(i);
        const y = position.getY(i);
        if (
          name === 'Spine' &&
          y < 0.83 &&
          Math.abs(x) > 0.08 && position.getZ(i)<-.11 &&
          color.getY(i) < .12
        )
          hem.add(Math.sign(x));
        if (
          (name === 'LShoulder' || name === 'RShoulder') &&
          y < 1.115 && Math.abs(x) > .214
        )
          sleeves.add(name);
      }
      return hem.size === 2 && sleeves.size === 2 && __z1.ctx.state.worker.outfit === 'ink';
    }),
    'Both shirt tails hang behind the hips, both torn sleeves reach the elbows and the cap is fitted',
  );
  await page.keyboard.press('KeyV');
  // A barrel crop used to paint the centre of each wide edge solid black.
  expect(
    await page.evaluate(() => {
      const { renderer, scene, camera, sunInfo, ctx, post } = __z1;
      post.render(scene, camera, sunInfo, 1 / 60, ctx.time);
      const gl = renderer.getContext();
      const row = new Uint8Array(16 * 4);
      return [0, gl.drawingBufferHeight - 1].every((y) => {
        gl.readPixels(
          Math.floor(gl.drawingBufferWidth / 2) - 8,
          y,
          16,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          row,
        );
        return row.some((v, i) => i % 4 !== 3 && v > 0);
      });
    }),
    'The bodycam keeps scene colour at both wide edges',
  );
  await setView(1.05, 0, 1.65, 1.57, -0.5);
  await frames(4);
  await page.keyboard.press('KeyE');
  await frames(16);
  expect(
    await page.evaluate(() => {
      const m = __z1.scene.getObjectByName('Worker');
      return (
        __z1.ctx.state.worker.action === 'drink' &&
        !m.getObjectByName('Face').visible &&
        m.getObjectByName('LElbow').rotation.x < -0.45
      );
    }),
    'The sink reaches the bodycam hand animation',
  );
};
module.exports.system = 'player';
