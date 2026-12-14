# Render quick workbench previews of every mesh in a .blend: side + three-quarter.
import bpy, sys, math, mathutils
args = sys.argv[sys.argv.index('--') + 1:]
path, out = args[0], args[1]
bpy.ops.wm.open_mainfile(filepath=path)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device='CPU'
sc.cycles.samples=12
sc.cycles.use_denoising=False
world=bpy.data.worlds.new('w'); sc.world=world; world.use_nodes=True; world.node_tree.nodes['Background'].inputs[1].default_value=1.0; world.node_tree.nodes['Background'].inputs[0].default_value=(0.6,0.65,0.7,1)
sun=bpy.data.lights.new('s','SUN'); sun.energy=3; so=bpy.data.objects.new('s',sun); so.rotation_euler=(0.8,0.2,0.6); sc.collection.objects.link(so)
sc.render.resolution_x, sc.render.resolution_y = 640, 480
meshes = [o for o in sc.objects if o.type == 'MESH' and o.visible_get()]
# bounds of all meshes (evaluated)
dg = bpy.context.evaluated_depsgraph_get()
mn = mathutils.Vector((1e9,)*3); mx = mathutils.Vector((-1e9,)*3)
for o in meshes:
    for c in o.bound_box:
        w = o.matrix_world @ mathutils.Vector(c)
        mn = mathutils.Vector(map(min, mn, w)); mx = mathutils.Vector(map(max, mx, w))
ctr = (mn + mx) / 2; size = (mx - mn).length
cam_data = bpy.data.cameras.new('pc'); cam = bpy.data.objects.new('pc', cam_data); sc.collection.objects.link(cam); sc.camera = cam
cam_data.lens = 50
for i, (az, el) in enumerate([(90, 5), (35, 15), (0, 5)]):
    a, e = math.radians(az), math.radians(el)
    d = size * 1.6
    cam.location = ctr + mathutils.Vector((math.cos(a) * math.cos(e) * d, math.sin(a) * math.cos(e) * d, math.sin(e) * d))
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}_{i}.png'
    bpy.ops.render.render(write_still=True)
print('bounds', mn, mx)
