import bpy,numpy as np
bpy.ops.wm.open_mainfile(filepath='./husky.blend')
o=bpy.data.objects['Cube']
bpy.context.view_layer.objects.active=o
o.select_set(True)
o.animation_data_clear()
for m in list(o.modifiers):
 if m.type=='MIRROR':bpy.ops.object.modifier_apply(modifier=m.name)
 else:o.modifiers.remove(m)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.vertex_groups.clear()
o.data.materials.clear()
o.name='Sable'
def shape(x,y,z):
 v=np.interp(y,[-2.42,-1.95,-1.08,.02,1.06,2.69],[-1.48,-1.146,-.435,.08,.74,2.13])
 h=z*.493+max(0,z-2.82)*.32
 if y>0:h-=min(1,y)*.035*min(1,z/2)
 if y>1.2:x*=1.42
 return (x*.47,v,h)
for v in o.data.vertices:v.co=shape(*v.co)
for f in o.data.polygons:f.use_smooth=True
m=o.modifiers.new('silhouette','SUBSURF');m.levels=2
bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.import_scene.gltf(filepath='./skeleton.glb')
arm=next(a for a in bpy.context.scene.objects if a.type=='ARMATURE')
bpy.ops.object.select_all(action='DESELECT')
o.select_set(True);arm.select_set(True);bpy.context.view_layer.objects.active=arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('weights',len(o.vertex_groups),sum(1 for v in o.data.vertices if not v.groups))
bpy.ops.export_scene.gltf(filepath='./body.glb',export_materials='NONE',export_animations=False,export_yup=True,export_rest_position_armature=True)
