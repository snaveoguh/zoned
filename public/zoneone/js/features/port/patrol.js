import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { portPoint, circumference, radius } from './path.js';

// Bell divers. Ceramic shoulder bells over an exposed central turbine, with
// a suspended pair of articulated grapples. Bake each rigid assembly once.
function forge() {
  const parts = [],
    white = [0.85, 0.83, 0.71],
    ink = [0.012, 0.021, 0.032],
    alloy = [0.16, 0.22, 0.26],
    gold = [0.95, 0.31, 0.035],
    eye = [6, 0.042, 0.012],
    jet = [0.18, 2.5, 3.8];
  function add(g, dye, x, y, z, tilt = 0, bank = 0) {
    const a = g.toNonIndexed();
    g.dispose();
    a.rotateX(tilt).rotateZ(bank).translate(x, y, z);
    const color = new Float32Array(a.attributes.position.count * 3);
    for (let i = 0; i < color.length; i += 3) color.set(dye, i);
    a.setAttribute('color', new T.BufferAttribute(color, 3));
    parts.push(a);
  }
  function sleeve(dye, x, y, z, top, base, h, bank = 0, tilt = 0) {
    add(new T.CylinderGeometry(top, base, h, 10), dye, x, y, z, tilt, bank);
  }
  function bake() {
    const g = mergeGeometries(parts);
    parts.splice(0).forEach((p) => p.dispose());
    return g;
  }
  sleeve(ink, 0, 0, 0, 0.4, 0.17, 1.1);
  sleeve(white, 0, 0.16, 0, 0.43, 0.19, 0.59);
  sleeve(ink, 0, 0.24, 0.21, 0.27, 0.17, 0.34, 0, -0.34);
  for (let i = 0; i < 4; i++)
    sleeve(
      alloy,
      0,
      -0.16 - i * 0.083,
      0,
      0.268 - i * 0.012,
      0.26 - i * 0.012,
      0.042,
    );
  sleeve(white, 0, -0.54, 0, 0.23, 0.32, 0.24);
  sleeve(ink, 0, -0.67, 0, 0.31, 0.29, 0.08);
  sleeve(jet, 0, -0.72, 0, 0.25, 0.22, 0.031);
  sleeve(ink, 0, 0.61, 0.11, 0.245, 0.17, 0.33, 0, 0.21);
  sleeve(white, 0, 0.78, 0.13, 0.18, 0.28, 0.17, 0, 0.19);
  sleeve(eye, 0, 0.6, 0.33, 0.127, 0.127, 0.063, 0, Math.PI / 2);
  sleeve(ink, 0, 0.6, 0.36, 0.094, 0.094, 0.02, 0, Math.PI / 2);
  sleeve(eye, 0, 0.6, 0.38, 0.06, 0.06, 0.025, 0, Math.PI / 2);
  for (const sign of [-1, 1]) {
    const arm = sign * 0.54;
    sleeve(ink, arm, 0.28, 0, 0.195, 0.17, 0.42);
    sleeve(white, arm, 0.44, 0, 0.16, 0.285, 0.36, -sign * 0.25);
    sleeve(gold, arm, 0.27, 0, 0.286, 0.28, 0.056, -sign * 0.25);
    sleeve(ink, arm, 0.8, -0.12, 0.022, 0.058, 0.58, -sign * 0.29, -0.31);
    sleeve(eye, arm + sign * 0.12, 0.39, -0.18, 0.044, 0.06, 0.062);
    sleeve(alloy, 0.19 * sign, 0.12, -0.29, 0.12, 0.11, 0.74, -sign * 0.16);
    sleeve(jet, 0.15 * sign, -0.25, -0.29, 0.084, 0.073, 0.065);
    for (let i = 0; i < 3; i++)
      add(
        new T.BoxGeometry(0.12, 0.024, 0.065),
        ink,
        sign * (0.26 - 0.022 * i),
        0.3 - 0.065 * i,
        0.245,
        0.06,
        sign * 0.42,
      );
    add(
      new T.BoxGeometry(0.24, 0.038, 0.061),
      eye,
      sign * 0.15,
      0.6,
      0.301,
      0,
      sign * 0.31,
    );
  }
  const torso = bake();
  sleeve(alloy, 0, -0.29, 0, 0.084, 0.084, 0.58, 0, 0.34);
  sleeve(ink, 0, -0.52, -0.093, 0.145, 0.15, 0.22);
  sleeve(white, 0, -0.77, -0.017, 0.182, 0.1, 0.41, 0, -0.41);
  sleeve(gold, 0, -0.96, 0.065, 0.102, 0.09, 0.06, 0, -0.41);
  for (const sign of [-1, 1]) {
    sleeve(
      ink,
      0.093 * sign,
      -1.089,
      0.12,
      0.044,
      0.057,
      0.26,
      sign * 0.3,
      -0.42,
    );
    sleeve(
      alloy,
      0.083 * sign,
      -1.28,
      0.205,
      0.054,
      0.003,
      0.24,
      -sign * 0.47,
      -0.28,
    );
  }
  return [torso, bake()];
}

const count = 40;
export function patrol(ctx, group) {
  const material = new T.ShaderMaterial({
    vertexColors: true,
    vertexShader: `
    varying vec3 enamel, n, v;
    void main(){
      mat4 mv=modelViewMatrix*instanceMatrix;
      vec4 p=mv*vec4(position,1.);
      n=mat3(mv)*normal;
      v=-p.xyz;
      enamel=color;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 enamel, n, v;
    void main(){
      vec3 N=normalize(n),V=normalize(v);
      float l=dot(N,normalize(vec3(-.52,.82,.25)));
      vec3 shade=mix(vec3(.17,.24,.33),vec3(.89,.79,.61),smoothstep(.16,.21,l));
      vec3 c=enamel*shade+vec3(.19,.27,.33)*smoothstep(.76,.84,1.-dot(N,V));
      if(max(enamel.r,enamel.b)>2.) c=enamel;
      gl_FragColor=vec4(mix(c,vec3(.10,.135,.159),smoothstep(34.,115.,length(v))),1.);
    }`,
  });
  const [body, arms] = forge().map((g, i) => {
    const mesh = new T.InstancedMesh(g, material, count * (1 + i));
    mesh.name = i ? 'Bell divers · claws' : 'Bell divers · harbour patrol';
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  });
  const units = Array.from({ length: count }, (_, i) => ({
    s: ((i + 0.3) * circumference) / count,
    yaw: Math.PI,
    speed: -1.9,
  }));
  const pose = new T.Object3D(),
    joint = new T.Object3D(),
    world = new T.Matrix4();
  return {
    update(dt, time, s) {
      let n = 0;
      for (const [i, u] of units.entries()) {
        const delta =
          T.MathUtils.euclideanModulo(
            s - u.s + circumference / 2,
            circumference,
          ) -
          circumference / 2;
        const range = Math.abs(delta);
        const chase =
          ctx.state.wanted > 0 && range < 26 && ctx.state.port.inside;
        const rate = chase
          ? T.MathUtils.clamp((delta - 4) * 1.8, -10, 10)
          : -1.9;
        u.speed += (rate - u.speed) * (1 - Math.exp(-dt * 4));
        u.s = T.MathUtils.euclideanModulo(u.s + dt * u.speed, circumference);
        if (range > 108) continue;
        const here = portPoint(u.s, -3.78),
          p = ctx.player.pos;
        const wave = time * 2.6 + i * 4;
        const watch = here.distanceToSquared(p) < 144 || chase;
        const yaw = watch
          ? Math.atan2(p.x - here.x, p.z - here.z)
          : Math.PI - u.s / radius + 0.2 * Math.sin(wave * 0.45);
        u.yaw +=
          Math.atan2(Math.sin(yaw - u.yaw), Math.cos(yaw - u.yaw)) *
          (1 - Math.exp(-dt * 6));
        pose.position.copy(here);
        pose.position.y += 2.09 + 0.14 * Math.sin(wave);
        pose.rotation.set(
          0.11 + 0.04 * Math.sin(wave + 0.5),
          u.yaw,
          0.052 * Math.cos(wave),
          'YXZ',
        );
        pose.updateMatrix();
        body.setMatrixAt(n, pose.matrix);
        for (const side of [-1, 1]) {
          joint.position.set(0.54 * side, 0.21, 0);
          joint.rotation.set(
            (chase ? -0.86 : -0.19) + side * 0.13 * Math.sin(wave),
            0,
            side * 0.18,
          );
          joint.updateMatrix();
          arms.setMatrixAt(
            n * 2 + Number(side > 0),
            world.multiplyMatrices(pose.matrix, joint.matrix),
          );
        }
        n++;
      }
      body.count = n;
      arms.count = 2 * n;
      body.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const mesh of [body, arms]) {
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
