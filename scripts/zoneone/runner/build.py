"""blender -b -t 4 -P scripts/zoneone/runner/build.py -- /path/to/output"""
import bpy, math, struct, json, subprocess, sys
from mathutils import Vector
from pathlib import Path
from math import cos,sin,pi
src=Path(__file__).resolve().parent
out=Path(sys.argv[-1])
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def coord(p):return (p[0],-p[2],p[1])
bones={'Pelvis':(0,.925,0),'Spine':(0,1,0),'Skull':(0,1.564,.024)}
parents={'Spine':'Pelvis','Skull':'Spine'}
for key,s in [('L',-1),('R',1)]:
    for base,names,x,ys,zs in [('Pelvis',['Hip','Knee','Ankle'],.1,[.925,.495,.074],[0,.01,-.005]),('Spine',['Shoulder','Elbow','Wrist'],.207,[1.438,1.137,.857],[0,0,0])]:
        for name,y,z in zip(names,ys,zs):
            bones[key+name]=(x*s,y,z)
            parents[key+name]=base
            base=key+name
arm=bpy.data.armatures.new('Runner')
rig=bpy.data.objects.new('KILIMA / Runner',arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
for k,v in bones.items():
    b=arm.edit_bones.new(k)
    b.head=coord(v)
    b.tail=b.head+Vector((0,0,.084))
    if k in parents:b.parent=arm.edit_bones[parents[k]]
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Dry ink / saffron')
mat.use_nodes=True
nodes=mat.node_tree.nodes
att=nodes.new('ShaderNodeVertexColor')
att.layer_name='Ink'
bs=nodes['Principled BSDF']
mat.node_tree.links.new(att.outputs[0],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.93
bs.inputs['Specular IOR Level'].default_value=.07
chunks={}
def mesh(name,verts,faces,color,bone):
    V,F,C,B=chunks.setdefault(section,([],[],[],[]))
    offset=len(V)
    V.extend(coord(p) for p in verts)
    F.extend(tuple(offset+i for i in face) for face in faces)
    C.extend([color]*len(verts) if isinstance(color,(str,int)) else color)
    B.extend([bone]*len(verts) if isinstance(bone,(str,dict)) else bone)
    assert len(V)==len(C)==len(B),name
def oval(name,center,radii,color,bone):
    vs=[];fs=[];n=10
    for j in range(7):
        t=.001+(pi-.002)*j/6
        for i in range(n):
            a=2*pi*i/n
            vs.append(tuple(x+r*v for x,r,v in zip(center,radii,(sin(t)*cos(a),cos(t),sin(t)*sin(a)))))
            k=j*n+i;l=j*n+(i+1)%n
            if j:fs.append((k-n,l-n,l,k))
    mesh(name,vs,fs,color,bone)
def line(name,points,radius,color,bone):
    vs=[];fs=[];n=5;points=list(map(Vector,points))
    if len(points)<2:return
    for j,p in enumerate(points):
        t=(points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized()
        if not j:u=t.orthogonal().normalized()
        v=t.cross(u).normalized();u=v.cross(t).normalized()
        r=radius[j] if isinstance(radius,(list,tuple)) else radius
        for i in range(n):
            a=2*pi*i/n
            vs.append(p+r*(cos(a)*u+sin(a)*v))
            k=j*n+i;l=j*n+(i+1)%n
            if j:fs.append((k-n,l-n,l,k))
    mesh(name,vs,fs,color,bone)
for section in ('portrait','cap','shirt','jeans','shoes'):
    path=src/(section+'.py')
    if path.exists():exec(compile(path.read_text(),str(path),'exec'),dict(globals()))
section='hands'
vs,idx,cs,js,poses=json.loads(subprocess.check_output(['node',str(src/'hands.mjs')]))
mesh('Tape',vs,[idx[i:i+3] for i in range(0,len(idx),3)],cs,js)
def rgb(c):
    n=int(c.strip('#'),16) if isinstance(c,str) else c
    return tuple((n>>i)&255 for i in (16,8,0))
buffers=[([],[]),([],[])]
for k,(V,F,C,B) in chunks.items():
    print('BUILD',k,len(V),len(F))
    g=bpy.data.meshes.new(k);g.from_pydata(V,[],F);g.update()
    obj=bpy.data.objects.new(k,g);scene.collection.objects.link(obj)
    obj.parent=rig
    g.materials.append(mat)
    col=g.color_attributes.new(name='Ink',type='BYTE_COLOR',domain='POINT')
    groups={name:obj.vertex_groups.new(name=name) for name in bones}
    for i,b in enumerate(B):
        if isinstance(b,str):B[i]={b:1}
        for joint,w in B[i].items():groups[joint].add([i],w,'REPLACE')
    col=g.color_attributes["Ink"]
    for i,c in enumerate(C):col.data[i].color_srgb=(*[v/255 for v in rgb(c)],1.)
    obj.modifiers.new('Runner','ARMATURE').object=rig
    if k=='hands':
        obj.shape_key_add(name='Open')
        for nm,ps,w in zip(['Relax','Fist'],poses,[.55,0]):
            key=obj.shape_key_add(name=nm);key.value=w
            for i,p in enumerate(ps):key.data[i].co=coord(p)
        continue
    vertices,faces=buffers[int(k in ['portrait','cap'])]
    offset=len(vertices)
    g.calc_loop_triangles()
    for tri in g.loop_triangles:faces.extend(offset+i for i in tri.vertices)
    for i,p in enumerate(g.vertices):
        weights=sorted(B[i].items(),key=lambda t:-t[1])
        assert len(weights)<=2
        (a,w),(b,_)= (weights+[('Pelvis',0)])[:2]
        x,z,y=p.co
        vertices.append(struct.pack('<3h6B',*[round(v*10000) for v in (x,y,-z)],*rgb(C[i]),list(bones).index(a),list(bones).index(b),round(255*w)))
with (out/'runner.bin').open('wb') as f:
    for vertices,faces in buffers:
        f.write(struct.pack('<II',len(vertices),len(faces)))
        f.write(b''.join(vertices))
        f.write(struct.pack('<%dH'%len(faces),*faces))
scene.render.engine='BLENDER_WORKBENCH'
sh=scene.display.shading
sh.color_type='VERTEX';sh.light='FLAT';sh.show_object_outline=True
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('Paper')
scene.world.color=(.77,.65,.5)
def camera(a):
    bpy.ops.object.camera_add(location=(4*sin(a),-4*cos(a),1.4))
    c=bpy.context.object
    c.rotation_euler=(Vector((0,0,.91))-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.type='ORTHO';c.data.ortho_scale=2.08
    return c
scene.camera=camera(.42)
scene.render.resolution_x=540;scene.render.resolution_y=920;scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        s=area.spaces.active;s.shading.color_type='VERTEX';s.shading.light='FLAT';s.overlay.show_overlays=False;s.region_3d.view_perspective='CAMERA'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'runner.blend'),compress=True)
for nm,angle in [('front',.42),('back',3.55)]:
    scene.camera=camera(angle)
    scene.render.filepath=str(out/(nm+'.png'))
    bpy.ops.render.render(write_still=True)
