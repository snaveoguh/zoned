import * as T from 'three';
import { registerSystem } from '../systems.js';
import { point, coords, length } from './route/path.js';
import { portCoords, portPoint, circumference } from './port/path.js';
import { form } from './skykin/form.js';
import { vertexShader, fragmentShader, stars, dust } from './skykin/light.js';

function family(ctx) {
  const root = new T.Group();
  root.name = 'Skykin · moon rays';
  const { positions, marks, faces } = form();
  const body = new T.BufferGeometry(), cloud = new T.BufferGeometry();
  body.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  body.setAttribute('mark', new T.Float32BufferAttribute(marks, 3));
  body.setIndex(faces);
  const seeds = [];
  for (let i = 0; i < 660; i++)
    seeds.push(i / 660, i * 2.39996 % (Math.PI * 2), (i * .75487766) % 1);
  cloud.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
  const clock = {value:0}, fade = {value:1};
  const materials = [];
  for (let i = 0; i < 3; i++) {
    const uniforms = {
      clock, fade, offset:{value:-i*.77}, size:{value:[1,.54,.38][i]},
      hue:{value:new T.Color(...[[.084,1.12,1.67],[.57,.48,2.1],[1.75,.27,.68]][i])},
    };
    const skin = new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, side:T.DoubleSide, transparent:true,
    });
    const sparkle = new T.ShaderMaterial({
      uniforms, vertexShader:stars, fragmentShader:dust,
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    });
    materials.push(skin,sparkle);
    const ray = new T.Mesh(body,skin), trail = new T.Points(cloud,sparkle);
    for (const m of [ray,trail]) {
      m.position.set([0,4,-3][i],[0,3.6,5][i],0);
      m.layers.set(ctx.layers.EXTERIOR);
      m.frustumCulled = false;
      root.add(m);
    }
  }
  ctx.scene.add(root);
  return {root,clock,fade,dispose(){
    root.removeFromParent();
    body.dispose();
    cloud.dispose();
    materials.forEach(m=>m.dispose());
  }};
}

registerSystem({
  id:'skykin',
  init(ctx) {
    const {player:p,state} = ctx;
    const lead = new T.Vector3(), anchor = new T.Vector3();
    const info = state.skykin = {lead, region:''};
    let kin;
    const portStep = circumference / 18;
    const edge = x => 1 - T.MathUtils.smoothstep(Math.abs(x),.37,.50);
    function locate(region) {
      if (region === 'port') {
        const t = portCoords(p.pos).s / portStep, i = Math.round(t);
        anchor.copy(portPoint(i * portStep + 18,-20));
        anchor.y += 10;
        return edge(t-i);
      }
      if (region === 'fold') {
        const x = (p.pos.x-5100)/108, z = (p.pos.z-5100)/108;
        const i = Math.round(x), j = Math.round(z);
        anchor.set(5106 + i*108, 25, 5078 + j*108);
        return edge(x-i)*edge(z-j);
      }
      const {s} = coords(p.pos);
      const t = (length - s) / 130, i = Math.round(t);
      anchor.copy(point(length - i*130 + 23));
      anchor.y += i === 0 ? 21 : 15;
      return edge(t-i);
    }
    this.update = (_,dt) => {
      const region = state.lobby?.inside ? '' : state.wilds?.inside ? 'fold' :
        state.port?.inside ? 'port' : state.route?.s > 10 ? 'crossing' : '';
      if (!region) {
        info.region = '';
        if (kin) kin.root.visible = false;
        return;
      }
      kin ??= family(ctx);
      if (info.region !== region) kin.clock.value = 0;
      info.region = region;
      kin.fade.value = locate(region);
      kin.root.visible = kin.fade.value > .001;
      kin.root.position.copy(anchor);
      if (!state.hud?.paused) kin.clock.value += dt;
      const t = kin.clock.value, a = t*.275 - .45;
      lead.set(-9*Math.cos(a), 2.2*Math.sin(2*a)+.6*Math.sin(1.8*t), 17*Math.sin(a)).add(anchor);
    };
    this.dispose = () => {
      kin?.dispose();
      delete state.skykin;
    };
  },
});
