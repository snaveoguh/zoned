// Use only for irregular materials. Keep woven motifs, signs and brick
// courses in their authored coordinates. Both samples use continuous UVs
// so gradients and mip choice stay stable across cell boundaries.
export const surface = `
vec3 brokenGrain(sampler2D sourceMap, vec2 coord, vec2 origin) {
  vec2 p = coord + origin;
  vec2 q = mat2(.91,.63,-.63,.91)*p + vec2(.17,.54);
  float weight=.50+.26*sin(1.71*p.x+.67*p.y)+.22*sin(1.28*p.y-1.41*p.x);
  vec3 primary=texture2D(sourceMap,p).rgb;
  vec3 secondary=texture2D(sourceMap,q).rgb;
  vec3 surfaceColor=mix(primary,secondary,weight);
  return max(vec3(0.),surfaceColor+(surfaceColor-.28)*(.46*weight*(1.-weight)));
}
`;
