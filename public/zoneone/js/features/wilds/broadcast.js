import * as T from 'three';

// Two-colour halftone portraits on the upper facades, batched in one pass.
export function broadcasts(ctx, root) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const brush = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  let closed = false;
  for (let i = 0; i < 16; i++) {
    const photo = new Image();
    photo.onload = () => {
      if (closed) return;
      brush.drawImage(photo, (i % 4) * 256, Math.floor(i / 4) * 256, 256, 256);
      map.needsUpdate = true;
    };
    photo.src = './assets/register/people/' + (12 + i * 29) + '.webp';
  }
  const material = new T.ShaderMaterial({
    uniforms: { faces: { value: map } },
    vertexShader: `varying vec2 v;varying vec3 tint;varying float id;
   void main(){
     v=uv;tint=instanceColor;
     id=mod(floor(length(instanceMatrix[0].xyz)*100.+.5),16.);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
    fragmentShader: `uniform sampler2D faces;varying vec2 v;varying vec3 tint;varying float id;
   void main(){
      vec2 p=v-.5;
      vec2 uv=clamp(p*vec2(.87,.93)+vec2(.52,.54),.005,.995);
      float lum=dot(texture2D(faces,(uv+vec2(mod(id,4.),3.-floor(id*.25)))*.25).rgb,vec3(.35,.54,.11));
      float line=sin((p.x+p.y)*245.)*.035;
      vec3 c=mix(vec3(.015,.01,.04),tint*.66,smoothstep(.21,.35,lum+line));
      c+=vec3(1.15,1.,.74)*smoothstep(.47,.56,lum);
      float edge=max(abs(p.x),abs(p.y));
      if(edge>.46)c=edge>.483||edge<.467?tint:vec3(.015);
      if(p.y<-.33 && p.y>-.43 && abs(p.x)<.42)c= p.x<-.12?tint:vec3(.05)+tint*step(.48,fract(sin(floor(v.x*64.))*888.));
      gl_FragColor=vec4(c,1.);
   }`,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, 36),
    stamp = new T.Object3D();
  mesh.layers.set(ctx.layers.EXTERIOR);
  mesh.frustumCulled = false;
  mesh.count = 0;
  root.add(mesh);
  return {
    reset() {
      mesh.count = 0;
    },
    add({ x, z, spec, side }, ink) {
      const width = 3.2 + (spec.id % 16) * 0.01;
      stamp.position.set(
        x + side * ((spec.id % 3) - 1) * 1.2,
        5.48,
        z + side * 0.97,
      );
      stamp.scale.set(width, 3.62, 1);
      stamp.rotation.y = side < 0 ? Math.PI : 0;
      stamp.updateMatrix();
      mesh.setMatrixAt(mesh.count, stamp.matrix);
      mesh.setColorAt(mesh.count++, ink);
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      closed = true;
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
