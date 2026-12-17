import { stagger } from './robodog/stagger.js';
import { plates } from './robodog/plates.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { CEIL } from '../build.js';
import { createThreat, visibility } from './guards/threat.js';
import { patrol, foot, bend, SCALE, CYCLE } from './robodog/gait.js';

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
  body.scale.setScalar(SCALE);
  body.add(head);
  head.position.set(0, 0.29, 0.4);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const upper = model.getObjectByName('Femur').clone();
      const lower = model.getObjectByName('Tibia').clone();
      const sole = model.getObjectByName('Sole').clone();
      for (const piece of [upper, lower, sole]) piece.scale.setScalar(SCALE);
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
  eye.position.set(0, 0, 0.31);
  const visor = new T.InstancedMesh(new T.BoxGeometry(), glass, 6);
  const fixture = new T.Object3D();
  function strip(i, x, y, z, w, h, d, angle) {
    fixture.position.set(x, y, z);
    fixture.scale.set(w, h, d);
    fixture.rotation.z = angle;
    fixture.updateMatrix();
    visor.setMatrixAt(i, fixture.matrix);
  }
  for (const s of [-1, 1]) {
    const i = s < 0 ? 0 : 3;
    strip(i, s * 0.136, 0.041, 0.295, 0.105, 0.011, 0.01, s * 0.24);
    strip(i + 1, s * 0.191, 0.04, 0.203, 0.01, 0.012, 0.124, 0);
    strip(i + 2, s * 0.199, 0.263, -0.079, 0.051, 0.012, 0.068, s * 0.21);
  }
  head.add(visor);
  const halo = new T.Mesh(
    new T.PlaneGeometry(0.78, 0.49),
    new T.ShaderMaterial({
      uniforms: { tint: { value: glass.color } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform vec3 tint;varying vec2 p;void main(){float g=.063*exp(-51.*dot(p,p))+.057*exp(-23.*p.x*p.x-2100.*p.y*p.y);gl_FragColor=vec4(tint,g);}',
    }),
  );
  halo.position.z = 0.038;
  eye.add(halo);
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
      fragmentShader: `uniform vec3 tint;varying float strength;void main(){gl_FragColor=vec4(tint,.018*strength*strength);}`,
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
  const covers = plates(ctx, unit, body);
  unit.traverse((o) => o.layers.set(ctx.layers.DYNAMIC));
  ctx.scene.add(unit);
  return { unit, body, head, legs, eye, beam, spot, glass, covers };
}

function clean(group) {
  group.removeFromParent();
  const resources = new Set();
  group.traverse((o) => {
    if (o.isMesh) {
      if (o.isInstancedMesh) resources.add(o);
      resources.add(o.geometry);
      resources.add(o.material);
    }
  });
  resources.forEach((r) => r.dispose());
}

registerSystem({
  id: 'robodog',
  init(ctx) {
    const source = new V(),
      sensorMount = new V(0, 0.277, 0.362),
      origin = new V(),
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
    const reaction = stagger();
    status.pose = reaction.pose;
    status.onRoof = () => {
      const p = ctx.player.pos;
      return !!robot && Math.abs(p.y - robot.unit.position.y) < .45 &&
        Math.hypot(p.x - ctx.O.x - 8, p.z - ctx.O.z - 6.49) < 5.1;
    };
    status.strike = (beat, style) => {
      if (!status.onRoof()) return false;
      const p = ctx.player;
      const dx = robot.unit.position.x + robot.body.position.x - p.pos.x;
      const dz = robot.unit.position.z + robot.body.position.z - p.pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance > 2 || -Math.sin(p.yaw)*dx - Math.cos(p.yaw)*dz < .42*distance ||
          !reaction.strike(beat, style)) return false;
      ctx.sound.burst(beat === 3 ? 98 : 255, 2, .18, .38);
      if (beat === 3) ctx.hud.toast('ROOK 21  ·  OFFLINE', 1500);
      return true;
    };
    const reset = () => {
      reaction.reset();
      guard.on = true;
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
      const pose = reaction.advance(ctx.state.awake ? dt : 0);
      if (ctx.state.awake && !pose.beat) t += dt;
      guard.on = !pose.broken;
      const { x, z, yaw } = patrol(t),
        phase = (t * Math.PI * 2) / CYCLE;
      const reference = (t * Math.PI * 2) / 0.59;
      body.position.set(x, 0.64 * SCALE + 0.038 * Math.sin(phase * 2), z);
      body.rotation.set(0.046 * Math.sin(phase), yaw, 0.051 * Math.sin(phase), 'YXZ');
      robot.covers(pose);
      body.position.y += .068 * Math.abs(pose.kick) - .705 * pose.down;
      body.rotation.x += .083 * pose.down - .12 * Math.abs(pose.kick);
      body.rotation.z += .27 * pose.kick + .21 * pose.down * pose.side;
      for (const { side, end, upper, lower, sole } of legs) {
        const toe = foot(t, side, end);
        sole.position.copy(toe);
        sole.position.y += (.063 * SCALE - toe.y) * pose.down;
        sole.rotation.y = yaw;
        upper.position
          .set(side * 0.245 * SCALE, 0, end * 0.32 * SCALE)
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
      const peek = T.MathUtils.smoothstep(Math.abs(Math.sin(t * 0.43)), 0.9, 0.99);
      const scan = T.MathUtils.lerp(0.77 * Math.sin(1.9 * t + 0.8), 1.75, peek);
      head.rotation.set(T.MathUtils.lerp(0.36 + 0.22 * Math.sin(1.2 * t), 0.65, peek), scan, 0, 'YXZ');
      if (pose.broken) {
        head.rotation.x += .46 * pose.down;
        head.rotation.y *= 1 - pose.down;
        glass.color.setRGB(.025,.012,.013);
        spot.visible = false;
        status.alert = 'offline';
        return;
      }
      // Preserve the gameplay sample at the original patrol height and cadence.
      // The enlarged optics project the visible beam from their actual lens.
      const rotation = YAW.setFromEuler(
        referencePose.set(0.022 * Math.sin(reference), yaw, 0.026 * Math.sin(reference), 'YXZ'),
      );
      guard.pos
        .set(-0.033, 0, 0.309)
        .applyQuaternion(head.quaternion)
        .add(sensorMount)
        .applyQuaternion(rotation)
        .add(unit.position)
        .add(normal.set(x, 0.64 + 0.012 * Math.sin(reference * 2), z));
      guard.dir.set(0, 0, 1).applyQuaternion(head.quaternion).applyQuaternion(rotation);
      const tg = threat.target;
      Object.assign(tg, p.pos, {
        present: ctx.state.awake,
        eye: 1.66 - 0.58 * p.crouch,
        speed: p.speed,
        vis: visibility(p.crouch, p.speed, p.torchOn),
      });
      threat.step(ctx.state.awake ? dt : 0, time);
      status.alert = guard.stateName;
      glass.color.setRGB(15 + 6 * Math.sin(t * (guard.state ? 10 : 3)), guard.state ? 0.09 : 1.52, 0.095);
      eye.getWorldPosition(source);
      eye.getWorldDirection(ray);
      const distance = ctx.builder.rayDist(source, ray, 5);
      beam.scale.set(distance * 0.31, distance * 0.31, distance).multiplyScalar(1 / SCALE);
      spot.position.copy(source).addScaledVector(ray, distance).sub(unit.position);
      spot.visible = distance < 5 && Math.abs(spot.position.y) < 0.015;
      spot.position.y = 0.007;
      spot.rotation.y = yaw + scan;
      spot.scale.set(distance * 0.24, (distance * 0.24) / Math.max(0.2, -ray.y), 1);
    };
    this.dispose = () => {
      off();
      disposed = true;
      status.ready = false;
      if (robot) clean(robot.unit);
    };
  },
});
const referencePose = new T.Euler(),
  V_AXIS = new V(0, 1, 0),
  YAW = new T.Quaternion();
