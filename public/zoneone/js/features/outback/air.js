import * as T from 'three';

// One continuous sky around the player, with an ochre horizon and an
// eclipsed satellite above the observatory. Noise is sampled from the
// existing concrete map so the cloud layers need no new texture downloads.
export function air(ctx, root) {
  const dusk = ctx.state.outback.dusk;
  const clock = { value: 0 };
  const blend = { value: 1 };
  const sky = new T.Mesh(
    new T.SphereGeometry(720, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      uniforms: {
        valley: blend,
        dusk: { value: dusk },
        clock,
        grain: { value: ctx.mats.floorConc.map },
      },
      vertexShader: `varying vec3 ray;
    void main(){ray=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `uniform float valley;
varying vec3 ray;uniform bool dusk;uniform float clock;uniform sampler2D grain;
    float hash(vec2 p){vec3 d=fract(p.xyx*vec3(.113,.117,.097));d+=dot(d,d.yzx+33.33);return fract((d.x+d.y)*d.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(ray);float y=max(d.y,0.);
      vec3 sun=normalize(vec3(-.94,.21,.342));
      float r=length(d-sun);
      vec3 c=mix(vec3(2.1,1.01,.48),vec3(.086,.31,.45),smoothstep(.01,.55,y));
      c+=vec3(1.8,.93,.32)*exp(-r*3.);
      vec3 moon=normalize(vec3(.34,.335,-1.));
      float m=length(d-moon);
      c+=vec3(.7,.32,.11)*exp(-abs(m-.109)*27.);
      c=mix(c,vec3(.21,.18,.22)+.4*texture2D(grain,d.xy*2.).rgb,1.-smoothstep(.106,.109,m));
      c+=vec3(3.,1.8,.6)*(1.-smoothstep(.001,.004,abs(m-.109)));
      vec2 p=d.xz/(y+.095)*vec2(.85,1.42)+vec2(clock*.006,0.);
      float v=.54*noise(p)+.26*noise(p*2.23)+.14*noise(p*5.17)+.06*noise(p*13.);
      float cloud=smoothstep(.42,.7,v)*smoothstep(.01,.16,y);
      c=mix(c,mix(vec3(2.55,1.43,.79),vec3(.43,.33,.36),smoothstep(.51,.77,v)),cloud*.87);
      c+=vec3(8.,4.,1.3)*exp(-r*19.)+vec3(18.,11.,5.)*(1.-smoothstep(.023,.026,r));
      if(dusk){
        vec3 night=mix(vec3(.18,.09,.127),vec3(.007,.019,.057),smoothstep(.005,.38,y));
        float reflection=pow(max(dot(d,normalize(vec3(-.27,.08,-1.))),0.),13.);
        night+=reflection*vec3(.049,.094,.15);
        float limb=abs(m-.103);
        night+=vec3(.036,.18,.26)*exp(-limb*16.);
        night=mix(night,vec3(.009,.015,.034)+.033*texture2D(grain,d.xy*2.).rgb,1.-smoothstep(.101,.103,m));
        night+=vec3(.62,1.97,2.54)*(1.-smoothstep(.0004,.0019,limb));
        night+=vec3(.14,.38,.72)*step(.998,hash(floor(d.xy*380.)))*smoothstep(.21,.6,y);
        vec3 vapour=mix(vec3(.175,.096,.15),vec3(.017,.036,.072),smoothstep(.4,.66,v));
        c=mix(night,vapour,cloud*.93);
      }
      gl_FragColor=vec4(c,valley);
    }`,
    }),
  );
  sky.layers.set(ctx.layers.DYNAMIC);
  sky.renderOrder = 990;
  sky.frustumCulled = false;
  root.add(sky);
  const dust = new T.BufferGeometry();
  const xyz = new Float32Array(3 * 460);
  for (let i = 0; i < xyz.length; i++)
    xyz[i] = T.MathUtils.seededRandom(i + 937) * 24;
  dust.setAttribute('position', new T.BufferAttribute(xyz, 3));
  const flecks = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { clock },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float a;void main(){
      vec3 drift=vec3(clock*.36,sin(clock*.72+position.x)*.44,clock*.16);
      vec3 p=mod(position+drift-cameraPosition+12.,24.)-12.;
      a=(1.-smoothstep(2.,11.,length(p)))*(.46+.44*sin(clock*1.8+position.z));
      vec4 q=viewMatrix*vec4(cameraPosition+p,1.);
      gl_Position=projectionMatrix*q;gl_PointSize=clamp(11./max(1.,-q.z),1.,4.);
    }`,
      fragmentShader: `varying float a;void main(){gl_FragColor=vec4(2.6,1.45,.53,a*(1.-smoothstep(.14,.49,length(gl_PointCoord-.5))));}`,
    }),
  );
  flecks.layers.set(ctx.layers.DYNAMIC);
  flecks.frustumCulled = false;
  root.add(flecks);
  const { sun } = ctx,
    origin = sun.target.position.clone(),
    offset = sun.position.clone().sub(origin);
  const power = sun.intensity,
    tint = sun.color.clone(),
    ev = ctx.post.ev;
  if (dusk) {
    for (const [x, y, z, col, energy] of [
      [1.7, 2.69, -21.82, 0x17edff, 10],
      [8.9, 2.93, -21.12, 0xff1361, 17],
      [9, 2.32, -24, 0xff993e, 7],
    ]) {
      const light = new T.PointLight(col, energy, 7, 1.7);
      light.position.set(x, y, z);
      root.add(light);
    }
  }
  const home = () => {
    if (dusk) {
      sun.intensity = power;
      sun.color.copy(tint);
      ctx.post.ev = ev;
    }
    sun.target.position.copy(origin);
    sun.position.copy(origin).add(offset);
  };
  return {
    hide() {
      sky.visible = flecks.visible = false;
    },
    update(t, exit = 0) {
      blend.value = 1 - exit;
      clock.value = t;
      const p = ctx.player.pos;
      sky.position.copy(ctx.camera.position).sub(root.position);
      sky.visible = exit < 1 && ctx.state.city?.slot === 'golden';
      flecks.visible =
        sky.visible && (p.x < -0.4 || p.x > 13.4 || p.z < -0.4 || p.z > 9.4);
      if (flecks.visible) {
        if (dusk) {
          sun.intensity = power * (0.128 + 0.872 * exit);
          sun.color.setRGB(0.42, 0.63, 1).lerp(tint, exit);
          ctx.post.ev = T.MathUtils.lerp(-1.05, ev, exit);
        }
        sun.target.position.set(Math.round(p.x), origin.y, Math.round(p.z));
        sun.position.copy(sun.target.position).add(offset);
      } else home();
    },
    home,
    dispose() {
      home();
      for (const m of [sky, flecks]) {
        m.geometry.dispose();
        m.material.dispose();
        m.removeFromParent();
      }
    },
  };
}
