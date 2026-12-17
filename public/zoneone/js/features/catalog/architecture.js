import { buildPlot } from './buildings.js';

// Off-line catalogue camera. The same lot, shop, podium and skyline profile
// as the streamed street, with a fixed pool of instances reused per batch.
const pools = new WeakMap();
const colors = [
  [0.04, 0.59, 0.83],
  [1, 0.21, 0.18],
  [0.09, 0.77, 0.46],
  [1, 0.32, 0.047],
  [0.63, 0.24, 0.94],
];
const vertex = `
 attribute float detail;
 varying vec3 p,n,ink;
 varying vec2 st;
 flat varying float kind;
 void main(){
   vec4 q=instanceMatrix*vec4(position,1.);
   kind=detail;
   if(detail==0.&&abs(normal.x)>.95&&length(instanceMatrix[2].xyz)>1.7&&length(instanceMatrix[1].xyz)>1.36)kind=4.;
   if(kind==7.)q.xyz+=vec3(.091,.033,.12)*sin(q.x+q.z+uv.x*8.)*(1.-uv.y);
   p=q.xyz;n=normalize(mat3(instanceMatrix)*normal);
   ink=instanceColor;st=uv;
   gl_Position=projectionMatrix*viewMatrix*q;
 }`;
const noise = `
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float grain(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }`;
const fragment = `
 uniform vec3 sky,sun;
 uniform vec2 plot;
 varying vec3 p,n,ink;
 varying vec2 st;
 flat varying float kind;
 ${noise}
 void main(){
   vec3 N=normalize(n),V=normalize(cameraPosition-p);
   vec3 light=normalize(vec3(-.48,.36,.84));
   float facing=dot(N,light);
   vec3 col=ink*(vec3(.31,.43,.61)*(.73+.31*N.y)+sun*max(0.,facing)*1.45);
   vec2 uv=vec2(abs(N.x)>.65?p.z:p.x,p.y);
   if(abs(N.y)>.5)uv=p.xz;
   float gritty=hash(floor(uv*62.));
   float rust=grain(uv*vec2(2.4,.29));
   float dist=length(cameraPosition-p);
   if(kind==15.){
     vec2 q=abs(p.xz)-plot*.5;
     float edge=max(q.x,q.y);
     float foot=1.-smoothstep(1.82,1.91,edge);
     vec2 tile=uv*vec2(.87,1.62);tile.x+=.5*mod(floor(tile.y),2.);
     float seam=step(.026,min(fract(tile.x),fract(tile.y)));
     float wet=grain(p.xz*vec2(2.,9.))*.56+grain(p.xz*.46)*.44;
     col=mix(vec3(.027,.044,.066),vec3(.138,.148,.159)*(.57+.43*seam),foot);
     col*=.44+.62*wet+.21*gritty;
     vec2 image=p.xz-3.*V.xz/max(V.y,.012);
     float strip=max(abs(image.x)-plot.x*.5,abs(image.y)-plot.y*.5);
     col+=sun*exp(-abs(strip+.9)*.46)*wet*.45;
     col+=sky*.15*wet*(1.-V.y);
     col+=vec3(.55,.35,.11)*step(abs(edge-3.8),.072)*step(.3,fract((p.x+p.z)*.19));
     col+=sun*.11*step(abs(edge-1.91),.046);
     col*=.2+.8*smoothstep(0.,1.3,edge);
   }else if(kind==9.){
     col=ink*(.37+1.17*grain(uv*5.))*(.5+max(0.,N.y));
     col+=sun*.25*max(facing,0.);
   }else if(kind==7.||kind==8.){
     col=mix(ink,vec3(.93,.78,.5),step(.6,fract(st.x*(kind==8.?18.:6.))))*(.65+.15*sin(st.x*24.));
   }else if(kind>=20.||kind==10.){
     vec2 q=st-.5;
     float sig=min(abs(length(q)-.3),abs(abs(q.x+.42*q.y)-.11));
     col=mix(vec3(.015,.021,.024),ink,step(sig,.037)+step(.43,abs(q.y)));
   }else if(kind==16.){
     vec2 cell=uv/vec2(1.35,3.12);
     col=ink*(.68+.65*max(0.,facing));
     col*=.71+.24*step(.77,fract(cell.x))+.2*step(.83,fract(cell.y));
     col+=vec3(.65,.32,.12)*step(.78,hash(floor(cell)))*step(.31,fract(cell.x))*step(.45,fract(cell.y));
     col=mix(col,sky,.29+.5*smoothstep(58.,230.,dist));
   }else if(max(max(ink.r,ink.g),ink.b)>.98){
     col=ink;
   }else if(kind>0.&&kind<7.&&abs(N.y)<.5){
     bool shop=kind==1.;
     vec2 wall=uv/vec2(shop?1.2:1.12+.138*mod(kind,4.),shop?3.:3.16);
     wall.y-=shop?0.:1.22;
     vec2 id=floor(wall),cell=fract(wall),e=abs(cell-.5);
     float a=hash(id+ink.rg),bay=hash(floor(wall/vec2(3.,2.)));
     float occupied=step(shop?.21:.58,a)*step(.13,bay);
     float width=shop?.47:(kind==3.?.325:.437);
     float height=shop?.437:(kind==4.?.255:.364);
     float opening=step(e.x,width)*step(e.y,height);
     if(kind==3.&&cell.y>.5)opening*=step(length(vec2(e.x,e.y*.82)),.32);
     vec3 r=reflect(-V,N);
     float roof=hash(vec2(floor(atan(r.x,r.z)*12.),1.))*.64-.26;
     vec3 pane=mix(vec3(.017,.033,.052),sky*.36,smoothstep(roof,roof+.022,r.y));
     vec2 room=cell+vec2(dot(V,vec3(N.z,0.,-N.x)),V.y)*.29;
     float blinds=step(.58,fract(cell.y*11.))*step(cell.y,bay);
     float mullions=step(.023,e.x)*step(.021,abs(cell.y-.728));
     pane+=occupied*(1.-.55*blinds)*(.26+.68*a)*mix(sun,vec3(.5,.89,1.),step(.73,bay))*
       (.38+.62*step(.16,fract(room.x)))*(.6+.4*step(.34,room.y));
     col*=.56+.23*rust+.29*gritty;
     if(kind==5.){vec2 brick=uv*vec2(2.,4.8);brick.x+=.5*mod(floor(brick.y),2.);
       col*=.74+.26*step(.06,min(fract(brick.x),fract(brick.y)));}
     col=mix(col,pane*(.12+.88*mullions),opening);
     col+=sun*.12*exp(-abs(p.y-3.32)*1.83);
     col*=.68+.32*smoothstep(.01,.19,cell.y);
   }else{
     col*=.71+.24*rust+.17*gritty;
     col+=sun*pow(max(0.,dot(reflect(-V,N),light)),13.)*.51;
   }
   col*=1.-.17*dot(st-.5,st-.5);
   col*=1.-.39*dot(gl_FragCoord.xy/448.-.5,gl_FragCoord.xy/448.-.5);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }`;
function studio(T) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.16, 800);
  const uniforms = {
    sky: { value: new T.Color() },
    sun: { value: new T.Color() },
    plot: { value: new T.Vector2() },
  };
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.99,1.);}`,
      fragmentShader: `varying vec2 st; uniform vec3 sky,sun;${noise}
 void main(){
   vec2 q=st*vec2(3.,10.);
   float cloud=.52*grain(q)+.31*grain(q*2.6)+.17*grain(q*8.);
   float glow=exp(-length(st-vec2(.156,.61))*4.);
   vec3 c=mix(sky,vec3(.047,.106,.195),smoothstep(.36,1.14,st.y));
   c+=sun*(.23*cloud+.85*glow);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -2;
  scene.add(backdrop);
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  });
  const meshes = {};
  function pool(shape, g, count) {
    g.setAttribute(
      'detail',
      new T.InstancedBufferAttribute(new Float32Array(count), 1),
    );
    const m = new T.InstancedMesh(g, mat, count);
    m.frustumCulled = false;
    scene.add(m);
    meshes[shape] = m;
  }
  pool('box', new T.BoxGeometry(), 1800);
  pool('cloth', new T.PlaneGeometry(1, 1, 10, 3), 90);
  pool('orb', new T.IcosahedronGeometry(0.5, 1), 256);
  pool('drum', new T.CylinderGeometry(0.42, 0.5, 1, 16), 30);
  const dummy = new T.Object3D(),
    color = new T.Color();
  function add(shape, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0, k = 0) {
    const m = meshes[shape],
      i = m.count++;
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz, 'YXZ');
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    m.setColorAt(i, color.setRGB(...c));
    m.geometry.attributes.detail.setX(i, k);
  }
  return { scene, camera, uniforms, meshes, add };
}
export function architecture(T, renderer, building, plot) {
  if (!pools.has(renderer)) pools.set(renderer, studio(T));
  const { scene, camera, uniforms, meshes, add } = pools.get(renderer);
  const { w, d, h } = plot;
  const zone = Math.floor(building.index / 5),
    tone = colors[zone];
  uniforms.sky.value.setRGB(0.35 + zone * 0.031, 0.496, 0.61);
  uniforms.sun.value.setRGB(1.52, 0.74, 0.32);
  uniforms.plot.value.set(w, d);
  for (const mesh of Object.values(meshes)) mesh.count = 0;
  buildPlot(building, { x: 0, z: 0, w, d, h }, tone, true, add);
  const box = (x, y, z, W, H, D, c, k = 0, angle = 0) =>
    add('box', x, y, z, W, H, D, c, 0, angle, 0, k);
  box(0, -0.16, 0, 310, 0.32, 310, [0.13, 0.14, 0.15], 15);
  const yaw = (w > d ? 0.48 : 1.03) + 0.14 * Math.cos(building.id * 1.23),
    u = Math.sin(yaw),
    v = Math.cos(yaw);
  const high = h + [2.7, 2.37, 2.61, 6][building.cap];
  const extent = (w + 2) * v + (d + 2) * u;
  const depth = w * u + d * v;
  const distance = Math.max(
    extent * 1.37 + depth * 0.14,
    high * 1.39 + depth * 0.32,
  );
  camera.position.set(distance * u, high * 0.28 + 1.67, distance * v);
  camera.lookAt(0, high * 0.477, 0);
  // Recess the other towers behind the portrait subject. Two terraces of
  // independently oriented buildings keep the horizon broken at either side.
  let seed = building.id + 49;
  const r = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let j = 0; j < 56; j++) {
    const a = ((j % 28) - 13.5) * 6.5 + (r() - 0.5) * 5,
      b = 32 + r() * 22 + Math.floor(j / 28) * 53;
    const x = v * a - u * b,
      z = -u * a - v * b;
    const H =
      (0.16 + 0.91 * r() * r()) *
      (high * 0.83 + 31) *
      (0.35 + 0.65 * Math.min(1, Math.abs(a) / 41));
    const c = [0.067, 0.114, 0.179],
      width = 6 + 8 * r();
    box(x, H * 0.5, z, width, H, width * 0.81, c, 16);
    box(x, H * 1.04, z, width * 0.73, H * 0.09, width * 0.51, c, 16);
  }
  // Recessed vents, fine aluminium rooftop railings and edge beacons.
  for (const [x, z, W, D, rise] of building.parts) {
    const tx = Math.min(3.92, h * 0.68);
    const y = tx + (h - tx) * rise;
    const dim = [0.037, 0.049, 0.065];
    const span = w * W * 0.95;
    box(x * w, y + 0.54, z * d + D * d * 0.46, span, 0.036, 0.046, dim);
    for (let i = 0; i <= 5; i++)
      box(
        x * w + span * (i / 5 - 0.5),
        y + 0.3,
        z * d + D * d * 0.46,
        0.037,
        0.51,
        0.037,
        dim,
      );
    if (D * d > 4 && W * w > 4) {
      box(
        x * w,
        y + 0.5,
        z * d - D * d * 0.29,
        2.18,
        0.81,
        1.12,
        [0.124, 0.141, 0.145],
      );
      for (let j = 0; j < 5; j++)
        box(
          x * w,
          y + 0.26 + j * 0.121,
          z * d - D * d * 0.29 + 0.57,
          1.96,
          0.063,
          0.067,
          dim,
        );
    }
  }
  const steel = [0.044, 0.047, 0.053],
    warm = [3.2, 1.4, 0.47];
  for (const sign of [-1, 1]) {
    const x = (w * 0.5 + 1.49) * sign,
      z = d * 0.45;
    box(x, 1.87, z, 0.094, 3.74, 0.094, steel);
    box(x, 3.74, z, 0.74, 0.14, 0.23, steel);
    box(x, 3.648, z, 0.58, 0.043, 0.18, warm);
    for (let j = -2; j <= 2; j++)
      box(x, 0.31, j * d * 0.159, 0.135, 0.62, 0.135, steel);
  }
  for (const mesh of Object.values(meshes)) {
    mesh.visible = mesh.count > 0;
    if (!mesh.visible) continue;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.geometry.attributes.detail.needsUpdate = true;
  }
  renderer.render(scene, camera);
}
