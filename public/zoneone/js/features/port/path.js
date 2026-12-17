import * as T from 'three';

const centreX = 640,
  centreZ = 650;
export const radius = 360,
  circumference = 2 * Math.PI * radius;
export function portPoint(s, lateral = 0) {
  const angle = s / radius;
  return new T.Vector3(
    centreX + (radius - lateral) * Math.cos(angle),
    3,
    centreZ + (radius - lateral) * Math.sin(angle),
  );
}
export function portCoords(p) {
  const x = p.x - centreX,
    z = p.z - centreZ;
  return {
    s: (Math.atan2(z, x) * radius + circumference) % circumference,
    lateral: radius - Math.hypot(x, z),
  };
}
export function inlandLimit(s) {
  return s < 2256 && Math.abs((s % 16) - 8) < 2.85 ? 7.7 : 10;
}
export function portGround(pos, from) {
  const { s, lateral } = portCoords(pos);
  if (lateral >= -10) return from >= 2.66 ? 3 : -1e9;
  // Twelve flights descend below the tide. Test the centre of the capsule
  // against the tread, allowing a single 20 cm step up when reversing.
  const spacing = circumference / 12;
  const tread = Math.floor((-10 - lateral) / 0.33);
  if (tread >= 10 || Math.abs(s - spacing * Math.round(s / spacing)) > 1.27)
    return -1e9;
  const top = 2.99 - 0.2 * tread;
  return from >= top - 0.23 ? top : -1e9;
}
export function swimLimit(pos) {
  const { s, lateral } = portCoords(pos);
  const edge = T.MathUtils.clamp(lateral, -80, -10.32);
  if (edge === lateral) return;
  const q = portPoint(s, edge);
  pos.x = q.x;
  pos.z = q.z;
}

// The default flood is a 40 km plane made of two triangles. Around the
// quay use smaller triangles that stop at the foundations, leaving a 5 cm
// overlap. The water mesh rotates local +Y toward world -Z.
export function coastalWater() {
  const sectors = 192;
  const sea = new T.RingGeometry(1, 2, sectors, 12);
  const { position, uv } = sea.attributes;
  for (let i = 0; i < position.count; i++) {
    const theta = (2 * Math.PI * (i % (sectors + 1))) / sectors;
    const band = Math.floor(i / (sectors + 1));
    const r = radius + 9.95 + 5 * (2 ** band - 1);
    const x = centreX + r * Math.cos(theta),
      y = -centreZ + r * Math.sin(theta);
    position.setXYZ(i, x, y, 0);
    uv.setXY(i, 0.5 + x / 40000, 0.5 + y / 40000);
  }
  return sea;
}

// A continuous annular quay. The shader uses arc distance so board width,
// mortar lines and the mooring markers remain coherent around the seam.
export function quay(parent) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 st; varying vec3 world;
    void main(){st=uv; world=position;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
  `,
    fragmentShader: `
    varying vec2 st; varying vec3 world;
    float h(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711,.005838))));}
    float n(vec2 v){
      vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
    }
    void main(){
      float s=st.x, x=st.y;
      bool junction=world.x>999.&&abs(world.z-650.)<5.8&&x<0.;
      bool timber=!junction&&x< -4.75 && x> -9.65;
      vec2 p=vec2(s,x)/(timber?vec2(.208,3.7):vec2(1.25,.64));
      if(timber)p.y+=floor(p.x)*.31;else p.x+=.5*mod(floor(p.y),2.);
      vec2 f=fract(p), edge=min(f,1.-f);
      float grain=n(vec2(s*77.,x*3.))+n(vec2(s*37.,x*5.))*.65;
      float grit=n(st*55.)+.55*n(st*16.);
      float fine=1.-smoothstep(.02,.13,fwidth(s)+fwidth(x));
      float seam=min(edge.x,edge.y);
      float seed=h(floor(p));
      float wear=n(st*1.5)*.34+n(st*5.)*.15;
      vec3 c=timber?vec3(.185,.098,.058):vec3(.31,.231,.166);
      c*=.52+.33*seed+wear+fine*((timber?grain:grit)-.78)*.33;
      c*=mix(1.,.39+.61*smoothstep(.0,.038,seam),fine);
      c*=.42+.58*smoothstep(-.3,3.,8.-x);
      float edgeBand=abs(x+4.65);
      if(edgeBand<.072||abs(x+9.76)<.067)c=mix(c,vec3(.92,.51,.14),.3+wear);
      vec3 view=normalize(cameraPosition-world);
      float puddle=smoothstep(.25,.43,wear);
      c=mix(c,c*.55+vec3(.085,.133,.148)*pow(1.-abs(view.y),3.),puddle);
      float pool=length(vec2(mod(s+9.43,18.85)-9.43,x+6.1));
      c+=vec3(.39,.162,.049)*exp(-pool*.52);
      c+=vec3(.025,.092,.109)*exp(-abs(x-6.)*.84)*(.75+.25*sin(.7*s));
      // A through road cut into the stone, opening onto the eastern span.
      if(abs(x)<4.35||junction){
        float line=abs(x);
        float edgeFade=smoothstep(.0,.03,fwidth(x));
        float dash=step(mod(s,6.),2.3)*step(line,.075);
        float stripe=step(abs(line-4.07),.073);
        vec3 asphalt=vec3(.036,.049,.051)*(.65+wear+.34*grit*fine);
        asphalt+=vec3(.038,.082,.079)*puddle*pow(1.-abs(view.y),3.);
        asphalt*=1.-.29*exp(-abs(line-2.1)*3.);
        float paint=world.x>994.&&world.x<1010.&&abs(world.z-650.)<5.8 ? 0. : max(stripe,dash);
        c=mix(asphalt, vec3(.85,.60,.27),paint*(.38+wear)*(1.-edgeFade*.63));
      }
      if(world.y<2.99)c*=.21+.45*smoothstep(1.4,2.9,world.y);
      gl_FragColor=vec4(mix(c,vec3(.10,.135,.159),smoothstep(80.,460.,length(cameraPosition-world))*.7),1.);
    }`,
  });
  const g = new T.BufferGeometry(),
    v = [],
    uv = [],
    idx = [];
  for (let i = 0; i <= 1152; i++) {
    const s = (circumference * i) / 1152;
    for (const [x, y] of [
      [-10, 0.4],
      [-10, 3],
      [24, 3],
    ]) {
      const q = portPoint(s, x);
      v.push(q.x, y, q.z);
      uv.push(s, x);
    }
    if (i)
      for (const j of [0, 1]) {
        const a = (i - 1) * 3 + j;
        idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const slab = new T.Mesh(g, mat);
  slab.name = 'Quay · salt stone and timber';
  parent.add(slab);
  // Extend the same surface across to the Fold. Cut the west edge to
  // match the quay vertices exactly, so there is no overlapping pavement.
  const span = new T.BufferGeometry(),
    points = [],
    surface = [],
    faces = [];
  let last;
  for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
    const q = portPoint((k * circumference) / 1152, -10);
    const row = points.length / 3;
    for (const x of [q.x, 1180]) {
      points.push(x, 3, q.z);
      surface.push(x - 1010, q.z - 650);
    }
    if (last !== undefined)
      faces.push(last, row, row + 1, last, row + 1, last + 1);
    last = row;
  }
  span.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  span.setAttribute('uv', new T.Float32BufferAttribute(surface, 2));
  span.setIndex(faces);
  const deck = new T.Mesh(span, mat);
  deck.name = 'Quay · eastern span';
  parent.add(deck);
  const box = new T.BoxGeometry(),
    metal = new T.MeshBasicMaterial();
  const rows = [],
    o = new T.Object3D();
  function add(s, x, y, w, h, d, color) {
    o.position.copy(portPoint(s, x));
    o.position.y += y;
    o.rotation.y = -s / radius;
    o.scale.set(w, h, d);
    o.updateMatrix();
    rows.push([o.matrix.clone(), new T.Color(...color)]);
  }
  const iron = [0.033, 0.044, 0.057],
    brass = [0.48, 0.24, 0.086],
    warm = [3.2, 1.46, 0.48];
  for (let i = 0; i < 120; i++) {
    if (!i) continue; // east bridge replaces the first tide steps
    const landing = (i * circumference) / 120;
    const s = landing + (i % 10 === 0 ? 1.88 : 0);
    add(s, -9.95, -0.76, 0.4, 2.3, 0.52, iron);
    add(s, -9.95, 0.26, 0.42, 0.14, 0.56, brass);
    if (i % 10 === 0) {
      for (let j = 0; j < 10; j++)
        add(
          landing,
          -10.16 - j * 0.33,
          -0.1 - j * 0.2,
          0.34,
          0.18,
          2.7,
          [0.29, 0.209, 0.14],
        );
      for (const sign of [-1, 1])
        for (let j = 0; j < 3; j++)
          add(
            landing + sign * 1.49,
            -10.1 - 1.3 * j,
            0.24 - 0.8 * j,
            0.1,
            1.45,
            0.1,
            iron,
          );
    }
    if (i === 3) continue;
    add(s, -9.46, 2.54, 0.122, 5.1, 0.122, iron);
    add(s, -8.92, 5.08, 1.25, 0.14, 0.16, iron);
    add(s, -8.41, 4.8, 0.39, 0.49, 0.39, warm);
    for (const y of [4.49, 5.02]) add(s, -8.41, y, 0.52, 0.091, 0.52, brass);
    for (const x of [-0.19, 0.19])
      add(s, -8.41 + x, 4.8, 0.032, 0.61, 0.41, iron);
    add(s, -9.46, 1.04, 0.14, 0.14, 0.14, warm);
  }
  const batch = new T.InstancedMesh(box, metal, rows.length);
  rows.forEach(([m, c], i) => {
    batch.setMatrixAt(i, m);
    batch.setColorAt(i, c);
  });
  parent.add(batch);
  return () => {
    batch.dispose();
    box.dispose();
    metal.dispose();
    mat.dispose();
    g.dispose();
    span.dispose();
  };
}
