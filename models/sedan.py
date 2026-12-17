"""Author the two runtime GLBs in Blender. Run via npm run build:models."""
import json
import sys
from collections import defaultdict
from math import cos, sin, pi, sqrt, copysign
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

spec = json.loads(sys.argv[sys.argv.index('--') + 1])
car, cabin, bounds = spec['car'], spec['cabin'], spec['bounds']
out = Path(__file__).resolve().parents[1] / 'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
sides = (-1, 1)


def xyz(p):
    """Design in game axes (Y up, -Z forward), model in Blender's Z up."""
    x, y, z = p
    return Vector((x, -z, y))


def color(hexcode):
    def linear(v):
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(linear(int(hexcode[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


def finish(name, rgb, rough=.5, metal=0, coat=0, light=None, power=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = color(rgb)
    shader = mat.node_tree.nodes.get('Principled BSDF').inputs
    shader['Base Color'].default_value = mat.diffuse_color
    shader['Metallic'].default_value = metal
    shader['Roughness'].default_value = rough
    shader['Coat Weight'].default_value = coat
    shader['Coat Roughness'].default_value = .16
    if light:
        shader['Emission Color'].default_value = color(light)
        shader['Emission Strength'].default_value = power
    return mat


variant = spec.get('variant')
kind = variant['id'] if variant else 'sedan'
paint = finish('body-paint', variant['paint'][1:] if variant else '176371', .235, .5, .82)
glass = finish('solar-glass', '142938', .125, .41, .85)
onyx = finish('piano-black', '101419', .25, .31)
tire = finish('rubber', '17191d', .89)
metal = finish('machined-alloy', 'c5cdd0', .24, .78)
steel = finish('graphite-alloy', '53606a', .34, .6)
led = finish('daylight', 'ecfaff', .23, .2, light='c4eaff', power=1.3)
red = finish('tail-lens', 'af1023', .24, .15, .6, 'ff121b', 1)
amber = finish('signal-lens', '9b5d24', .25, .28, .6, 'ff8b11', 1)
white = finish('backup-lens', 'd5dee1', .19, .25, .5, 'f6ffff', 1)
leather = finish('nappa', '262d35', .62)
pad = finish('soft-touch', '353f48', .78)
seats = finish('saddle', '824930', .62)
insert = finish('perforated-suede', '5f392c', .91)
liner = finish('headlining', '9a9b96', .91)
thread = finish('stitch', 'c1ab8a', .78)
accent = finish('guide', '78d7ce', .32, .22, light='53c6b7', power=.23)
mark = finish('index', 'e1ab59', .4, .2)

# Batch rigid surfaces by material. Separate movable parents and lamp lenses.
parts = defaultdict(lambda: ([], [], []))


def node(name, pos=(0, 0, 0), parent=None, mesh=None):
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz(pos)
    return obj


def start(name):
    global root, pivot
    root = pivot = node('sedan-' + name)
    root['car'] = car
    root['units'] = 'metres'
    root['forward'] = '-Z'
    return root


def geo(mat, points, faces, smooth=False, name=''):
    verts, polys, shading = parts[pivot, mat, name]
    base = len(verts)
    verts.extend(xyz(p) for p in points)
    for f in faces:
        polys.append(tuple(base + i for i in f))
        shading.append(smooth)


def strip(mat, rows, smooth=True, name='', closed=False):
    n = len(rows[0])
    faces = []
    for j in range(len(rows)-1):
        for i in range(n if closed else n-1):
            k = (i+1) % n
            faces.append((j*n+i, j*n+k, (j+1)*n+k, (j+1)*n+i))
    geo(mat, [p for row in rows for p in row], faces, smooth, name)


def block(mat, p, size, bevel=0, segments=2, angle=0, name=''):
    """Bevel in object space, keep planar faces flat."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(a*b for a, b in zip(v.co, size))
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges)+list(bm.verts), offset=min(bevel, min(size)*.49),
                        segments=segments, profile=.5, affect='EDGES', clamp_overlap=True)
    bm.verts.index_update()
    points = [(p[0]+v.co.x*cos(angle)-v.co.y*sin(angle),
               p[1]+v.co.x*sin(angle)+v.co.y*cos(angle), p[2]+v.co.z) for v in bm.verts]
    geo(mat, points, [[v.index for v in f.verts] for f in bm.faces], bevel > 0, name)
    bm.free()


def tube(mat, path, r, n=6, name=''):
    rows = []
    normal = None
    for i, p in enumerate(path):
        tangent = (Vector(path[min(i+1, len(path)-1)]) - Vector(path[max(i-1, 0)])).normalized()
        if normal is None:
            normal = tangent.orthogonal()
        across = tangent.cross(normal).normalized()
        normal = across.cross(tangent)
        rows.append([Vector(p)+r*(cos(a)*normal+sin(a)*across) for a in angles(n)])
    strip(mat, rows, True, name, True)


def angles(n):
    return [2*pi*i/n for i in range(n)]


def export():
    for (parent, mat, name), (verts, faces, shading) in parts.items():
        label = name or mat.name + '-parts'
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mat)
        mesh.polygons.foreach_set('use_smooth', shading)
        mesh.update()
        node(label, parent=parent, mesh=mesh)
    parts.clear()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [root] + list(root.children_recursive):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=str(out / (root.name+'.glb')), export_format='GLB',
                              use_selection=True, export_extras=True, export_texcoords=False,
                              export_yup=True, export_cameras=False, export_lights=False)


def width(z):
    return spec['profile'][round((z+2.2)*100)]


def interp(z, keys):
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if z <= b:
            return x + (y-x)*(z-a)/(b-a)
    return keys[-1][1]


def belt(z):
    return interp(z, [(-2.2,.624),(-2.12,.697),(-1.78,.756),(-1.05,.821),
                      (-.6,.842),(.6,.88),(1.63,.914),(2.07,.867),(2.2,.81)])


def coachwork():
    # Longitudinal stations share the hood, flanks and rolled wheel arches.
    zs = [-2.2,-2.18,-2.12,-2.05,-1.9,-1.78,-.91,-.7,-.4,0,.48,.84,
          1.72,1.86,2,2.07,2.14,2.18,2.2]
    for axle in axles:
        zs.extend(axle + .351*cos(a*pi/14) for a in range(15))
    zs = sorted(set(zs))
    for s in sides:
        rows = []
        for z in zs:
            h, w = belt(z), width(z)
            dz = min(abs(z-a) for a in axles)
            low = .317 + sqrt(max(0, .351**2-dz**2)) if dz <= .35101 else .178
            rows.append([(s*(w+x), low + (h-low)*v, z) for x,v in
                         [(-.044,0),(-.013,.09),(-.026,.19),(-.003,.68),
                          (0,.78),(-.008,.82),(-.017,.96),(-.04,1)]])
        strip(paint, rows)
        for a in axles:
            arch = [[(s*x,.317+r*sin(t),a+r*cos(t)) for x,r in
                     [(.637,.346),(.862,.346),(.889,.357),(.887,.372),(.873,.387)]]
                    for t in [pi*i/20 for i in range(21)]]
            strip(tire, [row[:2] for row in arch])
            strip(paint, [row[1:] for row in arch])
        for z in ([-.93,.51] if kind=='coupe' else [-.93,.146,.885]):
            tube(onyx, [(s*x,h,z+shift) for x,h,shift in
                        [(.877,.24,0),(.868,.31,0),(.89,.64,.012),(.886,belt(z)-.04,0),
                         (.849,belt(z),-.02)]],.004,4)
        for z in ([.322] if kind=='coupe' else [-.045,.731]):
            block(onyx,(s*.873,.739,z),(.024,.039,.188),.011)
            block(metal,(s*.889,.741,z),(.022,.022,.162),.009)
        block(onyx,(s*.853,.194,0),(.064,.075,1.89),.018)
        block(steel,(s*.884,.208,0),(.009,.013,1.80))
    block(tire,(0,.23,0),(1.36,.16,4.09),.055)
    # Horizontal crown on the hood and boot.
    strip(paint, [[((width(z)-.04)*t, belt(z)+.039*(1-t*t),z)
                   for t in [-1,-.91,-.82,-.74,-.46,0,.46,.74,.82,.91,1]] for z in zs])
    for s in sides:
        tube(paint,[(s*(.51+.08*(z+2.12)),belt(z)+.017,z) for z in zs if -2.12<=z<=-1],.005)
    for end in sides:
        z = end*2.2
        w, h = width(z), belt(z)
        strip(paint, [[(x*size,y,z) for x in [-1,-.94,0,.94,1]]
                      for size,y in [(w-.044,.178),(w-.008,.35),(w,.53),(w-.04,h)]],False)
        strip(paint, [[((w-.04)*t,h+v*(1-t*t),z) for t in [-1,-.82,-.46,0,.46,.82,1]]
                      for v in [0,.039]],False)
        block(onyx,(0,.188,end*2.175),(1.41,.093,.05),.017)
        block(steel,(0,.176,end*2.197),(1.36,.015,.006))
        plate_z = 2.207 if end > 0 else 2.213
        block(steel,(0,.445,end*plate_z),(.475,.127,.012),.005)
        block(liner,(0,.445,end*(plate_z+.004)),(.449,.103,.005),.003)
        for j in [-3,-2,-1,1,2,3]:
            block(onyx,(j*.046,.445,end*(plate_z+.008)),(.021,.059,.003))
    # Grille and layered lamps have separate faces for the active emitters.
    block(onyx,(0,.364,-2.196),(.916,.226,.025),.011)
    for i in range(-9,10):
        block(steel,(i*.046,.357,-2.209),(.009,.19,.006))
    block(onyx,(0,.583,-2.195),(1.4,.116,.024),.01)
    block(onyx,(0,.713,2.196),(1.415,.135,.023),.01)
    block(red,(0,.745,2.208),(.727,.011,.004))
    block(metal,(0,.594,-2.208),(.104,.012,.008))
    block(metal,(0,.572,-2.208),(.06,.01,.008))
    for s in sides:
        for end in sides:
            block(amber,(s*.657,.586 if end<0 else .689,end*2.209),
                  (.088,.028,.006), name=f'indicator-{s}-{end}')
            block(onyx,(s*.583,.312,end*2.196),(.214,.1,.023),.01)
        block(led,(s*.504,.617,-2.21),(.35,.015,.009))
        block(led,(s*.665,.596,-2.21),(.016,.062,.009),angle=-s*.39)
        for i in range(3):
            block(steel,(s*(.395+.078*i),.576,-2.209),(.064,.049,.008))
            block(led,(s*(.395+.078*i),.576,-2.214),(.043,.021,.005))
        block(white,(s*.404,.689,2.211),(.121,.025,.007),name=f'reverse-{s}')
        name = f'brake-{s}'
        for y,x,w in [(.744,.531,.354),(.709,.552,.134),(.68,.553,.104)]:
            block(red,(s*x,y,2.211),(w,.021,.007),name=name)
        block(red,(s*.613,.326,2.21),(.13,.019,.007),name=name)
        for end in sides:
            z = end*2.2
            h = .6 if end<0 else .741
            strip(onyx if end<0 else red,
                  [[(s*x,h+dy,z-end*dz) for dy in [-.051,.025]]
                   for x,dz in [(width(z)-.017,0),(width(z-end*.16)-.01,.16),
                                (width(z-end*.266)-.014,.266)]])


def glazing():
    # z, window half-width, cantrail half-width, upper edge height
    sections = [(-1.1,.79,.786,.841),(-1.035,.795,.751,.924),
                (-.81,.804,.708,1.105),(-.48,.808,.658,1.319),
                (-.34,.811,.639,1.36),(-.19,.812,.628,1.385),
                (.045,.811,.626,1.401),(.152,.81,.628,1.402),
                (.506,.808,.639,1.385),(.715,.802,.65,1.356),
                (.88,.796,.658,1.296),(1.12,.79,.68,1.183),
                (1.392,.776,.71,1.035),(1.59,.761,.752,.928)]
    for s in sides:
        rows = []
        for z,x,w,y in sections:
            low = belt(z)-.006
            rows.append([(s*x,low,z),(s*(x*.58+w*.42+.012),low*.58+y*.42,z),(s*w,y,z)])
        for i in range(len(rows)-1):
            mat = paint if i in (0,1,10,11,12) else onyx if i==6 else glass
            strip(mat,rows[i:i+2])
        for k in (0,2):
            path = [row[k] for row in rows]
            tube(onyx,path,.024)
            tube(metal,[(x+s*.021,y,z) for x,y,z in path],.007)
        for i in [2,6,7,10,11]:
            tube(onyx,rows[i],.014)
        tube(paint,[row[-1] for row in rows],.027,8)
        wing(s)
    crown = [[(w*t,y+.033*(1-t*t),z) for t in [-1,-.92,-.73,-.46,0,.46,.73,.92,1]]
             for z,x,w,y in sections]
    strip(glass, crown[:5])
    strip(paint, crown[4:10])
    strip(glass, crown[9:])
    for index in [0,4,9,13]:
        tube(onyx, crown[index],.012)
    for s in sides:
        tube(paint,[row[0 if s<0 else -1] for row in crown[:5]],.035)
        tube(paint,[row[0 if s<0 else -1] for row in crown[9:]],.035)


def wing(s):
    tube(onyx,[(s*.775,.88,-.585),(s*.86,.928,-.593),(s*.967,.958,-.59)],.028,8)
    block(paint,(s*.984,.98,-.591),(.222,.14,.177),.057,3)
    block(onyx,(s*.984,.98,-.512),(.207,.126,.036),.017)
    block(glass,(s*.984,.98,-.496),(.181,.104,.006))
    block(metal,(s*.985,.968,-.679),(.129,.011,.006))


def wheel(s):
    def lathe(mat, profile, count=32):
        strip(mat,[[(x*s, r*cos(t), r*sin(t)) for t in angles(count)] for x,r in profile],
              closed=True)
    lathe(tire,[(-.099,.203),(-.098,.282),(-.072,.317),(.071,.317),(.096,.294),
                (.102,.249),(.099,.213),(.091,.201),(-.099,.203)])
    lathe(onyx,[(.075,.001),(.075,.203),(.087,.207),(.089,.001)])
    lathe(metal,[(.094,.194),(.104,.201),(.104,.215),(.092,.215)])
    lathe(onyx,[(.091,.001),(.091,.151),(.094,.151),(.094,.001)],24)
    lathe(metal,[(.101,.001),(.101,.047),(.114,.046),(.114,.001)],16)
    lathe(onyx,[(.115,0),(.115,.024)],16)
    for t in angles({'coupe':9, 'wagon':7, 'hatch':4, 'van':6, 'pickup':6}.get(kind,5)):
        for sign in sides:
            strip(metal,[[(s*x,r*cos(t+sign*a),r*sin(t+sign*a))
                          for a,x in [(angle-w,.097),(angle-w,.109),(angle+w,.11),(angle+w,.098)]]
                         for r,angle,w in [(.036,.18,.23),(.09,.145,.125),(.207,.284,.062)]])


axles = [car['length']/2 - car['rear'] - offset for offset in [car['wheelbase'], 0]]
exterior = start('exterior')
coachwork()
if variant:
    exec(Path(__file__).with_name('coachwork.py').read_text())
    custom_roof(kind)
else:
    glazing()
for s in sides:
    for end,z in zip(('front','rear'),axles):
        side = 'left' if s < 0 else 'right'
        pivot = node(f'{end}-wheel-{side}', (s*car['track']/2,.317,z),root)
        wheel(s)
# Keep lenses and trim flush with the 4.4 m bumper envelope.
half_length = car['length']/2
for (parent,mat,label),(points,_,_) in parts.items():
    if parent == root:
        for v in points:
            if abs(v.y) > 1.9:
                limit = 2.2225 if v.y > 0 else 2.2165
                v.y = copysign(1.9 + (abs(v.y)-1.9)*(half_length-1.9)/(limit-1.9), v.y)
if variant:
    fit_platform(variant)
export()


# Interior shell. The seat, door and instrument details are independent
# of the continuous light-tight panels underneath them.
def tub():
    h = bounds['halfWidth']
    rf, rr = bounds['roofFront'], bounds['roofRear']
    roof = bounds['roof']
    block(tire,(0,bounds['floor'],.065),(1.62,.08,2.35))
    block(tire,(0,.61,bounds['front']),(1.62,.64,.078))
    block(leather,(0,.58,bounds['rear']),(1.62,.61,.08))
    block(liner,(0,roof+.03,(rf+rr)/2),(1.29,.064,rr-rf+.08),.024)
    block(leather,(0,.876,1.128),(1.545,.055,.14),.02)
    block(leather,(0,.444,.06),(.242,.26,1.67),.046)
    for s in sides:
        x = s*h
        block(leather,(x,.59,.065),(.07,.59,2.26))
        # Three tapered pillars with soft inner trim and black glass seals.
        for z0,z1,r in [(-1.015,rf,.048),(.356,.374,.061),(1.15,rr,.106)]:
            path = [(x,.857,z0),(s*.707,1.12,(z0+z1)*.5),(s*.621,roof+.008,z1)]
            tube(onyx,path,r+.009,10)
            tube(liner,[(px-s*.023,y,z) for px,y,z in path],r,10)
        tube(liner,[(s*.61,roof-.008,rf),(s*.62,roof-.008,rr)],.037,8)
        block(onyx,(s*.735,.877,.065),(.067,.039,2.15),.016)
        for z, length in [(-.313,1.267),(.751,.734)]:
            block(pad,(s*.719,.815,z),(.078,.11,length),.031)
            block(seats,(s*.708,.702,z),(.074,.18,length-.014),.035)
            block(metal,(s*.671,.772,z),(.017,.011,length-.045),.004)
            block(accent,(s*.67,.76,z),(.006,.004,length-.045))
            block(leather,(s*.664,.621,z+.04),(.176,.104,length*.76),.038)
            block(onyx,(s*.666,.712,z-.018),(.036,.052,.221),.014)
            block(metal,(s*.647,.72,z-.016),(.027,.025,.164),.009)
            block(onyx,(s*.63,.675,z+.06),(.055,.019,.139),.007)
            for i in range(4 if s<0 and z<0 else 1):
                block(steel,(s*.631,.686,z+.017+.028*i),(.034,.006,.017))
        # Belt webbing and roof grab handles.
        tube(tire,[(s*.623,1.267,.367),(s*.654,.719,.319),(s*.635,.365,.384)],.017)
        tube(pad,[(s*.585,1.337,z) for z in [-.13,.07]],.017)
        wing(s)
        node('mirror-left' if s<0 else 'mirror-right',(s*.984,.98,-.492),root)


def upholstery():
    for s in sides:
        x = s*.4
        block(seats,(x,.493,.153),(.47,.155,.52),.067,3)
        block(insert,(x,.564,.145),(.34,.034,.403),.016)
        # Wrap-around bolsters flank the slightly reclined centre section.
        rows = []
        for y,w,z in [(.488,.192,.378),(.541,.215,.39),(.672,.209,.408),
                      (.89,.211,.453),(.979,.192,.477),(1.019,.145,.491)]:
            rows.append([(x+w*u,y,z+dz) for u,dz in
                         [(-1,.064),(-1,-.051),(-.91,-.086),(-.74,-.069),(-.64,-.024),
                          (0,-.011),(.64,-.024),(.74,-.069),(.91,-.086),(1,-.051),(1,.064)]])
        strip(seats,rows,closed=True)
        for row in (rows[0],rows[-1]):
            geo(seats,row,[range(len(row))])
        for k in [3,7]:
            tube(thread,[row[k] for row in rows],.0017,4)
        for i in range(6):
            block(insert,(x,.634+i*.048,.384+i*.009),(.26,.045,.022),.01)
        for dx in [-.064,.064]:
            tube(metal,[(x+dx,1,.491),(x+dx,1.113,.543)],.008,8)
        block(seats,(x,1.155,.561),(.231,.197,.14),.057,4)
        block(insert,(x,1.148,.495),(.2,.132,.028),.013)
        block(onyx,(x-s*.251,.552,.307),(.04,.087,.049),.011)
        block(red,(x-s*.251,.596,.307),(.028,.006,.033))
    block(seats,(0,.484,.854),(1.423,.182,.439),.066,3)
    block(seats,(0,.713,1.055),(1.426,.414,.169),.069,3)
    for x in [-.46,0,.46]:
        block(insert,(x,.732,.976),(.353,.292,.037),.017)
        for i in range(4):
            block(seats,(x,.643+i*.053,.956),(.297,.004,.007))
        block(seats,(x,.965,1.06),(.241,.136,.124),.05,3)
        for dx in [-.151,.151]:
            tube(thread,[(x+dx,.611,.956),(x+dx,.856,.956)],.002,4)
    block(pad,(0,.586,.168),(.218,.181,.425),.044)
    block(leather,(0,.675,.192),(.221,.058,.334),.027)


def dash():
    # Padded brow tapers into a recessed cluster instead of a vertical slab.
    strip(pad,[[(x,y-.015*x*x,z+.029*x*x) for z,y in
                [(-1.05,.933),(-.972,.946),(-.831,.926),(-.738,.912),(-.675,.867),(-.659,.732)]]
               for x in [-.77,-.55,-.3,0,.3,.55,.77]])
    block(leather,(0,.615,-.566),(1.535,.291,.49),.05)
    for x,w in [(-.715,.117),(.337,.85)]:
        block(leather,(x,.798,-.576),(w,.194,.419),.034)
        block(pad,(x,.862,-.557),(w,.079,.391),.031)
        block(steel,(x,.814,-.363),(w,.026,.022),.009)
        block(accent,(x,.799,-.354),(w,.004,.009))
        tube(thread,[(x-w*.46,.894,-.389),(x+w*.46,.894,-.389)],.0016,5)
    block(onyx,(-.4,.878,-.69),(.563,.21,.073),.028,3)
    block(steel,(-.4,.88,-.658),(.512,.179,.016),.007)
    block(onyx,(-.4,.882,-.652),(.504,.17,.011),.005)
    node('instrument-display',(-.4,.884,-.645),root)
    for z,w,y in [(-.811,.27,.97),(-.754,.283,.997),(-.646,.285,1.002),
                  (-.595,.276,.994),(-.575,.264,.979)]:
        row = [(-.4+t*w,y-.099*t**4,z) for t in [i/12 for i in range(-12,13)]]
        if z == -.811:
            rows = []
        rows.append(row)
    strip(leather,rows)
    tube(thread,rows[-2],.0016,4)
    tube(onyx,rows[-1],.007)
    block(leather,(-.4,.726,-.514),(.59,.103,.347),.026)
    block(onyx,(-.4,.809,-.455),(.129,.14,.241),.041)
    for x,w in [(-.708,.114),(-.027,.128),(.156,.136),(.645,.173)]:
        block(steel,(x,.751,-.362),(w,.083,.039),.015)
        block(onyx,(x,.751,-.344),(w-.009,.071,.013),.006)
        for i in range(5):
            block(pad,(x,.726+i*.012,-.336),(w-.021,.004,.008))
        block(metal,(x,.751,-.331),(.035,.008,.006))
    for s in sides:
        x = -.4+s*.199
        tube(onyx,[(-.4,.833,-.381),(x,.861,-.396),(x+s*.034,.859,-.381)],.011)
        block(leather,(x+s*.018,.855,-.387),(.069,.033,.041),.013)
        block(metal,(x+s*.034,.855,-.387),(.004,.034,.042))
        for i in range(3):
            block(liner,(x+s*i*.009,.857,-.365),(.004,.006,.002))
    block(onyx,(.045,.642,-.309),(.321,.116,.049),.019)
    for x in [-.065,.045,.155]:
        for r,z,mat in [(.039,-.283,metal),(.032,-.277,onyx)]:
            tube(mat,[(x+r*cos(a),.643+r*sin(a),z) for a in angles(21)+[0]],.004)
        block(accent,(x,.667,-.271),(.003,.012,.004))
    tube(red,[(.034,.74,-.332),(.045,.764,-.332),(.056,.74,-.332),(.034,.74,-.332)],.0025)
    block(steel,(.033,.59,-.136),(.19,.036,.254),.016)
    block(onyx,(.033,.61,-.136),(.159,.017,.22),.008)
    block(leather,(.033,.659,-.101),(.063,.115,.071),.026)
    block(metal,(.033,.713,-.101),(.051,.016,.061),.007)


def steering():
    global pivot
    mount = node('column',(cabin['wheelX'],cabin['wheelY'],cabin['wheelZ']),root)
    mount.rotation_euler.x = -.15
    pivot = node('steering-wheel',parent=mount)
    ring = []
    for a in angles(88)+[0]:
        grip = .017+.005*abs(cos(a))**10
        ring.append([((.171+grip*cos(t))*cos(a),(.171+grip*cos(t))*sin(a),
                      grip*sin(t)) for t in angles(12)])
    strip(tire,ring,closed=True)
    # Fine French seam with an amber index. All stitching rotates with the rim.
    for i in range(84):
        arc = [(i+u)*2*pi/84 for u in [0,.62]]
        tube(thread,[((.159-.004*abs(cos(a))**10)*cos(a),
                      (.159-.004*abs(cos(a))**10)*sin(a),.0128) for a in arc],.00084,4)
    strip(mark,[[(r*cos(a),r*sin(a),.018*sin(t)) for t in angles(14)
                 for r in [.171+.018*cos(t)]] for a in [pi/2-.027,pi/2+.027]],closed=True)
    for s in sides:
        block(leather,(s*.112,-.014,.004),(.117,.054,.031),.014,3,s*.122)
        block(metal,(s*.113,-.036,.019),(.102,.009,.008),.003,2,s*.12)
        block(onyx,(s*.112,-.009,.021),(.079,.037,.014),.006,2,s*.11)
        for i in [-1,0,1]:
            x,y = s*(.114+i*.022),-.008+i*.002
            block(steel if i==0 else leather,(x,y,.029),(.019,.027,.006),.002)
            block(liner,(x,y,.0325),(.009,.0017,.001))
            if i == 1:
                block(liner,(x,y,.0325),(.0017,.009,.001))
        block(steel,(s*.026,-.106,.003),(.02,.111,.027),.009,2,s*.195)
        block(metal,(s*.014,-.118,.018),(.005,.086,.005),.002,2,s*.195)
    block(leather,(0,-.019,.022),(.15,.118,.052),.025,4)
    block(pad,(0,-.015,.046),(.129,.091,.018),.008,3)
    for i,w in enumerate([.042,.024]):
        block(metal,(0,-.006-i*.009,.056),(w,.004,.003),.001)
    pivot = root


if not variant:
    interior = start('cabin')
    tub()
    upholstery()
    dash()
    steering()
    export()
    if '--save' in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'models'/'sedan.blend'), compress=True)
if '--studio' in sys.argv:
    if not variant:
        for obj in interior.children_recursive:
            obj.hide_render = True
    exec(Path(__file__).with_name('studio.py').read_text())
