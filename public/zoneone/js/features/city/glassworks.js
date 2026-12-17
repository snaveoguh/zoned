import * as T from 'three';
import { endlessFrame as frame, lap, seed as dice } from '../driving/orbit.js';

// A double skin with an opaque recessed services core and a glazed perimeter.
// Both follow the same tapered profile. Offset fins trace the twist of the glass.
export function glassworks(parent, estate = false) {
  const root = new T.Group();
  root.name = 'Vesper · winter gardens';
  parent.add(root);
  const shaft = new T.CylinderGeometry(1, 1, 1, 40, 34, true);
  const box = new T.BoxGeometry();
  const material = (outer) =>
    new T.ShaderMaterial({
      transparent: outer,
      depthWrite: !outer,
      side: outer ? T.FrontSide : T.DoubleSide,
      defines: { GLAZE: outer ? 1 : 0 },
      vertexShader: `
      varying vec3 w,N,params;
      varying vec2 st;
      void main(){
        params=instanceColor;
        float f=position.y+.5;
        float h=length(instanceMatrix[1].xyz);
        float t=f*params.z+params.x*4.;
        float radius=.91+.09*cos(t*3.)-.16*smoothstep(.74,1.,f);
        vec3 q=position;
        float family=mod(floor(params.x/.127+.5),4.);
        if(family<.5){
          // A rectilinear rounded lantern with tapering shoulders.
          vec2 u=abs(q.xz);
          float squircle=pow(pow(u.x,6.)+pow(u.y,6.),-1./6.);
          q.xz*=squircle*vec2(.82,1.);
          radius=1.-.24*smoothstep(.51,.95,f);
        }else if(family<1.5){
          radius=.91-.12*smoothstep(.59,.63,f)-.18*smoothstep(.83,.86,f);
          q.x*=.74;
        }else if(family<2.5){
          radius=.89+.13*cos(6.283*f*2.);
          q.z*=.79;
        }
        q.xz*=radius;
        q.x+=.28*sin(t);
        q.z+=.18*cos(2.*t);
        vec4 wp=instanceMatrix*vec4(q,1.);
        w=wp.xyz; N=normalize(mat3(instanceMatrix)*normal);
        st=vec2(uv.x,f*h);
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
      fragmentShader: `
      varying vec3 w,N,params;
      varying vec2 st;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005838))));}
      void main(){
        float floorNo=st.y/4.05;
        float id=params.x;
        vec2 panel=vec2(st.x*64.,floorNo);
        float rand=hash(floor(panel)+id);
        float a=fract(panel.y);
        float mull=abs(fract(panel.x)-.5);
        float atrium=step(7.,mod(floorNo,13.));
        float strip=step(.948,a);
        vec3 accent=mix(vec3(.042,1.29,2.12),vec3(2.5,.45,.09),params.y);
        vec3 col;float opacity=1.;
        #if GLAZE
          float family=mod(floor(id/.127+.5),4.);
          vec3 v=normalize(cameraPosition-w);
          vec3 n=normalize(N+vec3(.013*(rand-.5),.014*sin(floorNo),0.));
          vec3 r=reflect(-v,n);
          float fr=pow(1.-max(dot(n,v),0.),3.);
          float bearing=atan(r.x,r.z);
          float block=floor(bearing*15.);
          float line=hash(vec2(block,id))*.7-.21;
          vec3 sky=mix(vec3(.38,.55,.69),vec3(.035,.12,.23),smoothstep(.03,.89,r.y));
          vec3 reflected=mix(vec3(.021,.066,.092),sky,smoothstep(line,line+.027,r.y));
          reflected+=accent*.36*step(.89,hash(floor(vec2(bearing*92.,r.y*54.))))*step(r.y,line);
          col=reflected*(.45+.42*fr+.18*rand);
          col*=mix(vec3(.44,.81,1.),vec3(.94,.76,.52),params.y);
          if(family<.5)col*=.62;
          opacity=clamp(.73+.25*fr-.46*atrium+.081*rand,.22,.98);
          float rib=abs(fract(st.x*(family<1.5?12.:6.)+floorNo*(family<1.5?0.:.012*params.z))-.5);
          float band=mod(floorNo,13.);
          if(mull>.472 || a<.055){col=vec3(.042,.072,.086);opacity=.91;}
          if(rib<.043||band<.36){col=vec3(.29,.36,.39)*(.51+.49*abs(N.x));opacity=1.;}
          if(rib<.012||band<.102){col=accent*(.46+.21*atrium);opacity=1.;}
        #else
          float lit=step(.72,hash(floor(panel*vec2(.36,1.))+id));
          vec3 lamp=mix(vec3(.24,.69,.95),vec3(1.47,.62,.21),step(.55,rand));
          col=vec3(.024,.055,.073)+lamp*lit*(.24+.74*strip)*(.55+.45*rand);
          if(a<.13||mull>.44)col*=.21;
          if(atrium>.5)col=mix(col*.32,accent*.52,strip);
        #endif
        gl_FragColor=vec4(col,opacity);
      }`,
    });
  const core = material(false),
    windowMat = material(true),
    trim = new T.MeshBasicMaterial();
  const sets = new Map();
  const pose = new T.Object3D();
  const put = (list, f, y, w, h, d, yaw, tint) => {
    pose.position.set(f.x, y, f.z);
    pose.scale.set(w, h, d);
    pose.rotation.set(0, yaw, 0);
    pose.updateMatrix();
    list.push([pose.matrix.clone(), new T.Color(...tint)]);
  };
  function populate(sector) {
    const group = new T.Group(),
      outer = [],
      inside = [],
      links = [];
    function tower(pos, r, h, id) {
      const marks = [id * 0.127, (id % 5) * 0.22, 1.55 + (id % 5) * 0.58];
      put(outer, pos, h * 0.5, r, h, r, 0, marks);
      put(inside, pos, h * 0.5, r * 0.68, h, r * 0.68, 0, marks);
      for (let i = 0; i < 3; i++) {
        const k = i - 1;
        put(
          links,
          { x: pos.x + k * r * 0.17, z: pos.z },
          h - 1,
          r * 0.12,
          9 + ((id + i) % 4) * 6,
          r * 0.13,
          0,
          [0.16, 0.23, 0.29],
        );
      }
    }
    if (estate) {
      [
        [-139, 138, 18, 179],
        [-202, -39, 24, 218],
        [-288, 33, 17, 307],
        [-365, 222, 29, 224],
        [-560, 83, 31, 334],
      ].forEach(([x, z, r, h], i) => tower({ x, z }, r, h, i));
    } else {
      for (let j = 0; j < 7; j++) {
        const id = sector * 7 + j,
          s = ((id + 0.38 + 0.24 * dice(id)) * lap) / 168;
        const f = frame(s);
        for (const side of [-1, 1]) {
          const seed = Math.floor(4096 * dice(id * 2 + (side === 1 ? 1 : 0)));
          if (id % 3 !== 0 && seed % 7 === 4) continue;
          const x = side * (58 + ((seed * 37) % 34));
          tower(
            frame(s, x),
            18 + ((seed * 13) % 16),
            198 + ((seed * 67) % 239),
            seed,
          );
        }
        if (dice(id + 451) > 0.7 && (j < 1 || j > 4)) {
          const h = f.y + 24 + (id % 7) * 3;
          for (const [dy, w, d, c] of [
            [0, 6, 9, [0.026, 0.089, 0.137]],
            [-3.1, 0.25, 10, [0.14, 1.1, 1.88]],
            [3.14, 0.36, 10, [0.29, 0.39, 0.41]],
          ])
            put(links, f, h + dy, 146, w, d, f.yaw, c);
          for (let k = -18; k <= 18; k++) {
            const b = frame(s, k * 3.5);
            put(links, b, h, 0.22, 6.3, 9.36, f.yaw, [0.45, 0.59, 0.62]);
            if ((k + id) % 3)
              put(
                links,
                b,
                h + 1.84,
                2.91,
                0.53,
                9.1,
                f.yaw,
                [1.6, 0.84, 0.31],
              );
          }
        }
      }
    }
    for (const [list, g, m] of [
      [inside, shaft, core],
      [outer, shaft, windowMat],
      [links, box, trim],
    ]) {
      const mesh = new T.InstancedMesh(g, m, list.length);
      list.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint);
      });
      group.add(mesh);
    }
    root.add(group);
    sets.set(sector, group);
  }
  if (estate) populate(0);
  return {
    update(s) {
      if (estate) return;
      const current = Math.floor((s * 24) / lap);
      for (const [j, g] of sets) {
        if (j >= current - 2 && j <= current + 2) continue;
        g.removeFromParent();
        for (const mesh of g.children) mesh.dispose();
        sets.delete(j);
      }
      for (let j = current - 2; j <= current + 2; j++)
        if (!sets.has(j)) {
          populate(j);
          sets.get(j).traverse((o) => (o.layers.mask = root.layers.mask));
        }
    },
    dispose() {
      root.removeFromParent();
      root.traverse((m) => {
        if (m.isInstancedMesh) m.dispose();
      });
      for (const obj of [shaft, box, core, windowMat, trim]) obj.dispose();
    },
  };
}
