import * as T from 'three';
import { size, parcel } from './plan.js';
import { relic } from './relics.js';
const tints = [
  [0.05, 0.61, 0.91],
  [1, 0.25, 0.35],
  [0.06, 0.79, 0.39],
  [1, 0.31, 0.04],
  [0.57, 0.13, 1],
];
export function streets(ctx) {
  const root = new T.Group(),
    tiles = new Map();
  root.name = 'The Fold';
  ctx.scene.add(root);
  const geo = {
    box: new T.BoxGeometry(),
    orb: new T.IcosahedronGeometry(0.5, 1),
    ring: new T.TorusGeometry(0.5, 0.018, 6, 40),
  };
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
 varying vec3 v,n,col,local; uniform float clock;
 void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 col=instanceColor;
 n=normalize(mat3(instanceMatrix)*normal);
 local=p.xyz;
 if(instanceMatrix[3].y>3. && instanceMatrix[3].y<20. && length(instanceMatrix[0].xyz)<.55)
 p.y+=.17*sin(clock+instanceMatrix[3].x);
 v=(modelMatrix*p).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
 }`,
    fragmentShader: `
 varying vec3 v,n,col,local;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005838))));}
 void main(){
 float dist=length(v-cameraPosition);
 vec3 normal=normalize(n), eye=normalize(cameraPosition-v);
 float light=.54+.35*dot(normal,vec3(.5,.8,.3));
 vec3 c=col*light;
 vec2 uv=vec2(abs(n.x)>.5?local.z:local.x,local.y);
 float grain=hash(floor(uv*47.));
 if(local.y<.01){
 vec2 g=local.xz;
 float edge=min(min(g.x,g.y),min(36.-g.x,36.-g.y));
 vec2 st=g*vec2(.85,1.7);
 st.x+=.5*mod(floor(st.y),2.);
 vec2 seam=abs(fract(st)-.5);
 float crack=smoothstep(.46,.5,max(seam.x,seam.y));
 float wet=.6+.2*sin(g.x*4.+sin(g.y*3.))+.13*hash(floor(g*32.));
 c*=.75+.4*hash(floor(st))-.38*crack;
 c+=pow(1.-max(eye.y,0.),4.)*wet*vec3(.08,.14,.19);
 c+=col*(3.*exp(-abs(edge-2.4)*3.)+9.*(1.-smoothstep(.02,.064,abs(edge-2.4)))*step(.39,fract((g.x+g.y)*.33)));
 }else if(max(max(col.r,col.g),col.b)>.96){c=col;}
 else if(abs(n.y)<.02 && local.y>0.){
 vec2 win=uv/vec2(1.45,2.9);
 float id=hash(floor(win));
 vec2 e=abs(fract(win)-.5);
 float glass=step(e.x,.444)*step(e.y,.34);
 float on=step(.72,id)*step(2.9,uv.y);
 c=mix(c,vec3(.018,.029,.06)+col*.32+(.4+.5*id)*on*mix(vec3(1.,.55,.22),vec3(.17,.67,.97),step(.88,id))*step(.06,e.x),glass);
 c+=.064*pow(1.-abs(dot(normal,eye)),3.);
 c*=.68+.31*grain;
 }
 gl_FragColor=vec4(mix(c,vec3(.065,.102,.15),smoothstep(24.,145.,dist)),1.);
 }`,
  });
  const dummy = new T.Object3D(),
    color = new T.Color();
  function tile(x, z) {
    const { kind, plots, seed } = parcel(x, z),
      tone = tints[kind],
      hot = tone.map((v) => v * 3.8);
    const group = new T.Group(),
      rows = { box: [], orb: [], ring: [] };
    function add(shape, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(rx, ry, rz);
      dummy.updateMatrix();
      rows[shape].push([dummy.matrix.clone(), c]);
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
    for (const { x: a, z: b, w, d, h } of plots) {
      const stone = tone.map((v) => 0.052 + v * (0.09 + 0.17 * seed));
      add('box', a, h / 2, b, w, h, d, stone);
      for (let y = 3; y < h; y += kind === 1 ? 3 : 6) {
        add('box', a, y, b, w + 0.42, 0.22, d + 0.42, [0.052, 0.055, 0.067]);
      }
      add('box', a, h * 0.5, b + d * 0.5 + 0.1, 0.13, h, 0.15, hot);
      add('box', a, h, b, w + 0.1, 0.16, d + 0.1, hot);
      add('box', a, h + 1, b, w * 0.65, 2, d * 0.62, stone);
      for (let i = 0; i < 5; i++)
        add(
          'box',
          a - w * 0.5 + (w * i) / 5,
          1.53,
          b - d * 0.5 - 0.09,
          0.19,
          3.06,
          0.24,
          stone,
        );
      add('box', a, 3.08, b - d * 0.5 - 0.61, w, 0.13, 1.44, hot);
      if (kind === 2 || kind === 1) {
        for (let i = 0; i < 6; i++) {
          const t = i * 2.4 + seed;
          add(
            'orb',
            a + Math.sin(t) * w * 0.42,
            h + 1 + i * 0.35,
            b + Math.cos(t) * d * 0.46,
            5,
            5 + seed * 7,
            5,
            [0.032, 0.19 + 0.042 * i, 0.137],
          );
        }
      }
    }
    if (!plots.length) {
      relic(kind, seed, (shape, x, y, z, ...rest) =>
        add(shape, x + 18, y, z + 18, ...rest),
      );
      for (let i = 1; i <= 3; i++)
        add('ring', 18, 0.04, 18, i * 4, 0.48, i * 4, hot, Math.PI / 2);
    } else if (seed > 0.65) {
      add('box', 18, 9, 0, 3, 0.45, 36, [0.11, 0.086, 0.093]);
      for (const a of [16.5, 19.5]) add('box', a, 9, 0, 0.08, 0.13, 36, hot);
    }
    for (const [k, list] of Object.entries(rows)) {
      if (!list.length) continue;
      const mesh = new T.InstancedMesh(geo[k], mat, list.length);
      list.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, color.setRGB(...c));
      });
      mesh.layers.set(ctx.layers.EXTERIOR);
      group.add(mesh);
    }
    root.add(group);
    return { group, plots, kind };
  }
  function drop(t) {
    t.group.children.forEach((m) => m.dispose());
    t.group.removeFromParent();
  }
  let last = '';
  return {
    root,
    tiles,
    step(x, z, time) {
      mat.uniforms.clock.value = time;
      const id = x + ',' + z;
      if (id === last) return;
      last = id;
      for (const [key, t] of tiles)
        if (Math.abs(t.x - x) > 4 || Math.abs(t.z - z) > 4) {
          drop(t);
          tiles.delete(key);
        }
      for (let i = x - 4; i <= x + 4; i++)
        for (let j = z - 4; j <= z + 4; j++) {
          const key = i + ',' + j;
          if (!tiles.has(key)) tiles.set(key, { ...tile(i, j), x: i, z: j });
          tiles.get(key).group.position.set((i - x) * size, 0, (j - z) * size);
        }
    },
    dispose() {
      root.removeFromParent();
      tiles.forEach(drop);
      mat.dispose();
      Object.values(geo).forEach((g) => g.dispose());
    },
  };
}
