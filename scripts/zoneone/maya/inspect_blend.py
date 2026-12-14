import bpy, sys
path = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.open_mainfile(filepath=path)
print('FILE', path)
for o in bpy.data.objects:
    extra = ''
    if o.type == 'MESH':
        me = o.data
        extra = f'verts={len(me.vertices)} polys={len(me.polygons)} mats={[m.name for m in me.materials if m]} uv={[u.name for u in me.uv_layers]} vgroups={len(o.vertex_groups)} dims={tuple(round(d,3) for d in o.dimensions)}'
        mods = [f'{m.type}:{getattr(m, "object", None) and m.object.name}' for m in o.modifiers]
        extra += f' mods={mods}'
    if o.type == 'ARMATURE':
        extra = f'bones={len(o.data.bones)} first={[b.name for b in o.data.bones][:12]}'
    print(' ', o.type, repr(o.name), 'parent=', o.parent and o.parent.name, extra)
for img in bpy.data.images:
    print('  IMG', img.name, img.size[:], img.filepath, 'packed' if img.packed_file else '')
for a in bpy.data.actions:
    print('  ACTION', a.name, a.frame_range[:])
for m in bpy.data.materials:
    print('  MAT', m.name, m.use_nodes)
