import { lights } from './lanterns.js';
import { surface } from '../surface.js';
import { leaves } from './leaves.js';
import * as T from 'three';
import { size, parcel } from './plan.js';
import { reed } from '../billboards/script.js';
import {
  buildings as catalogue,
  buildingAt,
  buildPlot,
  grove,
} from '../catalog/buildings.js';
import { relic } from './relics.js';
const tints = [
  [0.05, 0.61, 0.91],
  [1, 0.25, 0.35],
  [0.06, 0.79, 0.39],
  [1, 0.31, 0.04],
  [0.57, 0.13, 1],
];
function placards() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 512;
  const pen = canvas.getContext('2d');
  for (const spec of catalogue) {
    if (spec.cap || spec.shop) continue;
    reed(
      pen,
      spec.name,
      400 * (spec.index % 5) + 18,
      102 * Math.floor(spec.index / 5) + 7,
      364,
      88,
      'white',
    );
  }
  return new T.CanvasTexture(canvas);
}
export function streets(ctx) {
  const signs = placards(),
    spray = leaves();
  const root = new T.Group(),
    tiles = new Map();
  root.name = 'The Fold';
  ctx.scene.add(root);
  const geo = {
    box: new T.BoxGeometry(),
    drum: new T.CylinderGeometry(0.31, 0.5, 1, 9),
    cloth: new T.PlaneGeometry(1, 1, 6, 3),
    orb: new T.IcosahedronGeometry(0.5, 1),
    ring: new T.TorusGeometry(0.5, 0.018, 6, 40),
  };
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      signs: { value: signs },
      spray: { value: spray },
      clock: { value: 0 },
      wall: { value: ctx.mats?.wallPaint?.map },
      metal: { value: ctx.mats?.rust?.map },
    },
    vertexShader: `
 attribute float style;
 varying vec3 v,n,col,local; varying vec2 st; flat varying float kind; uniform float clock;
 void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 col=instanceColor;
 n=normalize(mat3(instanceMatrix)*normal);
 local=p.xyz;kind=style;st=uv;
 if(style==7.||style==12.||style==14.){
   p.xyz+=vec3(.16,.037,.12)*sin(2.1*clock+p.x+p.z+st.x*5.)*(1.-uv.y);
 }else if(style==9.){
   float sway=sin(1.47*clock+p.x*.56+p.z*.83);
   p.x+=.16*sway;p.y+=.09*sway;
   p.xyz+=n*(.025*length(instanceMatrix[0].xyz))*sin(local.z*4.12+local.x*1.93);
 }else if(style==-1.&&instanceMatrix[3].y>3. && instanceMatrix[3].y<20. && length(instanceMatrix[0].xyz)<.55)
 p.y+=.17*sin(clock+instanceMatrix[3].x);
 v=(modelMatrix*p).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
    fragmentShader: `
 varying vec3 v,n,col,local;varying vec2 st;flat varying float kind;
 uniform float clock;
 uniform sampler2D wall,metal,signs,spray;
      ${surface}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005838))));}
 void main(){
 float dist=length(v-cameraPosition);
 vec3 normal=normalize(n), eye=normalize(cameraPosition-v);
 float light=.54+.35*dot(normal,vec3(.5,.8,.3));
 vec3 c=col*light;
 vec2 uv=vec2(abs(n.x)>.5?local.z:local.x,local.y);
 float grain=hash(floor(uv*47.));
 if(kind==13.){
   vec2 t=local.xz;
   float moss=texture2D(wall,t*.083).g;
   c=mix(vec3(.021,.043,.032),vec3(.147,.23,.061),moss*1.63);
   c*=.65+.71*texture2D(metal,t*.43).g;
 }else if(local.y<.01&&kind==0.){
 vec2 g=local.xz;
 float edge=min(min(g.x,g.y),min(36.-g.x,36.-g.y));
 vec2 st=g*vec2(.85,1.7);
 st.x+=.5*mod(floor(st.y),2.);
 vec2 seam=abs(fract(st)-.5);
 float crack=smoothstep(.46,.5,max(seam.x,seam.y));
 // Broken rain sheen. Project light strips along the view ray, then
 // split their reflections over grout, rough aggregate and puddles.
 vec2 p = v.xz;
 float chips = texture2D(metal,p*.41).r;
 float rain = texture2D(wall,p*.117).g;
 float wet = .23 + .77*smoothstep(.11,.44,rain+.31*chips);
 float fres = pow(clamp(1.-eye.y,0.,1.),3.);
 c*=.33+.48*hash(floor(st))+.41*chips-.24*crack;
 c+=fres*wet*vec3(.058,.13,.18);
 vec2 ray=g-3.6*eye.xz/max(.26,eye.y);
 ray+=(chips-.31)*.68+.12*hash(floor(p*27.));
 vec2 delta=abs(mod(ray+6.,12.)-6.);
 float bands=min(delta.x,delta.y);
 vec3 tint=max(vec3(0.),(col-.034)*18.);
 vec3 neon=mix(tint,vec3(1.,.108,.28),step(delta.x,delta.y));
 c+=neon*exp(-bands*3.)*(.05+.36*fres)*wet*(1.-crack)*(.41+chips);
 float kerb=abs(edge-2.4);
 c+=tint*(.09*exp(-kerb*3.)+.83*(1.-smoothstep(.02,.064,kerb))*step(.39,fract((g.x+g.y)*.33)));
 }else if(kind==15.||kind==16.){
   // Animated orbital adverts. Split sun and eclipse, with a ring of
   // radial calibration marks and alternating diagonal print overdraw.
   vec2 q=(st-.5)*vec2(1.,2.);
   float radius=length(q);
   float angle=atan(q.y,q.x+.00001);
   float tick=step(.65,fract(angle*9.55+clock*.14));
   float stripe=step(.47,fract(8.*q.y+q.x*4.-clock*.13));
   float halo=exp(-abs(radius-.41)*48.);
   float iris=1.-smoothstep(.31,.32,radius);
   float shadow=length(q+vec2(.152*sin(clock*.53+kind),.127));
   float disc=iris*step(.26,shadow);
   float marks=tick*step(.345,radius)*step(radius,.388);
   float cut=abs(q.y-.31*q.x);
   c=vec3(.014,.009,.029)+col*(.14*stripe+halo+marks+disc);
   c+=vec3(.63,.81,.91)*step(.52,cut)*step(cut,.62)*stripe;
   c+=col*exp(-abs(cut-.76)*77.);
   c*=.81+.15*sin(st.y*487.);
 }else if(kind==14.){
   vec4 leaf=texture2D(spray,st);
   if(leaf.a<.35)discard;
   float glint=.5+.5*sin(dot(floor(local*7.),vec3(.72,2.7,1.3)));
   c=col*(.23+1.48*leaf.r)*(.74+.26*glint)+vec3(.062,.069,.006)*leaf.g;
 }else if(kind==9.||kind==12.){
   float sun=.32+.68*smoothstep(-.7,.9,n.y);
   float mottled=texture2D(wall,uv*.47).g;
   if(kind==9.){
     vec4 leaves=texture2D(spray,fract(vec2(local.x+.54*local.z,local.y+.38*local.z)*.36));
     float facing=abs(dot(eye,normal));
     if(facing<.34 && leaves.a<.5) discard;
     sun*=.27+leaves.r*1.3;
   }
   c=col*(sun+.42*mottled)*(.73+.38*grain);
   c+=vec3(.15,.27,.061)*pow(max(1.-abs(dot(eye,normal)),0.),3.)*mottled;
   if(kind==12.&&abs(st.x-.5)>.17+.14*sin(st.y*44.))discard;
 }else if(kind==11.){
   c*=.41+texture2D(metal,vec2(uv.x*.86,uv.y*.062)).g*2.;
 }else if(kind==7.||kind==8.){
   float band=step(.61,fract(st.x*(kind==7.?5.:22.)));
   c=mix(col,vec3(.77,.57,.34),band*.72)*(.82+.27*sin(st.x*25.));
   c*=.66+.74*texture2D(wall,uv).g;
 }else if(kind>=20.){
   float idx=kind-20.;
   vec2 row=vec2(mod(idx,5.)*400.,floor(idx/5.)*102.);
   float glyph=texture2D(signs,vec2(0.,1.)+(row+vec2(st.x,1.-st.y)*vec2(400.,102.))/vec2(2000.,-512.)).a;
   c=mix(vec3(.026,.019,.017),col,glyph);
   c+=vec3(.37,.18,.061)*step(.453,abs(st.y-.5));
 }else if(kind==10.){
   // Stencilled emblems on lacquer posters and lit shop blades.
   vec2 q=st-.5;
   float mark=abs(length(q)-.25);
   float bars=abs(abs(q.x+.44*q.y)-.12);
   float icon=1.-smoothstep(.022,.036,min(mark,bars));
   c=mix(vec3(.018,.027,.03),col,icon+step(.459,max(abs(q.x),abs(q.y))));
   c*=.72+.61*texture2D(wall,uv*.59).g;
 }else if(max(max(col.r,col.g),col.b)>.96){c=col;}
 else if(abs(n.y)<.02 && kind>0.){
   float frontage=1.-step(1.5,kind);
   vec2 win=uv/vec2(.97+.24*mod(kind,4.),3.13);
   vec2 cell=fract(win);
   float id=hash(floor(win)+col.rg*17.);
   float bay=hash(floor(win/vec2(3.,2.))+col.bg);
   vec2 e=abs(cell-.5);
   float ww=kind==3.?.284:kind==6.?.48:.412;
   float wh=kind==4.?.23:kind==2.?.46:.36;
   float glass=step(e.x,ww)*step(e.y,wh);
   if(kind==3.&&cell.y>.54)glass*=step(length(vec2(e.x,(cell.y-.54)*1.45)),.287);
   if(frontage>.5)glass=step(e.x,.467)*step(.31,uv.y)*step(uv.y,2.68);
   float on=step(.68-.24*frontage,id)*step(.18,bay);
   float weather=brokenGrain(wall,uv*.29,col.rg*13.).r;
   float streak=texture2D(metal,uv*vec2(.85,.053)).g;
   // Separate the sun-facing planes from the cool return walls, then lay
   // the window ink over that wash. Use local metres so the glints stay
   // attached to each facade when the streaming window moves.
   float key=step(.12,dot(normal,vec3(-.73,.32,.48)));
   c*=mix(vec3(.52,.69,1.07),vec3(1.21,1.11,.88),key);
   c*=.58+.58*weather+.23*streak;
   float hood=smoothstep(.86,.88,cell.y)*(1.-smoothstep(.97,.98,cell.y));
   c*=1.-hood*.38;
   if(kind==5.){
     vec2 brick=uv*vec2(2.1,5.3);brick.x+=.5*mod(floor(brick.y),2.);
     c*=.68+.32*step(.047,min(fract(brick.x),fract(brick.y)));
   }
   vec3 r=reflect(-eye,normal);
   float skyline=hash(vec2(floor(atan(r.x,r.z)*13.),.61))*.64-.3;
   vec3 pane=mix(vec3(.019,.032,.056),vec3(.131,.21,.27),smoothstep(skyline,skyline+.038,r.y));
   float blinds=1.-step(.65,fract(cell.y*13.))*step(cell.y,bay)*.48;
   float mullion=step(.025,e.x)*step(.014,abs(cell.y-.74));
   pane+=blinds*(.26+.55*id)*on*mix(vec3(1.,.57,.24),vec3(.23,.75,.96),step(.58,bay));
   float sheen=fract((uv.x+.39*uv.y)*.099+col.b);
   float slash=step(.78,sheen)*step(sheen,.856)+step(.885,sheen)*step(sheen,.9);
   pane+=vec3(.062,.115,.14)*slash*(1.-on*.78);
   float frame=max(e.x-ww,e.y-wh);
   float nib=(1.-smoothstep(.007,.024,abs(frame)))*(1.-frontage)*step(.5,kind)*step(kind,6.)*(1.-smoothstep(22.,62.,dist));
   if(kind==3. && cell.y>.54)nib=0.;
   c=mix(c,pane*(.09+.91*mullion),glass);
   c=mix(c,vec3(.004,.006,.018),nib);
   c+=.051*pow(max(0.,1.-abs(dot(normal,eye))),3.);
   c*=.64+.25*grain+.21*smoothstep(0.,3.,uv.y);
 }
 gl_FragColor=vec4(mix(c,vec3(.065,.102,.15),smoothstep(24.,145.,dist)),1.);
 }`,
  });
  const dummy = new T.Object3D(),
    color = new T.Color();
  function tile(x, z, near, connected) {
    const { kind, plots, seed, forest, village } = parcel(x, z),
      tone = tints[kind],
      hot = tone.map((v) => v * 3.8);
    const group = new T.Group(),
      rows = { drum: [], cloth: [], box: [], orb: [], ring: [] };
    function add(
      shape,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      rx = 0,
      ry = 0,
      rz = 0,
      style = 0,
    ) {
      if (forest && style === 9) {
        // Smaller opaque core, with uneven sprays at its silhouette.
        const twist = x * 1.7 + z * 0.31;
        for (let j = 0; j < 3; j++) {
          const a = twist + j * 2.094;
          add(
            'cloth',
            x + w * 0.21 * Math.cos(a),
            y + h * 0.15 * Math.sin(twist + j),
            z + d * 0.21 * Math.sin(a),
            w * 0.92,
            h * 1.11,
            1,
            c,
            0.32 + 0.7 * Math.sin(a),
            a + 0.67,
            j * 0.92,
            14,
          );
        }
        w *= 0.78;
        h *= 0.74;
        d *= 0.78;
      }
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz, style ? 'YXZ' : 'XYZ');
      dummy.updateMatrix();
      rows[shape].push([dummy.matrix.clone(), c, style]);
    }
    add(
      'box',
      18,
      -0.2,
      18,
      36,
      0.4,
      36,
      tone.map((v) => 0.034 + 0.055 * v),
    );
    // The western edge runs down the middle of the coastal road. Supply
    // its sea-facing half between the two bridge mouths, including the
    // negative-Z halves of both junctions.
    if (connected && x === 0) {
      const gap = (row) =>
        row === -2
          ? 4.2
          : row === 13
            ? 370 * Math.sin((6 * Math.PI) / 1152)
            : 0;
      const a = gap(z),
        b = size - gap(z + 1);
      add(
        'box',
        -2.9,
        -0.52,
        (a + b) / 2,
        5.8,
        1.04,
        b - a,
        [0.054, 0.067, 0.071],
      );
      add(
        'box',
        -5.59,
        0.18,
        (a + b) / 2,
        0.39,
        0.36,
        b - a,
        [0.17, 0.19, 0.21],
      );
      add(
        'box',
        -5.58,
        0.38,
        (a + b) / 2,
        0.09,
        0.04,
        b - a,
        [0.19, 1.4, 0.92],
      );
    }
    const buildings = plots.map((_, i) => buildingAt(x, z, i, kind));
    const frontage = x >= 11 && x <= 13 && (z === -2 || z === -3);
    plots.forEach((plot, i) => {
      buildPlot(buildings[i], plot, tone, near, (shape, a, y, b, ...args) => {
        if (frontage && (z === -2 ? b : 36 - b) < 8 && y < 4.6) return;
        // Both entranceways need space through awnings and display racks.
        if (
          y < 2.5 &&
          Math.abs(a - plot.x) < 1.1 &&
          Math.abs(b - plot.z) >= plot.d / 2 &&
          (shape === 'cloth' || shape === 'orb' || args[2] < 0.3)
        )
          return;
        add(shape, a, y, b, ...args);
      });
    });
    if (plots.length && !frontage)
      lights(add, plots, tone, seed, near, buildings);
    if (forest || village) {
      rows.box[0][2] = 13;
      if (forest) grove(x, z, near, add);
    } else if (!plots.length) {
      relic(kind, seed, (shape, x, y, z, ...rest) =>
        add(
          shape,
          x + 18,
          y,
          z + 18,
          ...rest.slice(0, 4),
          rest[4],
          rest[5],
          rest[6],
          -1,
        ),
      );
      for (let i = 1; i <= 3; i++)
        add('ring', 18, 0.04, 18, i * 4, 0.48, i * 4, hot, Math.PI / 2);
    } else if (seed > 0.65) {
      add('box', 18, 9, 0, 3, 0.45, 36, [0.11, 0.086, 0.093]);
      for (const a of [16.5, 19.5]) add('box', a, 9, 0, 0.08, 0.13, 36, hot);
    }
    for (const [k, list] of Object.entries(rows)) {
      if (!list.length) continue;
      const g = new T.BufferGeometry().copy(geo[k]);
      g.setAttribute(
        'style',
        new T.InstancedBufferAttribute(
          Float32Array.from(list, (r) => r[2]),
          1,
        ),
      );
      const mesh = new T.InstancedMesh(g, mat, list.length);
      list.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, color.setRGB(...c));
      });
      mesh.layers.set(ctx.layers.EXTERIOR);
      group.add(mesh);
    }
    root.add(group);
    return { group, plots, kind, buildings, near, forest, village };
  }
  function drop(t) {
    t.group.children.forEach((m) => {
      m.geometry.dispose();
      m.dispose();
    });
    t.group.removeFromParent();
  }
  let last = '',
    coastal = false;
  return {
    root,
    tiles,
    step(x, z, time, connected = false) {
      if (coastal !== connected) {
        coastal = connected;
        last = '';
        for (const [key, t] of tiles)
          if (t.x <= 0) {
            drop(t);
            tiles.delete(key);
          }
      }
      mat.uniforms.clock.value = time;
      const id = x + ',' + z;
      if (id === last) return;
      last = id;
      for (const [key, t] of tiles)
        if (Math.abs(t.x - x) > 4 || Math.abs(t.z - z) > 4) {
          drop(t);
          tiles.delete(key);
        }
      for (let i = connected ? Math.max(0, x - 4) : x - 4; i <= x + 4; i++)
        for (let j = z - 4; j <= z + 4; j++) {
          const key = i + ',' + j;
          const near = Math.max(Math.abs(i - x), Math.abs(j - z)) <= 1;
          const existing = tiles.get(key);
          if (!existing || (existing.near !== near && !existing.village)) {
            if (existing) drop(existing);
            tiles.set(key, { ...tile(i, j, near, connected), x: i, z: j });
          }
          tiles.get(key).group.position.set((i - x) * size, 0, (j - z) * size);
        }
    },
    dispose() {
      root.removeFromParent();
      tiles.forEach(drop);
      signs?.dispose();
      spray?.dispose();
      mat.dispose();
      Object.values(geo).forEach((g) => g.dispose());
    },
  };
}
