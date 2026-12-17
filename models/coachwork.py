"""Alternative roofs, glass, trim and cargo decks for the common platform.
Loaded by sedan.py in Blender, before the exterior mesh is baked.
"""
# Shoulder stations use the reference platform's coordinates. Stretch the
# overhangs independently of the wheel arches in fit_platform().
def custom_roof(kind):
    utility = kind in ('suv', 'pickup', 'van')
    rails = kind in ('wagon', 'suv')
    tall = kind == 'van'
    if kind == 'coupe':
        profile = [(-1,.846),(-.86,.96),(-.56,1.14),(-.25,1.32),(-.05,1.37),
                   (.14,1.395),(.32,1.4),(.5,1.388),(.64,1.36),(.77,1.33),
                   (.97,1.265),(1.26,1.16),(1.56,1.04),(1.82,.92)]
        roof_end = 8
        block(onyx,(0,.953,1.93),(1.49,.043,.15),.017)
    elif kind == 'pickup':
        profile = [(-1.18,.846),(-1.08,.984),(-.92,1.155),(-.65,1.35),(-.52,1.39),
                   (-.29,1.404),(.015,1.408),(.12,1.408),(.36,1.405),(.56,1.393),
                   (.68,1.36),(.73,1.27),(.74,1.04),(.76,.89)]
        roof_end = 10
        block(tire,(0,.949,1.42),(1.54,.046,1.26),.012)
        for i in range(-7,8):
            block(steel,(i*.09,.975,1.42),(.018,.012,1.24))
        for s in sides:
            block(paint,(s*.771,.978,1.39),(.127,.246,1.38),.034)
            block(onyx,(s*.77,1.10,1.39),(.135,.04,1.4),.013)
            tube(steel,[(s*.673,1.08,.88),(s*.66,1.256,.88),(s*.62,1.29,.88),
                        (s*.58,1.3,.88),(0,1.3,.88)],.034,10)
            tube(steel,[(s*.66,1.26,.9),(s*.685,1.09,1.32)],.028,10)
        block(paint,(0,.973,2.059),(1.56,.238,.12),.022)
        block(onyx,(0,1.09,2.06),(1.58,.036,.12),.009)
        block(onyx,(0,1.007,2.127),(.31,.049,.02))
    else:
        end = {'hatch':1.85, 'suv':2.02, 'wagon':2.1, 'van':2.14}[kind]
        lead = -1.5 if tall else -1.2 if utility else -1.09
        nose = -.93 if tall else -.48
        knee = end - (.16 if tall else .52 if kind=='hatch' else .34)
        profile = [(lead,.84),(lead+.072,.94),((lead+nose)*.5,1.145),(nose-.1,1.35),
                   (nose,1.387),(-.27,1.403),(.034,1.408),(.162,1.408),
                   (.78,1.408),(knee-.4,1.4),(knee,1.377),(knee+.07,1.349),
                   ((knee+end)*.5+.03,1.211),(end,.89 if tall else .93)]
        roof_end = 11
        block(onyx if kind=='hatch' else paint,(0,1.375,knee+.09),(1.37,.048,.244),.019)
        block(red,(0,1.359,knee+.215),(.61,.02,.012))
        if rails:
            for s in sides:
                tube(steel,[(s*.554,1.417,-.34),(s*.554,1.474,-.15),
                           (s*.554,1.476,knee-.25),(s*.554,1.391,knee)],.028,8)
        if tall:
            for s in sides:
                block(onyx,(s*.87,.72,1.28),(.022,.034,1.04))
                block(paint,(s*.805,1.132,1.432),(.085,.489,1.12),.03)
    rows = []
    for i,(z,y) in enumerate(profile):
        w = .69 if utility else .625
        if i in (0,13): w = min(.756,width(z)-.05)
        elif i in (1,12): w = min(.727,width(z)-.03)
        elif i in (2,11): w += .035
        rows.append([(t*w,y+.028*(1-t*t),z) for t in [-1,-.91,-.75,-.52,0,.52,.75,.91,1]])
    strip(glass,rows[:5])
    strip(onyx if kind in ('coupe','hatch') else paint,rows[4:roof_end+1])
    strip(glass,rows[roof_end:])
    for s in sides:
        windows = []
        for i,(z,y) in enumerate(profile):
            x = min(width(z)-.06,.807)
            windows.append([(s*x,belt(z)-.022,z),rows[i][0 if s<0 else -1]])
        for i in range(13):
            pillar = i==(7 if kind=='coupe' else 6) or i==9 and (rails or tall)
            panel = i in (0,1,12) or (i>=10 and kind in ('pickup','van','coupe'))
            strip(paint if panel else onyx if pillar else glass, windows[i:i+2])
        tube(onyx,[row[0] for row in windows],.021)
        tube(metal,[row[0] for row in windows],.022 if kind=='wagon' else .01)
        tube(paint if kind!='hatch' else onyx,[row[1] for row in windows],.028,8)
        for i in [2,6,7,10,12]:
            tube(onyx,windows[i],.014)
        wing(s)
        if utility:
            block(tire,(s*.866,.24,0),(.084,.143,1.84),.027)
            block(steel,(s*.894,.224,0),(.038,.031,1.69))
            for a in axles:
                tube(onyx,[(s*.879,.317+.378*sin(t),a+.378*cos(t))
                           for t in [pi*j/22 for j in range(23)]],.031,6)
    for i in [0,4,roof_end,13]:
        tube(onyx,rows[i],.012)
    if utility:
        for z in [-2.207,2.207]:
            block(steel,(0,.243,z),(1.14,.084,.016),.007)
    if kind in ('coupe','hatch'):
        block(led,(0,.616,-2.211),(.654,.008,.009))


def fit_platform(specimen):
    root.name = specimen['id'] + '-exterior'
    root['car'] = specimen
    sx = specimen['width']/car['width']
    new = [-specimen['length']/2+specimen['front'],specimen['length']/2-specimen['rear']]
    # Preserve round wheel wells and the front/rear taper at either end.
    stations = [(-2.2,-specimen['length']/2)]
    for a,b in zip(axles,new):
        stations += [(a+d,b+d) for d in (-.365,.365)]
    stations.append((2.2,specimen['length']/2))
    for child in root.children:
        child.location.x *= sx
        child.location.y = -new[0 if child.name.startswith('front') else 1]
    top = max(v.z for (parent,mat,label),(points,_,_) in parts.items() if parent==root for v in points)
    for (parent,mat,label),(points,_,_) in parts.items():
        if parent != root:
            continue
        for v in points:
            v.x *= sx
            v.y = -interp(-v.y,stations)
            if v.z > .801:
                v.z = .801 + (v.z-.801)*(specimen['height']-.801)/(top-.801)
