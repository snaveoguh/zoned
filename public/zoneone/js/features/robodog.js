import * as T from 'three';
import { registerSystem } from '../systems.js';
import { CEIL } from '../build.js';
import { createThreat, visibility } from './guards/threat.js';
import { patrol, foot, bend } from './robodog/gait.js';

const V = T.Vector3;
const down = new V(0, -1, 0);
function enamel(ctx) {
  const mat = ctx.patchMaterial(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.41, metalness: 0.41 }),
  );
  const patch = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'robodog:enamel';
  mat.onBeforeCompile = (sh) => {
    patch(sh);
    sh.uniforms.grit = { value: ctx.mats.facade.map };
    sh.vertexShader =
      'varying vec3 metalPos;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n metalPos=position;');
    sh.fragmentShader =
      'uniform sampler2D grit; varying vec3 metalPos;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uvMetal = metalPos.xy + metalPos.z*vec2(.84,.53);
      float g = texture2D(grit,uvMetal*.83).r;
      float wear = texture2D(grit,uvMetal*4.7).g;
      diffuseColor.rgb *= clamp(.32+g*1.38+wear*.63,.32,1.35);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.092,.049,.038),smoothstep(.35,.54,wear)*.66);
    `,
      );
  };
  return mat;
}

function assemble(ctx, model) {
  const unit = new T.Group(),
    body = model.getObjectByName('Keel'),
    head = model.getObjectByName('Scanner');
  unit.name = 'Rook 21';
  unit.position.copy(ctx.O);
  unit.position.y += CEIL + 0.3;
  const mat = enamel(ctx),
    legs = [];
  unit.add(body);
  body.add(head);
  head.position.set(0, 0.277, 0.362);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const upper = model.getObjectByName('Femur').clone();
      const lower = model.getObjectByName('Tibia').clone();
      const sole = model.getObjectByName('Sole').clone();
      unit.add(upper, lower, sole);
      legs.push({ side, end, upper, lower, sole });
    }
  unit.traverse((o) => {
    if (o.isMesh) {
      o.material = mat;
      o.castShadow = o.receiveShadow = true;
    }
  });
  const glass = new T.MeshBasicMaterial({ color: new T.Color(22, 4, 0.21) });
  const eye = new T.Mesh(new T.CircleGeometry(0.042, 28), glass);
  eye.position.set(-0.033, 0, 0.309);
  head.add(eye);
  const cone = new T.CylinderGeometry(0.023, 0.39, 1, 24, 1, true);
  cone.translate(0, -0.5, 0);
  cone.rotateX(-Math.PI / 2);
  const beam = new T.Mesh(
    cone,
    new T.ShaderMaterial({
      uniforms: { tint: { value: glass.color } },
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying float strength;void main(){strength=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 tint;varying float strength;void main(){gl_FragColor=vec4(tint,.009*strength*strength);}`,
    }),
  );
  eye.add(beam);
  const spot = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { tint: { value: glass.color } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 tint;varying vec2 v;void main(){gl_FragColor=vec4(tint,.11*exp(-18.*dot(v,v)));}`,
    }),
  );
  unit.add(spot);
  spot.rotation.order = 'YXZ';
  spot.rotation.x = -Math.PI / 2;
  unit.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
  ctx.scene.add(unit);
  return { unit, body, head, legs, eye, beam, spot, glass };
}

function clean(group) {
  group.removeFromParent();
  const resources = new Set();
  group.traverse((o) => {
    if (o.isMesh) {
      resources.add(o.geometry);
      resources.add(o.material);
    }
  });
  resources.forEach((r) => r.dispose());
}

registerSystem({
  id: 'robodog',
  init(ctx) {
    const origin = new V(),
      ray = new V(),
      normal = new V(),
      axis = new V(),
      joint = new V();
    const threat = createThreat({
      emit: (name, a, b, c) => ctx.events.emit(name, a, b, c),
      zone: () => ctx.state.zone,
      los(x, y, z, X, Y, Z) {
        origin.set(x, y, z);
        ray.set(X - x, Y - y, Z - z);
        const length = ray.length();
        return ctx.builder.rayDist(origin, ray.normalize(), length) >= length - 0.01;
      },
    });
    const guard = threat.addPerceiver({ id: 'rook-21', kind: 'dog', pos: new V(), dir: new V() });
    const status = (ctx.state.robodog = { ready: false, alert: 'idle' });
    let robot,
      disposed = false,
      t = 0;
    const reset = () => {
      t = 0;
      threat.reset();
      status.alert = 'idle';
    };
    const off = ctx.events.on('run:started', reset);
    this.threat = threat;
    import('three/addons/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => new GLTFLoader().loadAsync('./assets/robodog/sentinel.glb'))
      .then(({ scene }) => {
        if (disposed) {
          clean(scene);
          return;
        }
        robot = assemble(ctx, scene);
        status.ready = true;
        this.update(ctx, 0, ctx.time);
      })
      .catch((e) => console.error('Rook model', e));

    this.update = (_, dt, time) => {
      if (!robot) return;
      const { unit, body, head, legs, eye, beam, spot, glass } = robot;
      if (ctx.state.awake) t += dt;
      const { x, z, yaw } = patrol(t),
        phase = (t * Math.PI * 2) / 0.59;
      body.position.set(x, 0.64 + 0.012 * Math.sin(phase * 2), z);
      body.rotation.set(0.022 * Math.sin(phase), yaw, 0.026 * Math.sin(phase), 'YXZ');
      for (const { side, end, upper, lower, sole } of legs) {
        const toe = foot(t, side, end);
        sole.position.copy(toe);
        sole.rotation.y = yaw;
        upper.position
          .set(side * 0.245, 0, end * 0.32)
          .applyQuaternion(body.quaternion)
          .add(body.position);
        axis.subVectors(sole.position, upper.position);
        const height = bend(axis.length());
        axis.normalize();
        normal.set(0, 0, -end).applyQuaternion(body.quaternion);
        normal.addScaledVector(axis, -normal.dot(axis)).normalize();
        joint.lerpVectors(upper.position, sole.position, 0.5).addScaledVector(normal, height);
        lower.position.copy(joint);
        for (const link of [upper, lower]) {
          const target = link === upper ? joint : sole.position;
          axis.subVectors(target, link.position).normalize().applyAxisAngle(V_AXIS, -yaw);
          link.quaternion.setFromUnitVectors(down, axis).premultiply(YAW.setFromAxisAngle(V_AXIS, yaw));
        }
      }
      const p = ctx.player;
      // Peer down through the opening from the southern and northern rims.
      const peek = T.MathUtils.smoothstep(Math.abs(Math.sin(t * .43)), .90, .99);
      const scan = T.MathUtils.lerp(.77 * Math.sin(1.9*t+.8),1.75,peek);
      head.rotation.set(T.MathUtils.lerp(.36+.22*Math.sin(1.2*t),.65,peek),scan,0,'YXZ');
      eye.getWorldPosition(guard.pos);
      eye.getWorldDirection(guard.dir);
      const tg = threat.target;
      Object.assign(tg, p.pos, {
        present: ctx.state.awake,
        eye: 1.66 - 0.58 * p.crouch,
        speed: p.speed,
        vis: visibility(p.crouch, p.speed, p.torchOn),
      });
      threat.step(ctx.state.awake ? dt : 0, time);
      status.alert = guard.stateName;
      glass.color.setRGB(22, guard.state ? 0.22 : 4, 0.16);
      const distance = ctx.builder.rayDist(guard.pos, guard.dir, 5);
      beam.scale.set(distance * 0.27, distance * 0.27, distance);
      spot.position.copy(guard.pos).addScaledVector(guard.dir, distance).sub(unit.position);
      spot.visible = distance < 5 && Math.abs(spot.position.y) < 0.015;
      spot.position.y = 0.007;
      spot.rotation.y = yaw + scan;
      spot.scale.set(distance * 0.24, (distance * 0.24) / Math.max(0.2, -guard.dir.y), 1);
    };
    this.dispose = () => {
      off();
      disposed = true;
      status.ready = false;
      if (robot) clean(robot.unit);
    };
  },
});
const V_AXIS = new V(0, 1, 0),
  YAW = new T.Quaternion();
