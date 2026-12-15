import * as T from 'three';

// Local lighting model for an enclosed volume outside the apartment probes.
// The floor sees the virtual image of the bright optic below the polished stone.
const vertexShader = `
varying vec3 p,n,tint;
void main(){
 vec4 q=instanceMatrix*vec4(position,1.);
 p=q.xyz;n=normalize(mat3(instanceMatrix)*normal);tint=instanceColor;
 gl_Position=projectionMatrix*modelViewMatrix*q;
}`;
const fragmentShader = `
uniform sampler2D stone;
uniform vec3 origin;
uniform float found;
varying vec3 p,n,tint;
void main(){
 vec3 eye=normalize(cameraPosition-origin-p);
 vec3 key=vec3(0.,5.4,-9.)-p;
 vec3 lamp=vec3(sign(p.x)*5.8,4.,round(p.z/3.)*3.)-p;
 float glow=1./(1.+dot(key,key)*.05);
 vec3 cool=mix(vec3(.08,.48,.8),vec3(.13,1.,.57),found);
 vec3 light=vec3(.18,.24,.27)+cool*glow*(.5+max(0.,dot(normalize(key),n))*5.);
 light+=vec3(1.,.56,.26)*(.28+2.*max(0.,dot(n,normalize(lamp))))/(.7+.12*dot(lamp,lamp));
 vec2 uv=abs(n.y)>.5?p.xz:vec2(p.x+p.z,p.y);
 float grain=texture2D(stone,uv*.33).r;
 vec3 c=tint*light*(.48+grain*2.)*(.54+.46*smoothstep(0.,.48,p.y));
 if(p.y<.001&&n.y>.99){
   vec2 line=abs(fract(p.xz*.5+.5)-.5);
   c*=.35+.65*smoothstep(.002,.009,min(line.x,line.y));
   vec3 mirror=p-eye*(5.4/max(.02,eye.y));
   float r=length(mirror.xz-vec2(0.,-9.))+.64*(grain-.2);
   c+=cool*(.024+.12*exp(-abs(r-3.2)*1.6)+.18*exp(-r*.55));
   c+=vec3(1.,.48,.12)*.18*exp(-abs(abs(p.x)-5.2)*1.9)*(.28+.7*grain);
 }
 if(max(tint.r,max(tint.g,tint.b))>1.) c=tint;
 gl_FragColor=vec4(c,1.);
}`;

export function archive(ctx, origin, end, yaw) {
  const door = new T.Group(),
    room = new T.Group();
  room.name = 'The Lens · Transfer archive';
  door.name = 'Lens access lift';
  door.position.copy(end);
  door.rotation.y = yaw;
  room.position.copy(origin);
  const black = [0.037, 0.051, 0.062],
    gold = [0.62, 0.33, 0.119],
    ivory = [0.45, 0.425, 0.345],
    bronze = [0.19, 0.12, 0.07],
    amber = [3.4, 1.54, 0.43],
    white = [3.7, 3.05, 2.2],
    blue = [0.18, 1.75, 3.5];
  const parts = [],
    o = new T.Object3D(),
    cube = new T.BoxGeometry();
  function box(x, y, z, w, h, d, color, rz = 0, rx = 0) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, 0, rz);
    o.updateMatrix();
    parts.push([o.matrix.clone(), new T.Color(...color)]);
  }
  function batch(parent, material) {
    const mesh = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    parent.add(mesh);
    parts.length = 0;
  }
  function panel(parent, x, y, z, w, h, back = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const pen = canvas.getContext('2d'),
      map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, color: new T.Color(2, 2, 2) }),
    );
    mesh.position.set(x, y, z);
    if (back) mesh.rotation.y = Math.PI;
    parent.add(mesh);
    return (header, title, sub, accent = '#efc27f') => {
      pen.fillStyle = '#06111a';
      pen.fillRect(0, 0, 1024, 384);
      pen.fillStyle = accent;
      pen.fillRect(0, 0, 12, 384);
      pen.fillRect(48, 105, 924, 3);
      pen.font = 'bold 40px monospace';
      pen.fillText(header, 48, 73);
      pen.font = 'bold 98px sans-serif';
      pen.fillStyle = '#f5efe4';
      pen.fillText(title, 43, 227, 914);
      pen.fillStyle = accent;
      pen.font = 'bold 46px monospace';
      pen.fillText(sub, 48, 328, 910);
      for (let i = 0; i < 28; i++)
        pen.fillRect(770 + i * 7, 42, 2 + (i % 4), 30);
      map.needsUpdate = true;
    };
  }
  function lift(parent, z, sign) {
    box(0, 3, z, 8, 6, 0.35, black);
    for (const d of [-1, 1]) {
      box(1.02 * d, 1.8, z + sign * 0.21, 2, 3.6, 0.13, bronze);
      for (let j = 0; j < 18; j++)
        box(
          (2.09 + j * 0.102) * d,
          2.9,
          z + sign * 0.24,
          0.041,
          5.8,
          0.25,
          j % 4 ? gold : bronze,
        );
      box(2.12 * d, 1.8, z + sign * 0.41, 0.052, 3.6, 0.05, amber);
      box(0.056 * d, 1.8, z + sign * 0.28, 0.025, 3.6, 0.02, gold);
    }
    box(0, 3.63, z + sign * 0.31, 4.28, 0.045, 0.08, white);
    panel(
      parent,
      0,
      4.62,
      z + sign * 0.31,
      4,
      1.5,
      sign < 0,
    )(
      '01    /    THE VOICE',
      sign > 0 ? 'THE LENS' : 'WEST EXIT',
      sign > 0 ? 'TRANSFER ARCHIVE' : 'RETURN TO CROSSING',
    );
  }
  lift(door, -0.48, 1);
  batch(door, new T.MeshBasicMaterial());
  lift(room, 11.86, -1);
  box(0, -0.12, 0, 18, 0.24, 24, black);
  box(0, 12.1, 0, 18, 0.2, 24, black);
  for (const s of [-1, 1]) {
    box(s * 8.18, 6, 0, 0.3, 12, 24, black);
    box(0, 6, s * 11.92, 16.3, 12, 0.3, black);
    for (const x of [1.72, 1.79, 5.92])
      box(s * x, 0.004, 0, 0.025, 0.008, 23.5, gold);
    for (let j = -9; j <= 9; j += 3) {
      const x = s * 6.8;
      box(x, 6, j, 0.94, 12, 0.9, bronze);
      for (let t = -5; t <= 5; t++) {
        box(x - s * 0.49, 5.4, j + t * 0.084, 0.105, 10.6, 0.034, gold);
        box(x + t * 0.083, 5.4, j + 0.46, 0.042, 10.6, 0.089, ivory);
        box(x + t * 0.083, 5.4, j - 0.46, 0.042, 10.6, 0.089, ivory);
      }
      for (const y of [0.12, 0.35, 9.8, 10.01])
        box(x, y, j, 1.19, 0.14, 1.17, gold);
      box(x - s * 0.592, 5.55, j, 0.031, 8.2, 0.051, amber);
      box(x - s * 1.27, 10.65, j, 0.28, 3.71, 0.39, bronze, s * 0.81);
      box(x - s * 1.41, 10.58, j, 0.026, 3.71, 0.29, amber, s * 0.81);
      box(0, 11.71, j, 14, 0.42, 0.54, bronze);
      box(0, 11.49, j, 11, 0.04, 0.18, white);
      // Numbered archive banks, inset between the fluted piers.
      for (let k = 0; k < 31; k++) {
        box(
          s * 7.91,
          0.44 + k * 0.318,
          j + 1.47,
          0.29,
          0.293,
          2.61,
          k % 5 ? black : bronze,
        );
        box(
          s * 7.746,
          0.46 + k * 0.318,
          j + 1.87,
          0.04,
          0.026,
          0.23,
          k % 6 ? gold : amber,
        );
      }
      for (let k = 0; k < 10; k++)
        box(
          s * 5.7,
          0.018,
          j + k * 0.22,
          0.13,
          0.03,
          0.061,
          k % 5 ? bronze : amber,
        );
    }
  }
  for (let i = -28; i <= 28; i++)
    box(i * 0.268, 6, -11.64, 0.092, 12, 0.22, i % 5 ? bronze : gold);
  for (let i = -24; i <= 24; i++)
    box(i * 0.18, 11.94, 0, 0.065, 0.11, 24, gold);
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36;
    box(
      4.75 * Math.cos(a),
      5.45 + 4.75 * Math.sin(a),
      -9.6,
      i % 6 ? 0.48 : 1,
      0.058,
      0.21,
      i % 6 ? gold : white,
      a,
    );
  }
  box(0, 0.21, -9.84, 10, 0.42, 3.2, bronze);
  box(0, 0.47, -9.84, 9.8, 0.09, 3.17, amber);
  box(0, 0.63, -9.84, 9.7, 0.26, 3.16, black);
  // Reader and floor raceway.
  box(0, 0.1, -4, 3, 0.2, 1.05, bronze);
  box(0, 0.47, -4, 2.65, 0.63, 0.57, black);
  box(0, 1.21, -4, 2.95, 0.88, 0.35, gold);
  box(0, 1.21, -3.81, 2.9, 0.84, 0.04, black);
  for (const s of [-1, 1])
    box(s * 1.37, 1.21, -3.776, 0.025, 0.77, 0.029, blue);
  for (let j = 0; j < 14; j++) {
    for (const s of [-1, 1])
      box(
        s * 0.69,
        0.015,
        8 - j * 0.78,
        0.6,
        0.018,
        0.048,
        j % 3 ? gold : amber,
        0,
        0,
      );
  }
  const uniforms = {
    origin: { value: origin },
    stone: { value: ctx.mats.floorConc.map },
    found: { value: 0 },
  };
  batch(room, new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms }));
  const screen = panel(room, 0, 1.21, -3.77, 2.52, 0.805);
  const drum = new T.Group();
  drum.position.set(0, 5.45, -9.36);
  room.add(drum);
  const shine = new T.MeshBasicMaterial({ color: new T.Color(...blue) });
  const copper = new T.MeshBasicMaterial({ color: new T.Color(...gold) });
  for (let i = 0; i < 5; i++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(1.07 + i * 0.82, i % 2 ? 0.095 : 0.047, 8, 112),
      i % 2 ? copper : shine,
    );
    drum.add(ring);
  }
  drum.add(new T.Mesh(new T.SphereGeometry(0.58, 32, 20), shine));
  ctx.scene.add(room, door);
  const layer = (m) => m.layers.set(ctx.layers.EXTERIOR);
  room.traverse(layer);
  door.traverse(layer);
  return {
    room,
    door,
    display(found) {
      uniforms.found.value = found ? 1 : 0;
      shine.color.setRGB(...(found ? [0.23, 3.4, 1.52] : blue));
      if (found)
        screen(
          '01    /    RECORD FOUND',
          'NORA    /    MIDWIFE',
          'TRANSFERRED TO ZONE 1',
          '#6bffc4',
        );
      else
        screen(
          '01    /    ARCHIVE',
          'TRANSFER LOG',
          'SEARCH    /    NORA',
          '#78ddff',
        );
    },
    animate(dt, time, found) {
      for (let i = 0; i < 5; i++) {
        const ring = drum.children[i],
          k = found ? 1 - Math.exp(-dt * 3) : 1;
        ring.rotation.y +=
          ((found ? 0 : Math.sin(time * 0.48 + i) * 0.89) - ring.rotation.y) *
          k;
        ring.rotation.x +=
          ((found ? 0 : Math.cos(time * 0.56 + i) * 0.46) - ring.rotation.x) *
          k;
      }
    },
    dispose() {
      const resources = new Set();
      for (const root of [room, door]) {
        root.removeFromParent();
        root.traverse((m) => {
          if (!m.isMesh) return;
          resources.add(m.geometry);
          resources.add(m.material);
          if (m.material.map) resources.add(m.material.map);
          if (m.isInstancedMesh) resources.add(m);
        });
      }
      resources.forEach((r) => r.dispose());
    },
  };
}
