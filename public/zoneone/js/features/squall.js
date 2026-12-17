import * as T from 'three';
import { registerSystem } from '../systems.js';

// A vertically sheared column of spray. The cloud shelf, funnel and skirt
// share the same moving centreline as the wind streaks.
const field = `
uniform float clock;
vec3 storm(float y,float a,float r) {
  float top=pow(y,5.);
  float wind=a+clock*(1.75-1.25*y)-y*9.;
  float radius=(8.+15.*y+top*148.+21.*exp(-y*26.))*r;
  radius*=1.+.084*sin(wind*3.+clock+y*15.)+.049*cos(7.*wind-y*22.);
  vec2 bend=vec2(17.*sin(y*5.+clock*.22),11.*cos(y*7.-clock*.32))*y;
  vec2 xz=bend+vec2(cos(wind),sin(wind))*radius;
  return vec3(xz.x, y*153.+top*5.*sin(wind*4.+clock),xz.y);
}`;
const vertexShader =
  field +
  `
varying vec2 flow;
void main(){
  flow=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(storm(uv.y,uv.x*6.2831853,position.z),1.);
}`;
const fragmentShader = `
uniform float clock,opacity;
uniform sampler2D noiseTex;
varying vec2 flow;
void main(){
 float y=flow.y;
 vec2 uv=vec2(flow.x*4.,y*3.-clock*.22);
 vec2 warp=texture2D(noiseTex,uv*.5).rg-.5;
 float f=texture2D(noiseTex,uv+warp*.15).r;
 f+=.5*texture2D(noiseTex,uv*2.+warp*.28).r;
 f+=.25*texture2D(noiseTex,uv*6.-clock*.06).r;
 float light=.5+.5*cos(6.2831853*flow.x+clock*(1.75-1.25*y)-y*9.-.7);
 float mist=exp(-y*13.);
 vec3 col=mix(vec3(.021,.033,.056),vec3(.23,.29,.36),smoothstep(.4,1.64,f+.28*light));
 col+=vec3(.28,.14,.064)*pow(light,5.)*f+vec3(.16,.27,.29)*mist;
 float fade=1.-smoothstep(.87,1.,y+.047*(f-.8));
 gl_FragColor=vec4(col,opacity*fade*smoothstep(.18,1.2,f+.37)*(1.-.48*mist));
}`;

registerSystem({
  id: 'squall',
  init(ctx) {
    const { scene, player, exterior } = ctx;
    const root = new T.Group();
    root.name = 'Salt Quay · waterspout';
    const clock = { value: 0 },
      opacity = { value: 0 };
    const uniforms = { clock, opacity, noiseTex: { value: exterior.nrm } };
    const geometry = new T.PlaneGeometry(1, 1, 80, 80);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, 1);
    const funnel = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    const points = [];
    for (let i = 0; i < 1250; i++) {
      const a = i * 2.399963;
      const y = ((i * 0.618034) % 1) ** 2;
      const r = 1.02 + 0.83 * ((i * 0.754877) % 1);
      points.push(a, y, r, a + 0.022 + 0.17 * ((i * 0.5312) % 1), y, r);
    }
    const arcs = new T.BufferGeometry();
    arcs.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    const streaks = new T.LineSegments(
      arcs,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          field +
          `
        varying float strength;
        void main(){
          float y=fract(position.y+clock*.053);
          strength=(1.-smoothstep(.48,.91,y))*smoothstep(0.,.025,y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(storm(y,position.x,position.z),1.);
        }`,
        fragmentShader: `uniform float opacity;varying float strength;
        void main(){gl_FragColor=vec4(.49,.82,.91,.34*strength*opacity);}`,
      }),
    );
    root.add(funnel, streaks);
    for (const mesh of root.children) {
      mesh.frustumCulled = false;
      mesh.layers.set(ctx.layers.EXTERIOR);
    }
    scene.add(root);
    root.visible = false;
    this.update = (_, dt) => {
      if (!ctx.state.hud?.paused) clock.value += dt;
      const t = clock.value;
      root.position.set(
        1080 + 43 * Math.sin(0.055 * t),
        exterior.water.position.y - 0.45,
        455 + 92 * Math.cos(0.083 * t),
      );
      const d = player.pos.distanceTo(root.position);
      opacity.value =
        T.MathUtils.smoothstep(d, 16, 44) *
        (1 - T.MathUtils.smoothstep(d, 680, 1050));
      root.visible = opacity.value > 0.001;
      exterior.water.material.uniforms?.spout?.value.set(
        root.position.x, root.position.z, opacity.value,
      );
    };
    this.dispose = () => {
      exterior.water.material.uniforms?.spout?.value.set(0, 0, 0);
      root.removeFromParent();
      for (const mesh of root.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    };
  },
});
