"""Optional Cycles product shot, using the exact game exterior."""
import random
from math import radians
random.seed(4)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 20 if variant else 96
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 5
scene.render.resolution_x = 1120
scene.render.resolution_y = 960
scene.render.resolution_percentage = 75 if variant else 100
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Courtyard')
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (.63,.79,1,1)
bg.inputs[1].default_value = .74
stage = node('Courtyard')
pivot = stage
road = finish('studio asphalt','575e62',.78)
nodes = road.node_tree.nodes
links = road.node_tree.links
noise = nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value = 3150
noise.inputs['Detail'].default_value = 4
bump = nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = .35
bump.inputs['Distance'].default_value = .006
links.new(noise.outputs['Fac'], bump.inputs['Height'])
links.new(bump.outputs[0],nodes.get('Principled BSDF').inputs['Normal'])
block(road,(0,-.05,0),(30,.1,30))
concrete = finish('limestone','d5cdbb',.95)
stripe = finish('paint line','f7f1dc',.85)
slats = finish('facade','384749',.52,.3)
for s in sides:
    block(stripe,(1.47*s,.001,.27),(.09,.003,6.45))
    block(stripe,(s*1.24,.0015,-2.91),(.5,.003,.093))
block(concrete,(-5,2.5,0),(.1,5,30))
block(concrete,(0,2.5,6),(30,5,.1))
for i in range(-80,80):
    block(slats,(-4.83,2.55,i*.16),(.21,4.72,.071),.008)
    block(slats,(i*.16,2.55,5.85),(.068,4.72,.21),.008)
for i in range(-10,10):
    block(concrete,(-4.42,.164,i*1.5),(.95,.33,1.49),.015)
    block(concrete,(i*1.5,.164,5.37),(1.49,.33,1.01),.015)
# Indirect softbox reflections in the glass, out of frame.
for loc, size in [((7,3,0),(.1,5,11)), ((0,4,-8),(11,5,.1))]:
    block(stripe,loc,size)
for (parent,mat,name),(verts,faces,_) in parts.items():
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat)
    node(mat.name, parent=stage, mesh=mesh)
for loc, size, energy in [((3.7,5,-3),4,310),((-3,4,2),5,410),((0,6,1),4,170)]:
    light = bpy.data.lights.new('Studio', 'AREA')
    light.energy, light.shape, light.size = energy, 'DISK', size
    soft = node('Softbox',loc,stage,light)
    soft.rotation_euler = (-soft.location).to_track_quat('-Z','Y').to_euler()
sun = bpy.data.lights.new('Sun','SUN')
sun.energy, sun.angle, sun.color = 3.1, radians(3), (1,.83,.64)
node('Sun',(0,5,0),stage,sun).rotation_euler = (-xyz((6,10,-3))).to_track_quat('-Z','Y').to_euler()
camera = node('Product shot',(5.95,2.64,-6.45),stage,bpy.data.cameras.new('Product'))
camera.data.lens = 54
camera.rotation_euler = (xyz((0,.64,-.27))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera = camera
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 92
scene.render.filepath = str(out/(kind+'-studio.webp'))
bpy.ops.render.render(write_still=True)
