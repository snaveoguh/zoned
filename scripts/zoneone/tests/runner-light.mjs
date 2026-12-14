import test from 'node:test';
import assert from 'node:assert/strict';
import { ShaderLib, ShaderChunk } from '../../../public/zoneone/vendor/three.module.min.js';
import { runnerLight } from '../../../public/zoneone/js/features/player/skylight.js';

test('Runner lighting keeps standard GI and uses the live sky without a second probe read', () => {
  const fragment = ShaderLib.standard.fragmentShader;
  for (const fabric of [false, true]) {
    const result = runnerLight(fragment, fabric);
    const patch = result.slice(
      result.indexOf('vec3 runnerNormal'),
      result.indexOf('#include <aomap_fragment>'),
    );
    assert.match(ShaderChunk.lights_fragment_begin, /vec3 geometryViewDir/);
    assert.match(patch, /giSky\[0\] \* giSkyOn/);
    assert.match(patch, /max\(irradiance,/);
    assert.match(patch, /reflectedLight.indirectSpecular \+=/);
    assert.equal(patch.includes('worn'), fabric);
    assert.doesNotMatch(patch, /\b(?:sampler\w*|texture|uniform|pow|sample|flat|atan|discard)\b/);
    assert.deepEqual(result.match(/#include <[^>]+>/g), fragment.match(/#include <[^>]+>/g));
  }
});
