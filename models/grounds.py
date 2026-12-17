"""Blender 4.3.2. One vertex-coloured mesh per instanced roadside prop."""
from math import pi, sin, cos, atan2, hypot
from pathlib import Path
import bpy
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
verts, faces, colors = [], [], []
white, steel, dark, glass = 'f1efe3', '859aa2', '29414c', '547884'
red, gold, teal = 'c25538', 'edb245', '15675f'


def face(points, color):
    start = len(verts)
    verts.extend((x, -z, y) for x,y,z in points)
    faces.append(tuple(range(start,len(verts))))
    rgb = tuple(int(color[i:i+2],16)/255 for i in (0,2,4)) + (1,)
    colors.extend([rgb]*len(points))


def box(col,x,y,z,w,h,d,roll=0,pitch=0):
    rotation = Euler((pitch,0,roll)).to_matrix()
    corners = [Vector((x,y,z))+rotation@Vector((w*i/2,h*j/2,d*k/2))
               for k in [-1,1] for j in [-1,1] for i in [-1,1]]
    for ids in [(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(2,6,7,3),(0,1,5,4)]:
        face([corners[i] for i in ids],col)


def lathe(col,x,z,y,r,h,r2,n=16):
    def row(i,v):
        a=i*2*pi/n
        radius = r2 if v else r
        return (x+radius*cos(a),y+h*v,z+radius*sin(a))
    for i in range(n):
        face([row(i,0),row(i,1),row(i+1,1),row(i+1,0)],col)
    face([row(i,1) for i in reversed(range(n))],col)


def bake(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    layer = mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for i,c in enumerate(colors):
        layer.data[i].color_srgb = c
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    verts.clear()
    faces.clear()
    colors.clear()


box(dark,0,.034,0,.46,.068,.46)
for y,a,h,b,col in [(.068,.183,.24,.131,'f26429'),(.308,.131,.096,.11,white),
                     (.404,.11,.104,.087,'f26429'),(.508,.087,.1,.066,white),(.608,.066,.12,.042,'f26429')]:
    lathe(col,0,0,y,a,h,b)
bake('cone')

# Examiner's pavilion with external aluminium sunshade, glazing and handrails.
box('dcd9c8',0,1.48,0,9.2,2.96,4.5)
for i in range(-4,5):
    box(dark,i,1.75,2.27,.96,1.76,.12)
    box(glass,i,1.75,2.35,.87,1.64,.05)
    box('a1c2cb',i,2.22,2.386,.87,.095,.035)
box(teal,0,.52,2.32,9.28,.24,.18)
box(dark,0,3.19,.65,10.5,.3,6.42)
box(gold,0,3.39,.65,10.55,.13,6.5)
for x in [-4.6,4.6]:
    box(white,x,1.5,3.47,.17,3,.17)
    for z in [-1.5,0,1.5]:
        box(glass,x,1.75,z,.06,1.65,1.22)
for i in range(-23,24):
    box(white,i*.21,2.95,3.18,.063,.2,1.54)
box(steel,0,.11,2.9,10.3,.22,2.5)
for x in [-3.4,3.4]:
    box('a58158',x,.55,3,2,.11,.45)
    for dx in [-.81,.81]:
        box(dark,x+dx,.4,3,.061,.43,.32)
bake('pavilion')

# Balcony facade, glazed storefront and retractable striped canopy.
box('cabfaa',0,6.4,0,10,12.8,7)
for y in [3.4,6.57,9.74,12.91]:
    box(white,0,y,0,10.24,.27,7.24)
for y in [4.94,8.11,11.28]:
    for x in [-3.56,0,3.56]:
        box(dark,x,y,3.55,2.37,2.16,.12)
        for s in [-1,1]:
            box(glass,x+s*.56,y,3.63,1.04,1.99,.05)
            box(glass,s*5,y,x,.08,1.96,1.68)
        box(white,x,y-1.1,4,2.81,.16,1.16)
        box(dark,x,y-.21,4.57,2.83,.071,.08)
        for i in range(-5,6):
            box(steel,x+i*.27,y-.65,4.57,.04,.91,.04)
for i in range(-4,5):
    box(dark,i*1.09,1.46,3.54,1.065,2.92,.14)
    box('476371',i*1.09,1.45,3.64,.98,2.56,.07)
    box('ffe5a8',i*1.09,2.49,3.69,.93,.055,.04)
for i in range(21):
    col = red if i%2==0 else white
    box(col,(i-10)*.46,2.91,4.34,.46,.08,1.72,pitch=.23)
    box(col,(i-10)*.46,2.58,5.17,.46,.28,.06)
box(steel,2,13.4,-1,3.1,.8,2.52)
lathe(steel,-3,0,13,.92,1.87,.92)
bake('arcade')

box('f4dfa7',0,1.88,0,8.3,3.76,5.8)
for s in [-1,1]:
    face([(-4.15*s,3.75,2.9*s),(4.15*s,3.75,2.9*s),(0,6,2.9*s)],'f4dfa7')
    slope=-s*atan2(2.25,4.15)
    box(red,2.32*s,4.74,0,hypot(4.64,2.52),.22,6.84,roll=slope)
    for i in range(-12,13):
        box('953d30',2.32*s,4.865,i*.28,5.27,.054,.054,roll=slope)
    for z in [-2,0,2]:
        box(teal,4.15*s,1.9,z,.08,1.35,.96)
    box(white,2.59*s,1.95,2.93,1.86,1.75,.1)
    box(glass,2.59*s,1.95,3.01,1.67,1.54,.08)
    for x in [-1,1]:
        box(teal,2.59*s+x*1.15,1.95,3.02,.48,1.68,.08)
    box(white,2.59*s,1.95,3.08,.07,1.54,.06)
    box(white,2.59*s,1.95,3.08,1.67,.07,.06)
box(teal,0,1.22,2.94,1.25,2.44,.13)
box('bc7850',-2.84,4.79,-.8,.74,2.39,.72)
box(dark,-2.84,6,-.8,.93,.19,.9)
bake('cottage')

for x in [-1.95,0,1.95]:
    box('aa7547',x,.63,0,.145,1.26,.16)
for y in [.49,1.05]:
    box('d0a766',0,y,.11,4,.14,.085)
bake('fence')

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets'/'grounds.glb'),
                          export_format='GLB',export_vertex_color='ACTIVE',export_yup=True)
