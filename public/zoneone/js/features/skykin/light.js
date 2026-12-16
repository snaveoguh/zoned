// The dust evaluates the same flight curve several seconds in the past.
// Trails remain suspended in space when the animal banks.
const flight = `
uniform float clock, offset, size;
uniform vec3 hue;
vec3 glide(vec3 p, float t) {
  float a = t*.275 + offset - .45;
  float s = sin(a), c = cos(a);
  float bank = .24*c;
  p.xy = mat2(cos(bank), sin(bank), -sin(bank), cos(bank))*p.xy;
  vec2 front = normalize(vec2(9.*s,17.*c));
  p.xz = mat2(front.y,-front.x,front.x,front.y)*p.xz;
  return p*size + vec3(-9.*c, 2.2*sin(2.*a)+.6*sin(1.8*t+offset), 17.*s);
}
`;

export const vertexShader = flight + `
attribute vec3 mark;
varying vec3 vMark, viewPos;
void main(){
  vec3 p = position;
  float beat = clock*1.79 + offset;
  float span = abs(p.x)/7.87;
  if(mark.z == 2.) {
    float wave = beat - span*2.35 + .17*p.z;
    p.y += 3.16 * sin(wave)*pow(span,1.4);
    p.x *= 1. - .108*span*abs(sin(wave));
  }
  if(mark.z >= 6.) {
    float u = mark.x;
    p.x += 1.36*u*sin(beat + p.z*.65);
    p.y += u*(.87*cos(beat+p.z*.58)-.6);
  }
  if(mark.z == 3.) p.y += .24 * mark.x * cos(beat);
  vec4 mv = modelViewMatrix * vec4(glide(p, clock), 1.);
  vMark = mark;
  viewPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

export const fragmentShader = `
uniform float clock, fade;
uniform vec3 hue;
varying vec3 vMark, viewPos;
void main(){
  vec3 n = normalize(cross(dFdx(viewPos),dFdy(viewPos)));
  float rim = pow(max(0.,1.-abs(dot(n,normalize(viewPos)))),2.5);
  float u = vMark.x, a = vMark.y * 6.2831853;
  float lit = .45 + .55*abs(dot(n,normalize(vec3(.2,.86,.4))));
  vec3 gold = vec3(2.9,1.49,.46);
  vec3 ink = vec3(.009,.028,.095);
  vec3 col = mix(ink,hue,.16*lit) + hue*rim*.67;
  if(abs(vMark.z - 2.) < .5) {
    float chord = .5+.5*cos(a);
    float f = u*16. + .94*sin(chord*3.+u*1.8);
    float band = abs(fract(f)-.5);
    float fin = 1.-smoothstep(.025,.061+fwidth(f),band);
    float lace = abs(sin(16.*a + 11.*u));
    float pearls = smoothstep(.82,1.,sin(42.*u))*smoothstep(.94,1.,cos(8.*a+u*4.));
    float pulse = pow(.5+.5*cos(14.*u-clock*2.8+chord*3.),5.);
    col += hue * (.14*lace + fin*(.22+.59*pulse) + .65*pulse);
    col += gold * (pearls + smoothstep(.986,1.,abs(cos(a)))) * .68;
  } else if(abs(vMark.z - 1.) < .5) {
    col += hue * (.29+.52*rim)*smoothstep(.71,.99,cos(14.*a+4.*u));
    col += gold*.65*smoothstep(.985,1.,cos(49.*u+sin(a*4.)));
  } else if(abs(vMark.z - 4.) < .5) {
    col = ink*.3;
  } else if(abs(vMark.z - 5.) < .5) {
    col = gold*2.;
  } else {
    col += mix(hue,gold,.5+.5*sin(18.*u-clock*2.))*(.32+u);
  }
  gl_FragColor=vec4(col,fade);
}`;

export const stars = flight + `
varying float intensity, tint;
void main(){
  float age = fract(position.x + clock*.19);
  float birth = clock - age/.19;
  vec3 p = glide(vec3(0.,0.,-4.),birth);
  p.xz += vec2(cos(position.y), sin(position.y)) * (age*4.1+.38)*position.z;
  p.y += -age*3.2 + .73*sin(position.y+clock)*age;
  vec4 mv = modelViewMatrix*vec4(p,1.);
  intensity = smoothstep(0.,.08,age)*(1.-age)*(.69+.31*sin(position.y*93.+clock*4.));
  tint = position.z;
  gl_PointSize = clamp((58.+228.*pow(tint,9.))*size / max(1.,-mv.z),1.,32.);
  gl_Position = projectionMatrix * mv;
}`;
export const dust = `
uniform vec3 hue;
uniform float fade;
varying float intensity,tint;
void main(){
  vec2 d = gl_PointCoord-.5;
  float glow = exp(-16.*dot(d,d))*.22 + 2.4*exp(-140.*dot(d,d));
  gl_FragColor = vec4(mix(hue,vec3(3.,1.5,.35),step(.72,tint)), glow*intensity*fade);
}`;
