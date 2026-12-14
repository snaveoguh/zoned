import * as T from 'three';
import { CITY_CENTRE } from '../../exterior.js';

// Share a periodic field between the cloud ceiling and condenser exhaust.
export function weather(root, night, clock) {
  let seed = 147;
  const data = Uint8Array.from(
    { length: 256 * 256 },
    () => (255 * (seed = (seed * 16807) % 2147483647)) / 2147483647,
  );
  const tex = new T.DataTexture(data, 256, 256, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const uniforms = { night, clock, field: { value: tex } };
  const noise = `
  uniform float night,clock;
  uniform sampler2D field;
  float cloud(vec2 p){
    vec2 q=p/256.;
    float f=0.;
    mat2 warp=mat2(1.62,1.25,-1.25,1.62);
    float a=.52;
    for(int j=0;j<5;j++){
      f+=a*texture2D(field,q).r;
      q=warp*q+.157;
      a*=.51;
    }
    return f;
  }`;
  const sky = new T.Mesh(
    new T.SphereGeometry(4800, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){
      dir=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
    }`,
      fragmentShader:
        noise +
        `
    varying vec3 dir;
    void main(){
      if(night<.5)discard;
      vec3 d=normalize(dir);
      vec2 st=d.xz*2.15/max(.06,d.y+.14)+vec2(clock*.018,0.);
      float f=cloud(st+2.*cloud(st*.7));
      float r=length(d-normalize(vec3(-3100.,815.,1150.)));
      float rim=exp(-r*4.)*(1.2-.87*smoothstep(.33,.65,f));
      vec3 sky=mix(vec3(.09,.17,.235),vec3(.009,.017,.032),smoothstep(.23,.74,f));
      sky+=vec3(.44,.196,.081)*rim+vec3(.32,.156,.072)*exp(-r*17.);
      gl_FragColor=vec4(sky*mix(1.,.047,smoothstep(.94,1.,night)),1.);
    }`,
    }),
  );
  sky.name = 'storm ceiling';
  sky.renderOrder = 30;
  sky.frustumCulled = false;
  root.add(sky);
  // Radial ribs keep the distant Lens legible through the spray.
  for (const [r, w] of [
    [213, 6],
    [194, 2.5],
    [143, 3],
  ]) {
    const hoop = new T.Mesh(
      new T.TorusGeometry(r, w, 6, 128),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: `varying vec2 arc;void main(){arc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 arc;uniform float night;
      void main(){float band=step(.15,fract(arc.x*36.));
      gl_FragColor=vec4(mix(vec3(.014),vec3(3.1,1.04,.27),band)*mix(2.,.46,night),1.);}`,
      }),
    );
    hoop.position.copy(CITY_CENTRE);
    hoop.position.y = 900;
    hoop.rotation.set(Math.PI / 2 - 0.25, 0, 0);
    root.add(hoop);
  }
  const stacks = [
    [-121, 55, -1, 16],
    [-130, 57, -8, 18],
    [-96, 33, 50, 12],
    [-153, 24, 66, 16],
    [-88, 26, 2, 10],
    [-198, 46, 102, 26],
  ];
  const vapour = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `varying vec2 v;varying float seed;
      void main(){v=uv; seed=instanceMatrix[3].x;
      vec3 p=instanceMatrix[3].xyz;
      p+=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x)*position.x*instanceMatrix[0].x;
      p.y+=position.y*instanceMatrix[1].y;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader:
        noise +
        `
    varying vec2 v;varying float seed;
    void main(){
      vec2 q=vec2(v.x-v.y*.27,v.y);
      float f=cloud(q*vec2(6.,4.)+vec2(seed,-clock*.37));
      float w=.07+.34*v.y;
      float a=1.-smoothstep(.02,w,abs(q.x-.32+(f-.48)*.35));
      a*=smoothstep(.31,.61,f)*(1.-smoothstep(.05,1.,v.y))*smoothstep(0.,.13,v.y);
      vec3 lit=mix(vec3(.76,.52,.32),vec3(.13,.19,.22),v.y);
      gl_FragColor=vec4(lit*mix(1.,.14,smoothstep(.94,1.,night)),a*.65);
    }`,
    }),
    stacks.length,
  );
  stacks.forEach(([x, y, z, h], i) =>
    vapour.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(h * 1.32, h, 1)
        .setPosition(x, y + h / 2 - 1, z),
    ),
  );
  vapour.name = 'exhaust';
  root.add(vapour);
  return () => tex.dispose();
}
