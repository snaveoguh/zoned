// Black rain leather has very low diffuse reflectance. Approximate the broad
// reflection of the overcast sky lost in a single box-projected room capture.
// giSky[0] already follows the live city weather, including the night preset.
export function runnerLight(fragment, fabric) {
  const end = '#include <lights_fragment_end>';
  const response = fabric
    ? `float runnerScuff = smoothstep(.24, .76, worn);
       float runnerReflectance = mix(.65, 1.15, runnerScuff);`
    : 'float runnerReflectance = .48;';
  return fragment.replace(end, /* glsl */ `
    vec3 runnerNormal = inverseTransformDirection(geometryNormal, viewMatrix);
    float runnerUp = clamp(.5 + .5 * runnerNormal.y, 0., 1.);
    float runnerEdge = 1. - clamp(dot(geometryNormal, geometryViewDir), 0., 1.);
    vec3 runnerSky = giSky[0] * giSkyOn * .282095;
    ${response}
    // Retain the probe's local bounce and use skylight only in deep shade.
    irradiance = max(irradiance, runnerSky * (.065 + .32 * runnerUp));
    ${end}
    reflectedLight.indirectSpecular += runnerSky * runnerReflectance
      * (.18 + .82 * runnerUp) * (.0015 + .023 * runnerEdge * runnerEdge);
  `);
}
