import * as T from 'three';

// Beyond the salt ridge, the city is a single batch of cut towers. Work in
// projected bearings from the market so the road and eclipse have clear sky.
export function horizon(ctx, root) {
  let seed = 42341;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const dummy = new T.Object3D(),
    rows = [];
  function block(x, y, z, w, h, d, kind, tone) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    rows.push([dummy.matrix.clone(), new T.Color(kind, tone, rnd())]);
  }
  for (let row = 0; row < 3; row++) {
    const distance = [610, 915, 1390][row];
    for (let i = 0; i < 33 + row * 10; i++) {
      const bearing = ((i + rnd() * 0.77) / (33 + row * 10)) * 2.74 - 1.37;
      if (Math.abs(bearing) < 0.095 || (bearing > 0.155 && bearing < 0.518))
        continue;
      const depth = distance * (0.94 + 0.12 * rnd());
      const x = 5 + bearing * depth,
        z = -15 - depth;
      const envelope =
        0.18 +
        0.24 * Math.exp(-((bearing + 0.36) ** 2) * 16) +
        0.23 * Math.exp(-((bearing - 0.78) ** 2) * 22);
      const h = depth * envelope * (0.54 + 0.52 * rnd()) + row * 12;
      const w = depth * (0.018 + rnd() * 0.029),
        d = w * (0.54 + rnd() * 0.48);
      const tone = rnd();
      block(x, h * 0.5, z, w, h, d, 0, tone);
      const side = rnd() < 0.5 ? 1 : -1;
      const wing = h * (0.49 + 0.47 * rnd());
      block(
        x + side * w * 0.47,
        wing * 0.5,
        z - 0.16 * d,
        0.45 * w,
        wing,
        0.95 * d,
        0,
        tone,
      );
      block(x, h - w * 0.033, z, w * 1.07, w * 0.075, d * 1.04, 1, tone);
      if (rnd() > 0.26)
        block(
          x - w * 0.11,
          h + w * 0.09,
          z,
          0.58 * w,
          0.19 * w,
          0.74 * d,
          1,
          tone,
        );
      if (rnd() > 0.42) {
        const mast = w * (0.26 + 0.73 * rnd());
        block(
          x - w * 0.19,
          h + mast * 0.5,
          z,
          0.034 * w,
          mast,
          0.05 * w,
          1,
          tone,
        );
        block(
          x - w * 0.19,
          h + mast,
          z,
          0.077 * w,
          0.077 * w,
          0.077 * w,
          2,
          tone,
        );
      }
      if (row < 2 && h / depth > 0.205 && i % 3 === 1) {
        const panelZ = z + d * 0.5 + 1;
        block(x, h * 0.765, panelZ, 0.75 * w, 0.376 * h, 1, 3, tone);
        block(
          x + 0.439 * w,
          h * 0.722,
          panelZ,
          0.035 * w,
          0.464 * h,
          0.66,
          4,
          tone,
        );
      }
    }
  }
  const geo = new T.BoxGeometry();
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
    varying vec2 st;
    varying vec3 data,p,n;
    void main(){
      st=uv;data=instanceColor;n=normal;
      vec4 local=instanceMatrix*vec4(position,1.);
      p=local.xyz;
      gl_Position=projectionMatrix*modelViewMatrix*local;
    }`,
    fragmentShader: `
   varying vec2 st;
   varying vec3 data,p,n;
   uniform float clock;
   float hash(vec2 q){
     vec3 a=fract(q.xyx*vec3(.1231,.1041,.1411));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   void main(){
     float depth=-p.z;
     float distanceFade=smoothstep(500.,1500.,depth);
     float heightFade=1.-smoothstep(.095,.35,p.y/depth);
     float id=data.z*73.;
     vec3 base=mix(vec3(.032,.041,.087),vec3(.134,.136,.231),data.y);
     base*=.78-.36*n.x+.2*n.y;
     vec3 neon=mix(vec3(.02,1.9,2.65),vec3(3.9,.35,.14),step(.52,data.y));
     if(data.x<.5){
       vec2 grid=vec2((p.x+p.z)*.394,p.y*.276)+id;
       vec2 cell=floor(grid);
       float occupancy=hash(cell+id);
       float strip=hash(floor(cell/vec2(4.,2.)));
       vec2 a=abs(fract(grid)-.5);
       vec2 softness=clamp(fwidth(grid)*.48,.02,.44);
       vec2 pane=1.-smoothstep(vec2(.3,.186)-softness,vec2(.3,.186)+softness,a);
       base+=.028*strip;
       base+=pane.x*pane.y*step(.93,occupancy+.18*strip)*mix(vec3(.34,.71,1.05),vec3(2.9,1.3,.47),step(.3,strip));
       base+=step(.965,fract(grid.y/12.))*vec3(.11,.078,.044);
       base*=.56+.44*smoothstep(.013,.04,min(st.x,1.-st.x));
     }else if(data.x>3.5)base=neon;
     else if(data.x>2.5){
       // A broken sun crest above a stack of shifting signal glyphs.
       vec2 uv=st;
       vec2 a=(uv-vec2(.5,.78))*vec2(1.,2.9);
       float crest=1.-smoothstep(.023,.067,abs(length(a)-.342));
       float bar=step(abs(a.x),.22)*step(abs(a.y),.047);
       vec2 q=vec2(uv.x-.5,fract(uv.y*6.+clock*.033)-.5);
       float diamond=abs(abs(q.x)+abs(q.y)-.285);
       float mark=(1.-smoothstep(.035,.087,diamond))*step(uv.y,.594);
       base=neon*(.123+crest+bar+.64*mark+.54*step(.458,abs(uv.x-.5)));
     }else if(data.x>1.5)base=vec3(7.,.45,.1)*(.15+.85*smoothstep(.56,.88,sin(clock*2.8+id)));
     vec3 air=mix(vec3(.32,.30,.48),vec3(1.54,.76,.46),heightFade);
     float haze=.08+.59*distanceFade+.31*heightFade;
     gl_FragColor=vec4(mix(base,air,haze),1.);
   }`,
  });
  const city = new T.InstancedMesh(geo, material, rows.length);
  city.name = 'The north skyline';
  city.layers.set(ctx.layers.DYNAMIC);
  rows.forEach(([matrix, color], i) => {
    city.setMatrixAt(i, matrix);
    city.setColorAt(i, color);
  });
  root.add(city);
  return {
    update(dt, time) {
      material.uniforms.clock.value = time;
    },
    dispose() {
      city.removeFromParent();
      city.dispose();
      geo.dispose();
      material.dispose();
    },
  };
}
