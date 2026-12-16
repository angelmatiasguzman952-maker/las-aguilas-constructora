# Modelos 3D de la web. Uso: blender -b -P src/modelos.py -- <carpeta salida>
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
OUT = sys.argv[sys.argv.index('--') + 1]
PI = math.pi

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
MATS = {}
PAL = dict(acero=((.50,.53,.57),.95,.32), rojo=((.56,.004,.007),0,.32), plastico=((.74,.76,.78),0,.26), oro=((1,.42,.02),0,.38), concreto=((.56,.57,.57),0,.88),
  oscuro=((.022,.03,.042),.35,.45), vidrio=((.05,.10,.15),.55,.06), blanco=((.84,.86,.88),0,.5), verde=((.07,.17,.05),0,.9),
  asfalto=((.03,.032,.036),0,.93), tierra=((.20,.105,.05),0,1), base=((.42,.33,.22),0,1), grava=((.30,.30,.30),0,1), madera=((.36,.17,.07),0,.55),
  goma=((.012,.012,.014),0,.75), varilla=((.33,.17,.10),.75,.55), luz=((1,.62,.22),0,.5), agua=((.02,.30,.40),.1,.05), azul=((.02,.16,.42),0,.35), burbuja=((.35,.95,.10),0,.1), logo=((1,1,1),0,.4))
def mat(n):
    if n in MATS: return MATS[n]
    c, m, r = PAL[n]; k = bpy.data.materials.new(n); k.use_nodes = True
    b = next(x for x in k.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r
    if n == 'luz': b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 1.6
    MATS[n] = k; return k
def link(me, name, m, bev=0, seg=2, smooth=True):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if m: me.materials.append(mat(m))
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = True
    return o
def box(size, loc, m, bev=.012, rot=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if rot: bmesh.ops.rotate(bm, cent=(0,0,0), matrix=Matrix.Rotation(rot[1], 3, rot[0]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
    return link(me, 'b', m, min(bev, min(size) * .3), seg, smooth=bev > 0)
def cyl(r, h, loc, m, axis='Z', seg=28, r2=None, bev=.008):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if axis == 'X': bmesh.ops.rotate(bm, cent=(0,0,0), matrix=Matrix.Rotation(PI/2, 3, 'Y'), verts=bm.verts)
    if axis == 'Y': bmesh.ops.rotate(bm, cent=(0,0,0), matrix=Matrix.Rotation(PI/2, 3, 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts); me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    return link(me, 'c', m, min(bev, r * .3, h * .3), 2)
def prism(pts, h, m, plane='XY', at=0, bev=.01):
    """poligono extruido; plane XZ extruye en Y"""
    bm = bmesh.new(); f = lambda p, d: (p[0], p[1], at + d) if plane == 'XY' else ((p[0], at + d, p[1]) if plane == 'XZ' else (at + d, p[0], p[1]))
    vs = [bm.verts.new(f(p, 0)) for p in pts]; fa = bm.faces.new(vs); r = bmesh.ops.extrude_face_region(bm, geom=[fa])
    d = Vector(f((0,0), h)) - Vector(f((0,0), 0)); bmesh.ops.translate(bm, vec=d, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    return link(me, 'p', m, bev, 2)
def tube(pts, r, m, cyclic=False, radii=None, res=5, smoothc=True):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = True; c.resolution_u = 8
    if smoothc:
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            b = s.bezier_points[i]; b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = radii[i] if radii else 1
    else:
        s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
        for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = cyclic; s.use_smooth = True
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return link(me, 't', m)
def cut(o, tools):
    for t in tools:
        b = o.modifiers.new('x', 'BOOLEAN'); b.object = t; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for t in tools: bpy.data.objects.remove(t)
    o.modifiers.clear(); o.data = me; return o
def group(name, objs, pivot=(0,0,0)):
    """aplica modificadores y une todo en un nodo con nombre"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); ms = []; me = bpy.data.meshes.new(name)
    for o in objs:
        e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); e.transform(o.matrix_world); mp = []
        for k in e.materials:
            if k not in ms: ms.append(k)
            mp.append(ms.index(k))
        for p in e.polygons: p.material_index = mp[p.material_index] if mp else 0
        e.transform(Matrix.Translation(-Vector(pivot)))
        bm.from_mesh(e)
    tmp = bpy.data.meshes.new('tmp')
    # unir con join para conservar normales
    for o in list(bpy.context.selected_objects): o.select_set(False)
    new = []
    for o in objs:
        e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); e.transform(o.matrix_world); n = bpy.data.objects.new('n', e); bpy.context.scene.collection.objects.link(n); new.append(n)
    for o in objs: bpy.data.objects.remove(o)
    for n in new: n.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    r = bpy.context.view_layer.objects.active; r.name = name; r.data.name = name; r.data.transform(Matrix.Translation(-Vector(pivot))); r.location = pivot; bm.free(); return r
def save(n):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.glb', export_format='GLB', export_apply=True, export_yup=True, export_animations=False, export_texcoords=n == 'casco')
    print('OK', n, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))

# ------------------------------------------------ casco
def casco():
    reset(); NT, NP = 128, 40; a, b, c = .92, 1.12, .92
    sm = lambda x: max(0, min(1, x)) ** 2 * (3 - 2 * max(0, min(1, x)))
    def dome(t, ph, off=0):
        x, y, z = math.sin(ph) * math.cos(t), math.sin(ph) * math.sin(t), math.cos(ph)
        fade = sm((1.34 - ph) / .45); rib = 0
        for cx, wd, hh in ((0, .19, .05), (.40, .11, .02), (-.40, .11, .02)): rib += hh * sm((wd - abs(x - cx)) / .1) * (fade if cx == 0 else fade * sm((.98 - abs(y)) / .2))
        k = 1 + rib + off; return Vector((a * x * k, b * y * k, c * z * k))
    bm = bmesh.new(); rings = []
    for j in range(NP + 1):
        ph = .02 + (PI / 2 - .02) * j / NP; rings.append([bm.verts.new(dome(2 * PI * i / NT, ph)) for i in range(NT)])
    for rr, dz in ((.02, -.05), (.07, -.085), (.6, -.10), (1, -.135), (1.02, -.165)):
        ring = []
        for i in range(NT):
            t = 2 * PI * i / NT; fr = max(0, -math.sin(t)) ** 1.6; w = .11 + .36 * fr
            base = dome(t, PI / 2); d = Vector((math.cos(t), math.sin(t), 0)); ring.append(bm.verts.new(base + d * w * rr + Vector((0, 0, dz - .05 * fr * rr))))
        rings.append(ring)
    top = bm.verts.new(dome(0, 0)); [bm.faces.new((top, rings[0][i], rings[0][(i + 1) % NT])) for i in range(NT)]
    for j in range(len(rings) - 1):
        for i in range(NT): bm.faces.new((rings[j][i], rings[j + 1][i], rings[j + 1][(i + 1) % NT], rings[j][(i + 1) % NT]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); h = link(me, 'h', 'plastico')
    s = h.modifiers.new('s', 'SOLIDIFY'); s.thickness = .045; s.offset = -1
    strap = [tube([dome(2 * PI * i / 40, 1.45) * .9 + Vector((0, 0, -.1)) for i in range(40)], .028, 'oscuro', True)]
    group('casco', [h] + strap)
    # calcomania frontal con el logo
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); N = 18; g = {}
    for i in range(N + 1):
        for j in range(N + 1):
            u, v = i / N, j / N; t = -PI / 2 + (u - .5) * .92; ph = 1.36 - v * .62; g[i, j] = (bm.verts.new(dome(t, ph, .012)), (u, v))
    for i in range(N):
        for j in range(N):
            q = [g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]]; f = bm.faces.new([k[0] for k in q])
            for l, k in zip(f.loops, q): l[uv].uv = k[1]
    me = bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); link(me, 'logo', 'logo'); save('casco')

# ------------------------------------------------ piezas sueltas
def ipts(w, h, tw, tf): return [(-w/2,0),(w/2,0),(w/2,tf),(tw/2,tf),(tw/2,h-tf),(w/2,h-tf),(w/2,h),(-w/2,h),(-w/2,h-tf),(-tw/2,h-tf),(-tw/2,tf),(-w/2,tf)]
def viga():
    reset(); L = 3.4; b = prism(ipts(.62, .9, .085, .1), L, 'rojo', 'XZ', -L / 2, .014)
    cut(b, [cyl(.055, .4, (0, sy * (L/2 - dy), z), None, 'X', 20, bev=0) for sy in (-1, 1) for dy in (.16, .38) for z in (.27, .45, .63)])
    for p in b.data.polygons: p.use_smooth = False
    ex = [box((.74, .05, 1.02), (0, s * (L/2 + .02), .45), 'acero', .012) for s in (1,)]
    ex += [cyl(.052, .06, (sx * .23, L/2 + .07, z), 'acero', 'Y', 6) for sx in (-1, 1) for z in (.16, .45, .74)]
    for o in [b] + ex: o.location.z -= .45
    group('viga', [b] + ex); save('viga')
def block():
    reset(); b = box((1.5, .72, .74), (0, 0, 0), 'concreto', 0); b = cut(b, [box((.36, .44, 1), (x, 0, 0), None, 0) for x in (-.47, 0, .47)])
    m = b.modifiers.new('b', 'BEVEL'); m.width = .022; m.segments = 2; m.limit_method = 'ANGLE'; m.harden_normals = True
    for p in b.data.polygons: p.use_smooth = True
    group('block', [b]); save('block')
def castillo():
    reset(); o = []; H = 3.2; s = .3
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(cyl(.036, H, (sx*s, sy*s, 0), 'varilla', seg=10, bev=0))
            for k in range(36): o.append(cyl(.043, .018, (sx*s, sy*s, -H/2 + .06 + k * (H - .12) / 35), 'varilla', seg=10, bev=0))
    for k in range(9):
        z = -H/2 + .22 + k * (H - .44) / 8; q = s + .05; o.append(tube([(-q,-q,z),(q,-q,z),(q,q,z),(-q,q,z)], .019, 'acero', True, res=2, smoothc=False))
    group('castillo', o); save('castillo')
def gancho():
    reset(); pts = [(0,0,.52),(0,0,.2),(.05,0,.02),(.30,0,-.22),(.36,0,-.55),(.12,0,-.86),(-.24,0,-.82),(-.43,0,-.52),(-.40,0,-.30)]
    o = [tube(pts, .12, 'acero', radii=[.75,.8,.95,1.15,1.3,1.35,1.15,.8,.35], res=7), cyl(.15, .14, (0,0,.5), 'oscuro'), cyl(.10, .3, (0,0,.62), 'acero')]
    o += [box((.78, .09, .86), (0, s * .2, 1.12), 'oro', .05, seg=3) for s in (-1, 1)] + [cyl(.33, .12, (x, 0, 1.2), 'oscuro', 'Y', 36) for x in (0,)] + [cyl(.1, .56, (0, 0, 1.2), 'acero', 'Y')]
    o += [box((.80, .012, .12), (0, s * .252, .86 + .0), 'oscuro', .003) for s in (-1, 1)]
    o += [cyl(.022, 5, (x, 0, 3.75), 'goma', seg=8, bev=0) for x in (-.3, .3)]
    group('gancho', o); save('gancho')
def nivel():
    reset(); b = box((2.6, .2, .46), (0,0,0), 'oro', 0); b = cut(b, [box((.5, 1, .2), (0, 0, .1), None, 0), cyl(.15, 1, (-.95, 0, 0), None, 'Y', 32, bev=0), cyl(.15, 1, (.95, 0, 0), None, 'Y', 32, bev=0)])
    m = b.modifiers.new('b', 'BEVEL'); m.width = .014; m.segments = 2; m.limit_method = 'ANGLE'; m.harden_normals = True
    for p in b.data.polygons: p.use_smooth = True
    o = [b] + [box((.09, .22, .48), (s * 1.31, 0, 0), 'goma', .03) for s in (-1, 1)] + [cyl(.06, .44, (0,0,.1), 'burbuja', 'X'), cyl(.06, .26, (-.95,0,0), 'burbuja'), cyl(.06, .26, (.95,0,0), 'burbuja')]
    o += [cyl(.064, .012, (x,0,.1), 'goma', 'X') for x in (-.07,.07)]; group('nivel', o); save('nivel')
def rodillo():
    reset(); o = [cyl(.27, 1.35, (0,0,0), 'blanco', 'X', 40, bev=.05), cyl(.17, 1.4, (0,0,0), 'oscuro', 'X')]
    o += [tube([(.66,0,0),(.92,0,0),(.98,0,-.08),(.98,0,-.42),(.9,0,-.52),(.1,0,-.62),(0,0,-.72),(0,0,-1.0)], .032, 'acero')]
    o += [tube([(0,0,-.98),(0,0,-1.2),(0,0,-1.6),(0,0,-1.95)], .1, 'rojo', radii=[.75,1.1,.95,1.15])]; group('rodillo', o); save('rodillo')
def dron():
    reset(); o = [box((.62, .95, .24), (0,0,0), 'blanco', .1, seg=4), box((.40, .5, .1), (0,.05,.14), 'oscuro', .04, seg=3), box((.3,.02,.05), (0,.47,.02), 'rojo', .005)]
    for i, (sx, sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        e = (sx * .88, sy * .80, .1); o += [tube([(sx*.24, sy*.3, 0), (sx*.55, sy*.55, .04), e], .055, 'blanco', radii=[1.3,1,.9]), cyl(.1, .2, (e[0], e[1], .12), 'oscuro'), cyl(.02, .32, (e[0], e[1], -.1), 'oscuro'), cyl(.03,.05,(e[0],e[1],.25),'acero')]
    o += [cyl(.12, .16, (0,-.46,-.12), 'oscuro', 'Y', 32), cyl(.085, .05, (0,-.56,-.12), 'vidrio', 'Y', 32), box((.28,.05,.06),(0,-.36,-.06),'acero',.01), box((.05,.1,.2),(.14,-.42,-.1),'acero',.01)]
    for s in (-1, 1): o += [tube([(s*.2,.25,-.1),(s*.34,.28,-.42),(s*.34,-.28,-.42),(s*.2,-.25,-.1)], .022, 'oscuro', smoothc=False)]
    group('cuerpo', o)
    for i, (sx, sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        e = Vector((sx * .88, sy * .80, .285)); b = []
        for k in (0, 1):
            q = box((.5, .075, .012), (.26 * (1 if k else -1), 0, 0), 'oscuro', .003, rot=('X', .18 if k else -.18)); q.location = e; b.append(q)
        group(f'helice{i}', b, e)
    save('dron')
def excavadora():
    reset(); o = []
    for s in (-1, 1):
        o += [tube([(-1.0, s*.62, .12),(-1.12, s*.62, .3),(-1.0, s*.62, .48),(1.0, s*.62, .48),(1.12, s*.62, .3),(1.0, s*.62, .12)], .05, 'goma', True, smoothc=False), box((2.1,.36,.40),(0,s*.62,.3),'goma',.14,seg=3), box((1.9,.38,.16),(0,s*.62,.3),'oscuro',.04)]
        o += [box((.07,.40,.45),(-1 + k*.2, s*.62, .3),'goma',.01) for k in range(11)]
        o += [cyl(.13,.42,(x,s*.62,.3),'acero','Y',20) for x in (-.8,-.4,0,.4,.8)]
    o += [box((1.0,.9,.2),(0,0,.5),'oscuro',.03)]; group('orugas', o)
    o = [cyl(.42,.14,(0,0,.66),'oscuro'), box((1.75,1.3,.14),(-.18,0,.78),'oscuro',.03), box((1.0,1.26,.62),(-.58,0,1.14),'oro',.09,seg=3), box((.5,1.28,.5),(-.98,0,1.1),'oscuro',.12,seg=3), box((.6,.02,.16),(-.5,.64,1.2),'oscuro',.004), box((.6,.02,.16),(-.5,-.64,1.2),'oscuro',.004)]
    o += [box((.78,.6,.95),(.28,.34,1.32),'vidrio',.05), box((.86,.66,.07),(.27,.34,1.82),'oro',.03), box((.86,.66,.3),(.27,.34,.98),'oro',.04)]
    o += [box((.05,.05,.95),(.28+sx*.39,.34+sy*.3,1.34),'oscuro',.01) for sx in (-1,1) for sy in (-1,1)] + [cyl(.05,.3,(-.75,-.3,1.55),'oscuro')]
    group('cabina', o)
    arm = [(.35,.95),(.55,1.15),(1.35,2.35),(2.05,2.62),(2.12,2.48),(1.6,2.08),(.8,.85),(.5,.8)]
    o = [prism(arm, .26, 'oro', 'XZ', -.33, .03)] + [tube([(.62,-.2,.82),(1.35,-.2,1.75)],.06,'acero',smoothc=False), tube([(1.2,-.2,2.5),(1.9,-.2,2.95)],.055,'acero',smoothc=False)]; group('pluma', o, (.45,-.2,.95))
    o = [prism([(1.86,2.98),(2.08,2.98),(2.95,1.3),(2.78,1.22)], .2, 'oro', 'XZ', -.3, .025), tube([(2.1,-.2,2.75),(2.75,-.2,1.75)],.05,'acero',smoothc=False)]
    sh = [(2.75,1.38),(2.95,1.4),(3.05,1.05),(2.75,.62),(2.35,.55),(2.2,.72),(2.55,.85)]
    o += [prism(sh, .72, 'oscuro', 'XZ', -.56, .02)] + [box((.2,.07,.06),(2.2,-.52+k*.16,.63),'acero',.012) for k in range(5)]; group('brazo', o, (2.02,-.2,2.55))
    save('excavadora')

# ------------------------------------------------ construcciones
def tree(x, y, s=1):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.32 * s)
    for v in bm.verts: v.co *= 1 + .13 * math.sin(v.co.x * 19 + x * 3) * math.cos(v.co.y * 17 + v.co.z * 13)
    bmesh.ops.translate(bm, vec=(x, y, .62 * s), verts=bm.verts); me = bpy.data.meshes.new('a'); bm.to_mesh(me); bm.free(); return [link(me, 'a', 'verde', smooth=False), cyl(.035 * s, .4 * s, (x, y, .2 * s), 'madera', seg=8, bev=0)]
def car(x, y, m, r=0):
    o = [box((.5,.23,.1),(0,0,.095),m,.03), box((.27,.2,.09),(-.02,0,.175),'vidrio',.03)] + [cyl(.045,.25,(sx*.15,0,.05),'goma','Y',14,bev=0) for sx in (-1,1)]
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(r, 4, 'Z')
    for k in o: k.data.transform(M)
    return o
def nave():
    reset(); X, Y, H, R = 2.0, 1.25, .95, .34; n = 6
    group('losa', [box((2*X+.9, 2*Y+1.1, .08), (0, -.12, -.04), 'concreto', .015), box((2*X+.9,.5,.012),(0,-Y-.38,.004),'asfalto',.002)] + [box((.02,.32,.006),(-X+.1+k*.34,-Y-.38,.013),'blanco',0) for k in range(12)])
    o = [];
    for k in range(n):
        x = -X + 2*X*k/(n-1); o += [box((.06,.09,H),(x,s*Y,H/2),'rojo',.006) for s in (-1,1)]
        for s in (-1, 1):
            o += [tube([(x,s*Y,H),(x,0,H+R)],.026,'rojo',res=1,smoothc=False), tube([(x,s*Y,H-.16),(x,0,H+R-.16)],.018,'rojo',res=1,smoothc=False)]
            for q in range(5):
                f, g = q/5, (q+.5)/5; o.append(tube([(x,s*Y*(1-f),H+R*f),(x,s*Y*(1-g),H-.16+R*g)],.011,'rojo',res=1,smoothc=False)); o.append(tube([(x,s*Y*(1-g),H-.16+R*g),(x,s*Y*(1-f-.2),H+R*(f+.2))],.011,'rojo',res=1,smoothc=False))
    group('estructura', o); o = []
    for s in (-1,1):
        for q in range(6): f = q/5.2; o.append(box((2*X+.1,.022,.03),(0,s*Y*(1-f),H+R*f+.035),'acero',0))
    group('largueros', o)
    ang = math.atan2(R, Y); L = math.hypot(R, Y) + .12
    for nm, s in (('techo1',-1),('techo2',1)):
        o = []
        for k in range(30): o.append(box(((2*X+.2)/30*.93, L, .022), (-X-.1+(k+.5)*(2*X+.2)/30, s*(Y+.06)/2, H+R/2+.065), 'vidrio' if k % 7 == 3 else 'oscuro', .004, rot=('X', s*-ang)))
        group(nm, o)
    o = [box((2*X+.06,.04,H*.52),(0,Y+.06,H*.74),'blanco',.004), box((2*X+.06,.05,H*.48),(0,Y+.06,H*.24),'concreto',.004)]; group('muro_atras', o)
    o = []
    for a, b in ((-X-.03,-1.18),(-.62,-.28),(.28,.62),(1.18,X+.03)): o += [box((b-a,.04,H*.8),((a+b)/2,-Y-.06,H*.4),'blanco',.004)]
    o += [box((2*X+.06,.045,H*.24),(0,-Y-.06,H*.88),'blanco',.004), box((2*X+.07,.05,.06),(0,-Y-.065,H*.78),'rojo',.004)]
    for c in (-.9,0,.9): o += [box((.54,.02,.035),(c,-Y-.045,.02+q*.0385),'acero',.003) for q in range(20)] + [box((.66,.22,.03),(c,-Y-.16,H*.79),'rojo',.006)]
    group('muro_frente', o)
    for nm, s in (('lado1',-1),('lado2',1)): group(nm, [prism([(-Y-.04,0),(Y+.04,0),(Y+.04,H),(0,H+R),(-Y-.04,H)], .04, 'blanco', 'YZ', s*(X+.04)-.02, .004), box((.05,.9,.28),(s*(X+.05),0,.82),'vidrio',.006)])
    group('detalles', tree(-2.25,-1.0,.7)+tree(2.25,.9,.8)+tree(2.2,-.3,.6)+car(-1.55,-1.62,'rojo',PI/2)+car(.5,-1.62,'blanco',PI/2)+car(1.5,-1.62,'azul',PI/2)); save('nave')
def agencia():
    """agencia automotriz inspirada en las fachadas del plano del cliente"""
    reset(); group('losa', [box((5.2,3.6,.06),(0,0,-.03),'concreto',.01), box((5.2,.6,.012),(0,-1.5,.004),'asfalto',.002)])
    cx, cy, r = -1.55, -.2, .85
    arc = [(cx + r*math.cos(t), cy + r*math.sin(t)) for t in [PI + (PI/2)*k/12 for k in range(13)]]; sal = arc + [(2.1,-1.05),(2.1,.95),(cx-r,.95)]
    o = [cyl(.035,.72,(x,y,.36),'acero',seg=12) for x in (-2.0,-1.1,-.2,.7,1.6) for y in (-.75,.1,.8)]; group('columnas', o)
    f = lambda k, pts: [((x-0)*k, (y+.05)*k-.05) for x, y in pts]
    o = [prism(f(.975,sal), .62, 'vidrio', at=.03, bev=.004)]
    o += [box((.022,.03,.62),(x,-1.045,.34),'acero',.003) for x in [-1.5+.24*k for k in range(16)]] + [box((3.64,.03,.022),(.28,-1.045,.36),'acero',.003)] + [cyl(.012,.62,(x,y,.34),'acero',seg=8,bev=0) for x,y in arc[::2]]; group('vidrio1', o)
    group('franja1', [prism(f(1.02,sal), .26, 'rojo', at=.65, bev=.012), prism(f(1.0,sal), .03, 'blanco', at=.91, bev=.004)])
    up = [(-.45,-.98),(2.1,-.98),(2.1,.95),(-.45,.95)]
    group('piso2', [box((2.55,1.93,.06),(.825,-.015,.96),'concreto',.006)] + [cyl(.03,.5,(x,y,1.22),'acero',seg=12) for x in (-.3,.8,1.95) for y in (-.8,.8)])
    group('vidrio2', [box((2.45,1.84,.5),(.825,-.015,1.22),'vidrio',.004)] + [box((.022,.03,.5),(-.38+.24*k,-.935,1.22),'acero',.003) for k in range(11)] + [box((.03,.022,.5),(2.05,-.9+.3*k,1.22),'acero',.003) for k in range(7)])
    group('franja2', [box((2.7,2.06,.3),(.825,-.015,1.6),'rojo',.014), box((2.6,1.96,.03),(.825,-.015,1.75),'blanco',.004)] + [box((.3,.24,.12),(.4+.6*k,.3,1.82),'acero',.012) for k in range(3)] + [box((.42,.012,.13),(1.7,-1.05,1.6),'blanco',.004)])
    o = [box((.5,.06,.78),(-.62,-1.1,.39),'rojo',.01), box((.36,.07,.62),(-.62,-1.11,.31),'vidrio',.006)]
    cs = ['blanco','rojo','oscuro','azul','blanco','acero','rojo']; 
    for k in range(7): o += car(-2.1+.7*k, -1.45, cs[k], PI/2+.35)
    group('detalles', o + tree(-2.4,1.2,.9)+tree(2.4,1.3,1.0)+tree(2.45,-.6,.7)+tree(-2.42,.3,.6)); save('agencia')
def casa():
    reset(); group('losa', [box((4.0,3.2,.08),(0,0,-.04),'verde',.012), box((1.3,1.1,.02),(-1.2,-1.02,.008),'concreto',.004), box((2.0,.7,.02),(.72,-1.12,.008),'madera',.004)])
    group('alberca', [box((1.5,.52,.03),(.8,-1.14,.018),'agua',.006), box((1.62,.64,.024),(.8,-1.14,.012),'blanco',.004)])
    o = [box((2.9,.09,.72),(.05,.92,.36),'blanco'), box((.09,1.5,.72),(1.46,.2,.36),'blanco'), box((.09,1.6,.72),(-1.4,.15,.36),'blanco'), box((.09,1.5,.72),(-.42,.2,.36),'concreto'), box((2.95,1.65,.07),(.03,.14,.75),'blanco',.01)]; group('planta1', o)
    group('cristal1', [box((1.78,.03,.66),(.52,-.45,.36),'vidrio',.004)] + [box((.03,.05,.68),(-.36+.295*k*1.0,-.46,.36),'oscuro',.004) for k in range(7)] + [box((.86,.03,.035),(-.91,-.6,.02+.04*k),'madera',.004) for k in range(17)] + [box((1.6,.02,.02),(.52,-.3,.68),'luz',.004)])
    o = [box((2.3,.08,.76),(.72,.86,1.18),'madera'), box((.08,1.9,.76),(-.4,-.05,1.18),'blanco'), box((.08,1.9,.76),(1.84,-.05,1.18),'madera'), box((2.3,1.95,.07),(.72,-.06,.83),'blanco',.01), box((2.5,2.15,.09),(.72,-.06,1.6),'blanco',.014)]; group('planta2', o)
    group('cristal2', [box((2.14,.03,.68),(.72,-.8,1.2),'vidrio',.004)] + [box((.03,.05,.7),(-.34+.353*k,-.81,1.2),'oscuro',.004) for k in range(7)] + [box((2.2,.02,.26),(.72,-1.02,1.0),'vidrio',.004), box((2.2,.03,.02),(.72,-1.02,1.14),'acero',.004), box((2.0,.02,.02),(.72,-.74,1.52),'luz',.004)])
    group('detalles', [box((.36,.5,.5),(1.3,.3,1.85),'concreto',.012)] + tree(-1.7,-.2,1.0)+tree(-1.65,1.15,1.2)+tree(1.75,1.3,1.0)+tree(1.78,-1.3,.6)+car(-1.15,-1.15,'oscuro',PI/2)); save('casa')
def calle():
    reset(); L = 3.4; W = 1.7
    group('terreno', [box((L,W*1.25,.34),(0,0,-.5),'tierra',.02)])
    group('tubo', [cyl(.15,L+.5,(0,-.55,-.5),'azul','X',36), cyl(.175,.14,(-.6,-.55,-.5),'azul','X',36), cyl(.175,.14,(1.0,-.55,-.5),'azul','X',36), cyl(.13,.02,(L/2+.25,-.55,-.5),'goma','X',36)])
    group('base1', [box((L*.86,W*1.22,.16),(-L*.07,0,-.24),'grava',.02)]); group('base2', [box((L*.72,W*1.2,.12),(-L*.14,0,-.09),'base',.02)])
    group('carpeta', [box((L*.56,W*.98,.09),(-L*.22,-.1,.02),'asfalto',.012)]); group('pintura', [box((.34,.05,.008),(-L/2+.3+k*.55,-.1,.068),'blanco',0) for k in range(3)] + [box((L*.56,.035,.008),(-L*.22,-.1-W*.44,.068),'oro',0)])
    group('banqueta', [box((L*.56,.11,.2),(-L*.22,W*.43,.06),'blanco',.02), box((L*.56,.28,.14),(-L*.22,W*.43+.2,.06),'concreto',.012)])
    group('detalles', [cyl(.03,1.25,(-1.2,W*.43+.22,.7),'oscuro',seg=14), tube([(-1.2,W*.43+.22,1.3),(-1.2,W*.43+.05,1.42),(-1.2,.2,1.45)],.024,'oscuro'), box((.1,.36,.04),(-1.2,.12,1.44),'oscuro',.01), box((.07,.3,.012),(-1.2,.12,1.415),'luz',.002), cyl(.1,.015,(-.35,-.45,.07),'acero')]); save('calle')
def muro():
    """remodelacion: esquina de un interior"""
    reset(); group('piso', [box((2.6,2.6,.08),(0,0,-.04),'concreto',.01)]); o = []
    for i in range(6):
        for j in range(6): o.append(box((.41,.41,.03),(-1.07+.428*i,-1.07+.428*j,.018),'blanco' if (i+j)%2 else 'acero',.006))
    group('loseta', o); group('muros', [box((2.6,.1,1.7),(0,1.25,.85),'blanco',.01), box((.1,2.6,1.7),(-1.25,0,.85),'blanco',.01)])
    group('pintura', [box((1.55,.02,1.5),(.5,1.19,.86),'rojo',.004)]); group('cancel', [box((.03,1.5,1.2),(-1.18,-.2,.86),'vidrio',.004)]+[box((.06,.05,1.28),(-1.18,-.95+.5*k,.86),'oscuro',.006) for k in range(4)]+[box((.06,1.55,.05),(-1.18,-.2,z),'oscuro',.006) for z in (.24,1.5)])
    group('detalles', [box((1.0,.42,.06),(.55,.9,.62),'madera',.012)]+[box((.05,.36,.6),(.55+s*.44,.9,.31),'oscuro',.008) for s in (-1,1)]+[box((.5,.03,.6),(.55,1.17,1.16),'vidrio',.01), cyl(.16,.2,(1.0,-.6,.12),'blanco',r2=.18), cyl(.15,.02,(1.0,-.6,.215),'rojo')]); save('muro')
for f in (casco, viga, block, castillo, gancho, nivel, rodillo, dron, excavadora, nave, agencia, casa, calle, muro): f()
