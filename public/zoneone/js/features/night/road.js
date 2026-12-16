import * as T from 'three';

// All surface detail is anchored to the street, including the ripples. Only
// the projected image travels with the observer when the Fold rebases.
export function road(ctx, root, mirror) {
  const floor = ctx.mats.floorConc;
  const steel = ctx.mats.rust;
  const uniforms = {
    clock: { value: 0 },
    reflected: { value: mirror.map },
    project: { value: mirror.matrix },
    grit: { value: floor.map },
    normalGrit: { value: floor.normalMap },
    oxide: { value: steel.map },
    pits: { value: steel.normalMap },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 pos, world;
      varying vec4 projected;
      uniform mat4 project;
      void main(){
        pos=position;
        vec4 pt=modelMatrix*vec4(position,1.);
        world=pt.xyz;
        projected=project*pt;
        gl_Position=projectionMatrix*viewMatrix*pt;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 pos, world;
      varying vec4 projected;
      uniform sampler2D grit, normalGrit, oxide, pits, reflected;
      uniform float clock;
      float rnd(vec2 q){
        vec3 h=fract(q.xyx*vec3(.1031,.11369,.13787));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      float noise2(vec2 q){
        vec2 i=floor(q),t=fract(q);
        t=t*t*(3.-2.*t);
        return mix(mix(rnd(i),rnd(i+vec2(1,0)),t.x),
                   mix(rnd(i+vec2(0,1)),rnd(i+1.),t.x),t.y);
      }
      float line(float q,float radius,float aa){
        return 1.-smoothstep(radius-aa,radius+aa,abs(q));
      }
      vec2 drip(vec2 q){
        // One expanding wave per cell, fading before it hits any border.
        vec2 cell=floor(q);
        float f=rnd(cell);
        float phase=fract(f*19.+clock*.95);
        vec2 delta=fract(q)-vec2(.35+.3*f,.35+.3*fract(f*57.));
        float d=length(delta), wave=d-phase*.34;
        return delta/max(.015,d)*cos(wave*145.)*(1.-smoothstep(.01,.08,abs(wave)))
               *(1.-phase)*smoothstep(.0,.16,phase);
      }
      void main(){
        vec2 p=pos.xz;
        vec3 v=cameraPosition-world;
        float dist=length(v);
        float ndv=clamp(v.y/max(.01,dist),0.,1.);
        float x=p.x,z=abs(p.y);
        float ax=clamp(fwidth(p.x)*.55,.001,.28);
        float az=clamp(fwidth(p.y)*.55,.001,.14);
        float curb=smoothstep(3.77,3.85,z);
        float edge=line(z-3.91,.126,az);
        vec2 t=mat2(.8,-.6,.6,.8)*p;
        float stone=texture2D(grit,t*.39).r;
        vec3 metal=texture2D(oxide,p*vec2(.17,.28)).rgb;
        vec2 chip=texture2D(pits,t*.62,-.8).rg-.454;
        vec2 aggregate=texture2D(normalGrit,p*.35,-.6).rg-.5;
        vec2 ripple=texture2D(pits,p*vec2(.12,.39)).rg-.454;
        float grain=clamp(stone*5.+metal.g*.8,.06,1.);
        // Water settles in two wheel tracks and against the gutters.
        float track=line(abs(z-1.66)-.79,.164,.128);
        float broad=noise2(p*vec2(.46,.84));
        float fracture=noise2(t*2.2);
        float scuff=noise2(p*vec2(4.4,14.));
        float pool=.55*broad+.28*fracture+.17*scuff+.08*track
                   +.1*smoothstep(2.9,3.7,z)+.13*(metal.r-.44);
        float wet=smoothstep(.40,.68,pool)*(1.-.69*curb);
        float split=abs(fracture-.52+.16*(scuff-.5)+.015*(metal.g-.5));
        float cracks=(1.-smoothstep(.002,.022,split))*smoothstep(.53,.84,broad)
                    *(1.-smoothstep(6.,16.,dist));
        vec3 asphalt=vec3(.014,.018,.026)*(.23+grain+broad*.43)
                      *(1.-.19*track-.4*wet);
        // Staggered stone footways with a lighter nosing and expansion gaps.
        vec2 slab=p*vec2(.88,1.73);
        slab.x+=.5*mod(floor(slab.y),2.);
        float joint=max(line(fract(slab.x)-.5,.49,ax),0.);
        joint*=line(fract(slab.y)-.5,.482,az*1.73);
        vec3 pavement=vec3(.072,.078,.09)*(.45+stone*3.7+.32*rnd(floor(slab)))
                      *(.36+.64*joint);
        vec3 base=mix(asphalt,pavement,curb);
        base=mix(base,vec3(.11,.105,.108)*grain,edge);
        float gutter=line(z-3.62,.14,az);
        base*=1.-gutter*.42;
        float chipped=smoothstep(.17,.69,grain-.24*scuff);
        float trim=line(z-3.24,.034,az)+line(z-3.10,.019,az);
        trim*=smoothstep(.17,.21,fract(x/11.));
        float dash=line(p.y,.042,az)*line(mod(x+1.,6.)-3.,.94,ax);
        float crossing=(line(x-22.,1.46,ax)+line(x-66.,1.46,ax)+line(x-96.,1.46,ax))
          *line(z,3.04,az)*line(mod(p.y,.72)-.36,.188,az);
        base+=chipped*(vec3(.21,.134,.038)*trim+vec3(.21,.209,.184)*(dash+crossing));
        base*=1.-cracks*.85;
        // Ironwork, drainage channels and submerged service covers.
        vec2 g=vec2(mod(x+step(0.,p.y)*5.2,12.)-6.,z-3.58);
        float grate=line(g.x,.455,ax)*line(g.y,.166,az);
        float slot=line(mod(g.x,.058)-.029,.017,ax)*line(g.y,.13,az)*line(g.x,.42,ax);
        vec2 lid=vec2(mod(x+7.,31.)-15.5,p.y+.87);
        float r=length(lid),aa=clamp(fwidth(r)*.52,.001,.09);
        float iron=line(r,.423,aa);
        float black=line(r-.38,.017,aa)+line(r-.313,.01,aa)
                  +line(mod(dot(lid,vec2(.7,.7)),.059)-.029,.011,aa)*line(r,.29,aa);
        base=mix(base,vec3(.025,.023,.027)+metal*.08,max(grate,iron));
        float holes=clamp(grate*slot+iron*black,0.,1.);
        wet*=1.-.69*max(grate,iron);
        vec2 splash=drip(p*1.23)*wet*(1.-smoothstep(4.,14.,dist));
        float rough=1.-.84*wet;
        float fleck=(noise2(t*57.)-.5)*(1.-smoothstep(6.,26.,dist));
        base*=1.+fleck*.86;
        vec2 perturb=(.75*aggregate+.58*chip+.32*ripple)*rough+.021*splash+vec2(.009,.045)*fleck*rough;
        vec2 uv=projected.xy/max(.0001,projected.w);
        float pin=clamp(1.-dist/110.,.1,1.);
        uv+=perturb*vec2(.32,1.1)*pin;
        float margin=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
        float valid=smoothstep(.0,.043,margin)*step(.001,projected.w);
        vec2 blur=vec2(.0025,.024)*rough*pin;
        vec3 sky=texture2D(reflected,uv).rgb*.36;
        sky+=texture2D(reflected,uv+blur).rgb*.21;
        sky+=texture2D(reflected,uv-blur).rgb*.21;
        sky+=texture2D(reflected,uv+vec2(0.,blur.y*2.1)).rgb*.11;
        sky+=texture2D(reflected,uv-vec2(0.,blur.y*2.1)).rgb*.11;
        float fres=.08+.9*pow(1.-ndv,4.);
        float spec=(.105+.60*wet)*fres*(.52+.66*grain+.82*fleck);
        vec3 color=base+spec*mix(vec3(.021,.036,.062),clamp(sky,0.,8.),valid);
        // Spill pools from the two banks of neon, interrupted by dark bays.
        vec3 spill=mix(vec3(.024,.38,.65),vec3(.68,.016,.095),smoothstep(-2.,2.,p.y));
        float along=sin(.343*x+p.y*.19)*.5+.5;
        color+=spill*exp(-.58*abs(z-4.3))*(.04+.48*along*along)
              *(grain+.46*wet)*(1.-.74*curb*(1.-joint));
        color*=1.-.81*holes;
        color=mix(color,vec3(.034,.047,.073),smoothstep(35.,125.,dist));
        gl_FragColor=vec4(max(color,vec3(0.)),1.);
      }`,
  });
  // One draw, with a shallow camber, recessed gutters and bevelled curbs.
  const positions = [],
    indices = [];
  const half = [
    [0, 0.031],
    [3.48, 0.022],
    [3.73, 0.018],
    [3.78, 0.022],
    [3.8, 0.082],
    [3.86, 0.098],
    [4.04, 0.098],
    [4.06, 0.081],
    [6, 0.081],
  ];
  const profile = [
    ...half
      .slice(1)
      .reverse()
      .map(([z, y]) => [-z, y]),
    ...half,
  ];
  for (const [z, y] of profile) {
    const i = positions.length / 3;
    positions.push(0, y, z, 108, y, z);
    if (i) indices.push(i - 2, i, i + 1, i - 2, i + 1, i - 1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, mat);
  mesh.name = 'Fold · Rain Street';
  mesh.layers.set(ctx.layers.EXTERIOR);
  root.add(mesh);
  return {
    mesh,
    update(time) {
      uniforms.clock.value = time;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      mat.dispose();
    },
  };
}
