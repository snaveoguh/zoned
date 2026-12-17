import { dryingHouses } from './alley.js';
import { tavern } from './tavern.js';
import { stalls } from './market.js';
import { well } from './well.js';
// Limewashed salt sheds, pumping mills, drying cloth and marram along the trails.
import * as T from 'three';
import { paths } from './trail.js';

export function settlement(ctx, root) {
  let seed = 3301;
  const r = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const grass = document.createElement('canvas');
  grass.width = grass.height = 256;
  const g = grass.getContext('2d');
  for (let i = 0; i < 136; i++) {
    const x = r() * 224 + 16,
      y = 254 - r() * 205 * (1 - Math.abs(x - 128) / 226);
    const dx = (x - 128) * 0.21 + 21 * r(),
      t = 110 + r() * 141;
    g.strokeStyle = 'rgb(' + t + ',' + t + ',' + t + ')';
    g.lineWidth = 1 + 2 * r();
    g.beginPath();
    g.moveTo(98 + x * 0.24, 256);
    g.quadraticCurveTo(x, y + 10, x + dx, y);
    g.stroke();
    if (i % 9 === 0) {
      g.lineWidth = 3;
      g.lineTo(x + dx + 4, y - 24);
      g.stroke();
    }
  }
  const reeds = new T.CanvasTexture(grass);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      time: { value: 0 }, dusk:{value:!ctx.params.has("city")},
      reeds: { value: reeds },
      wall: { value: ctx.mats.wallPaint.map },
      rust: { value: ctx.mats.rust.map },
      grainMap: { value: ctx.mats.floorWood?.map || ctx.mats.wallPaint.map },
      plaster: { value: ctx.mats.wallPlaster?.map || ctx.mats.wallPaint.map },
      relief: {
        value: ctx.mats.wallPlaster?.normalMap || ctx.mats.wallPaint.normalMap,
      },
    },
    vertexShader: `
 attribute vec3 cottage;
 flat varying vec3 roof;
 varying vec3 span;
 attribute float kind;varying vec2 st;varying vec3 n,loc,col;flat varying float k;uniform float time;
 void main(){
   roof=cottage;
   span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   k=kind;st=uv;col=instanceColor;vec3 v=position;
   vec3 p=(instanceMatrix*vec4(v,1.)).xyz;
   if(k==3.||k==4.){
     float factor=k==3.?1.-uv.y:uv.y;
     float wave=sin(time*2.+p.x*.93+p.z)*.11+sin(time*4.+p.z*1.7+p.x*6.)*.04;
     p.x+=factor*wave;p.z+=factor*(.084+wave);p.y+=factor*wave*.3;
   }
   n=normalize(mat3(instanceMatrix)*normal);
   loc=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec2 st;varying vec3 n,loc,col;flat varying float k;
 flat varying vec3 roof;
 varying vec3 span;
 uniform bool dusk;
 uniform sampler2D reeds,wall,rust,grainMap,plaster,relief;

 // World-anchored erosion breaks the repeated scans across neighbouring plots.
 float saltHash(vec2 x){
   vec3 q=fract(x.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float stain(vec2 p){
   vec2 i=floor(p),u=fract(p);
   u=u*u*(3.-2.*u);
   return mix(mix(saltHash(i),saltHash(i+vec2(1,0)),u.x),
              mix(saltHash(i+vec2(0,1)),saltHash(i+1.),u.x),u.y);
 }
 // Dark undercuts and a narrow bevel on the exposed lip.
 float bevel(vec2 uv){
    vec2 a=min(uv,1.-uv);
    float border=min(a.x,a.y);
    return .57+.43*smoothstep(0.,.031,border)+.29*exp(-abs(border-.041)*115.);
 }
 void main(){
  vec2 t=mix(vec2(loc.x+loc.z,loc.y),loc.xz,step(.6,abs(n.y)));
  vec3 c=col;
  vec3 sun=normalize(vec3(-.68,.54,.49));
  vec3 N=normalize(n);
  float light=.55+.87*max(dot(N,sun),0.)+.16*N.y;
  float ao=.41+.59*smoothstep(0.,.96,loc.y);
  vec2 lane=loc.xz-roof.xy;
  vec2 uv=t+vec2(.237*roof.x,.39*roof.y);
  float depth=1./gl_FragCoord.w;
  float nearWeight=1.-smoothstep(18.,76.,depth);
  // Sun from the left. Roof overhang, window hoods, lintel and front awning
  // throw separate shadows. Use local elevation so upper rooms stay bright.
  if(roof.z>0. && loc.y<roof.z && k!=3.){
    float gap=roof.z-loc.y;
    float eave=1.-smoothstep(.18,.55,gap+.09*N.x);
    float stoop=(1.-smoothstep(1.42,1.91,abs(lane.x-.43*(2.6-loc.y))))*
                 smoothstep(.72,1.45,loc.y)*(1.-smoothstep(2.3,2.64,loc.y))*step(1.4,lane.y);
    float hood=(1.-smoothstep(.59,.85,abs(abs(lane.y)-1.32)))*
               smoothstep(1.62,2.12,loc.y)*(1.-smoothstep(2.16,2.25,loc.y))*step(2.,abs(lane.x));
    ao*=1.-max(eave*.67,max(.56*stoop,.53*hood));
  }
  // Project the ink from the box UVs. Fade the nib before the trim
  // becomes subpixel, leaving the silhouette to the depth pass.
  vec2 nib=max(fwidth(st),vec2(.0001));
  vec2 margin=min(st,1.-st)/nib;
  float line=(1.-smoothstep(.36,1.38,min(margin.x,margin.y)))*
             (1.-smoothstep(.11,.28,max(nib.x,nib.y)))*nearWeight;
  if(k==10. || k==11.){
    // Patched screens, each lit by its own household at dusk.
    vec3 pane=col*(dusk?1.7:.86);
    if(k==11.){
      float room=saltHash(floor(loc.zy/vec2(3.,2.82))+sign(loc.x+18.)*5.);
      float rail=1.-smoothstep(.012,.024,abs(st.y-.71));
      float blinds=.51+.49*smoothstep(.12,.25,fract(st.y*13.));
      float shutter=step(.52,room)*blinds+(1.-step(.52,room));
      pane=vec3(.016,.043,.082)+vec3(.09,.12,.14)*st.y;
      if(dusk && room>.43)
        pane=mix(col,vec3(1.4,.48,.094),step(.71,room))*(.37+.72*st.y);
      pane*=shutter*(1.-.93*rail);
    }
    float fog=1.-exp(-.004*max(0.,depth-15.));
    gl_FragColor=vec4(mix(pane,dusk?vec3(.046,.075,.132):vec3(.52,.415,.308),fog),1.);
    return;
  }
  if(k==9.){
    // One light choice per window. The grille and shutters remain geometry.
    float room=saltHash(roof.xy+sign(lane)*3.37);
    float slash=st.x+.48*st.y;
    float streak=1.-smoothstep(.052,.068,abs(slash-.78));
    vec3 pane=vec3(.012,.036,.082)+vec3(.046,.14,.19)*(st.y+streak);
    if(dusk && room>.53)
      pane=vec3(1.36,.43,.089)*(.36+.64*smoothstep(.04,.09,st.y-.32*st.x));
    float rail=1.-smoothstep(.017,.033,abs(st.y-.69));
    pane=mix(pane,vec3(.003,.004,.012),max(line,rail*nearWeight));
    gl_FragColor=vec4(mix(pane,dusk?vec3(.046,.075,.132):vec3(.52,.415,.308),
                          1.-exp(-.004*max(0.,depth-15.))),1.);
    return;
  }
  if(k==5.){
    // Punched diamond lattice. Keep the rails solid above and below.
    vec2 cell=abs(fract(st*vec2(14.,3.))-.5);
    if(abs(st.y-.5)<.46 && abs(cell.x+cell.y-.48)>.103)discard;
    c*=.86+.32*st.y;
  } else if(k==6.){
    // Ochre and shell-white tide marks, brushed onto a plaster band.
    float salt=texture2D(wall,t*.63).r;
    float u=st.x*13.+.048*sin(9.*t.x)+.052*salt;
    float saw=abs(fract(u)-.5);
    float v=abs(st.y-.5);
    float star=abs(saw+v-.298);
    float brush=min(min(star,abs(v-.419)),length(vec2(saw,v)));
    c=mix(col,vec3(.98,.78,.43),1.-smoothstep(.012,.058,brush+.029*salt));
    float chip=texture2D(plaster,uv*.77).g;
    c=mix(c,vec3(.48,.33,.21),smoothstep(.38,.55,chip+.23*salt));
    c*=bevel(st)*(.54+salt*1.05);
  } else if(k==7.){
    float blade=fract(st.y*9.);
    float inset=step(.082,st.x)*step(st.x,.918)*step(.07,st.y)*step(st.y,.93);
    c*=mix(1.15,.36+.65*blade,inset);
    float rubbed=texture2D(grainMap,uv.yx*vec2(.91,.35)).r;
    c=mix(c,vec3(.53,.26,.116),smoothstep(.184,.39,rubbed));
    c*=bevel(st)*(.68+2.79*rubbed);
  } else if(k==4.){
   vec4 tuft=texture2D(reeds,st);if(tuft.a<.42)discard;
   c*=tuft.r*(.3+1.35*st.y);light=1.;ao=1.;
  } else if(k==3.){
   vec2 v=abs(fract(st*vec2(5.,9.))-.5);
   float motif=1.-smoothstep(.014,.075,abs(v.x+v.y-.41));
   c=mix(c,vec3(.89,.61,.25),.64*motif+.29*step(.45,abs(st.y-.5)));
   float folds=sin(33.*st.x+st.y*2.+1.34*sin(st.x*7.));
   float weave=sin(st.x*294.)*sin(st.y*306.);
   float wear=texture2D(plaster,uv*1.45).r;
   float hem=1.-smoothstep(.005,.021,abs(st.y-.048));
   c=mix(c,vec3(.94,.76,.45),hem*.53);
   c*=(.84+.28*folds+.082*weave*nearWeight)*(.81+.65*wear);
   light=.86+.26*st.y;
  } else if(k==2.){
    vec3 oxide=texture2D(rust,uv*vec2(.48,.32)).rgb;
    float streak=stain(uv*vec2(8.2,.59));
    float corrosion=smoothstep(.39,.73,.74*oxide.r+.51*streak-.34*oxide.b);
    float rib=sin(t.x*42.);
    c=mix(c,vec3(.39,.102,.041)*(.5+oxide.r),corrosion*.83);
    c*=.55+.94*oxide.g+.16*rib;
    c+=vec3(.14,.126,.094)*(1.-corrosion)*smoothstep(.8,1.,rib)*nearWeight;
  } else if(k==1.){
    float blot=stain(uv*.81);
    vec2 scan=uv*.39+vec2(.093,-.16)*blot;
    vec3 chalk=texture2D(plaster,scan).rgb;
    float lime=texture2D(wall,mat2(.61,-.79,.79,.61)*uv*.24).r;
    float streak=stain(uv*vec2(6.34,.51)+2.7);
    float worn=.52*blot+.37*lime+.43*chalk.b+.15*streak;
    vec2 joint=t*vec2(1.73,3.42)+.081*(chalk.rg-.25);
    joint.x+=.5*mod(floor(joint.y),2.);
    vec2 border=abs(fract(joint)-.5);
    float seam=smoothstep(.445,.493,max(border.x,border.y));
    float chip=1.-smoothstep(.355,.414,worn);
    vec3 brick=mix(vec3(.241,.093,.044),vec3(.58,.313,.19),saltHash(floor(joint)));
    brick*=.79+.71*chalk.r-.53*seam;
    float vertical=1.-smoothstep(.31,.71,abs(N.y));
    c=mix(c,brick,vertical*chip*.88);
    c*=.55+.98*chalk.r+.63*lime;
    c*=1.-.3*streak*(1.-blot);
    float crust=1.-smoothstep(.23,.32,abs(loc.y-.24-.47*blot-.23*chalk.r));
    c=mix(c,vec3(.84,.674,.47),.21*crust*lime);
    vec2 reliefXY=texture2D(relief,scan).rg*2.-1.;
    vec3 grain=vec3(abs(N.z)*reliefXY.x,reliefXY.y,abs(N.x)*reliefXY.x);
    vec3 lifted=normalize(N+grain*1.34*nearWeight);
    light=.46+.99*max(dot(lifted,sun),0.)+.19*lifted.y;
    ao*=.68+.32*smoothstep(.12,.97,loc.y+.28*streak);
  } else {
    // Grain follows the long axis of doors, painted beams and market boards.
    vec2 boardUV=span.y>max(span.x,span.z)?uv:uv.yx;
    float rough=texture2D(grainMap,boardUV*vec2(.91,.364)).r;
    float dent=texture2D(wall,uv*.88).g;
    float raw=smoothstep(.26,.455,rough+.35*dent);
    c=mix(c,vec3(.42,.236,.112),raw*.67);
    c*=bevel(st)*(.67+2.75*rough+.53*dent);
    if(k==8.){
      float joint=abs(st.x-.5);
      float rails=min(abs(loc.y-.25),abs(loc.y-1.78));
      ao*=.44+.56*smoothstep(.047,.145,rails);
      c+=vec3(.17,.079,.029)*raw*smoothstep(.29,.47,joint);
    }
  }
  vec3 lampVec=vec3(abs(loc.x-9.)-1.36,loc.y-2.27,loc.z+24.19);
  float glow=max(0.,1.-dot(lampVec,lampVec)*.14);
  c+=glow*glow*(c+.07)*vec3(1.26,.49,.105);
  float f=1.-exp(-.004*max(0.,1./gl_FragCoord.w-15.));
  // Broad shape language first. Scanned plaster contributes chips and
  // texture without breaking the cheek of a wall into tiny normal-map dots.
  bool building=roof.z>0. && k!=3. && k!=4.;
  float side=smoothstep(.15,.19,dot(N,sun));
  float exposed=smoothstep(.64,.72,ao);
  if(building){
    light=mix(.46,1.31,side)+.26*smoothstep(.61,.68,dot(N,sun));
    ao=mix(.36,1.,exposed)*(.88+.12*ao);
    if(k==1.)c=mix(col,c,.63);
    if(k==7.)c*=.58+.51*smoothstep(.25,.29,fract(st.y*9.));
  }
  vec3 rgb=c*ao*light;
  vec3 mist=vec3(.52,.415,.308);
  if(dusk){
    vec3 neon=vec3(.061,.107,.217);
    vec3 poolA=loc-vec3(1.3,2.9,-22.4),poolB=loc-vec3(9.,3.,-21.25);
    neon+=vec3(.012,1.42,1.97)/(1.+.46*dot(poolA,poolA));
    neon+=vec3(2.38,.021,.34)/(1.+.44*dot(poolB,poolB));
    neon+=vec3(1.55,.58,.16)*glow;
    rgb=rgb*neon+max(col-vec3(.95),vec3(0.))+.038*neon*ao;
    if(roof.x>0. && col.r>.95 && col.g>.27 && col.b<.16) rgb+=vec3(1.6,.38,.045);
    mist=vec3(.046,.075,.132);
  }
  if(building){
    float lit=exposed*side;
    vec3 wash=dusk?vec3(.012,.023,.063):vec3(.058,.094,.18);
    rgb=mix(rgb*vec3(.62,.83,1.19)+wash*ao,rgb,lit);
    rgb+=lit*c*(dusk?vec3(.16,.058,.014):vec3(.27,.12,.04));
    // Fine warm edge just inside the dark cornice, even in moonlight.
    float lip=(1.-smoothstep(.42,1.13,abs(margin.y-1.75)))*
              step(.5,st.y)*(1.-smoothstep(.05,.16,nib.y));
    rgb+=vec3(.29,.15,.074)*lip*nearWeight*side;
    rgb=mix(rgb,vec3(.002,.003,.011),line*.92);
  }
  gl_FragColor=vec4(mix(rgb,mist,f),1.);
 }`,
  });
  const group = new T.Group();
  root.add(group);
  group.name = 'Salt works';
  const geo = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.46, 1, 12),
    new T.PlaneGeometry(1, 1, 6, 3),
    new T.PlaneGeometry(),
    new T.IcosahedronGeometry(0.5),
  ];
  const batches = geo.map(() => []),
    mills = [],
    huts = [],
    solids = [],
    o = new T.Object3D();
  // Use the same random choices and offsets as the drawn architecture.
  // Keep each roof level separate so the surrounding terrace stays walkable.
  function solid(x, z, w, d, bottom, top, mantle = true) {
    const box = new T.Box3(
      new T.Vector3(x - w / 2, bottom, z - d / 2),
      new T.Vector3(x + w / 2, top, z + d / 2),
    ).translate(root.position);
    box.mantle = mantle;
    solids.push(box);
  }
  let cottage = null;
  let scatter = false;
  function add(
    shape,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    k = 0,
    yaw = 0,
    tilt = 0,
    pitch = 0,
  ) {
    // Cull only the decorative scatter without disturbing the seeded stream.
    if (scatter && Math.abs(x + 18) < 10 && Math.abs(z + 18) < 15) return;
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(pitch, yaw, tilt, 'YXZ');
    o.updateMatrix();
    batches[shape].push({
      matrix: o.matrix.clone(),
      color: new T.Color(c),
      k,
      cottage,
    });
  }
  const timber = 0x663c2d,
    coal = 0x261d21,
    amber = 0xffb056,
    shutters = [0x1d6163, 0x1f373e, 0x476d7c, 0xa94425],
    fabric = [0x973d26, 0xd49125, 0x254559, 0xffdda2];
  function house(x, z, w, d) {
    const h = 2.67 + r() * 0.85,
      wall = pick([0xe8ba82, 0xc0774b, 0xae563a, 0xdfd3ab]),
      paint = pick(shutters);
    cottage = [x, z, h];
    const hut = { x, z, w, d, roof: h + .095 };
    huts.push(hut);
    const a = (c, y, u, v, b, f, e, k = 0) =>
      add(0, c, x + u, y, z + v, b, f, e, k);
    a(wall, h / 2, 0, 0, w, h, d, 1);
    a(timber, h, 0, 0, w + 0.35, 0.19, d + 0.37);
    // Keep the layout RNG untouched. Orient the expensive elevations toward
    // the nearest lane, even where it branches back around the second bend.
    const nearest = paths(-z).reduce((a, b) =>
      Math.abs(x - a) < Math.abs(x - b) ? a : b,
    );
    const dir = nearest > x ? 1 : -1;
    const style = Math.abs(Math.floor(x * 37 + z * 17)) % 5;
    const shed = r() > 0.6;
    if (shed) hut.roof = h + d * .111 + .065;
    solid(x, z, w, d, 0, hut.roof);
    if (shed) {
      for (const s of [-1, 1])
        add(
          0,
          paint,
          x,
          h + d * 0.071,
          z + s * d * 0.264,
          w + 0.66,
          0.13,
          d * 0.597,
          2,
          0,
          0,
          s * 0.265,
        );
    } else {
      for (const s of [-1, 1]) {
        a(wall, h + 0.23, s * w * 0.49, 0, 0.21, 0.43, d, 1);
        a(wall, h + 0.23, 0, s * d * 0.49, w, 0.43, 0.21, 1);
      }
      if (r() > 0.32) {
        const tank = x + (style === 0 || z === -17 ? 1 : -dir) * w * 0.234;
        hut.tank = tank;
        solid(tank, z, 1.54, 1.54, hut.roof, h + 1.48);
        add(1, paint, tank, h + 0.75, z, 1.52, 1.46, 1.52, 2);
        for (const up of [0.24, 0.63, 1.32])
          add(1, coal, tank, h + up, z, 1.56, 0.07, 1.56);
      }
    }
    for (let i = -3; i <= 3; i++)
      a(timber, h - 0.18, (w * i) / 7, 0, 0.123, 0.12, d + 0.69);
    const side = d * 0.5;
    const edge = (c, up, offset, along, width, height, depth, k = 0) =>
      a(c, up, dir * (w * 0.5 + offset), along, depth, height, width, k);
    edge(paint, 0.56, 0.019, 0, d + 0.045, 0.48, 0.08, 6);
    edge(paint, h - 0.354, 0.033, 0, d + 0.23, 0.282, 0.123, 6);
    for (const s of [-1, 1]) {
      edge(timber, 1.04, 0.098, s * d * 0.246, 1.23, 0.108, 0.288);
      edge(timber, 2.214, 0.116, s * d * 0.246, 1.39, 0.101, 0.352);
      a(paint, 2.234, s * w * 0.327, side + 0.105, 1.23, 0.164, 0.214, 6);
      for (const j of [-1, 1])
        a(
          paint,
          1.635,
          s * w * 0.327 + 0.604 * j,
          side + 0.083,
          0.279,
          1.036,
          0.085,
          7,
        );
    }
    if (shed) {
      // Stepped gable infill and a vent projecting above the ridge.
      for (let j = 0; j < 4; j++)
        a(
          wall,
          h + 0.081 + d * j * 0.033,
          0,
          0,
          w - 0.03,
          0.17,
          d * (0.92 - 0.228 * j),
          1,
        );
      solid(x - w * 0.27, z - 0.41, 0.56, 0.58, hut.roof, h + 1.513);
      a(wall, h + 0.74, -w * 0.27, -0.41, 0.56, 1.48, 0.58, 1);
      a(coal, h + 1.45, -w * 0.27, -0.41, 0.71, 0.126, 0.73);
      if (style % 2 === 0)
        add(
          0,
          paint,
          x + dir * (w * 0.5 + 0.62),
          2.426,
          z,
          1.63,
          0.096,
          d + 0.37,
          2,
          0,
          -dir * 0.176,
        );
    } else if (style === 0 || z === -17) {
      // A narrow windcatcher above the outer room. Vertical cooling vents
      // sit under the cornice, each separated by a white stone mullion.
      const center = -w * 0.275;
      solid(x + center, z, 1.68, 1.94, hut.roof, h + 3.24);
      a(wall, h + 1.49, center, 0, 1.68, 2.94, 1.94, 1);
      a(timber, h + 2.94, center, 0, 2.16, 0.137, 2.35);
      a(paint, h + 3.11, center, 0, 1.92, 0.26, 2.18, 6);
      for (const s of [-1, 1]) {
        a(coal, h + 2.27, center, s * 0.976, 1.34, 1.07, 0.024);
        a(coal, h + 2.27, center + s * 0.844, 0, 0.024, 1.07, 1.62);
        for (const j of [-1, 0, 1]) {
          a(
            wall,
            h + 2.27,
            center + j * 0.32,
            s * 0.981,
            0.111,
            1.144,
            0.096,
            1,
          );
          a(
            wall,
            h + 2.27,
            center + s * 0.85,
            j * 0.41,
            0.096,
            1.144,
            0.123,
            1,
          );
        }
      }
    } else if (style <= 2 || z === -18) {
      // Rooftop sleeping room and overhanging gallery. A solid rear wall
      // hides the cistern, with the tank side kept clear for maintenance.
      const extent = d * 0.76;
      solid(x + dir * w * 0.235, z, w * 0.47, extent, hut.roof, h + 2.793);
      // The gallery is a thin slab. The lane underneath must remain open.
      solid(
        x + dir * (w * 0.5 + 0.13),
        z,
        1.89,
        extent + 0.41,
        h + 0.3355,
        h + 0.5045,
        false,
      );
      edge(wall, h + 1.36, -w * 0.265, 0, extent, 2.62, w * 0.47, 1);
      edge(timber, h + 2.71, -w * 0.228, 0, extent + 0.49, 0.166, w * 0.59);
      edge(paint, h + 2.55, -w * 0.25, 0, extent + 0.16, 0.221, w * 0.49, 6);
      edge(coal, h + 1.31, -w * 0.03, 0, extent * 0.79, 1.97, 0.095);
      edge(timber, h + 0.42, 0.13, 0, extent + 0.41, 0.169, 1.89);
      edge(timber, h + 1.49, 1.038, 0, extent + 0.43, 0.119, 0.156);
      add(
        3,
        paint,
        x + dir * (w * 0.5 + 1.04),
        h + 1,
        z,
        extent + 0.27,
        0.98,
        1,
        5,
        (dir * Math.PI) / 2,
      );
      for (const s of [-1, 1]) {
        edge(
          paint,
          h + 1.6,
          -0.021,
          s * extent * 0.304,
          extent * 0.188,
          1.56,
          0.143,
          7,
        );
        edge(timber, h + 0.157, 0.54, s * extent * 0.388, 0.11, 0.47, 0.153);
        for (const f of [0.092, 1.034])
          edge(
            timber,
            h + 0.97,
            f,
            s * (extent * 0.5 + 0.127),
            0.123,
            1.1,
            0.133,
          );
        edge(
          timber,
          h + 1.484,
          0.57,
          s * (extent * 0.5 + 0.127),
          0.133,
          0.117,
          1.06,
        );
      }
    } else {
      for (const s of [-1, 1])
        edge(timber, h + 1.18, 0.022, s * side * 0.82, 0.094, 2.28, 0.12);
      edge(timber, h + 2.23, 0.019, 0, d * 0.91, 0.085, 0.119);
      for (let j = -1; j <= 1; j++)
        add(
          2,
          fabric[style + j - 2],
          x + dir * (w * 0.5 + 0.07),
          h + 1.63,
          z + j * d * 0.25,
          d * 0.21,
          1.14,
          1,
          3,
          (dir * Math.PI) / 2,
        );
    }
    for (const s of [-1, 1]) {
      a(coal, 1.12, 0, s * (side + 0.026), 1.31, 2.24, 0.066);
      for (let j = -3; j <= 3; j++)
        a(paint, 1.04, j * 0.15, s * (side + 0.075), 0.143, 2.05, 0.063, 8);
      for (const y of [0.25, 1.78])
        a(timber, y, 0, s * (side + 0.134), 1.09, 0.114, 0.077);
      for (const q of [-1, 1]) {
        const off = q * w * 0.327;
        a(coal, 1.65, off, s * (side + 0.029), 0.912, 1.04, 0.085, 9);
        a(paint, 1.104, off, s * (side + 0.124), 1.05, 0.109, 0.25);
        for (let v = -2; v <= 2; v++)
          a(
            timber,
            1.65,
            off + 0.166 * v,
            s * (side + 0.086),
            0.041,
            1.04,
            0.05,
          );
        a(coal, 1.6, w * 0.5 * s, q * d * 0.246, 0.053, 0.98, 0.954, 9);
        for (const l of [-1, 1])
          a(
            paint,
            1.6,
            (w * 0.5 + 0.042) * s,
            q * d * 0.246 + l * 0.343,
            0.113,
            1.13,
            0.358,
            7,
          );
      }
    }
    for (const s of [-1, 1])
      a(timber, 1.17, s * 1.51, side + 1.52, 0.115, 2.34, 0.115);
    add(
      0,
      pick(fabric),
      x,
      2.41,
      z + side + 0.86,
      3.34,
      0.067,
      2,
      2,
      0,
      0,
      0.155,
    );
    a(timber, 2.245, 0, side + 1.74, 3.65, 0.124, 0.125);
    // Fringed screens shade the entry. The corner posts take a wind pennant.
    add(2, paint, x, 2.19, z + side + 1.79, 3.46, 0.207, 1, 3);
    if (x < 0 || z < -30) {
      const post = x + w * 0.46;
      add(0, timber, post, h + 0.53, z + side, 0.056, 2.7, 0.056);
      add(2, paint, post - 0.599, h + 1.47, z + side, 1.24, 0.62, 1, 3);
    }
    for (let j = 0; j < 14; j++) {
      const dx = j * 0.21 - 1.37;
      a(
        j % 2 === 0 ? amber : paint,
        2.046,
        dx,
        side + 1.78,
        0.047,
        0.18,
        0.042,
      );
    }
    a(amber, 2.05, 0.86, side + 0.174, 0.132, 0.235, 0.186);
    for (let j = 0; j < 3; j++) {
      const xx = x + w * 0.39 + r() * 0.65,
        zz = z + side + r(),
        sz = 0.38 + r() * 0.36;
      add(1, timber, xx, sz * 0.5, zz, 0.44, sz, 0.44, 2);
      for (const y of [0.14, 0.88])
        add(1, coal, xx, sz * y, zz, 0.462, 0.046, 0.462);
    }
    // A low drying line on the yard wall.
    const len = w * 0.77;
    for (const s of [-1, 1])
      a(timber, 1.19, s * len * 0.5, -side - 1.52, 0.064, 2.38, 0.064);
    a(coal, 2.27, 0, -side - 1.52, len, 0.025, 0.025);
    for (let j = 0; j < 5; j++) {
      const height = 0.67 + r() * 0.79;
      add(
        2,
        pick(fabric),
        x + (j - 2) * len * 0.184,
        2.26 - height * 0.5,
        z - side - 1.52,
        len * 0.159,
        height,
        1,
        3,
      );
    }
    cottage = null;
  }
  function clear(x, z, pad) {
    if (x > -6 - pad && x < 15 + pad && z > -10 - pad && z < 15 + pad)
      return false;
    for (const dz of [-pad, 0, pad])
      if (paths(-z - dz).some((a) => Math.abs(a - x) < 4 + pad)) return false;
    return huts.every(
      (h) =>
        Math.abs(x - h.x) > h.w * 0.5 + pad + 1.1 ||
        Math.abs(z - h.z) > h.d * 0.5 + pad + 3.8,
    );
  }
  function mill(x, z, H) {
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        add(
          0,
          timber,
          x + s * 0.75,
          H * 0.5,
          z + t * 0.75,
          0.18,
          H * 1.035,
          0.18,
          0,
          0,
          0.101 * s,
          -0.101 * t,
        );
      for (let j = 0; j < 4; j++) {
        const span = 2.5 - 0.52 * j;
        for (const t of [-1, 1])
          add(
            0,
            timber,
            x,
            (H * (j + 0.5)) / 4,
            z + s * span * 0.5,
            0.084,
            Math.hypot(span, H * 0.25),
            0.07,
            0,
            0,
            t * Math.atan2(span, H * 0.25),
          );
      }
    }
    // One continuous shaft, with no invisible ledge midway up the frame.
    solid(x, z, 1.76, 1.86, 0, H + 0.108);
    solid(x, z, 0.97, 0.97, H + 0.108, H + 1.275);
    add(0, timber, x, H, z, 1.76, 0.216, 1.86);
    add(1, 0x904128, x, H + 0.67, z, 0.97, 1.21, 0.97, 2);
    const start = batches[0].length;
    for (let i = 0; i < 12; i++) {
      const theta = (Math.PI * i) / 6;
      for (const [offset, w, len, c] of [
        [1.32, 0.058, 2.66, coal],
        [2.35, 0.73, 1.47, i % 3 === 1 ? 0xb34126 : 0xe0c18f],
      ]) {
        add(
          0,
          c,
          x - Math.sin(theta) * offset,
          H + 0.53 + Math.cos(theta) * offset,
          z + 1.22,
          w,
          len,
          0.09,
          2,
          0,
          theta,
        );
      }
    }
    add(
      1,
      amber,
      x,
      H + 0.53,
      z + 1.28,
      0.69,
      0.36,
      0.69,
      0,
      0,
      0,
      Math.PI / 2,
    );
    mills.push({ x, y: H + 0.53, z: z + 1.22, start, rate: 0.49 + r() * 0.43 });
  }
  for (const [x, z, h] of [
    [-6, -31, 12],
    [31, -19, 10],
    [-53, -80, 12],
    [26, -118, 11],
    [-57, -181, 14],
    [57, -190, 13],
  ]) {
    mill(x, z, h);
    huts.push({ x, z, w: 2.68, d: 2.68 });
  }
  for (const [x, z] of [
    [-3, -17],
    [14, -18],
    [-13, -42],
    [17, -33],
    [-19, 5],
    [26, 9],
  ])
    house(x, z, 6, 5);
  for (let i = 0; i < 125; i++) {
    const x = r() * 128 - 59,
      z = r() * 242 - 220;
    if (clear(x, z, 5) && Math.abs(z + 130) > 12)
      house(x, z, 5.38 + r() * 2.7, 4.27 + r() * 2);
    if (huts.length > 44) break;
  }
  dryingHouses(add, solid);
  scatter = true;
  for (let i = 0; i < 915; i++) {
    const x = r() * 139 - 65,
      z = r() * 248 - 225;
    if (!clear(x, z, 0.24)) continue;
    if (i % 4 === 0) {
      const sz = r() ** 3 * 2 + 0.23;
      for (let j = 0; j < 4; j++) {
        const a = sz * (r() + 0.37);
        add(
          4,
          pick([0x974429, 0xd6825a, 0xba5432]),
          x + r() * sz,
          0.127 * a,
          z + r() * sz,
          a * 1.47,
          a,
          a * 1.33,
          1,
          r() * 6,
          r() * 0.84,
        );
      }
    }
    for (let j = 0; j < 6; j++) {
      const h = 0.29 + r() * 0.67;
      add(
        3,
        pick([0xcc9446, 0xe2b263, 0xb58d4a, 0x9b7432]),
        x + r() * 2 - 1,
        h * 0.49,
        z + r() * 2 - 1,
        h * 1.88,
        h,
        1,
        4,
        r() * Math.PI,
      );
    }
  }
  scatter = false;
  stalls(add);
  tavern(add);
  const turnWell = well(add);
  const meshes = batches.map((a, i) => {
    const m = new T.InstancedMesh(geo[i], mat, a.length);
    const kinds = new Float32Array(a.length);
    const roofs = new Float32Array(a.length * 3);
    a.forEach(({ matrix, color, k, cottage }, j) => {
      if (cottage) roofs.set(cottage, 3 * j);
      m.setMatrixAt(j, matrix);
      m.setColorAt(j, color);
      kinds[j] = k;
    });
    geo[i].setAttribute('cottage', new T.InstancedBufferAttribute(roofs, 3));
    geo[i].setAttribute('kind', new T.InstancedBufferAttribute(kinds, 1));
    m.castShadow = i === 0;
    m.layers.set(ctx.layers.DYNAMIC);
    group.add(m);
    return m;
  });
  // A soft contact footprint and a second elongated falloff below each eave.
  // Kept local so the shadow remains aligned after the root is repositioned.
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
      void main(){
       vec2 p=abs(2.*st-1.);
       float fall=1.-smoothstep(.63,1.,max(p.x,p.y));
       gl_FragColor=vec4(.038,.021,.027,.59*fall);
      }`,
    }),
    huts.length * 2,
  );
  huts.forEach(({ x, z, w, d }, i) => {
    const mill = w < 3;
    o.rotation.set(0, 0, 0);
    o.position.set(x, 0.018, z);
    o.scale.set(w + 2.43, 1, d + 2.34);
    o.updateMatrix();
    shade.setMatrixAt(i * 2, o.matrix);
    o.position.set(x + (mill ? 3.8 : 1.6), 0.02, z - (mill ? 3.4 : 1.1));
    o.rotation.y = 0.68;
    o.scale.set(mill ? 12 : w + 5, 1, mill ? 1.7 : d + 1);
    o.updateMatrix();
    shade.setMatrixAt(i * 2 + 1, o.matrix);
  });
  shade.layers.set(ctx.layers.DYNAMIC);
  group.add(shade);
  const pivot = new T.Matrix4(),
    shift = new T.Matrix4(),
    m = new T.Matrix4();
  return {
    huts,
    solids,
    update(dt, t) {
      mat.uniforms.time.value = t;
      const boxes = meshes[0];
      boxes.instanceMatrix.clearUpdateRanges();
      turnWell(meshes, batches, t);
      for (const { x, y, z, start, rate } of mills) {
        pivot
          .makeRotationZ(t * rate)
          .setPosition(x, y, z)
          .multiply(shift.makeTranslation(-x, -y, -z));
        for (let i = start; i < start + 24; i++)
          boxes.setMatrixAt(i, m.multiplyMatrices(pivot, batches[0][i].matrix));
        boxes.instanceMatrix.addUpdateRange(start * 16, 24 * 16);
      }
      boxes.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      group.removeFromParent();
      for (const a of [
        ...geo,
        ...meshes,
        mat,
        reeds,
        shade,
        shade.material,
        shade.geometry,
      ])
        a.dispose();
    },
  };
}
