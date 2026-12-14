import bpy, bmesh, mathutils, sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[sys.argv.index("--") + 1])
o = next(x for x in bpy.data.objects if x.type == 'MESH')
me = o.data
print('matrix_world', [list(map(lambda v: round(v, 3), r)) for r in o.matrix_world])
for i, m in enumerate(me.materials):
    cols = None
    if m.use_nodes:
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        if bsdf: cols = tuple(round(c, 3) for c in bsdf.inputs['Base Color'].default_value)
    faces = [p for p in me.polygons if p.material_index == i]
    if faces:
        c = sum((p.center for p in faces), mathutils.Vector()) / len(faces)
        mn = [min(p.center[k] for p in faces) for k in range(3)]; mx = [max(p.center[k] for p in faces) for k in range(3)]
    else: c = mn = mx = None
    print('mat', i, m.name, 'color', cols, 'faces', len(faces), 'centre', c and tuple(round(v, 2) for v in c), 'min', mn and [round(v, 2) for v in mn], 'max', mx and [round(v, 2) for v in mx])
print('vgroups', [g.name for g in o.vertex_groups])
print('color attrs', [a.name for a in me.color_attributes])
