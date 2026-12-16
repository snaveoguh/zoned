import * as T from 'three';
import { coupe } from '../motors/coupe.js';

// The delivery chassis with track width flares, smoked glass and pixel lamps.
// +Z points along the bonnet. Coordinates below are in the street's own frame.
const bays = [
  [10, 2.25, -1, 0x314353],
  [23, -2.48, 1, 0xbc2f25],
  [48, 2.4, 1, 0xd2a74b],
  [85, -2.4, -1, 0x1d6066],
];

function lacquer() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      attribute vec3 tone;
      attribute float finish;
      varying vec3 L,P,N,base,dye,eye;
      varying float f;
      void main(){
        L=position;
        mat3 m=mat3(instanceMatrix);
        vec3 denom=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        N=m*(normal/denom);
        f=finish; base=tone; dye=instanceColor;
        P=(instanceMatrix*vec4(position,1.)).xyz;
        vec4 w=modelMatrix*vec4(P,1.);
        eye=cameraPosition-w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 L,P,N,base,dye,eye;
      varying float f;
      uniform float clock;
      const vec3 pink=vec3(1.,.032,.23), cyan=vec3(.032,.69,1.);
      float bar(float d,float halfWidth){
        float w=max(.003,fwidth(d)*.6);
        return 1.-smoothstep(halfWidth-w,halfWidth+w,abs(d));
      }
      // Ray-project a pair of virtual sign walls at the shop line. Their
      // parallax keeps the coloured streaks anchored as you walk past.
      vec3 radiance(vec3 r){
        float side=sign(r.z);
        vec3 paint=mix(cyan,pink,step(0.,side));
        float t=(6.-P.z*side)/max(.08,abs(r.z));
        vec2 uv=P.xy+r.xy*t;
        vec2 st=vec2(mod(uv.x+side*3.,12.)-6.,uv.y);
        float panel=bar(st.x,3.9)*bar(st.y-3.4,.32);
        float tube=bar(st.y-4.08,.037)+bar(st.y-2.99,.043);
        float light=bar(st.x-1.2,.61)*bar(st.y-8.,3.8);
        float glow=1./(1.+.7*abs(st.y-4.));
        float tower=bar(st.y-12.,6.)*bar(mod(st.y,2.6)-1.,.14)*bar(mod(st.x,2.)-1.,.8);
        vec3 street=paint*(.19*glow+.95*panel+1.3*tube+1.45*light)
          +vec3(.98,.79,.62)*(.55*tower+bar(st.x+3.,.17)*bar(st.y-2.,1.6));
        vec3 sky=vec3(.054,.092,.14)+vec3(.19,.22,.3)*max(0.,r.y);
        sky+=vec3(.96,.62,.33)*bar(r.x+.42,.06)*smoothstep(.54,.92,r.y);
        vec3 col=mix(sky,street,smoothstep(.06,.36,abs(r.z))*(1.-smoothstep(17.,32.,uv.y)));
        float band=bar(r.x-.87,.023)*bar(r.y-.23,.12);
        col+=vec3(1.6,.71,.42)*band;
        return mix(paint*.017,col,smoothstep(-.38,.06,r.y));
      }
      void main(){
        vec3 v=normalize(eye), n=normalize(N);
        // Keep a soft crown in the glass and bonnet reflections.
        n=normalize(n+vec3(-L.z*.049,0.,L.x*.09)*max(0.,n.y));
        vec3 refl=radiance(reflect(-v,n));
        float rim=pow(clamp(1.-abs(dot(v,n)),0.,1.),3.);
        float ambient=.13+.43*max(n.y,0.)+.2*abs(n.z);
        vec3 rgb=base*ambient;
        float spec=.025;
        if(f>.5&&f<1.5){
          rgb=dye*ambient;
          spec=.39;
          if(abs(L.x)>.68&&L.y<.72){
            float belt=L.y-L.z*.05;
            rgb*=mix(.25,1.,smoothstep(.39,.54,belt));
            float line=bar(belt-.33,.006)+bar(belt-.356,.003);
            rgb+=vec3(.75,.43,.19)*line;
            float louvre=L.z-.35*L.y;
            float grille=bar(louvre+.61,.147)*bar(L.y-.49,.097)*bar(fract(louvre*14.)-.5,.28);
            rgb*=1.-.89*grille;
            spec*=1.-.84*grille;
          }
          if(L.z>.8 && L.y>.57)
            rgb+=vec3(.31,.15,.07)*bar(abs(L.x)-.34,.007);
        } else if(f>1.5&&f<2.5){
          rgb*=.32;spec=.74;
          rgb+=vec3(.004,.009,.014)*step(.5,fract(L.y*73.));
        }else if(f>2.5)spec=.18;
        rgb+=refl*(spec+rim*(.72-spec)*.84);
        rgb*=smoothstep(-.07,.24,P.y);
        if(f>3.5){
          rgb=base*1.25;
          if(L.z<0. && L.y>.6)
            rgb*=.64+.36*cos(L.x*6.-clock*1.6);
        }
        gl_FragColor=vec4(mix(rgb,vec3(.079,.10,.14),smoothstep(21.,118.,length(eye))),1.);
      }`,
  });
}

function lightPool() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 q;
      void main(){
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x,.005,position.y,1.);
      }`,
    fragmentShader: `
      varying vec2 q;
      void main(){
        vec2 d=abs(q);
        float shadow=(1.-smoothstep(.71,1.25,d.x))*(1.-smoothstep(1.52,2.36,d.y));
        float side=1.-smoothstep(.1,.68,abs(d.x-.83));
        float beam=abs(d.x-.54-.065*d.y);
        float front=smoothstep(1.55,2.1,q.y)*(1.-smoothstep(2.,6.,q.y));
        float back=smoothstep(1.8,2.18,-q.y)*(1.-smoothstep(2.,3.4,-q.y));
        float halo=exp(-beam*beam*5.);
        vec3 light=vec3(.22,.54,.79)*front*halo+vec3(.96,.017,.022)*back*halo;
        light+=vec3(.22,.021,.007)*side*shadow;
        float opacity=.93*shadow+.6*halo*(front+back);
        gl_FragColor=vec4(light,clamp(opacity,0.,1.));
      }`,
    side: T.DoubleSide,
  });
}

function glare() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 q;
      varying vec3 hue;
      void main(){
        q=uv-.5;hue=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 q;
      varying vec3 hue;
      void main(){
        float r=length(q*vec2(1.7,1.));
        float fog=exp(-r*12.)*(1.-smoothstep(.25,.48,r));
        float streak=exp(-abs(q.y)*133.)*(1.-smoothstep(.0,.5,abs(q.x)));
        gl_FragColor=vec4(hue*(.48*fog+.32*streak+1.8*exp(-r*43.)),1.);
      }`,
  });
}

export function cars(ctx, root) {
  const body = new T.InstancedMesh(coupe(), lacquer(), bays.length);
  const lamps = new T.InstancedMesh(
    new T.PlaneGeometry(2.36, 1.43),
    glare(),
    bays.length * 4,
  );
  const asphalt = new T.InstancedMesh(
    new T.PlaneGeometry(3, 12),
    lightPool(),
    bays.length,
  );
  const pose = new T.Object3D();
  bays.forEach(([x, z, dir, paint], i) => {
    pose.position.set(x, 0.037, z);
    pose.rotation.y = (dir * Math.PI) / 2;
    pose.scale.set(1.18, 1.08, 1.14);
    pose.updateMatrix();
    body.setMatrixAt(i, pose.matrix);
    body.setColorAt(i, new T.Color(paint));
    asphalt.setMatrixAt(i, pose.matrix);
    let j = i * 4;
    for (const front of [true, false])
      for (const side of [-1, 1]) {
        const local = new T.Matrix4().makeTranslation(
          side * 0.52,
          front ? 0.49 : 0.56,
          front ? 1.94 : -1.94,
        );
        lamps.setMatrixAt(j, local.premultiply(pose.matrix));
        lamps.setColorAt(
          j++,
          front
            ? new T.Color(1.11, 1.46, 1.8)
            : new T.Color(1.35, 0.027, 0.009),
        );
      }
  });
  const meshes = [body, lamps, asphalt];
  for (const m of meshes) {
    m.layers.set(ctx.layers.EXTERIOR);
    root.add(m);
  }
  return {
    bounds: bays.map(([x, z]) => ({ x, z, w: 4.56, d: 2.08, h: 1.32 })),
    update(time) {
      body.material.uniforms.clock.value = time;
    },
    dispose() {
      for (const m of meshes) {
        m.removeFromParent();
        m.dispose();
        m.material.dispose();
        m.geometry.dispose();
      }
    },
  };
}
