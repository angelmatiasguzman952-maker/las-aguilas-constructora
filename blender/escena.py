# Nave industrial con oficinas de la portada de Las Aguilas. blender -b -P escena.py -- <salida> <muestras> <frames|still> [ancho alto]
import bpy, bmesh, math, sys, os
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
OUT, SAMPLES, MODO = a[0], int(a[1]), a[2]
W, H = (int(a[3]), int(a[4])) if len(a) > 4 else (1920, 1080)
DIR = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------- materiales ----------
def mat(nombre, color, rough=.5, metal=0., extra=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if extra: extra(nt, b)
    return m

def sk(n, nombre, tipo='RGBA', salida=False):
    return next(x for x in (n.outputs if salida else n.inputs) if x.name == nombre and x.type == tipo)

def nodo(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items(): setattr(n, k, v)
    return n

def concreto(escala, base, var=.06):
    def f(nt, b):
        tc = nodo(nt, 'ShaderNodeTexCoord'); ns = nodo(nt, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = escala; ns.inputs['Detail'].default_value = 12
        nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
        r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*[c - var for c in base], 1); r.color_ramp.elements[1].color = (*[c + var * .6 for c in base], 1)
        nt.links.new(ns.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
        bm = nodo(nt, 'ShaderNodeBump'); bm.inputs['Strength'].default_value = .08; nt.links.new(ns.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    return f

M = {}
M['concreto'] = mat('concreto', (.50, .49, .46), .8, extra=concreto(3, (.50, .49, .46), .05))
M['panel'] = mat('panel', (.74, .74, .72), .55, extra=concreto(1.2, (.74, .74, .72), .015))
M['blanco'] = mat('blanco', (.86, .86, .85), .45)
def ondulado(nt, b):
    tc = nodo(nt, 'ShaderNodeTexCoord'); wv = nodo(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X'); wv.inputs['Scale'].default_value = 18
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector']); bm = nodo(nt, 'ShaderNodeBump'); bm.inputs['Strength'].default_value = .35
    nt.links.new(wv.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
M['lamina'] = mat('lamina', (.30, .33, .37), .4, .7, ondulado)
M['aluminio'] = mat('aluminio', (.16, .17, .19), .35, .8)
def vidrio(nt, b):
    b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.52
M['vidrio'] = mat('vidrio', (.55, .64, .68), .02, 0, vidrio)
M['interior'] = mat('interior', (.06, .065, .07), .7)
M['techo_int'] = mat('techo_int', (.75, .75, .74), .8)
def luz(nt, b):
    b.inputs['Emission Color'].default_value = (1, .97, .9, 1); b.inputs['Emission Strength'].default_value = 6
M['luz'] = mat('luz', (1, 1, 1), .5, 0, luz)
M['cortina'] = mat('cortina', (.20, .21, .23), .45, .6, ondulado)
M['sello'] = mat('sello', (.04, .04, .045), .8)
M['amarillo'] = mat('amarillo', (.85, .62, .05), .5)
M['mantillo'] = mat('mantillo', (.10, .08, .07), .95, extra=concreto(40, (.10, .08, .07), .04))
M['pintura'] = mat('pintura', (.88, .88, .86), .6)

def piso(nt, b):  # concreto con juntas cada 6 m
    tc = nodo(nt, 'ShaderNodeTexCoord'); br = nodo(nt, 'ShaderNodeTexBrick', offset=0, squash=1)
    br.inputs['Scale'].default_value = 1 / 7.5 * 2; br.inputs['Mortar Size'].default_value = .006; br.inputs['Brick Width'].default_value = .5; br.inputs['Row Height'].default_value = .5
    br.inputs['Color1'].default_value = (.55, .545, .53, 1); br.inputs['Color2'].default_value = (.53, .525, .51, 1); br.inputs['Mortar'].default_value = (.42, .42, .41, 1)
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    ns = nodo(nt, 'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .35; ns.inputs['Detail'].default_value = 8; nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    mx = nodo(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='OVERLAY'); mx.inputs['Factor'].default_value = .4
    nt.links.new(br.outputs['Color'], sk(mx, 'A')); nt.links.new(ns.outputs['Fac'], sk(mx, 'B')); cam = nodo(nt, 'ShaderNodeCameraData'); hz = nodo(nt, 'ShaderNodeMapRange'); hz.inputs['From Min'].default_value = 150; hz.inputs['From Max'].default_value = 6000; hz.inputs['To Max'].default_value = .8
    nt.links.new(cam.outputs['View Distance'], hz.inputs['Value']); m2 = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); sk(m2, 'B').default_value = (.62, .70, .80, 1)
    nt.links.new(hz.outputs['Result'], m2.inputs['Factor']); nt.links.new(sk(mx, 'Result', salida=True), sk(m2, 'A')); nt.links.new(sk(m2, 'Result', salida=True), b.inputs['Base Color'])
    n2 = nodo(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 60; nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
    bm = nodo(nt, 'ShaderNodeBump'); bm.inputs['Strength'].default_value = .05; nt.links.new(n2.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
M['piso'] = mat('piso', (.7, .7, .68), .82, extra=piso)

def logo(nt, b):
    im = nodo(nt, 'ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(DIR, 'marca.png'))
    nt.links.new(im.outputs['Color'], b.inputs['Base Color']); nt.links.new(im.outputs['Alpha'], b.inputs['Alpha'])
    b.inputs['Metallic'].default_value = .55; b.inputs['Roughness'].default_value = .3
M['logo'] = mat('logo', (1, 1, 1), .3, .5, logo)

# ---------- geometria ----------
def caja(nombre, x0, y0, z0, x1, y1, z1, m):
    me = bpy.data.meshes.new(nombre); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
    bmesh.ops.translate(bm, vec=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), verts=bm.verts)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nombre, me); o.data.materials.append(M[m]); sc.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = False
    return o

L, D = 84, 30          # nave: largo sobre X (anden), fondo sobre Y
HN, HO = 11.6, 9.8     # alturas nave / oficinas
OX = 13                # fondo de las oficinas sobre X
# nave
caja('nave_muro', .3, 0, 0, L, D, 8.6, 'panel')
caja('nave_lamina', .3, .05, 8.6, L, D, HN - .45, 'lamina')
caja('nave_pretil', .1, -.15, HN - .45, L + .2, D, HN, 'blanco')
for x in range(9, L, 9): caja(f'junta{x}', x - .015, -.02, .05, x + .015, 0, 8.6, 'sello')
caja('franja', .3, -.03, 8.55, L, 0, 8.65, 'aluminio')
for i, x in enumerate([22, 30.5, 39, 47.5]):  # andenes
    caja(f'cortina{i}', x, -.05, .9, x + 3, .2, 4.1, 'cortina')
    caja(f'marco{i}', x - .35, -.35, .9, x + 3.35, -.02, 4.4, 'sello'); caja(f'hueco{i}', x - .05, -.4, .95, x + 3.05, -.3, 4.15, 'cortina')
    caja(f'nivel{i}', x - .2, -.6, 0, x + 3.2, 0, .9, 'concreto')
    for dx in (-.25, 3.05): caja(f'tope{i}{dx}', x + dx, -.75, .55, x + dx + .2, -.35, .9, 'sello')
    caja(f'franjaam{i}', x - .2, -.62, .78, x + 3.2, -.58, .9, 'amarillo')
    caja(f'lampara{i}', x + 1.2, -.35, 6.3, x + 1.8, 0, 6.5, 'aluminio')
for i, x in enumerate([60, 63]): caja(f'reja{i}', x, -.05, 6.8, x + 1.1, 0, 7.3, 'aluminio')
caja('puerta', 55, -.04, 0, 56.1, 0, 2.3, 'aluminio')
# logotipo sobre el muro del anden
LX = 4.2  # donde estaba, mas grande
lg = bpy.data.meshes.new('logo'); lw = 12.6; lh = lw * 200 / 720
lg.from_pydata([(LX, -.2, 6.2), (LX + lw, -.2, 6.2), (LX + lw, -.2, 6.2 + lh), (LX, -.2, 6.2 + lh)], [], [(0, 1, 2, 3)])
lg.uv_layers.new(); uv = lg.uv_layers[0].data
for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv[i].uv = c
o = bpy.data.objects.new('logo', lg); o.data.materials.append(M['logo']); sc.collection.objects.link(o)

# oficinas: volumen en la esquina, fachada de vidrio hacia -X
caja('of_losa', 0, 0, 0, OX, D, .25, 'concreto')
caja('of_cubierta', 0, 0, HO - 1.5, OX, D, HO, 'concreto')
caja('of_fascia', -.9, -.9, HO - 1.5, -.3, D + .4, HO, 'concreto')   # marco de concreto solo en la fachada de vidrio, sin tapar el logo
caja('of_fascia2', -.3, -.12, HO - 1.5, OX, D + .4, HO, 'concreto')
caja('of_panel', -.6, -.2, 7.1, .1, D, HO - 1.5, 'panel')
caja('of_pilar', -.9, -.9, 0, .2, .2, HO - 1.5, 'concreto')
caja('of_remate', -.9, D - .3, 0, .2, D + .4, HO - 1.5, 'concreto')
caja('of_lateral', 0, -.02, .25, OX, .3, 7.1, 'concreto')
caja('vidrio', -.05, .2, .25, .0, D - .3, 7.1, 'vidrio')
y = .2
while y < D - .3:  # parteluces
    caja(f'mul{y:.1f}', -.14, y - .04, .25, .0, y + .04, 7.1, 'aluminio'); y += 1.55
for z in (.25, 3.6, 5.4, 7.05): caja(f'trav{z}', -.14, .2, z - .04, .0, D - .3, z + .04, 'aluminio')
caja('marquesina', -3.2, 13, 3.6, 0, 19.5, 3.85, 'pintura')
# interior visible tras el vidrio
caja('int_fondo', 7, .3, .25, 7.2, D - .4, 7.1, 'interior')
caja('int_entrepiso', .3, .3, 3.55, 7, D - .4, 3.75, 'techo_int')
caja('int_techo', .3, .3, 7.0, 7, D - .4, 7.1, 'techo_int')
for yy in range(2, int(D) - 2, 3):
    for zz in (3.5, 6.95): caja(f'lum{yy}{zz}', 1.5, yy, zz - .03, 5.5, yy + .5, zz, 'luz')
for yy in (4, 9, 15, 22):  # mobiliario sencillo
    caja(f'mesa{yy}', 2.5, yy, .25, 4, yy + 1.6, 1.0, 'interior'); caja(f'mesa2{yy}', 2.5, yy, 3.75, 4.3, yy + 1.6, 4.5, 'interior')

# terreno, jardinera y cajones
caja('suelo', -12000, -12000, -.2, 12000, 12000, 0, 'piso')
caja('jardinera', -4.6, -1, 0, -.9, D + 2, .05, 'mantillo')
caja('guarnicion', -4.75, -1.2, 0, -4.5, D + 2, .15, 'concreto')
for i in range(9): caja(f'linea{i}', -18, D - 2 - i * 3, .002, -10, D - 1.88 - i * 3, .006, 'pintura')
# postes de luz del estacionamiento
for i, (px, py) in enumerate([(-22, 26), (-22, 8)]):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.09, depth=9, location=(px, py, 4.5)); p = bpy.context.object; p.data.materials.append(M['aluminio'])
    caja(f'brazo{i}', px - .05, py - 1.3, 8.85, px + .05, py, 8.95, 'aluminio'); caja(f'cabeza{i}', px - .25, py - 1.9, 8.75, px + .25, py - 1.1, 8.95, 'aluminio')
# pastos ornamentales: instancias de una mata
mb = bmesh.new(); import random; random.seed(4)
for k in range(26):
    ang = random.uniform(0, 6.28); r = random.uniform(0, .08); h = random.uniform(.55, .95); lean = random.uniform(.15, .35)
    base = Vector((math.cos(ang) * r, math.sin(ang) * r, 0)); tip = base + Vector((math.cos(ang) * lean, math.sin(ang) * lean, h))
    side = Vector((-math.sin(ang), math.cos(ang), 0)) * .012
    v = [mb.verts.new(base - side), mb.verts.new(base + side), mb.verts.new(tip)]; mb.faces.new(v)
mm = bpy.data.meshes.new('mata'); mb.to_mesh(mm); mata = bpy.data.objects.new('mata', mm); sc.collection.objects.link(mata)
mata.data.materials.append(mat('pasto', (.55, .55, .30), .6)); mata.location = (0, 0, -50)
for i, yy in enumerate([1.5, 4.2, 7.0, 10.1, 13.4, 16.8, 19.7, 22.5, 25.6, 28.4]):
    for dx in (-3.6, -2.0):
        c = mata.copy(); c.location = (dx + random.uniform(-.3, .3), yy + random.uniform(-.6, .6), .05); c.rotation_euler.z = random.uniform(0, 6.28); s = random.uniform(.8, 1.25); c.scale = (s, s, s); sc.collection.objects.link(c)

# montañas lejanas con nieve en la cima del volcan
def montana(nombre, cx, cy, radio, alto, ruido, nieve):
    me = bpy.data.meshes.new(nombre); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=280, y_segments=280, size=radio)
    from mathutils import noise
    for v in bm.verts:
        d = v.co.length / radio; h = alto * max(0, 1 - d) ** 1.35 + ruido * noise.ridged_multi_fractal(v.co * (4 / radio), .9, 2.1, 7, 1, 2) * max(0, 1 - d) ** .7
        v.co.z = max(0, h)
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(nombre, me); o.location = (cx, cy, -40); sc.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = True
    m = bpy.data.materials.new(nombre); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .9
    gp = nodo(nt, 'ShaderNodeTexCoord'); sep = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(gp.outputs['Object'], sep.inputs['Vector'])
    r = nodo(nt, 'ShaderNodeMapRange'); r.inputs['From Min'].default_value = nieve; r.inputs['From Max'].default_value = nieve + 120
    nt.links.new(sep.outputs['Z'], r.inputs['Value'])
    cr = nodo(nt, 'ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.07, .085, .11, 1); cr.color_ramp.elements[1].color = (.9, .92, .95, 1)
    nt.links.new(r.outputs['Result'], cr.inputs['Fac'])
    # bruma: se funde con el cielo segun la distancia
    cam = nodo(nt, 'ShaderNodeCameraData'); hz = nodo(nt, 'ShaderNodeMapRange'); hz.inputs['From Min'].default_value = 1500; hz.inputs['From Max'].default_value = 14000; hz.inputs['To Min'].default_value = .3; hz.inputs['To Max'].default_value = .62
    nt.links.new(cam.outputs['View Distance'], hz.inputs['Value'])
    mx = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); sk(mx, 'B').default_value = (.30, .40, .54, 1)
    nt.links.new(hz.outputs['Result'], mx.inputs['Factor']); nt.links.new(cr.outputs['Color'], sk(mx, 'A')); nt.links.new(sk(mx, 'Result', salida=True), b.inputs['Base Color'])
    o.data.materials.append(m)
VOLC = Vector((2936, 9035, 0))
montana('volcan', VOLC.x * 1.25, VOLC.y * 1.25, 4200, 1750, 160, 1420)
montana('sierra1', 836,7956, 3000, 700, 260, 9999)
montana('sierra2', 4994,9801, 3800, 800, 300, 9999)
montana('sierra3', -1254,11934, 4200, 620, 260, 9999)

# ---------- la obra se levanta: losa, estructura de acero, muros y fachada; luego queda terminada ----------
def recorte(m, eje, claves):
    """Oculta lo que pasa del limite animado sobre el eje (X o Z) del mundo."""
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); src = out.inputs['Surface'].links[0].from_socket
    geo = nodo(nt, 'ShaderNodeNewGeometry'); sep = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], sep.inputs['Vector'])
    v = nodo(nt, 'ShaderNodeValue'); cmp = nodo(nt, 'ShaderNodeMath', operation='GREATER_THAN')
    nt.links.new(sep.outputs[eje], cmp.inputs[0]); nt.links.new(v.outputs[0], cmp.inputs[1])
    tr = nodo(nt, 'ShaderNodeBsdfTransparent'); mx = nodo(nt, 'ShaderNodeMixShader')
    nt.links.new(cmp.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    for f, val in claves: v.outputs[0].default_value = val; v.outputs[0].keyframe_insert('default_value', frame=f)

M['losa'] = mat('losa', (.58, .57, .54), .75, extra=concreto(2.5, (.58, .57, .54), .04))
M['acero'] = mat('acero', (.30, .33, .36), .42, .85)
caja('losa', -.2, -.2, 0, L + .2, D + .2, .12, 'losa')
cols = [0.7] + list(range(9, L, 9)) + [L - .7]
for x in cols:
    for yy in (.7, D / 2, D - .7): caja(f'col{x}_{yy}', x - .18, yy - .18, .12, x + .18, yy + .18, HN - .6, 'acero')
    caja(f'trabe{x}', x - .14, .5, HN - 1.25, x + .14, D - .5, HN - .6, 'acero')
for yy in range(1, int(D), 3): caja(f'larguero{yy}', .5, yy - .07, HN - .6, L - .5, yy + .07, HN - .42, 'acero')
for x in (0.7, L - .7):  # contraventeo en las cabeceras
    for yy0, yy1 in ((.7, D / 2), (D / 2, D - .7)):
        o = caja(f'diag{x}{yy0}', x - .05, -.05, -4.6, x + .05, .05, 4.6, 'acero'); o.location = (0, (yy0 + yy1) / 2, (HN - .6) / 2); o.rotation_euler.x = math.atan2(yy1 - yy0, HN - .7)
F = {'losa': [(1, -1), (8, -1), (32, L + 1)], 'acero': [(26, 0), (74, HN + .2)], 'muros': [(80, -.2), (140, HN + 1)], 'logo': [(140, 0), (158, 1)]}
recorte(M['losa'], 'X', F['losa']); recorte(M['acero'], 'Z', F['acero'])
for k, m in M.items():
    if k not in ('piso', 'losa', 'acero', 'logo'): recorte(m, 'Z', F['muros'])
recorte(bpy.data.materials['pasto'], 'Z', F['muros'])
nt = M['logo'].node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); im = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
fa = nodo(nt, 'ShaderNodeValue'); ml = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); nt.links.new(im.outputs['Alpha'], ml.inputs[0]); nt.links.new(fa.outputs[0], ml.inputs[1]); nt.links.new(ml.outputs[0], b.inputs['Alpha'])
for f, val in F['logo']: fa.outputs[0].default_value = val; fa.outputs[0].keyframe_insert('default_value', frame=f)

# ---------- cielo y sol ----------
w = bpy.data.worlds.new('mundo'); sc.world = w; w.use_nodes = True; nt = w.node_tree
sky = nodo(nt, 'ShaderNodeTexSky')
try: sky.sky_type = 'MULTIPLE_SCATTERING'
except TypeError: sky.sky_type = 'SINGLE_SCATTERING'
SUN_EL, SUN_ROT = math.radians(float(os.environ.get('SEL', '46'))), math.radians(float(os.environ.get('SROT', '292')))
sky.sun_elevation = SUN_EL; sky.sun_rotation = SUN_ROT; sky.altitude = 2100; sky.air_density = .9; sky.aerosol_density = 1.2; sky.sun_disc = True
bg = next(n for n in nt.nodes if n.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = float(os.environ.get('CIELO', '.05'))
# nubes altas y delgadas sobre el cielo
tc = nodo(nt, 'ShaderNodeTexCoord'); mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.9, 2.5, 22)
nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nz = nodo(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 10; nz.inputs['Roughness'].default_value = .62
nt.links.new(mp.outputs['Vector'], nz.inputs['Vector']); cl = nodo(nt, 'ShaderNodeMapRange'); cl.inputs['From Min'].default_value = .6; cl.inputs['From Max'].default_value = .85; cl.inputs['To Max'].default_value = .45
nt.links.new(nz.outputs['Fac'], cl.inputs['Value'])
sep = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs['Vector']); al = nodo(nt, 'ShaderNodeMapRange'); al.inputs['From Min'].default_value = .02; al.inputs['From Max'].default_value = .25
nt.links.new(sep.outputs['Z'], al.inputs['Value']); ml = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); nt.links.new(cl.outputs['Result'], ml.inputs[0]); nt.links.new(al.outputs['Result'], ml.inputs[1])
bw = nodo(nt, 'ShaderNodeRGBToBW'); nt.links.new(sky.outputs['Color'], bw.inputs['Color']); br2 = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); br2.inputs[1].default_value = 1.9; nt.links.new(bw.outputs['Val'], br2.inputs[0])
sm = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); nt.links.new(ml.outputs['Value'], sm.inputs['Factor']); nt.links.new(sky.outputs['Color'], sk(sm, 'A')); nt.links.new(br2.outputs['Value'], sk(sm, 'B'))
nt.links.new(sk(sm, 'Result', salida=True), bg.inputs['Color'])
# shortcut: el cielo ilumina pero no lleva nubes; si se piden, sumar un plano de nubes con ruido.

# ---------- camara: vaiven lento y continuo, el primer y ultimo cuadro coinciden ----------
cam = bpy.data.cameras.new('cam'); cam.lens = 28; cam.sensor_width = 36
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
cam.dof.use_dof = False; cam.clip_end = 40000
T = 240; sc.frame_start = 1; sc.frame_end = T; sc.render.fps = 24
BASE, MIRA = Vector((-24, -31, 1.7)), Vector((13, 9, 5.6))
from mathutils import Matrix
MIRA = BASE + Matrix.Rotation(math.radians(4.5), 3, 'Z') @ (MIRA - BASE)  # el edificio a la derecha, el texto a la izquierda
LAT = (Vector((1, -0.8, 0))).normalized()
for f in range(1, T + 1):
    t = (f - 1) / T * 2 * math.pi
    p = BASE + LAT * (5.5 * math.sin(t)) + Vector((0, 0, .45 * math.sin(2 * t + .7)))
    m = MIRA + LAT * (1.4 * math.sin(t))
    co.location = p; co.rotation_euler = (m - p).to_track_quat('-Z', 'Y').to_euler()
    co.keyframe_insert('location', frame=f); co.keyframe_insert('rotation_euler', frame=f)

# ---------- render ----------
try: sc.render.engine = 'CYCLES'
except TypeError as e: print(e)
pr = bpy.context.preferences.addons['cycles'].preferences
for dev in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = dev; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; break
    except TypeError: pass
sc.cycles.device = 'GPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPTIX'
except TypeError: pass
sc.cycles.transparent_max_bounces = 96; sc.cycles.max_bounces = 6; sc.cycles.transmission_bounces = 6; sc.cycles.glossy_bounces = 3
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError: pass
sc.view_settings.exposure = float(os.environ.get("EXPO", "-0.65"))
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '8'
if MODO == 'still':
    for f in a[5:] or ['1']:
        sc.frame_set(int(f)); sc.render.filepath = f'{OUT}_{f}.png'; bpy.ops.render.render(write_still=True)
else:
    sc.frame_start = int(os.environ.get('DESDE', sc.frame_start))  # DESDE=140 rehace solo el final
    sc.render.filepath = OUT; bpy.ops.render.render(animation=True)
