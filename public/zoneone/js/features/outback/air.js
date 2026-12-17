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
        // Layered sunset wash. Keep the strongest light low in the valley,
        // with a cooler band of clear air above the mountain silhouette.
        float north=smoothstep(-.2,1.,-d.z);
        vec3 honey=mix(vec3(.55,.104,.084),vec3(1.58,.50,.147),north);
        vec3 sky=mix(honey,vec3(.57,.115,.12),smoothstep(.04,.20,y));
        sky=mix(sky,vec3(.018,.206,.274),smoothstep(.139,.326,y));
        sky=mix(sky,vec3(.009,.012,.063),smoothstep(.29,.66,y));
        sky+=vec3(.086,.25,.46)*step(.998,hash(floor(d.xy*330.)))*smoothstep(.32,.62,y);

        // An asymmetric gold crescent inside the blue atmospheric limb.
        vec3 delta=d-normalize(vec3(.307,.255,-1.));
        float disc=length(delta), edge=abs(disc-.079);
        sky+=vec3(.016,.31,.46)*exp(-edge*40.);
        float inside=1.-smoothstep(.077,.079,disc);
        vec3 umbra=vec3(.006,.008,.046)+vec3(.033,.023,.076)*smoothstep(.06,.18,v-.38);
        float crescent=smoothstep(.077,.079,length(delta-vec3(.003,.005,0.)));
        sky=mix(sky,umbra+vec3(2.5,.82,.118)*crescent,inside);
        sky+=vec3(.5,1.7,2.7)*(1.-smoothstep(.0003,.0018,edge));

        // Flat brush strokes break up the cloud banks. The bright rims
        // follow the drifting shapes and disappear higher in the sky.
        float brush=noise(p*vec2(2.,18.)+vec2(clock*.018,0.));
        float bank=v+.056*(brush-.5);
        float warm=1.-smoothstep(.145,.42,y);
        vec3 shadow=mix(vec3(.015,.021,.073),vec3(.152,.047,.105),warm);
        vec3 lit=mix(vec3(.035,.094,.167),vec3(.72,.122,.09),warm);
        vec3 rim=mix(vec3(.105,.255,.32),vec3(1.32,.49,.158),warm);
        vec3 vapour=mix(lit,shadow,smoothstep(.571,.58,bank));
        vapour=mix(rim,vapour,smoothstep(.516,.527,bank));
        float cover=smoothstep(.487,.498,bank)*smoothstep(.018,.11,y);
        cover*=.97-.78*(1.-smoothstep(.079,.137,disc));
        c=mix(sky,vapour,cover);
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
