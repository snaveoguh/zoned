import * as T from 'three';

// Short tapered tufts inherit the four bone weights at their root.
export function groom(mesh) {
 const src=mesh.geometry.attributes, original=src.position
 const p=new T.Vector3(),n=p.clone(),side=p.clone()
 let seed=37
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const out={position:[],normal:[],skinIndex:[],skinWeight:[]}
 for(let i=0;i<original.count;i++){
 p.fromBufferAttribute(original,i)
 n.fromBufferAttribute(src.normal,i)
 const head=T.MathUtils.smoothstep(p.z,.8,1.2)
 p.x*=1.09+.18*head
 if(p.y<.7)p.addScaledVector(n,.009)
 original.setXYZ(i,p.x,p.y,p.z)
 if(p.y<.22||p.z>1.23||rand()>.74)continue
 side.set(rand()-.5,rand()-.5,rand()-.5).cross(n).normalize().multiplyScalar(.008)
 const len=(.016+rand()*.024)*(1-.55*head)
 for(const s of [-1,1,0]){
 if(s)out.position.push(p.x+side.x*s,p.y+side.y*s,p.z+side.z*s)
 else out.position.push(p.x+n.x*len,p.y+(n.y-.52)*len,p.z+(n.z-.6)*len)
 out.normal.push(n.x,n.y,n.z)
 for(const key of ['skinIndex','skinWeight'])for(let j=0;j<4;j++)out[key].push(src[key].getComponent(i,j))
 }
 }
 const geo=new T.BufferGeometry()
 for(const [key,values] of Object.entries(out))geo.setAttribute(key,new T.BufferAttribute(key==='skinIndex'?new Uint16Array(values):new Float32Array(values),src[key].itemSize))
 const tufts=new T.SkinnedMesh(geo,mesh.material)
 tufts.bind(mesh.skeleton,mesh.bindMatrix);tufts.frustumCulled=false
 tufts.layers.mask=mesh.layers.mask;tufts.receiveShadow=true
 mesh.parent.add(tufts)
}
