import * as T from 'three';

// Every carriage shares one transform, one batch and one draw call.
export function transit(root, clock) {
  const pieces = [],
    o = new T.Object3D();
  function part(x, y, z, w, h, d, color) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.updateMatrix();
    pieces.push([o.matrix.clone(), new T.Color(...color)]);
  }
  const shell = [0.013, 0.023, 0.028],
    stripe = [0.17, 0.039, 0.008],
    trim = [0.038, 0.053, 0.057];
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 9;
    part(0, 1.78, z, 2.73, 2.32, 8.85, shell);
    part(0, 3.02, z, 2.18, 0.23, 8.65, trim);
    part(0, 3.22, z - 0.85, 1.42, 0.32, 4.2, shell);
    part(0, 0.52, z, 2.25, 0.5, 9, trim);
    for (const s of [-1, 1]) {
      part(s * 1.37, 1.35, z, 0.06, 0.27, 8.77, stripe);
      part(s * 1.36, 1.7, z - 3.47, 0.1, 2.12, 1.21, trim);
      for (let j = 0; j < 7; j++) {
        const t = z - 3.45 + j * 1.16;
        part(
          s * 1.42,
          2.18,
          t,
          0.049,
          0.81,
          j ? 0.94 : 0.65,
          i === 1 ? [0.28, 0.59, 0.65] : [0.94, 0.49, 0.17],
        );
        if ((i + j) % 3)
          part(s * 1.46, 1.97, t + 0.15, 0.03, 0.44, 0.28, shell);
      }
      if (i === 3) part(s * 0.98, 1.4, z + 4.45, 0.38, 0.21, 0.1, [6, 3, 1]);
      if (!i) part(s * 0.98, 1.4, z - 4.45, 0.38, 0.21, 0.1, [3, 0.01, 0.003]);
    }
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: `uniform float clock;varying vec3 tint;
    void main(){
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      float t=mod(clock*9.+32.,160.)-48.;
      p+=vec3(-72.-7.*(t+p.z+35.)/129.,32.,t);
      tint=instanceColor*(.78+.22*normal.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}`,
    }),
    pieces.length,
  );
  pieces.forEach(([m, c], i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c);
  });
  mesh.name = 'canal local';
  mesh.frustumCulled = false;
  root.add(mesh);
}
