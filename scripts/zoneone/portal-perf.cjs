// Run against the no-build demo. Set SHOTS to a writable folder for a matched pair.
const { chromium } = require('playwright');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 180 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto(
      (process.env.URL || 'http://localhost:8080/zoneone/') +
        '?gi=fast&wake=0&perf=1&q=low&save=0&dpr=1',
    );
    await page.waitForFunction(
      () => document.getElementById('start')?.style.opacity === '1',
      null,
      { timeout: 600000 },
    );
    await page.click('#start', { timeout: 120000 });
    await page.waitForFunction(
      () =>
        __z1.player.enabled &&
        __z1.ctx.state.worker.ready &&
        __z1.ctx.state.maya.ready &&
        __z1.ctx.state.robodog.ready,
      null,
      { timeout: 240000 },
    );
    const data = await page.evaluate(async (shots) => {
      const { camera, renderer: r, scene, ctx, post, sunInfo } = __z1;
      const city = ctx.systems.get('city'),
        gl = r.getContext();
      ctx.hud.setVisible(false);
      scene.getObjectByName('Worker').visible = false; // Detached camera.
      await new Promise((resolve) =>
        requestAnimationFrame(() => {
          window.requestAnimationFrame = () => 0;
          resolve();
        }),
      );
      const time = ctx.time,
        px = new Uint8Array(4);
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const results = {
        renderer: gl.getParameter(gl.RENDERER),
        timerQuery: !!ext,
        shots: [],
        views: [],
      };
      r.info.autoReset = false;
      const drain = () =>
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (const [name, x, z, yaw, pitch] of [
        ['partition', 4.7, 6.6, -Math.PI / 2, -0.15],
        ['window', 0.47, 5.16, 1.85, -0.09],
      ]) {
        camera.position.set(x, ctx.O.y + 1.62, z);
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
        const records = [],
          queries = [];
        for (let i = 0; i < 14; i++) {
          city.cull = (i + 2) % 4 === 1 || (i + 2) % 4 === 2;
          // Simulate the same camera turn on both sides, avoiding a cached mirror on just one side.
          camera.rotation.y = yaw + (i % 2) * 0.075;
          r.info.reset();
          const q = ext && gl.createQuery();
          if (q) gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
          queries.push(q);
          const t = performance.now();
          city.update(ctx, 0, time);
          const submit = performance.now() - t;
          post.frame = 1;
          post.render(scene, camera, sunInfo, 0, time);
          const cpu = performance.now() - t;
          if (q) gl.endQuery(ext.TIME_ELAPSED_EXT);
          drain();
          records.push({
            cull: city.cull,
            outlook: ctx.state.city.outlook,
            submit,
            cpu,
            total: performance.now() - t,
            draws: r.info.render.calls,
            triangles: r.info.render.triangles,
            programs: r.info.programs.length,
            textures: r.info.memory.textures,
          });
        }
        const row = { name, records: records.slice(2) };
        results.views.push(row);
        if (shots && name === 'partition') {
          r.setSize(1920, 1080, false);
          post.setSize(1920, 1080);
          for (const enabled of [false, true]) {
            city.cull = enabled;
            city.update(ctx, 0, time);
            if (enabled && ctx.state.city.outlook !== 0)
              throw Error('Partition camera no longer occluded');
            post.frame = 1;
            post.adapt.u.init.value = 1;
            post.render(scene, camera, sunInfo, 0, time);
            results.shots.push(r.domElement.toDataURL());
          }
          r.setSize(320, 180, false);
          post.setSize(320, 180);
        }
        if (ext) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          const valid = !gl.getParameter(ext.GPU_DISJOINT_EXT);
          queries.forEach((q, i) => {
            if (valid && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
              records[i].gpu = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
            gl.deleteQuery(q);
          });
        }
      }
      results.heap = performance.memory?.usedJSHeapSize;
      return results;
    }, !!process.env.SHOTS);
    data.shots.forEach((url, i) =>
      fs.writeFileSync(
        process.env.SHOTS + '/' + (i ? 'after' : 'before') + '.png',
        Buffer.from(url.split(',')[1], 'base64'),
      ),
    );
    delete data.shots;
    console.log(JSON.stringify(data));
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
