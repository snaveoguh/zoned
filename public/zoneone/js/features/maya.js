import {groom} from './maya/fur.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { navigation } from './maya/path.js';

// Rest-space coat coordinates stay attached during skinning.
function coat(ctx) {
  const mat = ctx.patchMaterial(
    new T.MeshPhysicalMaterial({
      roughness: 0.89,
      sheen: 0.23,
      sheenColor: 0x827765,
      sheenRoughness: 0.85,
    }),
    { boxProj: true },
  );
  const patch = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'maya-sable';
  mat.onBeforeCompile = (sh) => {
    patch(sh);
    sh.vertexShader =
      'varying vec3 fur;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfur=position;',
      );
    sh.fragmentShader =
      'varying vec3 fur;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
 vec3 p=fur;
 float strand=fract(sin(dot(floor(p*vec3(380.,95.,190.)),vec3(13.13,39.31,44.19)))*4732.41);
 float back=smoothstep(.76,1.12,p.y+.16*cos(5.*p.z)+strand*.05)*(1.-smoothstep(.52,.98,p.z));
 float mask=smoothstep(.99,1.23,p.z)+smoothstep(1.38,1.57,p.y);
 float brow=1.-smoothstep(.02,.078,length(vec3(abs(p.x)-.1,p.y-1.38,p.z-1.16)));
 float bib=smoothstep(.66,.96,p.z)*(1.-smoothstep(.7,1.12,p.y));
 vec3 tan=mix(vec3(.28,.109,.031),vec3(.72,.45,.233),bib);
 diffuseColor.rgb=mix(tan,vec3(.014,.011,.01),clamp(max(back,mask)-brow,0.,1.))*(.65+.66*strand);
 `,
      );
  };
  return mat;
}
function legs(model) {
  const legs = [];
  for (const end of [
    'front_leg_foot_l',
    'front_leg_foot_r',
    'back_leg_toe_l',
    'back_leg_toe_r',
  ]) {
    const paw = model.getObjectByName(end);
    legs.push({ paw, lock: null });
  }
  const p = new T.Vector3(),
    goal = p.clone(),
    pivot = p.clone(),
    a = p.clone(),
    b = p.clone(),
    q = new T.Quaternion();
  return (ground, walking) => {
    model.updateMatrixWorld(true);
    for (const leg of legs) {
      const { paw } = leg;
      paw.getWorldPosition(p);
      if (p.y > ground + 0.055) {
        leg.lock = null;
        continue;
      }
      goal.copy(p);
      goal.y = ground + 0.021;
      if (!leg.lock || !walking || leg.lock.distanceTo(goal) > 0.095)
        leg.lock = goal.clone();
      for (let joint = paw.parent, i = 0; i < 3; i++, joint = joint.parent) {
        joint.getWorldPosition(pivot);
        joint.parent.getWorldQuaternion(q).invert();
        a.copy(paw.getWorldPosition(p))
          .sub(pivot)
          .normalize()
          .applyQuaternion(q);
        b.copy(leg.lock).sub(pivot).normalize().applyQuaternion(q);
        q.setFromUnitVectors(a, b);
        joint.quaternion.premultiply(q.slerp(new T.Quaternion(), 0.63));
        joint.updateMatrixWorld(true);
      }
    }
  };
}
registerSystem({
  id: 'maya',
  keys: ['KeyM'],
  init(ctx) {
    const dog = new T.Group();
    dog.name = 'Maya';
    const state = (ctx.state.maya = {
      ready: false,
      sit: false,
      pose: 'sleep',
    });
    const path = navigation(ctx.builder.colliders, ctx.O);
    let gone = false,
      mixer,
      clips,
      current,
      model,
      plant,
      route = [],
      next = 0,
      pet = 0,
      awake = 0;
    const reset = () => {
      dog.position.copy(ctx.O).add(new T.Vector3(4.28, 0.008, 5.42));
      dog.rotation.y = 0.45;
      state.sit = false;
      state.pose = 'sleep';
      route = [];
      next = pet = awake = 0;
    };
    reset();
    ctx.scene.add(dog);
    const off = ctx.events.on('run:started', reset);
    ctx.hud.addKeyHint('M Maya sit / follow');
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js'),
    ])
      .then(([{ GLTFLoader }, { MeshoptDecoder }]) =>
        new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync('./assets/maya/maya.glb'),
      )
      .then((g) => {
        if (gone) return;
        model = g.scene;
        model.scale.setScalar(0.52);
        dog.add(model);
        const fur = coat(ctx);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.layers.set(ctx.layers.DYNAMIC);
          o.castShadow = o.receiveShadow = true;
          o.frustumCulled = false;
          o.material = o.name.startsWith('Sable')
            ? fur
            : ctx.patchMaterial(
                new T.MeshStandardMaterial({
                  color: o.name.startsWith('Iris') ? 0x502914 : 0x100904,
                  roughness: 0.19,
                }),
                { boxProj: true },
              );
        });
        groom(model.getObjectByName('Sable'));plant = legs(model);
        mixer = new T.AnimationMixer(model);
        clips = Object.fromEntries(
          g.animations.map((c) => [c.name, mixer.clipAction(c)]),
        );
        state.ready = true;
      })
      .catch((err) => console.error('Maya load', err));
    const reach = () =>
      state.ready &&
      ctx.player.enabled &&
      ctx.inReach(dog.position, 1.48, 0.78);
    this.prompt = () => (reach() ? 'PET MAYA' : null);
    this.onInteract = () => {
      if (!reach()) return false;
      pet = 2;
      ctx.events.emit('maya:pet');
      ctx.hud.toast('GOOD GIRL, MAYA');
      return true;
    };
    this.onKey = (_, e) => {
      if (e.code !== 'KeyM' || e.repeat || !ctx.player.enabled) return false;
      state.sit = !state.sit;
      ctx.hud.toast(state.sit ? 'MAYA · STAY' : 'MAYA · WITH ME');
      return true;
    };
    this.update = (_, dt, time) => {
      if (!mixer) return;
      if (ctx.state.awake) awake += dt;
      pet = Math.max(0, pet - dt);
      const pos = dog.position,
        p = ctx.player.pos,
        d = Math.hypot(pos.x - p.x, pos.z - p.z);
      let pose =
        awake < 0.3 ? 'sleep' : pet ? 'idle-alert' : state.sit ? 'sit' : 'idle';
      let target = p;
      if (pose === 'idle' && d > 1.46 && Math.abs(p.y - ctx.O.y) < 0.5) {
        if ((next -= dt) <= 0) {
          route = path(pos, p);
          next = 0.4;
        }
        while (
          route.length &&
          Math.hypot(route[0].x - pos.x, route[0].z - pos.z) < 0.1
        )
          route.shift();
        if (route.length) {
          target = route[0];
          const speed = d > 3 ? 2.15 : 1.08,
            step = Math.min(
              1,
              (speed * dt) / Math.hypot(target.x - pos.x, target.z - pos.z),
            );
          pos.x += (target.x - pos.x) * step;
          pos.z += (target.z - pos.z) * step;
          pose = d > 3 ? 'trot' : 'walk';
        }
      } else next = 0;
      if (!state.sit && awake > 0.3) {
        const delta =
          Math.atan2(target.x - pos.x, target.z - pos.z) - dog.rotation.y;
        dog.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9);
      }
      if (ctx.params.has('maya') && clips[ctx.params.get('maya')])
        pose = ctx.params.get('maya');
      state.pose = pose;
      if (current !== clips[pose]) {
        current?.fadeOut(0.35);
        current = clips[pose];
        current.reset().fadeIn(0.35).play();
        if (!mixer.time) current.stopFading().setEffectiveWeight(1);
      }
      mixer.update(dt);
      model.getObjectByName('tail_2').rotation.z +=
        Math.sin(time * (pet ? 13 : 4)) * (pet ? 0.32 : 0.07);
      model.getObjectByName('ear_1_l').rotation.x += Math.sin(time * 6) * 0.07;
      if (pose === 'walk' || pose === 'trot' || pose === 'idle')
        plant(ctx.O.y, pose !== 'idle');
    };
    this.dispose = () => {
      gone = true;
      off();
      mixer?.stopAllAction();
      dog.removeFromParent();
      dog.traverse((m) => {
        m.geometry?.dispose();
        m.material?.dispose();
        m.skeleton?.dispose();
      });
    };
  },
});
