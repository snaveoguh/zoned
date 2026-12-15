import * as T from 'three';
import {registerSystem} from '../systems.js';
import {point,coords,quarters} from './route/path.js';
import {coupe} from './motors/coupe.js';

// Use the closest parked car's static reflection for the other two cars in
// its block. Only the two market batches go through the cube camera.
function paint(probe){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{market:{value:probe.texture},enamel:{value:new T.Color()}},
  vertexShader:`
   attribute vec3 tone;
   attribute float finish;
   varying vec3 shade,p,n;
   varying float f;
   void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    n=mat3(modelMatrix)*normal;
    f=finish;shade=tone;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform samplerCube market;
   uniform vec3 enamel;
   varying vec3 p,n,shade;
   varying float f;
   void main(){
     if(f>3.5){gl_FragColor=vec4(shade,1.);return;}
     vec3 v=normalize(cameraPosition-p),N=normalize(n);
     vec3 r=reflect(-v,N);
     vec3 reflected=textureCube(market,r,f<.5?2.:0.).rgb;
     float facing=abs(dot(v,N));
     float edge=pow(1.-facing,4.);
     float sky=smoothstep(.06,.69,r.y);
     reflected+=vec3(.155,.238,.31)*sky;
     float base=.16+.38*max(0.,N.y)+.08*abs(N.x);
     vec3 body=shade*base;
     float spec=.035;
     if(f>.5&&f<1.5){body*=enamel;spec=.29;}
     if(f>1.5&&f<2.5){spec=.67;body*=.5;}
     if(f>2.5)spec=.24;
     vec3 color=body+reflected*mix(spec,.86,edge);
     gl_FragColor=vec4(color,1.);
   }`
 });
}

function pavement(){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    varying vec2 q;
    void main(){
      q=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 q;
    void main(){
      float contact=1.-smoothstep(.63,1.,length(q/vec2(1.27,2.49)));
      vec2 u=abs(q);
      float tire=1.-smoothstep(.05,.35,length(u-vec2(.734,1.18)));
      float lamps=exp(-dot((u-vec2(.61,1.93))*vec2(1.6,2.75),(u-vec2(.61,1.93))*vec2(1.6,2.75)));
      vec3 glow=q.y>0.?vec3(.32,.41,.51):vec3(.67,.025,.005);
      float oil=.66+.34*fract(sin(dot(floor(q*vec2(52.,29.)),vec2(73.1,41.9)))*985.);
      gl_FragColor=vec4(glow*oil*lamps,max(lamps*.71,max(.9*contact,tire)));
    }`
 });
}

function halo(){
 const bytes=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
   const x=(i%64-31.5)/32,y=(Math.floor(i/64)-31.5)/32;
   const intensity=Math.max(0,1-Math.hypot(x,y))**3;
   bytes.set([255,255,255,Math.round(255*intensity)],4*i);
 }
 const tex=new T.DataTexture(bytes,64,64);
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

registerSystem({
 id:'motors',
 init(ctx){
  const root=new T.Group();
  root.name='Night couriers';
  ctx.scene.add(root);
  const state=ctx.state.motors={parked:0,probes:0};
  const axis=point(1).sub(point(0));
  const yaw=Math.atan2(axis.x,axis.z);
  const cars=[];
  let probe,camera,geometry,ground,surface,soft,front,back,last='';
  function build(){
   geometry=coupe();
   probe=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
   camera=new T.CubeCamera(.07,58,probe);
   camera.layers.set(ctx.layers.EXTERIOR);
   ground=new T.PlaneGeometry(3,4.42).rotateX(-Math.PI/2);
   surface=pavement();soft=halo();
   const light=c=>new T.SpriteMaterial({map:soft,depthWrite:false,blending:T.AdditiveBlending,color:c,opacity:.52});
   front=light(new T.Color(1.4,1.9,2.3));back=light(new T.Color(2.6,.04,.008));
   for(const [s,sign,direction] of [[24,1,-1],[46,-1,1],[70,1,1]]){
    const car=new T.Mesh(geometry,paint(probe));
    car.name='Courier '+s;
    car.rotation.y=yaw+(direction===1?0:Math.PI);
    const pool=new T.Mesh(ground,surface);pool.position.y=.014;car.add(pool);
    for(const k of [-1,1])for(const d of [-1,1]){
      const flare=new T.Sprite(d>0?front:back);
      flare.position.set(k*.53,d>0?.49:.57,d*1.935);
      flare.scale.set(.93,.52,1);
      car.add(flare);
    }
    car.traverse(m=>m.layers.set(ctx.layers.EXTERIOR));
    cars.push({car,s,sign});root.add(car);
   }
  }
  const liveries=[0xa42624,0x226875,0x82623c,0x253457,0xc7bda2];
  this.update=()=>{
   const {s}=coords(ctx.player.pos);
   const block=quarters.findIndex(q=>Math.abs(s-q-47)<49);
   root.visible=s>3&&block>=0&&!!ctx.state.route&&ctx.player.pos.y>point(0).y-6;
   if(!root.visible){state.parked=0;return;}
   if(!geometry)build();
   let best=Infinity,nearest;
   cars.forEach(({car,s,sign},i)=>{
    car.position.copy(point(quarters[block]+s,sign*30.87));
    car.material.uniforms.enamel.value.set(liveries[(block+i)%liveries.length]);
    const dist=car.position.distanceToSquared(ctx.player.pos);
    if(dist<best){best=dist;nearest=car;}
   });
   state.parked=cars.length;
   const key=block+nearest.name+ctx.state.city?.slot;
   if(last===key||best>24**2)return;
   const market=ctx.scene.getObjectByName('Market quarters');
   if(!market?.getObjectByName('Market fittings '+block))return;
   market.updateWorldMatrix(true,true);
   camera.position.copy(nearest.position);
   camera.position.y+=1.06;
   camera.update(ctx.renderer,market);
   state.probes++;last=key;
  };
  this.dispose=()=>{
   root.removeFromParent();
   for(const o of [geometry,probe,ground,surface,soft,front,back])o?.dispose();
   for(const {car} of cars)car.material.dispose();
   delete ctx.state.motors;
  };
 }
});
