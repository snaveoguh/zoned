import * as T from 'three';
import { hoverFrame } from './pose.js';

// Hard-surface layered deck. All static parts batch into two indexed draws.
function batch() {
  const xyz = [],
    rgb = [],
    indices = [];
  function add(g, c) {
    const start = xyz.length / 3,
      color = new T.Color(c);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      xyz.push(p.getX(i), p.getY(i), p.getZ(i));
      rgb.push(color.r, color.g, color.b);
    }
    for (const i of g.index.array) indices.push(i + start);
    g.dispose();
  }
  function build(material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return new T.Mesh(g, material);
  }
  return { add, build };
}
export function bicycleModel(ctx) {
  const root = new T.Group(),
    shell = batch(),
    led = batch();
  root.name = 'Undertow';
  const ink = 0x151521,
    steel = 0x545461,
    ivory = 0xe7e0cc,
    red = 0xff3617,
    cyan = 0x25e8ff;
  function strip(batch, x, y, z, w, h, d, color, yaw = 0, pitch = 0) {
    batch.add(
      new T.BoxGeometry(w, h, d).rotateX(pitch).rotateY(yaw).translate(x, y, z),
      color,
    );
  }
  const outline = new T.Shape();
  outline.moveTo(-0.11, -0.68);
  for (const [x, z] of [
    [-0.185, -0.51],
    [-0.139, 0.04],
    [-0.184, 0.48],
    [-0.115, 0.64],
    [0, 0.765],
    [0.115, 0.64],
    [0.184, 0.48],
    [0.139, 0.04],
    [0.185, -0.51],
    [0.11, -0.68],
    [0, -0.608],
  ])
    outline.lineTo(x, z);
  outline.closePath();
  const deck = new T.ExtrudeGeometry(outline, {
    depth: 0.056,
    bevelSegments: 2,
    bevelSize: 0.011,
    bevelThickness: 0.012,
  });
  const pos = deck.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getY(i);
    pos.setXYZ(
      i,
      pos.getX(i),
      -pos.getZ(i) - 0.012 + Math.max(0, Math.abs(z) - 0.48) ** 2 * 1.52,
      z,
    );
  }
  deck.setIndex(Array.from({ length: pos.count }, (_, i) => i));
  shell.add(deck, ink);
  for (const s of [-1, 1]) {
    strip(
      shell,
      s * 0.153,
      -0.032,
      0,
      0.036,
      0.069,
      0.83,
      s === 1 ? ivory : red,
    );
    strip(led, s * 0.174, -0.055, 0, 0.008, 0.013, 0.73, cyan);
    strip(
      shell,
      s * 0.075,
      0.041,
      0.61,
      0.088,
      0.019,
      0.226,
      ivory,
      -s * 0.52,
      -0.38,
    );
    strip(
      shell,
      s * 0.145,
      0.016,
      -0.545,
      0.079,
      0.085,
      0.295,
      red,
      s * 0.29,
      0.25,
    );
    strip(
      led,
      s * 0.187,
      0.027,
      -0.685,
      0.064,
      0.027,
      0.011,
      0xff340b,
      s * 0.29,
    );
    for (const end of [-1, 1]) {
      const x = 0.157 * s,
        z = end * 0.417;
      shell.add(
        new T.CylinderGeometry(0.093, 0.075, 0.079, 12).translate(x, -0.076, z),
        steel,
      );
      led.add(
        new T.TorusGeometry(0.077, 0.008, 5, 24)
          .rotateX(Math.PI / 2)
          .translate(x, -0.109, z),
        cyan,
      );
      strip(shell, x, -0.038, z, 0.136, 0.02, 0.155, ink);
      for (let i = -2; i <= 2; i++)
        strip(
          shell,
          x,
          -0.025,
          z + i * 0.024,
          0.103,
          0.01,
          0.009,
          steel,
          s * 0.22,
        );
    }
    for (let j = -6; j <= 6; j++)
      strip(
        shell,
        0,
        0.003,
        s * 0.31 + 0.019 * j,
        0.234,
        0.007,
        0.008,
        steel,
        s * 0.18,
      );
    for (let i = 0; i < 3; i++)
      strip(
        led,
        s * 0.033,
        0.003,
        i * 0.054 - 0.066,
        0.016,
        0.006,
        0.079,
        cyan,
        s * 0.88,
      );
  }
  const solid = shell.build(
    ctx.patchMaterial(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.36,
        metalness: 0.5,
      }),
    ),
  );
  solid.castShadow = solid.receiveShadow = true;
  const light = led.build(new T.MeshBasicMaterial({ vertexColors: true }));
  light.name = 'Ion rails';
  root.add(solid, light);
  const pool = new T.Mesh(
    new T.PlaneGeometry(1.6, 2.48).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { power: { value: 1 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;uniform float power;void main(){vec2 d=abs(v)-vec2(.09,.17);float a=.38*exp(-24.*dot(v,v))+exp(-115.*dot(d,d));gl_FragColor=vec4(.04,1.3,2.,power*a);}',
    }),
  );
  pool.name = 'Underlight';
  root.add(pool);
  root.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
  root.visible = false;
  ctx.scene.add(root);
  const road = new T.Euler(),
    ground = new T.Quaternion();
  return {
    root,
    draw(b, p) {
      const t = b.progress ?? 1;
      root.visible = t > 0;
      if (!root.visible) return;
      hoverFrame(root, b, p);
      const deploy = T.MathUtils.smoothstep(t, 0, 0.74);
      solid.scale.set(0.1 + 0.9 * deploy, deploy, 0.05 + 0.95 * deploy);
      light.scale.copy(solid.scale);
      light.material.color.setScalar(
        3.2 + 2 * (b.stand || 0) + 0.64 * Math.sin(b.phase || 0),
      );
      pool.quaternion.copy(root.quaternion).invert();
      pool.position
        .set(0, p.pos.y - root.position.y + 0.023, 0)
        .applyQuaternion(pool.quaternion);
      pool.quaternion.multiply(
        ground.setFromEuler(
          road.set(b.pitch || 0, b.heading + Math.PI, 0, 'YXZ'),
        ),
      );
      pool.material.uniforms.power.value =
        (deploy * (0.36 + 0.27 * (b.stand || 0))) / (1 + 4 * (b.lift || 0));
    },
    dispose() {
      root.removeFromParent();
      for (const mesh of [solid, light, pool]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
