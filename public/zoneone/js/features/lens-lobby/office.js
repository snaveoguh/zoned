import * as T from 'three';
import { reed } from '../billboards/script.js';

// Polished basalt reflects the overhead strip lights. Each bay has one
// brass pendant and a pool of cold light under the suspended terminals.
const vertexShader = `
varying vec3 p,n,ink;
void main(){
 vec4 local=instanceMatrix*vec4(position,1.);
 p=local.xyz;
 n=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);
 ink=instanceColor;
 gl_Position=projectionMatrix*modelViewMatrix*local;
}`;
const fragmentShader = `
uniform sampler2D stone;
uniform vec3 origin;
varying vec3 p,n,ink;
void main(){
 if(max(ink.r,max(ink.g,ink.b))>1.){gl_FragColor=vec4(ink,1.);return;}
 vec3 eye=normalize(cameraPosition-origin-p);
 vec3 point=vec3(4.8*sign(p.x),3.,clamp(round((p.z-4.)/6.),-2.,0.)*6.+4.);
 vec3 d=point-p;
 vec3 sun=normalize(vec3(-.38,.65,-.5));
 vec3 gold=vec3(1.,.62,.27),aqua=vec3(.15,.67,1.);
 float bulb=1./(1.+dot(d,d)*.38);
 vec3 lit=vec3(.25,.33,.42)+vec3(.48,.43,.34)*max(dot(sun,n),0.);
 lit+=gold*bulb*(.9+2.8*max(0.,dot(n,normalize(d))));
 vec2 st=abs(n.y)>.5?p.xz:vec2(p.x+p.z,p.y);
 float grit=texture2D(stone,st*.4).r;
 vec3 c=ink*lit*(.79+.85*grit);
 c+=gold*bulb*.62*pow(max(0.,dot(normalize(eye+normalize(d)),n)),26.);
 float edge=pow(max(0.,1.-abs(dot(eye,n))),4.);
 c+=edge*vec3(.12,.17,.19);
 if(p.y<.001 && n.y>.9){
   vec2 tile=abs(fract(p.xz*.5+.5)-.5);
   c*=.28+.72*smoothstep(.002,.012,min(tile.x,tile.y));
   vec2 mirror=p.xz-eye.xz*8./max(.01,eye.y)+.16*(grit-.25);
   c+=gold*.24*exp(-3.8*abs(abs(mirror.x)-2.25));
   c+=vec3(.12,.15,.16)*exp(-2.*abs(mod(mirror.y+2.,4.)-2.));
   c+=aqua*.19*exp(-1.3*abs(d.z)-.74*abs(d.x));
   c*=mix(.17,1.,smoothstep(-.06,.58,max(abs(d.x)-2.,abs(d.z)-.7)));
   c*=mix(.44,1.,smoothstep(.0,1.,12.-abs(p.x)));
 }else c*=.55+.45*smoothstep(0.,.46,p.y);
 gl_FragColor=vec4(c,1.);
}`;

function signage(kind) {
  const screen = kind === 'screen';
  const paper = document.createElement('canvas');
  paper.width = 1024;
  paper.height = screen ? 512 : 224;
  const c = paper.getContext('2d');
  c.fillStyle = screen ? 'rgba(6,41,55,.77)' : '#08131a';
  c.fillRect(0, 0, 1024, paper.height);
  c.fillStyle = screen ? '#6fe5fc' : '#fbc781';
  c.fillRect(0, 0, 1024, 5);
  c.fillRect(0, paper.height - 5, 1024, 5);
  if (screen) {
    c.font = 'bold 30px monospace';
    c.fillText('01    TRANSFER OFFICE    /    LIVE', 32, 54);
    reed(c, 'The Lens', 733, 14, 265, 51, '#85eaff');
    c.fillRect(32, 78, 958, 2);
    c.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      c.strokeStyle = i % 3 ? '#72cab8' : '#ffda89';
      c.beginPath();
      c.ellipse(222, 286, 165, 19 + 16 * i, i * 0.36, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = '#ffe1a5';
    c.beginPath();
    c.arc(222, 286, 14, 0, Math.PI * 2);
    c.fill();
    c.font = 'bold 19px monospace';
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i === 3 ? '#ffda89' : '#9eeafd';
      c.fillText('ID ' + (28022 + i * 119), 460, 132 + 29 * i);
      c.fillRect(602, 118 + 29 * i, 120 + 94 * Math.sin(i * 8), 9);
      c.fillText(i === 3 ? 'HOLD' : 'ISSUED', 890, 132 + 29 * i);
    }
    c.fillRect(30, 474, 963, 3);
  } else {
    const title = {
      entry: 'WEST EXIT',
      window: 'CROWN ACCESS',
      pay: 'PASS   /   2 CR',
      clear: 'PASS ISSUED',
    }[kind];
    c.font = 'bold 82px sans-serif';
    c.fillText(title, 36, 141, 720);
    reed(c, title, 783, 62, 213, 94, '#fed9a8');
  }
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({
    map,
    transparent: screen,
    depthWrite: !screen,
    side: T.DoubleSide,
    color: new T.Color(1.4, 1.5, 1.6),
  });
}

export function office(ctx, origin, info, solid) {
  const root = new T.Group();
  root.name = 'The Lens · Transfer office';
  root.position.copy(origin);
  root.visible = false;
  ctx.scene.add(root);
  const black = [0.032, 0.045, 0.053],
    brass = [0.57, 0.29, 0.083],
    walnut = [0.23, 0.099, 0.048],
    stone = [0.47, 0.4, 0.29],
    paper = [0.73, 0.72, 0.58],
    green = [0.043, 0.24, 0.113],
    cyan = [0.12, 1.84, 2.9],
    glow = [2.87, 1.76, 0.76],
    white = [2.54, 2.31, 1.89];
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      origin: { value: origin },
      stone: { value: ctx.mats.floorConc.map },
    },
  });
  const boxGeo = new T.BoxGeometry(),
    roundGeo = new T.CylinderGeometry(0.47, 0.5, 1, 16),
    leafGeo = new T.SphereGeometry(0.5, 8, 6);
  const glass = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    color: 0x73dae7,
  });
  const pane = new T.PlaneGeometry();
  const labels = new Map();
  const screens = [];
  function label(kind, x, y, z, w, h, angle = 0) {
    if (!labels.has(kind)) labels.set(kind, signage(kind));
    const m = new T.Mesh(pane, labels.get(kind));
    m.position.set(x, y, z);
    m.scale.set(w, h, 1);
    m.rotation.y = angle;
    root.add(m);
    return m;
  }
  const batches = new Map(),
    obj = new T.Object3D();
  function add(geometry, x, y, z, w, h, d, color, rz = 0, rx = 0, ry = 0) {
    if (!batches.has(geometry)) batches.set(geometry, []);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz);
    obj.updateMatrix();
    batches.get(geometry).push([obj.matrix.clone(), new T.Color(...color)]);
  }
  const box = (...args) => add(boxGeo, ...args),
    drum = (...args) => add(roundGeo, ...args);
  function flush(mat = material) {
    batches.forEach((parts, geometry) => {
      const m = new T.InstancedMesh(geometry, mat, parts.length);
      parts.forEach(([matrix, c], i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, c);
      });
      root.add(m);
    });
    batches.clear();
  }

  // Rear lift and the open crown access portal.
  box(0, -0.14, 0, 24.4, 0.28, 32.2, black);
  box(0, 8.27, 0, 24.4, 0.3, 32.3, black);
  box(0, 4.1, 16.14, 24, 0.28 * 30, 0.28, black);
  box(0, 6.12, -16.14, 24, 4.24, 0.28, black);
  label('entry', 0, 3.58, 15.68, 3.24, 0.71, Math.PI);
  label('window', 0, 4.63, -15.71, 4.53, 0.99);
  box(0, 4.03, -15.88, 5.3, 0.06, 0.22, cyan);
  for (const k of [-1, 1]) {
    box(k * 7.25, 2, -16.14, 9.5, 4, 0.28, black);
    box(k * 2.58, 2, -15.86, 0.16, 4, 0.27, brass);
    box(k * 2.53, 2, -15.709, 0.04, 4, 0.03, cyan);
    box(k * 1.03, 1.52, 15.86, 2.01, 3.04, 0.19, walnut);
    box(k * 2.12, 1.54, 15.8, 0.06, 3.08, 0.12, glow);
    box(k * 12.12, 4, 0, 0.24, 8.4, 32, black);
    for (let i = 0; i < 47; i++) {
      for (const side of [-1, 1])
        box(
          k * (2.87 + i * 0.193),
          4,
          side * 15.91,
          0.057,
          8,
          0.16,
          i % 6 ? walnut : brass,
        );
    }
    box(k * 2.25, 8, 0, 0.12, 0.08, 32, glow);
    box(k * 2.25, 0.006, 0, 0.028, 0.012, 32, brass);
    for (let z = -14; z <= 14; z += 4) {
      box(k * 11.76, 4, z, 0.41, 8, 0.35, brass);
      box(k * 11.54, 4, z, 0.041, 7.9, 0.067, glow);
      for (let n = 0; n < 19; n++) {
        box(
          k * 11.89,
          0.28 + n * 0.191,
          z,
          0.18,
          0.17,
          3.56,
          n % 6 ? walnut : stone,
        );
        box(
          k * 11.77,
          0.29 + n * 0.191,
          z + 0.87,
          0.07,
          0.02,
          0.42,
          n % 5 ? brass : cyan,
        );
      }
      for (let n = 0; n < 13; n++)
        box(k * 11.77, 6.35, z + (n - 6) * 0.267, 0.16, 3.44, 0.066, brass);
      box(k * 10.49, 4.25, z, 3, 0.26, 4, walnut);
      box(k * 8.95, 4.29, z, 0.085, 0.095, 4, glow);
      box(k * 9.09, 5.31, z, 0.11, 0.073, 4, brass);
    }
  }
  for (let z = -16; z <= 16; z += 4) {
    box(0, 8.01, z, 23.7, 0.17, 0.29, brass);
    box(0, 7.91, z, 18.1, 0.031, 0.075, white);
  }
  for (let i = -12; i <= 12; i++) box(i * 0.155, 8, 0, 0.061, 0.11, 32, walnut);

  function plant(x, y, z) {
    drum(x, y + 0.11, z, 0.26, 0.22, 0.26, stone);
    drum(x, y + 0.22, z, 0.239, 0.013, 0.239, walnut);
    for (let i = 0; i < 10; i++)
      add(
        leafGeo,
        x + 0.111 * Math.sin(i * 8),
        y + 0.348 + 0.054 * Math.cos(i * 8),
        z + 0.103 * Math.cos(i * 8),
        0.085,
        0.32,
        0.033,
        green,
        -0.78 * Math.sin(i * 8),
        0.7 * Math.cos(i * 8),
        i,
      );
  }
  function desk(x, z, id) {
    solid(x, 0.5, z, 4.2, 1, 1.55);
    box(x, 0.44, z, 3.95, 0.84, 1.32, walnut);
    box(x, 0.91, z, 4.2, 0.1, 1.55, stone);
    box(x, 0.84, z, 4.12, 0.04, 1.49, brass);
    for (const side of [-1, 1]) {
      for (let n = -14; n <= 14; n++)
        box(x + 0.133 * n, 0.455, z + side * 0.681, 0.039, 0.72, 0.048, brass);
      box(x, 0.13, z + side * 0.71, 3.92, 0.019, 0.018, glow);
    }
    drum(x, 5.56, z, 0.026, 4.9, 0.026, black);
    drum(x, 3.11, z, 1.51, 0.125, 1.51, brass);
    drum(x, 3.04, z, 1.43, 0.042, 1.43, white);
    const screen = label('screen', x, 1.64, z, 1.89, 0.94);
    screens.push(screen);
    box(x, 0.986, z, 1.74, 0.052, 0.153, black);
    box(x, 1.018, z, 1.69, 0.013, 0.092, cyan);
    box(x, 0.987, z + 0.402, 0.85, 0.05, 0.286, black);
    for (let j = -7; j <= 7; j++)
      for (let i = 0; i < 5; i++)
        box(
          x + 0.053 * j,
          1.018,
          z + 0.294 + i * 0.053,
          0.046,
          0.013,
          0.044,
          i === 0 && j === 7 ? cyan : stone,
        );
    // A handset on a cradle, stacked transfer forms and a half-finished drink.
    const k = id % 2 ? 1 : -1;
    box(x + k * 1.19, 1.012, z + 0.22, 0.37, 0.1, 0.26, black);
    box(x + k * 1.19, 1.09, z + 0.21, 0.4, 0.06, 0.089, walnut);
    for (const e of [-1, 1])
      drum(x + k * 1.19 + e * 0.154, 1.066, z + 0.211, 0.11, 0.08, 0.11, black);
    for (let i = 0; i < 3 + id; i++)
      box(
        x - k * 1.34,
        0.97 + i * 0.019,
        z + 0.092,
        0.41,
        0.018,
        0.53,
        i % 2 ? paper : stone,
        0,
        0,
        Math.sin(id + i) * 0.21,
      );
    drum(x + 0.72, 1.033, z + 0.412, 0.119, 0.146, 0.119, paper);
    drum(x + 0.72, 1.107, z + 0.412, 0.101, 0.007, 0.101, walnut);
    drum(
      x + 0.72,
      1.021,
      z + 0.412,
      0.123,
      0.051,
      0.123,
      id % 2 ? green : brass,
    );
    if (id !== 2) plant(x - k * 1.78, 0.96, z - 0.23);
  }
  for (const k of [-1, 1])
    for (let i = 0; i < 3; i++)
      desk(4.8 * k, 4 - 6 * i, i * 2 + (k > 0 ? 1 : 0));

  // Speed gates. Leave the outer left lane completely clear.
  const posts = [-7.31, -4.58, -1.95, 1.95, 4.58, 7.31, 9.67, 11.78];
  for (const x of posts) {
    box(x, 0.54, 9, 0.38, 1.08, 1.33, black);
    box(x, 1.1, 9, 0.39, 0.061, 1.36, brass);
    box(x, 1.146, 9.38, 0.25, 0.039, 0.4, black);
    box(x, 1.169, 9.38, 0.134, 0.01, 0.213, cyan);
    box(x, 0.6, 9.673, 0.034, 0.84, 0.023, glow);
    for (const dz of [-0.53, 0.53])
      drum(x, 0.541, 9 + dz, 0.409, 1.068, 0.409, walnut);
  }
  const sign = label('pay', 0, 2.68, 9.135, 3.52, 0.77);
  for (const x of [-1.95, 1.95]) {
    box(x, 4.51, 9, 0.059, 7.03, 0.088, brass);
    box(x * 0.949, 2.68, 9, 0.048, 0.85, 0.19, glow);
  }
  box(0, 2.68, 9, 3.63, 0.856, 0.226, black);
  for (let i = 1; i < posts.length; i++) {
    if (i === 3) continue;
    const x = (posts[i] + posts[i - 1]) * 0.5,
      w = posts[i] - posts[i - 1] - 0.36;
    box(x, 0.982, 9, w, 0.035, 0.06, brass);
    box(x, 0.61, 9, w, 0.042, 0.06, glow);
  }
  flush();
  for (let i = 1; i < posts.length; i++) {
    if (i !== 3)
      box(
        (posts[i] + posts[i - 1]) * 0.5,
        0.601,
        9,
        posts[i] - posts[i - 1] - 0.36,
        0.753,
        0.041,
        paper,
      );
  }
  for (const k of [-1, 1]) box(k * 9.07, 4.85, 0, 0.058, 0.923, 31.9, paper);
  flush(glass);

  const gates = [];
  const edge = new T.MeshBasicMaterial({ color: new T.Color(...cyan) });
  for (const k of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(1.75 * k, 0, 9);
    root.add(pivot);
    for (const [y, h, m] of [
      [0.6, 0.89, glass],
      [1.035, 0.023, edge],
      [0.61, 0.033, edge],
    ]) {
      const leaf = new T.Mesh(boxGeo, m);
      leaf.position.set(-k * 0.868, y, 0);
      leaf.scale.set(1.73, h, 0.049);
      pivot.add(leaf);
    }
    gates.push(pivot);
  }
  labels.set('clear', signage('clear'));
  root.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
  let opening = info.paid ? 1 : 0;
  const owned = [];
  root.traverse((m) => {
    if (m.isInstancedMesh) owned.push(m);
  });
  return {
    root,
    update(dt, time) {
      const target = info.paid ? 1 : 0;
      opening +=
        (target - opening) *
        (ctx.player.reducePan ? 1 : 1 - Math.exp(-11 * dt));
      gates[0].rotation.y = opening * Math.PI * 0.5;
      gates[1].rotation.y = -opening * Math.PI * 0.5;
      sign.material = labels.get(info.paid ? 'clear' : 'pay');
      for (let i = 0; i < screens.length; i++) {
        screens[i].position.y =
          1.64 +
          (ctx.player.reducePan ? 0 : 0.033 * Math.sin(time * 1.33 + i * 2.73));
      }
    },
    dispose() {
      root.removeFromParent();
      for (const m of labels.values()) m.map.dispose();
      for (const obj of [
        boxGeo,
        roundGeo,
        leafGeo,
        pane,
        edge,
        material,
        glass,
        ...labels.values(),
        ...owned,
      ])
        obj.dispose();
    },
  };
}
