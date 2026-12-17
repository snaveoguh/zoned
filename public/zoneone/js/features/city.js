import { accessDistance } from './outback/clearance.js';
import {glassworks} from './city/glassworks.js';
import { CEIL, FLAT, ROOF_HOLES } from '../build.js';
import { aperture, portalVisible } from './city/portals.js';
import { weather } from './city/weather.js';
import { works } from './city/works.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { estate } from './city/layout.js';

// A single facade per block. Each cell is a flat with a virtual room behind the glass.
const facade = {
  vertexShader: `
varying vec3 p,n; varying float seed;
void main(){
vec4 world=instanceMatrix*vec4(position,1.);
p=world.xyz;
seed=instanceMatrix[3].x;
n=normalize(mat3(instanceMatrix)*normal);
gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader: `
uniform sampler2D concrete;
uniform float night;
varying vec3 p,n; varying float seed;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
vec3 eye=normalize(cameraPosition-p);
float dist=distance(cameraPosition,p);
vec3 u=normalize(vec3(n.z+.0001,0.,-n.x));
vec2 st=vec2(dot(p,u),p.y);
vec2 grid=st/vec2(2.12+2.31*fract(seed*.17),2.94);
vec2 b=fract(grid),id=floor(grid);
float k=hash(id+seed), row=hash(vec2(id.x,seed));
// Above the subpixel limit, shade a single shell with a sparse light field.
if(dist>570.){
 vec3 mass=mix(vec3(.063,.065,.061),vec3(.003,.008,.012),night);
 float light=step(k,.13*night)*step(.13,b.x)*step(b.x,.85)*step(.52,b.y);
 gl_FragColor=vec4(mass*(.65+.47*row)+light*vec3(.056,.066,.064)*(1.-smoothstep(620.,1460.,dist)),1.);
 return;
}
float bay=hash(vec2(floor(id.x*.5),seed));
float facadeType=hash(vec2(seed,seed));
float runoff=texture2D(concrete,st*vec2(.11,.018)).r;
float streak=texture2D(concrete,st*vec2(.84,.042)).r;
float stone=texture2D(concrete,st*.29).r;
float ao=(.45+.55*smoothstep(0.,55.,p.y))*(.6+.4*smoothstep(0.,.35,1.-b.y));
vec3 c=vec3(.82,.72,.61)*(.035+.27*stone+.16*runoff)*ao*(.62+.55*row);
c*=mix(vec3(.46,.54,.63),vec3(1.08,.72,.54),bay);
c*=.22+streak*1.55;
c*=.65+1.7*max(0.,dot(n,vec3(-.9,.3,.32)));
c*=mix(vec3(1.),vec3(.032,.065,.13),night);
float bank=hash(vec2(seed,floor(id.y*.25)));
float ribbon=step(.66,facadeType);
vec2 margin=mix(vec2(.105,.2),vec2(.025,.11),ribbon);
margin.y+=step(.67,bank)*.085;
if(n.y>.5){
 c=vec3(.22,.21,.2)*(.2+texture2D(concrete,p.xz*.09).r)*mix(1.,.055,night);
}else if(row>.17 && all(lessThan(abs(b-.5),.5-margin))){
 vec2 q=(b-margin)/(1.-2.*margin);
 vec2 ray=-vec2(dot(eye,u),eye.y)/max(.05,dot(n,eye));
 vec2 t=(step(vec2(0.),ray)-q)/(ray+.00001);
 float z=min(.85,min(t.x,t.y));
 vec2 room=q+ray*z;
 float shade=(.28+.6*room.y)*(.5+z)*(.45+.55*step(.16,room.x));
 float slat=step(.94,fract(q.y*9.))*step(k,.35);
 float frame=step(.022,abs(q.x-.5))*step(.022,abs(q.y-.76));
 float slum=smoothstep(2350.,2900.,distance(p.xz,vec2(-3100.,1150.)));
 float outage=step(.68,hash(floor(id/vec2(3.,5.))+seed))*slum;
 float lit=step(k,mix(.035,.22+.42*bank,night))*(1.-outage);
 if(outage>.5 && k<.54) frame*=.11;
 vec3 lamp=mix(vec3(1.,.345,.089),vec3(.21,.81,1.),step(.36+.36*bank,hash(id+12.+seed)));
 c=vec3(.021,.031,.038)*(.5+k)*mix(1.,.075,night)+
 lamp*lit*shade*(.4+hash(id+3.))*mix(.65,.21,night);
 // Furniture sits in the projected room, curtains hang just behind the pane.
 float furnishing=hash(id+seed+19.);
 float cabinet=step(room.x,.21+.39*furnishing)*step(room.y,.19+.45*furnishing);
 float curtain=step(q.x,.42*hash(id+51.))*step(.36,furnishing);
 c*=1.-cabinet*.84;
 c*=1.-curtain*(.58+.26*cos(q.x*63.));
 float tube=step(.87,room.y)*step(abs(room.x-.52),.26);
 c+=lamp*tube*lit*step(.64,bank)*.83;
 if(outage>.5 && k<.54){
   float board=step(abs(q.y-.47-(q.x-.5)*.38),.11);
   c=mix(c*.28,vec3(.056,.027,.014)*(.2+stone),board);
 }
 // Vertical sky reflections divided by tower shadows on the opposite bank.
 float horizon=smoothstep(-.1,.22,-eye.y+.08*row);
 c+=vec3(.014,.036,.042)*horizon*(.19+row)*(.26+streak*2.)*(1.-smoothstep(.94,1.,night));
 c*=mix(.15,1.,frame)*(1.-.62*slat);
}
if(n.y<.5 && dist<550.) {
 // Rain screens, projecting sills, inset lift shafts and vents.
 float slab=fract(grid.y*.25);
 c*=mix(.22,1.,smoothstep(.0,.22,1.-b.y));
 float service=step(.82,bay);
 vec3 zinc=mix(vec3(.052,.056,.051),vec3(.005,.008,.011),night)*(.55+stone+streak);
 if(service>.5) {
   c=zinc*(.24+.38*step(.18,b.x)+.27*step(.69,b.x));
   if(abs(b.x-.4)<.28&&b.y>.23&&b.y<.75)c*=.22+.46*step(.47,fract(b.y*16.));
   if(abs(b.x-.8)<.045)c=zinc*(.5+6.*abs(b.x-.81));
 }
 if(b.y<.04)c=zinc*1.43;
 if(bank<.14 && ribbon>.5){
   c=zinc*(.25+.72*step(.46,fract(grid.y*11.)));
   if(b.y>.84 && b.y<.91 && b.x<.89)c=vec3(.48,.125,.025);
 }
 float spill=exp(-abs(p.y-32.)*.32)*exp(-abs(p.x+74.)*.08);
 c+=vec3(.076,.022,.004)*spill;
 if(slab>.954&&facadeType>.38)c=zinc*(.76+.26*step(.97,slab));
 if(b.x<.048)c=zinc*(.32+15.*b.x);
 if(k>.71&&b.x>.56&&b.x<.95&&b.y>.04&&b.y<.33){
   vec2 ac=(b-vec2(.75,.185))*vec2(1.,1.22);
   c=zinc*mix(2.1,.26+.3*step(.4,fract(b.x*24.)),step(length(ac),.13));
 }
}

gl_FragColor=vec4(c,1.);
}`,
};

function letters(word) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  g.fillStyle = '#091015';
  g.fillRect(0, 0, 128, 1024);
  g.strokeStyle = '#ef9b5a';
  g.lineWidth = 4;
  g.fillStyle = '#7e3a1f';
  g.fillRect(9, 50, 3, 935);
  g.font = 'bold 82px monospace';
  g.textAlign = 'center';
  g.fillStyle = '#ff9150';
  for (let i = 0; i < word.length; i++)
    g.fillText(word[i], 64, 545 + (i - (word.length - 1) / 2) * 132);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function populate(ctx, root, night) {
  const concrete = ctx.mats.facade.map.clone();
  concrete.anisotropy = 1;
  const mat = new T.ShaderMaterial({
    ...facade,
    uniforms: { night, concrete: { value: concrete } },
  });
  const blocks = [],
    trim = [],
    foam = [],
    pose = new T.Object3D();
  function add(list, x, y, z, w, h, d, ry = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.y = ry;
    pose.updateMatrix();
    list.push(pose.matrix.clone());
  }
  function batch(list, material, name) {
    const m = new T.InstancedMesh(new T.BoxGeometry(), material, list.length);
    list.forEach((a, i) => m.setMatrixAt(i, a));
    m.name = name;
    root.add(m);
  }
  // Reserve the full span, including its leaning pylons and chase camera.
  const district = estate().filter(([x, z, w, d, h]) => {
    if (x <= 0 && h >= 37 && Math.abs((x + .3)*.346 + (z - 7)*.938) <= .5*(w*.346 + d*.938) + 39)
      return false;
    const radius = Math.hypot(w, d) * 0.5;
    // Keep the Salt Quay waterfront and its eastern causeway clear.
    if (Math.abs(Math.hypot(x - 640, z - 650) - 360) < radius + 35) return false;
    if (x + radius > 1000 && Math.abs(z - 650) < radius + 14) return false;
    return accessDistance(x, z) > radius + 14;
  });
  works(root, district, night, clock);
  district.forEach(([x, z, w, d, h], i) => {
    add(blocks, x, h / 2, z, w, h, d);
    if (i % 3 !== 1 || i < 6)
      add(
        blocks,
        x + w * 0.16,
        h * 0.56,
        z - d * 0.12,
        w * 0.49,
        h * 1.12,
        d * 0.61,
      );
    if (Math.hypot(x, z) > 325) return;
    add(trim, x, h, z, w + 0.7, 0.55, d + 0.7);
    for (let j = 0; j < 5; j++)
      add(trim, x - w * 0.3, h + 1, z + d * (j - 2) * 0.17, 4, 2, 2.2);
    if (i % 3 !== 1 || i < 6) add(trim, x, h * 1.12 + 6, z, 0.21, 12, 0.21);
    if (i % 3 !== 1 || i < 6) add(trim, x, h * 1.12, z, w * 0.18, 1, d * 0.24);
    add(foam, x, 1.41, z, w + 3, 0.02, d + 3);
    if (Math.hypot(x, z) > 165) return;
    const side = x < 0 ? 1 : -1;
    for (let j = -1; j <= 1; j++)
      add(
        trim,
        x + side * (w / 2 + 0.16),
        h / 2,
        z + d * 0.39 + j * 0.44,
        0.32,
        h,
        0.3,
      );
    for (let y = 3; y < h; y += 2.94) {
      add(trim, x + side * (w / 2 + 0.6), y, z - d * 0.15, 1.6, 0.21, d * 0.55);
      add(
        trim,
        x + side * (w / 2 + 1.33),
        y + 0.5,
        z - d * 0.15,
        0.14,
        0.85,
        d * 0.55,
      );
    }
    if ([0, 1].includes(i)) {
      const sign = new T.Mesh(
        new T.PlaneGeometry(3, 28),
        new T.MeshBasicMaterial({
          map: letters(
            [
              'VESPER',
              'ORIEL',
              'VALE',
              'NIVAL',
              'SILT',
              'AERA',
              'RAIL',
              'CIRRUS',
            ][i],
          ),
          color: new T.Color(1.3, 1.3, 1.3),
        }),
      );
      sign.rotation.y = (side * Math.PI) / 2;
      sign.position.set(x + side * (w / 2 + 0.62), h * 0.57, z + d * 0.276);
      root.add(sign);
    }
  });
  for (let j = 0; j < 240; j++) {
    const a = j * 2.4,
      r = 12 + 144 * Math.abs(Math.sin(j * 5.33));
    add(
      trim,
      r * Math.cos(a),
      1.43,
      r * Math.sin(a),
      0.2 + 0.4 * Math.abs(Math.sin(j)),
      0.12,
      0.25 + (j % 6) * 0.22,
      j,
    );
  }
  const roofMatrix = new T.Matrix4();
  for (let i = 0; i < ctx.exterior.roofs.count; i++) {
    ctx.exterior.roofs.getMatrixAt(i, roofMatrix);
    const origin = new T.Vector3().setFromMatrixPosition(roofMatrix);
    const size = new T.Vector3().setFromMatrixScale(roofMatrix);
    const ry = roofMatrix.elements[0] < 0.1 ? Math.PI / 2 : 0;
    const { x, y, z } = origin;
    add(trim, x, y + 0.9, z, size.x * 0.32, 1.45, size.z * 0.55, ry);
    for (const s of [-1, 1]) {
      const a = s * size.z * 0.47;
      add(
        trim,
        x + a * Math.sin(ry),
        y + 0.49,
        z + a * Math.cos(ry),
        size.x,
        0.48,
        0.2,
        ry,
      );
      add(trim, x + s, y + 1.96, z, 0.71, 1, 0.71);
    }
    add(foam, x, 1.41, z, size.x + 2, 0.02, size.z + 2, ry);
  }
  blocks.sort(
    (a, b) =>
      a.elements[12] ** 2 +
      a.elements[14] ** 2 -
      b.elements[12] ** 2 -
      b.elements[14] ** 2,
  );
  batch(blocks, mat, 'tenements');
  batch(
    trim,
    new T.MeshStandardMaterial({
      color: 0x514a44,
      roughness: 0.49,
      envMap: ctx.env.sky,
    }),
    'service',
  );
  batch(
    foam,
    new T.ShaderMaterial({
      uniforms: { wave: { value: ctx.exterior.nrm }, clock },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;varying vec3 p;void main(){v=uv;p=(instanceMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 v;varying vec3 p;uniform float clock;uniform sampler2D wave;void main(){float f=texture2D(wave,p.xz*.073+clock*.01).x;gl_FragColor=vec4(.45,.48,.4,smoothstep(.45,.9,f)*smoothstep(.45,.5,min(v.x,1.-v.x)+.46)*smoothstep(.0,.06,min(v.y,1.-v.y))*.6);}`,
    }),
    'surf',
  );
  return mat;
}
const clock = { value: 0 };
// A cached planar reflection, refreshed only when the camera moves.
// The mirrored camera sees the exterior layer alone.
function flood(ctx, night) {
  const { water, nrm } = ctx.exterior,
    old = water.material;
  const rt = new T.WebGLRenderTarget(512, 288, { type: T.HalfFloatType });
  const mirror = ctx.camera.clone(),
    vp = new T.Matrix4(),
    last = new T.Matrix4(),
    look = new T.Vector3();
  mirror.layers.set(ctx.layers.EXTERIOR);
  const mat = new T.ShaderMaterial({
    uniforms: {
      night,
      wave: { value: nrm },
      clock,
      spout: { value: new T.Vector3() },
      mirrorVP: { value: vp },
      reflection: { value: rt.texture },
    },
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 spout;uniform sampler2D wave,reflection;uniform mat4 mirrorVP;uniform float clock,night;varying vec3 p;
 void main(){
 // Crossing swells bend the fine wind ripples. Mip filtering fades the
 // fine texture into a still horizon, leaving the distant skyline intact.
 vec2 swell=texture2D(wave,p.xz*vec2(.006,.011)+clock*vec2(.003,-.002)).xy-.5;
 vec2 w=texture2D(wave,p.xz*.027+clock*vec2(.008,.002)+swell*.12).xy-.5;
 w+=.45*(texture2D(wave,p.zx*vec2(.156,.091)-clock*.012).xy-.5)+.52*swell;
 vec2 radial=p.xz-spout.xy;
 float dist=length(radial);
 float spray=spout.z*(1.-smoothstep(14.,58.,dist));
 w+=spray*(.8*w+.19*radial.yx*vec2(-1.,1.)/max(dist,1.));
 vec4 h=mirrorVP*vec4(p,1.);
 vec2 uv=clamp(.5+.5*h.xy/h.w+w*vec2(.022,.076),.002,.998);
 vec3 r=texture2D(reflection,uv).rgb;
 vec3 eye=normalize(cameraPosition-p);
 float tilt=dot(eye.xz,w);
 float f=pow(1.-clamp(abs(eye.y)+.23*tilt,0.,1.),3.);
 float crest=smoothstep(.17,.42,tilt);
 vec3 scatter=vec3(.012,.038,.046)+vec3(.042,.073,.083)*crest;
 float foam=spray*smoothstep(.08,.37,length(w)+.08*sin(dist*1.6-clock*4.+7.*tilt));
 scatter+=vec3(.21,.32,.34)*foam;
 gl_FragColor=vec4(scatter*(1.-.94*night)+r*(.18+.56*f),1.);
 }`,
  });
  water.material = mat;
  let refreshed = -1;
  return {
    invalidate() {
      last.identity();
    },
    draw() {
      const { camera, renderer, scene } = ctx;
      camera.updateMatrixWorld();
      if (
        last.elements.every(
          (a, i) =>
            Math.abs(a - camera.matrixWorld.elements[i]) <
            (i >= 12 ? 0.45 : 0.042),
        ) &&
        (mat.uniforms.spout.value.z < .01 || clock.value - refreshed < .18) &&
        mirror.aspect === camera.aspect
      )
        return;
      refreshed = clock.value;
      last.copy(camera.matrixWorld);
      mirror.aspect = camera.aspect;
      mirror.fov = camera.fov + 5;
      mirror.updateProjectionMatrix();
      mirror.position.copy(camera.position);
      mirror.position.y = 2 * water.position.y - camera.position.y;
      camera.getWorldDirection(look);
      look.y *= -1;
      mirror.lookAt(look.add(mirror.position));
      mirror.updateMatrixWorld();
      vp.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      const target = renderer.getRenderTarget(),
        auto = renderer.shadowMap.autoUpdate;
      water.visible = false;
      renderer.shadowMap.autoUpdate = false;
      try {
        renderer.setRenderTarget(rt);
        renderer.render(scene, mirror);
      } finally {
        renderer.setRenderTarget(target);
        renderer.shadowMap.autoUpdate = auto;
        water.visible = true;
      }
    },
    dispose() {
      water.material = old;
      mat.dispose();
      rt.dispose();
    },
  };
}

// Window reveals match build.js. Pad their extent so a clipped jamb or a
// wide third-person frustum never loses the background at the silhouette.
function outlook(ctx) {
  const { O, camera, builder } = ctx;
  const windows = [],
    skylights = [];
  const frustum = new T.Frustum(),
    vp = new T.Matrix4();
  for (const [axis, c, start, end, sill] of [
    ['x', 0, 0.8, 2.6, 1],
    ['x', 0, 3.9, 8.7, 0.35],
    ['x', FLAT.x1, 1, 2.5, 0.9],
    ['x', FLAT.x1, 6, 7.8, 0.9],
    ['z', 0, 7.6, 8.4, 1.6],
    ['z', 0, 10, 12, 0.9],
    ['z', FLAT.z1, 0.8, 5.2, 0.9],
    ['z', FLAT.z1, 7.5, 12, 0.9],
  ]) {
    const x = axis === 'x' ? c : start,
      z = axis === 'z' ? c : start;
    windows.push(
      aperture(
        x - 0.08,
        O.y + sill - 0.08,
        z - 0.08,
        (axis === 'x' ? c : end) + 0.08,
        O.y + 2.29,
        (axis === 'z' ? c : end) + 0.08,
      ),
    );
  }
  for (const [a, b, c, d] of ROOF_HOLES)
    skylights.push(
      aperture(
        a - 0.1,
        O.y + CEIL - 0.08,
        c - 0.1,
        b + 0.1,
        O.y + CEIL + 0.38,
        d + 0.1,
      ),
    );
  const walls = [];
  for (const { min, max } of builder.colliders) {
    if (min.y > O.y + 0.02 || max.y < O.y + CEIL - 0.02) continue;
    const axis = max.x - min.x < max.z - min.z ? 'x' : 'z',
      across = axis === 'x' ? 'z' : 'x';
    if (max[axis] - min[axis] > 0.21) continue;
    walls.push({
      axis,
      across,
      c: (min[axis] + max[axis]) * 0.5,
      lo: min[across] + 0.02,
      hi: max[across] - 0.02,
      bottom: min.y + 0.02,
      top: max.y - 0.02,
    });
  }
  const sees = (portal) =>
    portalVisible(camera.position, portal, frustum.planes, walls);
  return () => {
    const { x, y, z } = camera.position;
    if (
      x < 0.12 ||
      x > FLAT.x1 - 0.12 ||
      z < 0.12 ||
      z > FLAT.z1 - 0.12 ||
      y < O.y ||
      y > O.y + CEIL - 0.1
    )
      return 2;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    return windows.some(sees) ? 2 : skylights.some(sees) ? 1 : 0;
  };
}

registerSystem({
  id: 'city',
  init(ctx) {
    const { exterior, sun, sunInfo, post, scene, GI } = ctx;
    const group = new T.Group(),
      night = { value: 0 };
    const hidden = exterior.root.children.filter((m) => m.name === 'estate');
    hidden.forEach((m) => (m.visible = false));
    const old = exterior.blocks.material;
    exterior.blocks.material = populate(ctx, group, night);
    const glass = glassworks(group,true);
    const disposeWeather = weather(group, night, clock);
    group.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
    scene.add(group);
    const mirror = flood(ctx, night);
    const visibility = outlook(ctx);
    const layer = ctx.layers.EXTERIOR;
    this.cull = ctx.params.get('portals') !== '0';
    this.update = (_, dt, time) => {
      clock.value = time;
      const view = ctx.state.outback?.active ? 0 : this.cull ? visibility() : 2;
      ctx.state.city.outlook = view;
      if (view) ctx.camera.layers.enable(layer);
      else ctx.camera.layers.disable(layer);
      if (view === 2) mirror.draw();
    };
    const sky = ctx.sky.background;
    const grain = post.lens.grain;
    post.lens.grain = 0.003;
    const original = [
      sun.intensity,
      sun.color.clone(),
      sunInfo.fogCol.clone(),
      sunInfo.ambCol.clone(),
      post.fog.u.haze.value,
      post.ev,
      scene.backgroundIntensity,
    ];
    const walls = exterior.root.children.filter(
      (m) => m.geometry?.parameters.openEnded,
    );
    walls.forEach((m) => (m.scale.y = 1.85));
    const roof = exterior.roofs.material;
    const rough = roof.roughness;
    const surfaces = new Map();
    for (const parent of [group, exterior.root])
      parent.traverse(({ material: m }) => {
        if (m?.isMeshStandardMaterial) surfaces.set(m, m.envMapIntensity);
      });
    roof.roughness = 0.29;
    this.setTime = (slot) => {
      const dark = slot === 'night',
        storm = !dark && slot !== 'golden';
      night.value = storm ? 0.91 : Number(dark);
      for (const [m, intensity] of surfaces)
        m.envMapIntensity = intensity * (dark ? 0.026 : storm ? 0.054 : 1);
      mirror.invalidate();
      ctx.drones.mat.uniforms.sunCol.value.set(
        ...(dark
          ? [0.012, 0.028, 0.04]
          : storm
            ? [0.04, 0.055, 0.066]
            : [1, 0.7, 0.45]),
      );
      ctx.state.city.slot = dark ? 'night' : storm ? 'rain' : 'golden';
      sun.intensity = original[0] * (dark ? 0.009 : storm ? 0.12 : 1);
      sun.color.copy(original[1]);
      if (dark) sun.color.setRGB(0.25, 0.5, 1);
      ctx.sky.background = dark || storm ? ctx.sky.env : sky;
      scene.background = ctx.sky.background;
      scene.backgroundIntensity = dark ? 0.003 : storm ? 0.068 : 1;
      sunInfo.fogCol.copy(original[2]).multiplyScalar(dark ? 0.007 : 0.58);
      sunInfo.fogCol.multiply(new T.Vector3(1.35, 0.86, 0.57));
      sunInfo.ambCol.copy(original[3]);
      if (storm) {
        sunInfo.ambCol.set(0.012, 0.048, 0.069);
        sunInfo.fogCol.set(0.29, 0.141, 0.054);
      }
      if (dark) {
        sunInfo.ambCol.set(0.002, 0.009, 0.024);
        sunInfo.fogCol.set(0.018, 0.044, 0.091);
      }
      GI.giSky.value.forEach((v, i) =>
        v.copy(ctx.sky.sh[i]).multiplyScalar(dark ? 0.025 : storm ? 0.21 : 1),
      );
      post.fog.u.haze.value = dark ? 0.00055 : storm ? 0.00072 : 0.000215;
      post.ev = dark ? -1.8 : storm ? -1.32 : -0.38;
      ctx.events.emit('city:time', ctx.state.city.slot);
      if (dark || storm || ctx.state.city.ready) ctx.rebake();
    };
    const village = !ctx.params.get('tour') || ctx.params.get('tour') === 'village';
    this.setTime(ctx.params.get('city') || (village && ctx.params.get('start') !== 'city' && ctx.systems.get('outback') ? 'golden' : 'rain'));
    ctx.state.city.ready = true;
    this.dispose = () => {
      this.setTime('golden');
      post.lens.grain = grain;
      post.ev = original[5];
      post.fog.u.haze.value = original[4];
      scene.backgroundIntensity = original[6];
      sunInfo.fogCol.copy(original[2]);
      ctx.state.city.ready = false;
      hidden.forEach((m) => (m.visible = true));
      walls.forEach((m) => (m.scale.y = 1));
      roof.roughness = rough;
      exterior.blocks.material.uniforms.concrete.value.dispose();
      exterior.blocks.material = old;
      ctx.camera.layers.enable(layer);
      mirror.dispose();
      glass.dispose();
      disposeWeather();
      group.removeFromParent();
      group.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
        m.dispose?.();
      });
    };
  },
});
