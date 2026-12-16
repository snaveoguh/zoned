import * as T from 'three';
import { grip } from './limits.js';

// The visual double for the final ascent. The street-scale citadel encloses
// the playable spaces, so trade it for this local shell while upstairs.
export function ascent(ctx, origin, info) {
  const root = new T.Group();
  root.name = 'The Lens · upper court';
  root.position.copy(origin);
  root.visible = false;
  ctx.scene.add(root);
  let original,
    active = false;
  const clock = { value: 0 },
    day = { value: 0 };
  const tau = 2 * Math.PI;
  const black = [0.012, 0.022, 0.03],
    gold = [0.45, 0.245, 0.081],
    ivory = [0.45, 0.52, 0.5],
    cyan = [0.12, 2.1, 3.4],
    amber = [4.1, 1.83, 0.37],
    red = [5.8, 0.13, 0.017];
  const cube = new T.BoxGeometry(),
    dummy = new T.Object3D(),
    parts = [];
  function box(x, y, z, w, h, d, c, rz = 0, ry = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, ry, rz);
    dummy.updateMatrix();
    parts.push([dummy.matrix.clone(), new T.Color(...c)]);
  }
  function flush(parent, material = new T.MeshBasicMaterial()) {
    const mesh = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    parent.add(mesh);
    parts.length = 0;
  }
  const uniforms = { origin: { value: origin }, clock, day };
  // Each setback is one instance. Windows are measured in metres across
  // the face, so they keep their size through changes of aspect and height.
  function glass() {
    return new T.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 p,N,seed;
        varying vec2 st;
        void main(){
          vec4 q=instanceMatrix*vec4(position,1.);
          p=q.xyz; N=normalize(mat3(instanceMatrix)*normal); seed=instanceColor;
          float span=abs(normal.x)>.5?length(instanceMatrix[2].xyz):length(instanceMatrix[0].xyz);
          st=vec2(uv.x*span,p.y);
          gl_Position=projectionMatrix*modelViewMatrix*q;
        }`,
      fragmentShader: `
        varying vec3 p,N,seed; varying vec2 st;
        uniform vec3 origin; uniform float day,clock;
        float rand(vec2 v){vec3 q=fract(v.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        void main(){
          vec3 view=cameraPosition-origin-p;
          vec2 uv=st/vec2(2.,4.);
          vec2 id=floor(uv),cell=fract(uv);
          float a=rand(id+seed.x),b=rand(floor(id/vec2(4.,3.))+seed.x);
          float lod=smoothstep(.28,1.1,length(fwidth(uv)));
          float light=.23+.77*day;
          vec3 tint=mix(vec3(1.,.49,.17),vec3(.3,.79,1.),seed.y);
          vec3 r=reflect(-normalize(view),N);
          // A broken mirror skyline in the glazed panels.
          float az=atan(r.x,r.z)*10.+.022*a;
          float roof=rand(vec2(floor(az),1.))*.57-.34;
          float sky=smoothstep(roof,roof+.01,r.y);
          vec3 c=mix(vec3(.038,.079,.107),mix(vec3(.36,.51,.61),vec3(.037,.11,.21),smoothstep(.02,.92,r.y)),sky);
          c*=light*(.48+.17*b+.08*a);
          c+=vec3(.4,.68,.87)*step(.88,rand(floor(vec2(az*9.,r.y*70.))))*(1.-sky)*.17;
          float room=step(.64,a)*step(.3,b);
          float pane=step(.043,cell.x)*step(.17,cell.y);
          float slats=step(.68,fract(cell.y*18.))*step(b,cell.y);
          c+=mix(tint,vec3(.8,.87,.87),.45*b)*mix(room*(.21+.43*a)*(1.-.64*slats),.119,lod);
          c*=mix(.21+.79*pane,.88,lod);
          float seam=abs(fract((uv.y+.16)/seed.z)-.5);
          if(seam>.47)c*=.4;
          if(seam>.49)c+=tint*.51;
          if(abs(N.y)>.5){
            c=vec3(.075,.107,.125)*light;
            if(abs(p.y-144.)<.01 && length(p.xz)<21.){
              vec2 tile=p.xz*vec2(.7,.35);
              vec2 rim=abs(fract(tile+.5)-.5);
              vec2 joint=smoothstep(vec2(.001),fwidth(tile)+.005,rim);
              float wave=rand(floor(p.xz*vec2(93.,156.)))-.5;
              c*=.89+.15*rand(floor(tile))+.1*wave;
              c+=vec3(.64,.32,.08)*exp(-3.5*abs(abs(p.x)-1.48))*step(p.z,0.);
              vec2 image=p.xz-view.xz*(3.75/max(.05,view.y));
              float radius=length(image)+.45*wave;
              c+=vec3(.09,.48,.72)*exp(-.7*radius);
              c+=vec3(.61,.26,.035)*exp(-3.*abs(radius-1.62));
              c*=.47+.53*joint.x*joint.y;
            }
          }
          if(seed.x>1.){
            float lane=abs(fract(uv.x/6.)-.5);
            if(lane>.48)c+=tint*(.22+.72*exp(-abs(mod(p.y+clock*11.,70.)-35.)*.7));
          }
          gl_FragColor=vec4(c,1.);
        }`,
    });
  }
  function city() {
    let seed = 641;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let ring = 0; ring < 7; ring++) {
      const count = 10 + ring * 9;
      for (let i = 0; i < count; i++) {
        const a = (tau * (i + ring * 0.37)) / count;
        const r = 96 + ring * 58 + random() * 16;
        const x = r * Math.sin(a),
          z = r * Math.cos(a);
        // Leave the approach and central sightline open.
        if (x > 0 && Math.abs(0.346 * x + 0.938 * z) < 54) continue;
        const h = 29 + Math.pow(random(), 2.5) * (ring === 0 ? 143 : 230);
        const w = 17 + random() * 19,
          d = 18 + random() * 21;
        const c = [random() * 2, random(), 6 + Math.floor(random() * 9)];
        const column = (cx, cz, width, depth, height) =>
          box(cx, height / 2 - origin.y, cz, width, height, depth, c, 0, a);
        column(x, z, w, d, h);
        column(x, z, w * 0.72, d * 0.79, h + 5 + random() * 12);
        if (h > 132) {
          column(
            x + 0.24 * w * Math.cos(a),
            z - 0.24 * w * Math.sin(a),
            w * 0.33,
            d * 0.63,
            h * 1.21,
          );
          column(x, z, 1.3, 1.3, h * 1.33);
        }
      }
    }
    flush(root, glass());
  }
  const eyes = new T.Group(),
    shutter = new T.Group(),
    dial = new T.Group();
  let label, last;
  function shell() {
    box(0, -38.1, 0, 24, 75.8, 32, [0.67, 0.7, 8]);
    box(0, 76.25, 0, 24, 135.5, 32, [0.67, 0.7, 8]);
    flush(root, glass());
    // The office interior unloads during the climb. Close its access gate
    // and continue the elevation down to the archive's window line.
    box(0, 4.15, 0, 24, 8.7, 32, [0.67, 0.7, 8]);
    flush(shutter, glass());
    for (let i = 1; i < 4; i++) {
      box(0, i, -16.27, 4.9, 0.17, 0.55, black);
      box(0, i, -16.554, 1.3, 0.066, 0.025, cyan);
    }
    flush(shutter);
    root.add(shutter);
    box(0, -0.16, -17, 5, 0.32, 2, black);
    box(0, -0.05, -18, 5, 0.07, 0.055, cyan);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = sign * (4 + i * 2.58);
        box(x, 76.25, -16.18, 0.26, 135.5, 0.42, black);
        box(x, 76.25, -16.397, 0.065, 135.5, 0.023, i === 3 ? amber : gold);
      }
      for (let k = 12; k < 144; k += 12) {
        box(sign * 7.7, k, -16.3, 8.6, 0.36, 0.48, black);
        box(sign * 7.7, k, -16.55, 8.6, 0.061, 0.045, gold);
        box(sign * 4, k, -16.6, 0.18, 1.74, 0.13, cyan);
      }
    }
    for (let i = 0; i < 144; i++) {
      const segment = Math.floor(i / 12),
        t = i / 12 - segment;
      const x = T.MathUtils.lerp(
        grip(segment),
        grip(segment + 1),
        T.MathUtils.smoothstep(t, 0, 1),
      );
      if (i < 4) continue;
      const w = i % 12 === 0 ? 3 : 1.33;
      box(x, i, -16.27, w, 0.17, 0.55, black);
      box(x, i + 0.086, -16.44, w, 0.04, 0.23, gold);
      box(x, i, -16.554, w * 0.66, 0.066, 0.025, i % 12 === 0 ? amber : cyan);
      for (const s of [-1, 1])
        box(x + w * s * 0.44, i, -16.45, 0.092, 0.26, 0.24, ivory);
    }
    // Roof rim, fluted corner pylons and a brass meridian to the index.
    for (const sign of [-1, 1]) {
      box(sign * 1.48, 144.01, -8, 0.048, 0.02, 16, amber);
      box(sign * 11.94, 144.12, 0, 0.12, 0.24, 32, black);
      box(sign * 11.94, 144.248, 0, 0.11, 0.02, 32, cyan);
      for (const side of [-1, 1]) {
        box(sign * 7.3, 144.12, side * 15.94, 9.4, 0.24, 0.12, black);
        box(sign * 7.3, 144.245, side * 15.94, 9.4, 0.02, 0.11, amber);
        for (let i = 0; i < 5; i++) {
          const h = 9 - i * 1.6;
          box(
            sign * 11.9,
            144 + h / 2,
            side * (15 - i * 0.72),
            0.54,
            h,
            0.6,
            black,
          );
          box(
            sign * 11.62,
            144 + h / 2,
            side * (15 - i * 0.72),
            0.048,
            h,
            0.095,
            gold,
          );
          box(
            sign * 11.9,
            144 + h,
            side * (15 - i * 0.72),
            0.52,
            0.14,
            0.61,
            amber,
          );
        }
      }
    }
    for (let j = 0; j < 96; j++) {
      const t = (tau * j) / 96,
        r = 3.24;
      box(
        r * Math.sin(t),
        144.016,
        r * Math.cos(t),
        0.068,
        0.022,
        j % 8 ? 0.24 : 0.8,
        j % 8 ? gold : cyan,
        0,
        t,
      );
    }
    box(0, 144.56, 0, 1.52, 1.12, 0.74, black);
    box(0, 145.1, 0, 1.98, 0.11, 0.83, gold);
    box(0, 145.47, 0, 2, 0.71, 0.18, black);
    for (let i = -7; i <= 7; i++)
      box(i * 0.1, 144.53, -0.37, 0.03, 0.98, 0.04, gold);
    flush(root);
    // Guardians face back towards the climb. Visible even in profile.
    for (const h of [40, 88, 136]) {
      for (let i = 0; i < 28; i++) {
        const a = (tau * i) / 28;
        box(
          Math.cos(a) * 1.18,
          h + Math.sin(a) * 0.73,
          -16.8,
          0.32,
          0.24,
          0.36,
          black,
          a,
        );
        box(
          Math.cos(a) * 1.15,
          h + Math.sin(a) * 0.7,
          -16.8,
          0.16,
          0.18,
          0.48,
          red,
          a,
        );
      }
      box(0, h, -16.8, 1.12, 1.12, 0.88, black, Math.PI / 4);
      box(0, h, -16.8, 0.27, 1.06, 1.04, red);
    }
    // Warning bands carry the red light past the current handhold, even
    // when the watcher itself sits outside the first-person field of view.
    for (const h of [40, 88, 136]) {
      box(-3.72, h, -16.8, 5, 0.045, 0.04, red);
      box(-3.72, h + 0.13, -16.8, 5, 0.02, 0.04, red);
    }
    flush(eyes);
    eyes.scale.x = 0.58;
    eyes.scale.z = 0.36;
    eyes.position.z = -16.8 * (1 - eyes.scale.z);
    root.add(eyes);
    // Gyroscopic beacon above the archive.
    dial.position.y = 147.75;
    root.add(dial);
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(
        new T.TorusGeometry(1.63 - i * 0.36, 0.024, 6, 96, tau * 0.9),
        new T.MeshBasicMaterial({
          color: new T.Color(...(i === 1 ? cyan : amber)),
        }),
      );
      dial.add(m);
    }
    const crystal = new T.Mesh(
      new T.OctahedronGeometry(0.46),
      new T.MeshBasicMaterial({ color: new T.Color(...cyan) }),
    );
    crystal.scale.y = 1.79;
    dial.add(crystal);
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    label = new T.CanvasTexture(canvas);
    label.colorSpace = T.SRGBColorSpace;
    const screen = new T.Mesh(
      new T.PlaneGeometry(1.92, 0.6),
      new T.MeshBasicMaterial({ map: label, color: new T.Color(2, 2, 2) }),
    );
    screen.position.set(0, 145.47, -0.095);
    screen.rotation.y = Math.PI;
    root.add(screen);
  }
  function display() {
    const pen = label.image.getContext('2d');
    pen.fillStyle = '#04151a';
    pen.fillRect(0, 0, 1024, 320);
    pen.fillStyle = info.complete ? '#39ffc2' : '#ffd275';
    pen.fillRect(36, 92, 950, 5);
    pen.font = 'bold 42px monospace';
    pen.fillText('01 / THE LENS                  2140', 40, 68);
    pen.font = 'bold 100px sans-serif';
    pen.fillText(
      info.complete ? 'NORA · ZONE 1' : 'TRANSFER ARCHIVE',
      36,
      235,
      947,
    );
    label.needsUpdate = true;
    last = info.complete;
  }
  function restore() {
    if (original) original.visible = true;
    original = null;
    active = root.visible = false;
  }
  function update(dt, time) {
    if (!['office', 'climb', 'roof'].includes(info.stage)) {
      if (active) restore();
      return;
    }
    if (!label) {
      city();
      shell();
      root.traverse((m) => m.layers.set(ctx.layers.EXTERIOR));
    }
    if (!active) {
      const tower = ctx.scene.getObjectByName('Lens · optical tower');
      if (tower?.visible) {
        original = tower;
        tower.visible = false;
      }
      active = root.visible = true;
    }
    if (last !== info.complete || label.version === 1) display();
    day.value =
      ctx.state.city?.slot === 'night'
        ? 0.07
        : ctx.state.city?.slot === 'rain'
          ? 0.37
          : 1;
    clock.value = time;
    shutter.visible = info.stage !== 'office';
    eyes.visible = !(info.eyeOff > 0);
    eyes.position.y = 0.34 * Math.sin(time * 1.37);
    eyes.position.x = 1.4 + 0.18 * Math.sin(time * 0.75);
    dial.children.forEach((child, i) =>
      child.rotation.set(
        time * (0.25 + i * 0.09),
        i * 0.8 + time * 0.4,
        time * 0.29,
      ),
    );
  }
  function dispose() {
    restore();
    root.removeFromParent();
    const geometries = new Set();
    root.traverse((m) => {
      if (m.geometry) geometries.add(m.geometry);
      m.material?.dispose();
      m.dispose?.();
    });
    geometries.forEach((g) => g.dispose());
    label?.dispose();
  }
  return { root, update, dispose };
}
