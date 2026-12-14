import { face } from './maya/face.js';
import { groom } from './maya/fur.js';
import * as T from 'three';
import { registerSystem } from '../systems.js';
import { navigation } from './maya/path.js';

// Rest-space coat coordinates stay attached during skinning.
function coat(ctx) {
  const mat = ctx.patchMaterial(
    new T.MeshPhysicalMaterial({
      roughness: 0.89,
      sheen: 0.12,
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

 vec3 p=vec3(abs(fur.x),fur.yz);
 vec3 cell=floor(vec3(p.x*485.,(p.y-.53*p.z)*308.,p.z*51.));
 float strand=fract(sin(dot(cell,vec3(13.13,39.31,44.19)))*4732.41);
 float ripple=.015*sin(p.z*32.+p.y*44.)+.009*cos(p.y*95.-p.x*31.);
 float edge=(strand-.5)*.067+ripple;
 float saddle=smoothstep(.53,.82,p.y+.06*cos(5.*p.z)+edge)*(1.-smoothstep(.48,.94,p.z));
 float mask=smoothstep(1.12,1.38,p.z+edge*.55);
 float ear=smoothstep(1.395,1.52,p.y+edge*.45)*smoothstep(.035,.12,p.x);
 float socket=1.-smoothstep(.18,1.32,length((p-vec3(.114,1.32,1.175))*vec3(11.,15.,9.)));
 float brow=1.-smoothstep(.2,1.25,length((p-vec3(.095,1.383,1.17))*vec3(21.,31.,14.)));
 float cream=smoothstep(.77,.9,p.z+edge)*(1.-smoothstep(.95,1.21,p.y+edge));
 cream+=smoothstep(.84,.99,p.z)*(1.-smoothstep(1.15,1.28,p.y+edge))*(1.-smoothstep(1.13,1.25,p.z));
 cream+=1.-smoothstep(.14,.32,p.y+edge);
 cream+=1.-smoothstep(-1.98,-1.78,p.z+edge);
 float lip=(1.-smoothstep(.001,.01,abs(p.y-1.19-.16*(p.z-1.28))))*smoothstep(1.17,1.27,p.z);
 vec3 russet=mix(vec3(.33,.109,.035),vec3(.52,.24,.081),smoothstep(.71,1.26,p.y));
 vec3 base=mix(russet,vec3(.84,.67,.43),clamp(cream+brow,0.,1.));
 float marking=clamp(max(max(saddle,ear),max(socket,mask))-.91*brow,0.,1.);
 vec3 coat=mix(base,vec3(.010,.008,.007),marking);
 coat=mix(coat,vec3(.008,.004,.003),lip);
 diffuseColor.rgb=coat*(.54+.88*strand+3.*ripple);
  `,
      );
  };
  return mat;
}
function legs(model, procedural) {
  const legs = [];
  for (const end of [
    'front_leg_foot_l',
    'front_leg_foot_r',
    'back_leg_toe_l',
    'back_leg_toe_r',
  ]) {
    const paw = model.getObjectByName(end);
    procedural.push(paw.parent, paw.parent.parent, paw.parent.parent.parent);
    legs.push({ paw, lock: new T.Vector3(), planted: false });
  }
  const p = new T.Vector3(),
    goal = p.clone(),
    pivot = p.clone(),
    a = p.clone(),
    b = p.clone(),
    q = new T.Quaternion(),
    identity = new T.Quaternion();
  return (ground, walking) => {
    model.updateMatrixWorld(true);
    for (const leg of legs) {
      const { paw } = leg;
      paw.getWorldPosition(p);
      if (p.y > ground + 0.055) {
        leg.planted = false;
        continue;
      }
      goal.copy(p);
      goal.y = ground + 0.021;
      if (!leg.planted || !walking || leg.lock.distanceTo(goal) > 0.095)
        leg.lock.copy(goal);
      leg.planted = true;
      for (let joint = paw.parent, i = 0; i < 3; i++, joint = joint.parent) {
        joint.getWorldPosition(pivot);
        joint.parent.getWorldQuaternion(q).invert();
        a.copy(paw.getWorldPosition(p))
          .sub(pivot)
          .normalize()
          .applyQuaternion(q);
        b.copy(leg.lock).sub(pivot).normalize().applyQuaternion(q);
        q.setFromUnitVectors(a, b);
        joint.quaternion.premultiply(q.slerp(identity, 0.63));
        joint.updateMatrixWorld(true);
      }
    }
  };
}
registerSystem({
  id: 'maya',
  keys: ['KeyK'],
  init(ctx) {
    const dog = new T.Group();
    dog.name = 'Maya';
    // Baked probes cannot include dynamic occlusion. Add a soft floor term
    // below the rib cage in addition to the engine's directional shadow.
    const contact = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 v;void main(){
        v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){
        float a=max(0.,1.-4.*dot(v,v));
        gl_FragColor=vec4(0.,0.,0.,.46*a*a);}`,
      }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -0.004;
    contact.layers.set(ctx.layers.DYNAMIC);
    dog.add(contact);
    const state = (ctx.state.maya = {
      ready: false,
      sit: false,
      pose: 'sleep',
    });
    const procedural = [];
    const path = navigation(ctx.builder.colliders, ctx.O);
    let gone = false,
      mixer,
      clips,
      current,
      model,
      plant,
      eyes,
      tufts,
      tail,
      ear,
      head,
      route = [],
      next = 0,
      pet = 0,
      awake = 0;
    const reset = () => {
      dog.position.copy(ctx.O).add(new T.Vector3(4.28, 0.008, 5.42));
      dog.rotation.y = 0.45;
      mixer?.stopAllAction();
      current = null;
      state.sit = false;
      state.pose = 'sleep';
      route = [];
      next = pet = awake = 0;
    };
    reset();
    ctx.scene.add(dog);
    const off = ctx.events.on('run:started', reset);
    ctx.hud.addKeyHint('K Maya sit / follow');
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
        const body = model.getObjectByName('Sable');
        body.layers.set(ctx.layers.DYNAMIC);
        body.castShadow = body.receiveShadow = true;
        // A single conservative bound covers the fox rig in all flat poses.
        body.boundingSphere = new T.Sphere(new T.Vector3(0, 0.82, 0), 2.7);
        body.material = fur;
        eyes = face(ctx, body);
        tufts = groom(body);
        tail = model.getObjectByName('tail_2');
        ear = model.getObjectByName('ear_1_l');
        head = model.getObjectByName('head');
        procedural.push(head, tail, ear);
        plant = legs(model, procedural);
        mixer = new T.AnimationMixer(model);
        clips = Object.fromEntries(
          g.animations.map((c) => [c.name, mixer.clipAction(c)]),
        );
        clips.sit.setLoop(T.LoopOnce, 1).clampWhenFinished = true;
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
      if (e.code !== 'KeyK' || e.repeat || !ctx.player.enabled) return false;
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
        awake < 0.3 ? 'sleep' : state.sit ? 'sit' : pet ? 'idle-alert' : 'idle';
      let target = p;
      if (
        pose === 'idle' &&
        d > (route.length ? 1.16 : 1.46) &&
        Math.abs(p.y - ctx.O.y) < 0.5
      ) {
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
      } else {
        next = 0;
        route.length = 0;
      }
      if (!state.sit && awake > 0.3) {
        const delta =
          Math.atan2(target.x - pos.x, target.z - pos.z) - dog.rotation.y;
        dog.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9);
      }
      if (Object.hasOwn(clips, ctx.params.get('maya')))
        pose = ctx.params.get('maya');
      state.pose = pose;
      if (current !== clips[pose]) {
        current?.fadeOut(0.35);
        current = clips[pose];
        current.reset().fadeIn(0.35).play();
        if (!mixer.time || !awake) current.stopFading().setEffectiveWeight(1);
      }
      // Restore procedural offsets before the next mixer evaluation. A held
      // track may skip updating its property when the sample is unchanged.
      for (const b of procedural)
        if (b.userData.base) b.quaternion.copy(b.userData.base);
      mixer.update(dt);
      // Offsets measured from the lowest skinned vertices over each rest clip.
      const curl =
        clips.sleep.getEffectiveWeight() *
        Number(clips.sleep.enabled && clips.sleep.isRunning());
      model.position.y = 0.014 * curl + (pose === 'sit' ? 0.003 : 0);
      contact.scale.set(0.81 + 0.26 * curl, 1.52 - 0.41 * curl, 1);
      contact.position.x = 0.15 * curl;
      for (const b of procedural)
        (b.userData.base ??= new T.Quaternion()).copy(b.quaternion);
      eyes.visible = pose !== 'sleep' && time % 5.26 > 0.095;
      tufts.visible = ctx.camera.position.distanceToSquared(pos) < 22;
      tail.rotation.z += Math.sin(time * (pet ? 13 : 4)) * (pet ? 0.32 : 0.07);
      ear.rotation.x += Math.sin(time * 6) * 0.067;
      if (pet) head.rotation.z += 0.33 * Math.sin(pet * Math.PI * 0.5);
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
