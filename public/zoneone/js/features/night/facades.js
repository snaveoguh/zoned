import * as T from 'three';
import { pasteups } from './pasteups.js';

// Salt-stained concrete podiums, cantilevered glass bays and service bridges.
// Draw the whole street in two instanced batches. Coordinates are local metres.
export function facades(ctx, root, surfaces = []) {
  const clock = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock,
      printMap: { value: null },
      paint: { value: ctx.mats.wallPaint.map },
      oxide: { value: ctx.mats.rust.map },
    },
    vertexShader: `
      attribute float finish;
      varying vec3 p,n,eye,tint,spill;
      varying vec2 st;
      flat varying float kind;
      vec3 light(vec3 pos,vec3 source,vec3 color){
        vec3 d=(pos-source)*vec3(.68,.66,1.);
        return color/(1.+dot(d,d));
      }
      void main(){
        vec4 a=instanceMatrix*vec4(position,1.);
        p=a.xyz;
        n=normalize(mat3(instanceMatrix)*normal);
        kind=finish; tint=instanceColor; st=uv;
        vec4 b=modelMatrix*a;
        eye=(cameraPosition-b.xyz)*mat3(modelMatrix);
        vec3 cyan=vec3(.08,1.8,3.2),pink=vec3(3.8,.022,.62);
        spill=light(p,vec3(9.,6.,-4.8),cyan)
          +light(p,vec3(18.,9.,-4.6),cyan)
          +light(p,vec3(27.,7.,-4.8),cyan)
          +light(p,vec3(48.,7.,-4.8),cyan)
          +light(p,vec3(11.,8.,4.8),pink)
          +light(p,vec3(22.,7.,4.6),pink)
          +light(p,vec3(29.,8.,4.8),pink)
          +light(p,vec3(39.,6.,4.8),pink)
          +light(p,vec3(33.,10.,0.),pink*2.)
          +light(p,vec3(72.,11.,0.),cyan*2.);
        gl_Position=projectionMatrix*viewMatrix*b;
      }`,
    fragmentShader: `
      varying vec3 p,n,eye,tint,spill;
      varying vec2 st;
      flat varying float kind;
      uniform float clock;
      uniform sampler2D paint,oxide,printMap;
      float hash(vec2 seed){vec3 q=fract(vec3(seed.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){
        vec3 N=normalize(n), V=normalize(eye);
        vec2 uv=abs(N.y)>.7?p.xz:vec2(abs(N.x)>.72?p.z:p.x,p.y);
        float dist=length(eye);
        float dirt=texture2D(oxide,uv*vec2(.56,.14)).r;
        float flake=texture2D(paint,uv*.35).r;
        float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float key=.5+.5*dot(N,vec3(.42,.73,-.53));
        vec3 ambient=vec3(.074,.087,.14)*(.38+key*1.67+smoothstep(12.,45.,p.y));
        vec3 c=tint*(ambient+spill)*(.26+1.4*flake+.85*dirt);
        if(kind==0.){
          vec2 seam=abs(fract(uv/vec2(2.65,1.46))-.5);
          c*=1.-.62*smoothstep(.487,.496,max(seam.x,seam.y));
          c*=.8+.34*hash(floor(uv/vec2(2.65,1.46)));
        }else if(kind==1.){
          c+=edge*(spill+ambient)*(.16+.53*flake);
          c+=vec3(.12,.04,.012)*smoothstep(.4,.85,dirt);
        }else if(kind==2.){
          // Recessed rooms. Offset blinds and partitions by the viewing angle.
          vec2 g=uv/vec2(1.47,3.18);
          vec2 id=floor(g);vec2 pane=fract(g);
          float seed=hash(id+floor(p.z)*13.);
          vec2 r=pane+vec2(abs(N.x)>.72?V.z:V.x,V.y)*(.13+.14*seed)/(.4+abs(dot(V,N)));
          float lit=step(.64,seed);
          float strip=step(.83,r.y)*step(r.y,.868);
          float blinds=step(.68,hash(id+3.7))*step(.4,r.y)*step(.6,fract(r.y*19.));
          float column=step(.93,fract(r.x*1.4+seed));
          vec3 bulb=mix(tint,vec3(.95,.37,.13),step(.63,hash(id+1.7)));
          c=bulb*(.032+lit*(.08+.42*clamp(r.y,0.,1.)+strip*2.))*(1.-.78*blinds)*(1.-.88*column);
          float floorLine=step(.22,pane.y)*step(pane.y,.96);
          c*=.18+.82*floorLine;
          c+=edge*vec3(.026,.051,.077)+spill*(.08+.26*edge)*(.72+.4*flake);
          vec2 frame=min(1.-pane,pane);
          c*=.16+.84*smoothstep(.006,.018,min(frame.x,frame.y*2.));
        }else if(kind==3.) c=tint;
        else if(kind==4.){
          // Condenser grilles and recessed fan behind the bars.
          vec2 q=st-.5;
          float a=atan(q.y,q.x)+clock*2.;
          c*=.24+.45*step(.25,sin(8.*a+length(q)*5.))*step(length(q),.43);
          c+=(spill+ambient)*.4*step(.74,fract(st.y*21.));
        }
        if(kind>=5. && abs(N.z)>.9){
          float id=kind-5.;
          vec2 tile=vec2(mod(id,4.),1.-floor(id*.25));
          vec2 t=(tile+.015+.97*st)/vec2(4.,2.);
          vec3 paper=texture2D(printMap,t).rgb;
          float wear=smoothstep(.22,.73,dirt+flake*.25);
          vec3 lamp=vec3(.37,.46,.39)+.52*spill;
          c=mix(paper,vec3(.08,.06,.043),wear*.73)*lamp;
          c*=.64+.54*flake+.24*dirt;
          c+=edge*.047*lamp;
        }
        float haze=1.-exp(-dist*.0065);
        c=mix(c,vec3(.057,.073,.105)+.042*spill,haze);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const parts = [[], []],
    stamp = new T.Object3D();
  let seed = 891;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const iron = 0x424455,
    dark = 0x1d202e,
    brass = 0xa26446;
  const ice = new T.Color(0.18, 1.45, 2.5),
    rose = new T.Color(3.2, 0.036, 0.42),
    fire = new T.Color(3.8, 1.32, 0.32);
  function add(
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    kind = 1,
    rz = 0,
    rx = 0,
    ry = 0,
    shape = 0,
  ) {
    stamp.position.set(x, y, z);
    stamp.rotation.set(rx, ry, rz);
    stamp.scale.set(w, h, d);
    stamp.updateMatrix();
    parts[shape].push([stamp.matrix.clone(), new T.Color(color), kind]);
  }
  function pipe(x, y, z, d, h, c, angle = 0) {
    add(x, y, z, d, h, d, c, 1, angle, 0, 0, 1);
  }
  for (const s of [-1, 1]) {
    let left = 0;
    const widths =
      s < 0
        ? [9, 16, 12, 10, 19, 12, 17, 13]
        : [15, 10, 11, 17, 14, 12, 16, 13];
    for (const [index, w] of widths.entries()) {
      const x = left + w / 2;
      const color = s > 0 ? rose : ice;
      const glass = [0x619abb, 0xb5dbd8, 0x697dca, 0xd78770][
        Math.floor(4 * random())
      ];
      const stone = [0x847777, 0x4e5467, 0xab7561, 0x455661][
        Math.floor(4 * random())
      ];
      const top = 4.5 + (3 + Math.floor(random() * 5)) * 3.18;
      const height = 17 + random() * 55;
      const bay = 6.06 + random() * 0.57;
      const type = (index + (s > 0 ? 1 : 0)) % 4;
      // Keep contact and rendering on the same seeded dimensions.
      surfaces.push(
        [x, s * (bay + 5), w - 0.15, 10, 4.5, top],
        [x, s * (bay + 7.5), w - 1, 12, top, top + height],
        [x, s * 11, w * 0.4, 6, top + height, top + height + 1.75],
      );
      // Podium with a projecting cornice, glass skin and layered parapets.
      add(x, (top + 4.5) / 2, s * (bay + 5), w - 0.15, top - 4.5, 10, stone, 0);
      add(x, 4.72, s * (bay + 0.46), w - 0.04, 0.44, 2.24, iron);
      add(
        x,
        4.6,
        s * (bay - 0.7),
        w - 0.5,
        0.043,
        0.07,
        index % 3 ? color : fire,
        3,
      );
      add(x, top + height / 2, s * (bay + 7.5), w - 1, height, 12, glass, 2);
      add(x, top + height * 0.88, s * (bay + 7.5), w - 0.72, 0.24, 12.4, iron);
      add(x, top + height + 0.7, s * 11, w * 0.4, 2.1, 6, dark);
      add(x, top + height + 3, s * 10, 0.1, 6, 0.1, brass);
      add(x, top + height + 6, s * 10, 0.19, 0.19, 0.19, rose, 3);
      for (let k = 0; k < w - 1; k += type === 1 ? 1.5 : 3.1) {
        add(
          left + 0.55 + k,
          top + height / 2,
          s * (bay + 1.39),
          0.19,
          height,
          0.38,
          iron,
        );
      }
      for (let y = 5; y < top - 2; y += 3.18) {
        const depth = type === 0 ? 0.8 : type === 2 ? 0.45 : 0.24;
        const centre = x + (type === 2 ? -0.49 : 0.25);
        const width = w - (type === 3 ? 4 : 2.2);
        add(
          centre,
          y + 1.36,
          s * (bay - depth / 2),
          width,
          2.74,
          depth + 0.08,
          glass,
          2,
        );
        add(
          centre,
          y + 0.12,
          s * (bay - depth),
          width + 0.27,
          0.22,
          0.47,
          iron,
        );
        add(
          centre,
          y + 2.78,
          s * (bay - depth),
          width + 0.25,
          0.15,
          0.36,
          stone,
          0,
        );
        if (type === 0 || random() < 0.26) {
          add(
            centre,
            y + 0.93,
            s * (bay - depth - 0.28),
            width,
            0.057,
            0.062,
            brass,
          );
          add(
            centre,
            y + 0.62,
            s * (bay - depth - 0.28),
            width,
            0.029,
            0.036,
            dark,
          );
          for (let k = 0.1; k < width; k += 1.16)
            add(
              centre - width / 2 + k,
              y + 0.48,
              s * (bay - depth - 0.28),
              0.055,
              0.94,
              0.048,
              iron,
            );
        }
        if (type === 3 || random() < 0.28) {
          const u = left + 1.32;
          add(u, y + 0.94, s * (bay - 0.48), 1.33, 0.97, 0.76, stone);
          add(u - 0.16, y + 0.94, s * (bay - 0.89), 0.87, 0.83, 0.07, iron, 4);
          add(u + 0.48, y + 0.95, s * (bay - 0.89), 0.048, 0.58, 0.1, dark);
          add(
            u + 0.47,
            y + 1.32,
            s * (bay - 0.89),
            0.066,
            0.038,
            0.1,
            color,
            3,
          );
        }
        if (type === 1 && random() < 0.55)
          add(
            centre,
            y + 2.65,
            s * (bay - depth - 0.06),
            width * 0.66,
            0.052,
            0.14,
            fire,
            3,
          );
      }
      for (let k = 0; k < 3; k++) {
        const u = left + w - 0.22 - 0.29 * k,
          z = s * (bay - 0.42);
        const d = k === 0 ? 0.32 : 0.19;
        pipe(u, (top + 4.6) / 2, z, d, top - 4.6, k === 1 ? brass : iron);
        for (let y = 5.2; y < top; y += 3.18)
          pipe(u, y, z, d + 0.073, 0.12, dark);
      }
      add(x, top, s * bay, w, 0.45, 1.48, iron);
      if (type === 1 || type === 2) {
        add(
          left + 0.55,
          top + height * 0.32,
          s * (bay + 1.12),
          0.12,
          height * 0.64,
          0.12,
          color,
          3,
        );
        for (let k = 0; k < 6; k++)
          add(
            x,
            top + 2 + k * 0.32,
            s * (bay + 0.52),
            w - 1.33,
            0.13,
            1.74,
            iron,
          );
      }
      left += w;
    }
  }
  // Open truss gangway above a pair of insulated steam mains.
  for (const [x, y] of [
    [34, 12],
    [76, 20],
  ]) {
    surfaces.push([x, 0, 2.45, 16, y - 0.205, y + 0.205]);
    add(x, y, 0, 2.45, 0.41, 16, iron);
    for (const side of [-1, 1]) {
      const u = x + side * 1.17;
      add(u, y + 2.48, 0, 0.22, 0.26, 16, iron);
      add(u, y - 0.18, 0, 0.08, 0.05, 12, side < 0 ? ice : fire, 3);
      for (let k = -3; k <= 3; k++) {
        add(u, y + 1.31, k * 2, 0.115, 2.33, 0.11, iron);
        add(
          u,
          y + 1.31,
          k * 2 + 1,
          0.13,
          3,
          0.13,
          brass,
          1,
          0,
          k % 2 ? 0.735 : -0.735,
        );
      }
      add(
        x + side * 0.58,
        y - 0.47,
        0,
        0.34,
        16,
        0.34,
        iron,
        1,
        0,
        Math.PI / 2,
        0,
        1,
      );
      for (let k = -6; k < 7; k += 2)
        add(
          x + side * 0.58,
          y - 0.47,
          k,
          0.415,
          0.13,
          0.415,
          brass,
          1,
          0,
          Math.PI / 2,
          0,
          1,
        );
    }
  }
  mat.uniforms.printMap.value = pasteups(add, pipe);
  const meshes = parts.map((list, i) => {
    const g = i ? new T.CylinderGeometry(0.5, 0.5, 1, 10) : new T.BoxGeometry();
    g.setAttribute(
      'finish',
      new T.InstancedBufferAttribute(
        Float32Array.from(list, (r) => r[2]),
        1,
      ),
    );
    const mesh = new T.InstancedMesh(g, mat, list.length);
    list.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.layers.set(ctx.layers.EXTERIOR);
    mesh.name = 'Salt Quay · upper habs';
    root.add(mesh);
    return mesh;
  });
  return {
    update(time) {
      clock.value = time;
    },
    dispose() {
      for (const m of meshes) {
        m.removeFromParent();
        m.dispose();
        m.geometry.dispose();
      }
      mat.uniforms.printMap.value.dispose();
      mat.dispose();
    },
  };
}
