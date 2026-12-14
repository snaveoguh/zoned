// Offline only. Run in Node 22 with three@0.183.1 to emit sentinel.glb.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend();}
};
const root = new T.Group(), surface=new T.MeshStandardMaterial({vertexColors:true});
const black=0x181c20,steel=0x6f7676,rubber=0x101216,ivory=0xbab7a6,red=0xce4219,light=0xd0c7ac;
const half=Math.PI/2;
let list=[];
function part(geo,color,x,y,z,rx=0,ry=0,rz=0){
 if(geo.index)geo=geo.toNonIndexed();
 geo.rotateX(rx); geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
 const tones=[],c=new T.Color(color);
 for(let i=0;i<geo.attributes.position.count;i++)tones.push(c.r,c.g,c.b);
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
 geo.deleteAttribute('uv');list.push(geo);
}
function plate(c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
 part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
}
function pin(c,x,y,z,r,h,axis='x',n=16){
 part(new T.CylinderGeometry(r,r,h,n),c,x,y,z,axis==='z'?half:0,0,axis==='x'?half:0);
}
function finish(name){
 const mesh=new T.Mesh(mergeGeometries(list),surface);mesh.name=name;root.add(mesh);list=[];
}
function gear(x,y,z,r){
 pin(rubber,x,y,z,r,.108);
 pin(steel,x,y,z,r*.88,.115);
 pin(black,x,y,z,r*.78,.12);
 pin(ivory,x,y,z,r*.58,.125);
 pin(black,x,y,z,r*.38,.129,'x',8);
 pin(steel,x,y,z,r*.15,.13,'x',6);
 for(let j=0;j<6;j++)pin(black,x,y+r*.485*Math.cos(j*Math.PI/3),z+r*.485*Math.sin(j*Math.PI/3),.005,.128,'x',6)
}
plate(black,0,.008,0,.362,.246,.93,.069);
plate(rubber,0,-.096,-.076,.31,.135,.58,.04);
plate(steel,0,.104,.016,.362,.093,.788,.028);
plate(ivory,0,.135,.262,.389,.107,.33,.044,-.11);
plate(ivory,0,.135,-.199,.39,.111,.46,.041,.08);
plate(black,0,.172,-.14,.236,.044,.411,.018);
for(let i=0;i<11;i++)plate(steel,0,.197,-.30+i*.029,.194,.015,.01,0,.35)
for(const s of [-1,1]){
 for(const e of [-1,1]){
 pin(steel,s*.19,0,e*.32,.111,.091);
 pin(black,s*.215,0,e*.32,.099,.074);
 plate(black,s*.158,.181,.323*e,.044,.047,.218,.014);
 for(const dz of [-.065,.065])pin(steel,s*.158,.204,.323*e+dz,.009,.007,'y',6)
 }
 plate(ivory,s*.176,.015,0,.053,.192,.355,.021);
 plate(red,s*.203,.055,-.101,.005,.096,.094,0,-.35);
 for(let i=0;i<7;i++)plate(black,s*.204,.03,.005+i*.022,.006,.098,.012,0,-.23);
 for(const y of [-.035,-.059])pin(steel,s*.211,y,.004,.009,.34,'z',8)
 for(const z of [-.136,.132])plate(black,s*.219,-.045,z,.012,.051,.024);
 for(const z of [-.39,-.353])pin(black,s*.117,.286,z,.009,.197,'y',8);
 plate(red,s*.118,.053,-.459,.077,.032,.023,.008)
}
pin(black,0,.176,.362,.14,.119,'y');
pin(steel,0,.236,.362,.129,.021,'y');
finish('Keel');

plate(black,0,0,.041,.329,.235,.36,.059);
plate(steel,0,.004,.179,.303,.198,.134,.035);
plate(rubber,0,.003,.21,.289,.177,.088,.03);
plate(ivory,0,.103,.053,.364,.074,.411,.034,-.056);
plate(red,0,.14,.079,.044,.004,.283,0,-.056);
for(const s of [-1,1]){
 plate(ivory,s*.162,.019,.071,.051,.166,.239,.024);
 plate(black,s*.17,.149,-.012,.033,.139,.049,.012,-.32,0,-.13*s);
 for(let i=0;i<4;i++)plate(black,s*.189,.026,.044+i*.031,.006,.081,.013,0,-.37);
 pin(steel,s*.17,-.038,-.059,.044,.057);
 pin(black,s*.19,-.038,-.059,.034,.023);
}
for(const [x,y,r] of [[-.033,0,.079],[.086,.032,.032],[.086,-.04,.024]]){
 pin(steel,x,y,.266,r,.028,'z',24);
 pin(black,x,y,.278,r*.9,.035,'z',24);
 pin(0x364044,x,y,.297,r*.76,.009,'z',24);
 pin(rubber,x,y,.304,r*.62,.008,'z',24);
}
finish('Scanner');

gear(0,0,0,.104);
plate(black,0,-.187,0,.086,.342,.133,.038);
plate(ivory,0,-.187,-.007,.101,.215,.151,.026);
plate(red,0,-.244,-.007,.103,.044,.153,.006);
for(let i=0;i<4;i++)plate(black,0,-.115-i*.021,-.021,.104,.009,.078,0,-.15);
for(const s of [-1,1]){
 pin(steel,s*.033,-.18,.082,.011,.179,'y',8);
 pin(black,s*.033,-.26,.082,.016,.111,'y',8);
}
gear(0,-.38,0,.076);
finish('Femur');

plate(black,0,-.183,-.011,.054,.351,.068,.019);
plate(steel,0,-.106,-.036,.069,.155,.052,.013);
pin(steel,0,-.192,.048,.016,.271,'y');
pin(black,0,-.108,.048,.026,.146,'y');
for(let i=0;i<8;i++)pin(rubber,0,-.215+i*.009,.048,.024,.005,'y',10)
plate(ivory,0,-.292,.009,.073,.092,.102,.018);
plate(red,0,-.313,.009,.074,.013,.104);
pin(black,0,-.38,0,.044,.082);
pin(steel,0,-.38,0,.023,.089,'x',8);
finish('Tibia');

plate(rubber,0,-.029,.016,.126,.068,.19,.026);
plate(steel,0,.001,.043,.092,.038,.132,.012);
for(let i=0;i<4;i++)plate(black,0,-.056,-.044+i*.044,.132,.015,.021);
finish('Sole');
writeFileSync('sentinel.glb',new Uint8Array(await new GLTFExporter().parseAsync(root,{binary:true})));
