import * as T from 'three';

// The two edges of the market catch different tubes. Let the gaps between
// the plumes stay clear, even when looking back toward the flat.
export function steam(ctx, root) {
  const clock = { value: 0 };
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { clock, cloud: { value: ctx.mats.wallPlaster.map } },
      vertexShader: `
    uniform float clock; varying vec3 tint; varying vec2 st; varying float seed;
    void main(){
      float a=float(gl_InstanceID);
      seed=a*.731;
      float t=fract(clock*.19+seed);
      vec3 p=instanceMatrix[3].xyz;
      p.y+=t*2.9;
      p.x+=t*(.58+.38*sin(seed*35.+clock*1.2));
      vec4 q=modelViewMatrix*vec4(p,1.);
      tint=instanceColor*(1.-smoothstep(.05,.98,t))*smoothstep(.0,.13,t)*smoothstep(.5,2.,-q.z);
      q.xy+=position.xy*vec2(1.1+2.6*t,1.8+2.*t);
      gl_Position=projectionMatrix*q;st=uv;
    }`,
      fragmentShader: `
    uniform sampler2D cloud; uniform float clock;
    varying vec3 tint; varying vec2 st; varying float seed;
    void main(){
      vec2 p=st-.5;
      float edge=1.-smoothstep(.05,.49,length(p));
      float v=texture2D(cloud,p*.47+vec2(seed,-clock*.041)).g;
      float u=texture2D(cloud,p*.89+vec2(-clock*.023,seed-clock*.056)).r;
      gl_FragColor=vec4(tint,edge*edge*clamp(.08+v*.7+u*.4,.05,.64));
    }`,
    }),
    24,
  );
  const points = [
    [-0.47, -22.42, 0x13beff],
    [11.27, -22.04, 0xff3861],
    [3.18, -29.88, 0x2ddfff],
    [6.3, -33.2, 0xff763b],
  ];
  for (let i = 0; i < mesh.count; i++) {
    const [x, z, c] = points[i % points.length];
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 0.03, z));
    mesh.setColorAt(i, new T.Color(c).multiplyScalar(0.41));
  }
  mesh.layers.set(ctx.layers.DYNAMIC);
  mesh.frustumCulled = false;
  root.add(mesh);
  const shade = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;void main(){float f=1.-smoothstep(.01,.49,length(st-.5));gl_FragColor=vec4(.002,.002,.008,.8*f*f);}`,
    }),
    8,
  );
  shade.layers.set(ctx.layers.DYNAMIC);
  shade.frustumCulled = false;
  root.add(shade);
  const m = new T.Matrix4();
  return {
    update(t) {
      clock.value = t;
      mesh.visible =
        Math.hypot(ctx.player.pos.x - 5, ctx.player.pos.z + 26) < 58;
      shade.count = 0;
      for (const obj of root.children) {
        if (!obj.visible) continue;
        const hound = obj.name.startsWith('Kilima hound');
        if (!hound && !obj.name.endsWith(' · trail')) continue;
        const { x, z } = obj.position;
        m.makeScale(hound ? 1.85 : 1.29, 1, hound ? 2.38 : 1.05).setPosition(
          x,
          0.018,
          z,
        );
        shade.setMatrixAt(shade.count++, m);
      }
      shade.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const obj of [mesh, shade]) {
        obj.removeFromParent();
        obj.material.dispose();
        obj.geometry.dispose();
        obj.dispose();
      }
    },
  };
}
