// Original short-wheelbase electric delivery coupe. Local +Z is the nose.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export function coupe(){
 const parts=[];
 const rubber=0x14161b, trim=0x292932, alloy=0xc8bdae, glass=0x10212b;
 const lamp=[7,8,9], red=[7,.04,.015],yellow=[5,.86,.04];
 const white=0xffffff;
 function add(g,c,finish=0){
   if(!g.index)throw Error('Indexed part required');
   g.deleteAttribute('uv');
   const count=g.attributes.position.count,col=new Float32Array(count*3),surface=new Float32Array(count);
   const rgb=Array.isArray(c)?c:new T.Color(c).toArray();
   for(let i=0;i<count;i++)col.set(rgb,i*3);
   surface.fill(Array.isArray(c)?4:finish);
   g.setAttribute('tone',new T.BufferAttribute(col,3));
   g.setAttribute('finish',new T.BufferAttribute(surface,1));
   parts.push(g);
 }
 function box(x,y,z,w,h,d,c,f,rx=0,ry=0,rz=0){
   add(new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),c,f);
 }
 function line(a,b,r,c,f){
   const dir=new T.Vector3().subVectors(b,a);
   add(new T.CylinderGeometry(r,r,dir.length(),6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2),c,f);
 }
 function strip(rows,c,f){
   const points=[],indices=[],n=rows[0].length;
   for(const row of rows)for(const p of row){
     const i=points.length;
     if(i>=n&&i%n)indices.push(i-n-1,i-1,i,i-n-1,i,i-n);
     points.push(p);
   }
   const g=new T.BufferGeometry().setFromPoints(points);
   g.setIndex(indices);g.computeVertexNormals();add(g,c,f);
 }
 const v=(x,y,z)=>new T.Vector3(x,y,z);
 // Variable sections follow the shoulder and cut actual arches out of both wings.
 const shell=[[-1.88,.705,.675],[-1.845,.77,.74],[-1.76,.806,.797],[-1.56,.821,.829],[-.78,.81,.841],[.1,.781,.788],[.8,.748,.771],[1.54,.693,.816],[1.75,.638,.786],[1.84,.585,.724],[1.88,.53,.665]];
 const stations=shell.map(r=>r[0]);
 for(const z of [-1.17,1.18])for(let i=0;i<=18;i++)stations.push(z+.361*Math.cos(i*Math.PI/18));
 function section(z){
   const i=Math.max(1,shell.findIndex(r=>r[0]>=z)),[a,b,c]=shell[i-1],[d,e,g]=shell[i];
   const t=(z-a)/(d-a);
   return [b+(e-b)*t,c+(g-c)*t];
 }
 strip(stations.sort((a,b)=>a-b).map(z=>{
   const [y,w]=section(z), delta=Math.min(Math.abs(z-1.18),Math.abs(z+1.17));
   const low=delta<=.36101?.308+Math.sqrt(Math.max(0,.361**2-delta**2)):.19;
   const half=sign=>[v(sign*w*.73,y-.012,z),v(sign*w*.923,y-.022,z),v(sign*w*.986,y-.056,z),v(sign*w,Math.max(low+.003,y-.114),z),v(sign*(w-.025),low,z)];
   return [...half(-1).reverse(),v(0,y,z),...half(1)];
 }),white,1);
 box(0,.28,0,1.22,.29,3.56,rubber);
 // Curved glasshouse. Opaque pillars interrupt the glazing between doors.
 const canopy=[[-1.42,.795,.711],[-1.25,.923,.697],[-.84,1.225,.628],[-.695,1.278,.612],[-.5,1.30,.609],[.063,1.287,.592],[.188,1.251,.597],[.39,1.112,.631],[.81,.759,.706]];
 const rows=canopy.map(([z,y,w])=>{
   const [base,width]=section(z);
   const half=d=>[v(d*w*.89,y-.018,z),v(d*w,y-.054,z),v(d*(width-.073),base-.028,z)];
   return [...half(-1).reverse(),v(0,y,z),...half(1)];
 });
 strip(rows,glass,2);
 strip(rows.slice(2,7).map(r=>r.slice(1,6).map(p=>p.clone().add(v(0,.012,0)))),white,1);
 for(const d of [-1,1]){
   const edge=d<0?0:6;
   for(let i=1;i<rows.length;i++){
     for(const k of [edge,edge-d])line(rows[i-1][k],rows[i][k],k===edge?.013:.023,k===edge?alloy:white,k===edge?3:1);
   }
   for(const i of [1,4,7])line(rows[i][edge],rows[i][edge-d],i===4?.034:.027,trim,3);
   box(.794*d,.193,0,.07,.109,1.55,trim,3);
   box(.823*d,.225,0,.009,.014,1.54,yellow);
   box(.787*d,.665,-.39,.023,.032,.158,alloy,3);
   box(.802*d,.423,-.551,.021,.449,.012,rubber,0,.18);
   box(.778*d,.418,.603,.014,.415,.013,rubber,0,-.176);
   box(.788*d,.832,.5,.159,.029,.048,trim,3);
   add(new T.SphereGeometry(1,12,8).scale(.098,.049,.069).translate(.852*d,.868,.501),trim,3);
   box(.865*d,.86,.443,.131,.053,.012,alloy,3);
   for(const z of [-1.17,1.18]){
     const axle=(x,r,w,color,f)=>add(new T.CylinderGeometry(r,r,w,32).rotateZ(Math.PI/2).translate(d*x,.318,z),color,f);
     axle(.715,.314,.19,rubber);
     axle(.811,.228,.01,trim,3);
     axle(.82,.161,.008,0x4c4749,3);
     for(const [r,t,x,c,f] of [[.288,.029,.785,rubber,0],[.219,.012,.818,alloy,3],[.246,.003,.811,trim,0]]){
       add(new T.TorusGeometry(r,t,6,36).rotateY(Math.PI/2).translate(x*d,.318,z),c,f);
     }
     for(let j=0;j<10;j++){
       const a=Math.PI*j/5;
       box(.83*d,.318+.132*Math.cos(a),z+.132*Math.sin(a),.018,.167,.025,alloy,3,a+.21);
     }
     axle(.839,.068,.017,trim,3);axle(.849,.034,.011,0xe8a646,3);
     for(let i=0;i<18;i++){
       const arch=a=>v(d*(section(z+.365*Math.cos(a))[1]-.008),.308+.365*Math.sin(a),z+.365*Math.cos(a));
       line(arch(i*Math.PI/18),arch((i+1)*Math.PI/18),.019,trim,3);
     }
   }
 }
 for(const d of [-1,1]){
   const front=d>0;
   box(0,.36,1.832*d,1.43,.355,.099,trim,3);
   box(0,.179,1.803*d,1.525,.067,.166,rubber);
   box(0,.348,1.887*d,1.318,.196,.022,rubber);
   for(let i=-2;i<=2;i++)box(0,.341+.035*i,1.901*d,1.238,.009,.01,trim,3);
   box(0,.37,1.912*d,.331,.101,.014,0xcda551,0);
   for(let i=-3;i<=3;i++)box(.037*i,.37,1.921*d,.014,.042+.021*Math.cos(i*5),.004,rubber);
   if(!front){
     box(0,.58,-1.858,1.399,.229,.059,trim,3);
     box(0,.634,-1.894,1.33,.017,.017,red);
     box(0,.865,-1.666,1.52,.036,.188,trim,3);
   }
   for(const k of [-1,1]){
     if(!front)box(.467*k,.821,-1.647,.023,.123,.102,rubber);
     for(let i=0;i<5;i++)box((.39+i*.067)*k,front?.488:.565,d*1.899,.06,front?.044:.052,.013,front?lamp:red);
     box(.707*k,.415,d*1.888,.026,.083,.021,yellow);
     box(k*.715,.267,d*1.812,.071,.155,.139,white,1);
     box(.751*k,.473,1.729*d,.034,.031,.151,front?yellow:red);
   }
 }
 return mergeGeometries(parts);
}
