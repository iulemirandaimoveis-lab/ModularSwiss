"""Renderiza uma casa exportada (GLB + JSON) no Cycles.

python scripts/render/render.py <pasta> <modelo> <saida.png> [--w 1600 --h 1000 --samples 160 --luz golden --cam fachada]
"""
import argparse
import json
import math
import random

import bpy
from mathutils import Vector, noise

ap = argparse.ArgumentParser()
ap.add_argument("dir")
ap.add_argument("model")
ap.add_argument("out")
ap.add_argument("--w", type=int, default=1600)
ap.add_argument("--h", type=int, default=1000)
ap.add_argument("--samples", type=int, default=160)
ap.add_argument("--luz", choices=["golden", "dia"], default="golden")
ap.add_argument("--cam", choices=["fachada", "aerea"], default="fachada")
A = ap.parse_args()
random.seed(7)
DUSK = A.luz == "golden"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f"{A.dir}/{A.model}.glb")
L = json.load(open(f"{A.dir}/{A.model}.json"))
sc = bpy.context.scene


def V(x, y, z):
    """coordenadas do site (y para cima, frente em +z) para o Blender"""
    return Vector((x, -z, y))


# ---------------------------------------------------------------- materiais
def nodes(mat):
    nt = mat.node_tree
    return nt, nt.nodes, nt.links


def fresh(mat):
    nt, n, k = nodes(mat)
    img = next((x.image for x in n if x.type == "TEX_IMAGE"), None)
    n.clear()
    return nt, n, k, n.new("ShaderNodeOutputMaterial"), img


def glass(mat, tint=(0.93, 0.97, 0.96)):
    nt, n, k, out, _ = fresh(mat)
    mix, fr = n.new("ShaderNodeMixShader"), n.new("ShaderNodeFresnel")
    tr, gl = n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeBsdfGlossy")
    fr.inputs["IOR"].default_value = 1.62
    tr.inputs["Color"].default_value = (*tint, 1)
    gl.inputs["Roughness"].default_value = 0
    k.new(fr.outputs[0], mix.inputs[0])
    k.new(tr.outputs[0], mix.inputs[1])
    k.new(gl.outputs[0], mix.inputs[2])
    k.new(mix.outputs[0], out.inputs[0])


def mirror(mat):
    nt, n, k, out, _ = fresh(mat)
    gl = n.new("ShaderNodeBsdfGlossy")
    gl.inputs["Color"].default_value = (0.9, 0.92, 0.92, 1)
    gl.inputs["Roughness"].default_value = 0
    k.new(gl.outputs[0], out.inputs[0])


def water(mat):
    nt, n, k, out, _ = fresh(mat)
    p, geo, no, bump = (n.new(t) for t in ("ShaderNodeBsdfPrincipled", "ShaderNodeNewGeometry", "ShaderNodeTexNoise", "ShaderNodeBump"))
    vor, ramp = n.new("ShaderNodeTexVoronoi"), n.new("ShaderNodeValToRGB")
    no.inputs["Scale"].default_value = 1.7
    no.inputs["Detail"].default_value = 3
    k.new(geo.outputs["Position"], no.inputs["Vector"])
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.12
    k.new(no.outputs[0], bump.inputs["Height"])
    # cáusticas suaves no fundo
    vor.feature = "SMOOTH_F1"
    vor.inputs["Scale"].default_value = 1.4
    k.new(geo.outputs["Position"], vor.inputs["Vector"])
    ramp.color_ramp.elements[0].color = (0.025, 0.25, 0.3, 1)
    ramp.color_ramp.elements[1].color = (0.07, 0.42, 0.46, 1)
    k.new(vor.outputs["Distance"], ramp.inputs[0])
    k.new(ramp.outputs[0], p.inputs["Base Color"])
    k.new(ramp.outputs[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = 0.55 if DUSK else 0.12
    p.inputs["Roughness"].default_value = 0.02
    p.inputs["IOR"].default_value = 1.45
    k.new(bump.outputs[0], p.inputs["Normal"])
    k.new(p.outputs[0], out.inputs[0])


def foliage(mat):
    tint = next((x for x in mat.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None)
    nt, n, k, out, img = fresh(mat)
    base = (0.22, 0.42, 0.13) if "needle" not in mat.name else (0.1, 0.2, 0.09)
    t, mul, add, tr, df, mix, tp = (n.new(x) for x in ("ShaderNodeTexImage", "ShaderNodeMix", "ShaderNodeMixShader", "ShaderNodeBsdfTranslucent", "ShaderNodeBsdfPrincipled", "ShaderNodeMixShader", "ShaderNodeBsdfTransparent"))
    info, hsv = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeHueSaturation")
    t.image = img
    mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
    mul.inputs[0].default_value = 1
    mul.inputs[7].default_value = (*base, 1)
    k.new(t.outputs["Color"], mul.inputs[6])
    k.new(mul.outputs[2], hsv.inputs["Color"])
    rng = n.new("ShaderNodeMapRange")
    rng.inputs["To Min"].default_value, rng.inputs["To Max"].default_value = 0.75, 1.3
    k.new(info.outputs["Random"], rng.inputs[0])
    k.new(rng.outputs[0], hsv.inputs["Value"])
    k.new(hsv.outputs[0], df.inputs["Base Color"])
    k.new(hsv.outputs[0], tr.inputs["Color"])
    df.inputs["Roughness"].default_value = 0.55
    add.inputs[0].default_value = 0.35
    k.new(df.outputs[0], add.inputs[1])
    k.new(tr.outputs[0], add.inputs[2])
    k.new(t.outputs["Alpha"], mix.inputs[0])
    k.new(tp.outputs[0], mix.inputs[1])
    k.new(add.outputs[0], mix.inputs[2])
    k.new(mix.outputs[0], out.inputs[0])


def principled(name, color, rough, bump=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt, n, k = nodes(mat)
    p = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = rough
    a, b = color
    geo, no, ramp = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB")
    no.inputs["Scale"].default_value = 0.35
    no.inputs["Detail"].default_value = 8
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.35, 0.65
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*a, 1), (*b, 1)
    k.new(geo.outputs["Position"], no.inputs["Vector"])
    k.new(no.outputs[0], ramp.inputs[0])
    k.new(ramp.outputs[0], p.inputs["Base Color"])
    if bump:
        nb, bp = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
        nb.inputs["Scale"].default_value = bump
        bp.inputs["Distance"].default_value = 0.01
        k.new(geo.outputs["Position"], nb.inputs["Vector"])
        k.new(nb.outputs[0], bp.inputs["Height"])
        k.new(bp.outputs[0], p.inputs["Normal"])
    return mat


for mat in list(bpy.data.materials):
    key = mat.name.split(".")[0]
    p = next((x for x in mat.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if mat.use_nodes else None
    if key == "glass":
        glass(mat)
    elif key == "mirror":
        mirror(mat)
    elif key == "water":
        water(mat)
    elif key == "foliage":
        foliage(mat)
    elif key in ("led", "flame") and p:
        p.inputs["Base Color"].default_value = (0, 0, 0, 1)
        p.inputs["Emission Color"].default_value = (1, 0.24, 0.02, 1)
        p.inputs["Emission Strength"].default_value = (1.1 if key == "led" else 1.3) * (1 if DUSK else 0.4)
    elif p:
        # a luz interna vem de luminárias reais, não de emissão no material
        p.inputs["Emission Strength"].default_value = 0
        for link in list(p.inputs["Emission Color"].links):
            mat.node_tree.links.remove(link)
        if key == "solar":
            p.inputs["Coat Weight"].default_value = 1


def warm(loc, size, power):
    d = bpy.data.lights.new("luz", "AREA")
    d.shape, d.size, d.size_y = "RECTANGLE", size[0], size[1]
    d.energy, d.color = power, (1, 0.68, 0.38)
    o = bpy.data.objects.new("luz", d)
    o.location = loc
    o.visible_camera = o.visible_glossy = False
    sc.collection.objects.link(o)


K = 1 if DUSK else 0.15
for v in L["volumes"]:
    warm(V(v["x"], 0.45 + v["y0"] + v["h"] - 0.45, v["z"]), (v["w"] * 0.7, v["l"] * 0.7), 3.6 * v["w"] * v["l"] * K)
f = L.get("frame")
if f:
    warm(V(0, 3.3, L["houseZ"] + f["L"] * 0.1), (f["W"] * 0.45, f["L"] * 0.6), 4.2 * f["W"] * f["L"] * K)

# em casa estreita o totem da marca tapa a entrada
if L["width"] <= 8:
    bpy.context.view_layer.update()
    spot = V(*L["totem"])
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        c = sum((o.matrix_world @ Vector(b) for b in o.bound_box), Vector()) / 8
        if (c.xy - spot.xy).length < 0.5 and c.z < 2.3:
            bpy.data.objects.remove(o)

# ---------------------------------------------------------------- terreno e entorno
box = L["lotBox"]
turf = principled("gramado", ((0.045, 0.1, 0.018), (0.09, 0.16, 0.035)), 1, 60)


def plane(x0, x1, z0, z1, y, mat):
    me = bpy.data.meshes.new("chao")
    me.from_pydata([V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)], [], [(0, 3, 2, 1)])
    me.materials.append(mat)
    sc.collection.objects.link(bpy.data.objects.new("chao", me))


front = box["z1"]
plane(-600, 600, -600, 600, -0.02, turf)
plane(-400, 400, front + 0.15, front + 2.6, 0.03, principled("calcada", ((0.27, 0.26, 0.24), (0.36, 0.35, 0.32)), 0.9, 25))
plane(-400, 400, front + 2.6, front + 10, 0.01, principled("asfalto", ((0.035, 0.035, 0.037), (0.055, 0.055, 0.056)), 0.85, 90))

# gramado: um tapete de lâminas repetido em instâncias
S = 2.0
verts, faces = [], []
for _ in range(5200):
    x, y, a, h = random.uniform(0, S), random.uniform(0, S), random.uniform(0, 6.3), random.uniform(0.035, 0.085)
    w, lean = 0.0035, random.uniform(0.01, 0.045)
    c, s = math.cos(a), math.sin(a)
    i = len(verts)
    verts += [(x - s * w, y + c * w, 0), (x + s * w, y - c * w, 0), (x + c * lean, y + s * lean, h)]
    faces.append((i, i + 1, i + 2))
tile = bpy.data.meshes.new("grama")
tile.from_pydata(verts, [], faces)
blade = principled("lamina", ((0.07, 0.15, 0.025), (0.15, 0.25, 0.05)), 0.6)
tile.materials.append(blade)
x = box["x0"] - 14
while x < box["x1"] + 14:
    z = front - 16
    while z < front - 0.1:
        o = bpy.data.objects.new("grama", tile)
        o.location = V(x, 0, z + S if z + S < front else front)
        sc.collection.objects.link(o)
        z += S
    x += S

# serras: relevo contínuo com perspectiva aérea
def hills(r, h, freq, seed, color, k):
    n, rows = 420, 14
    vs, fs = [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(n + 1):
            a = math.pi * (i / n) * 1.2 - 0.1 * math.pi
            rr = r + t * h * 3.2
            p = Vector((math.cos(a) * rr, math.sin(a) * rr, 0))
            amp = 0.5 + 0.9 * noise.fractal(Vector((a * freq, seed, t * 0.4)), 1, 2, 5)
            z = h * max(0.05, amp) * math.sin(t * math.pi * 0.5) + h * 0.07 * noise.fractal(p * 0.06, 1, 2, 4)
            vs.append((p.x, p.y, z - 2))
    for j in range(rows):
        for i in range(n):
            q = j * (n + 1) + i
            fs.append((q, q + 1, q + n + 2, q + n + 1))
    me = bpy.data.meshes.new("serra")
    me.from_pydata(vs, [], fs)
    mat = principled("serra", (tuple(c * 0.7 for c in color), color), 1)
    nt, nn, kk = nodes(mat)
    haze = nn.new("ShaderNodeEmission")
    haze.inputs[0].default_value = (0.62, 0.5, 0.5, 1) if DUSK else (0.5, 0.64, 0.8, 1)
    haze.inputs[1].default_value = 0.55 if DUSK else 0.9
    mix = nn.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = k
    pr = next(x for x in nn if x.type == "BSDF_PRINCIPLED")
    ou = next(x for x in nn if x.type == "OUTPUT_MATERIAL")
    bn = next(x for x in nn if x.type == "TEX_NOISE")
    bn.inputs["Scale"].default_value = 0.08
    kk.new(pr.outputs[0], mix.inputs[1])
    kk.new(haze.outputs[0], mix.inputs[2])
    kk.new(mix.outputs[0], ou.inputs[0])
    me.materials.append(mat)
    for q in me.polygons:
        q.use_smooth = True
    sc.collection.objects.link(bpy.data.objects.new("serra", me))


hills(150, 22, 3.1, 2.0, (0.05, 0.1, 0.035), 0.1)
hills(300, 62, 2.3, 9.0, (0.06, 0.11, 0.06), 0.34)
hills(560, 130, 1.7, 21.0, (0.08, 0.12, 0.1), 0.62)

# ---------------------------------------------------------------- céu
w = bpy.data.worlds.new("ceu")
sc.world = w
w.use_nodes = True
nt, n, k = w.node_tree, w.node_tree.nodes, w.node_tree.links
sky, bg = n.new("ShaderNodeTexSky"), next(x for x in n if x.type == "BACKGROUND")
types = [i.identifier for i in sky.bl_rna.properties["sky_type"].enum_items]
sky.sky_type = next(t for t in ("MULTIPLE_SCATTERING", "NISHITA", types[0]) if t in types)
sky.sun_disc = True
sky.sun_size = math.radians(1.2)
sky.sun_intensity = 0.45 if DUSK else 0.6
sky.sun_elevation = math.radians(4.5 if DUSK else 38)
sky.sun_rotation = math.radians(212 if DUSK else 205)
# nuvens altas: ruído projetado num plano, somado ao céu
tc, mp, no, ramp, mixc = (n.new(x) for x in ("ShaderNodeTexCoord", "ShaderNodeVectorMath", "ShaderNodeTexNoise", "ShaderNodeValToRGB", "ShaderNodeMix"))
sep = n.new("ShaderNodeSeparateXYZ")
mx = n.new("ShaderNodeMath")
mx.operation = "MAXIMUM"
mx.inputs[1].default_value = 0.06
k.new(tc.outputs["Generated"], sep.inputs[0])
k.new(sep.outputs[2], mx.inputs[0])
mp.operation = "DIVIDE"
comb = n.new("ShaderNodeCombineXYZ")
for i in range(3):
    k.new(mx.outputs[0], comb.inputs[i])
k.new(tc.outputs["Generated"], mp.inputs[0])
k.new(comb.outputs[0], mp.inputs[1])
k.new(mp.outputs[0], no.inputs["Vector"])
no.inputs["Scale"].default_value = 0.55
no.inputs["Detail"].default_value = 9
no.inputs["Distortion"].default_value = 0.6
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.5, 0.78
ramp.color_ramp.elements[1].color = (0.75, 0.75, 0.75, 1)
k.new(no.outputs[0], ramp.inputs[0])
mixc.data_type = "RGBA"
k.new(ramp.outputs[0], mixc.inputs[0])
k.new(sky.outputs[0], mixc.inputs[6])
mixc.inputs[7].default_value = (5.2, 3.3, 2.7, 1) if DUSK else (9, 9.4, 10, 1)
k.new(mixc.outputs[2], bg.inputs[0])
bg.inputs[1].default_value = 0.16 if DUSK else 0.1

# ---------------------------------------------------------------- câmera
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam)
sc.camera = cam
W, top = L["width"], L["top"]
deck = L["deck"]
aspect = A.w / A.h
EYE = 3.3
if A.cam == "fachada":
    cam.data.lens = 30
    # enquadra largura e altura a partir do plano da fachada
    face = max([v["z"] + v["l"] / 2 for v in L["volumes"]] + ([L["houseZ"] + f["L"] / 2] if f else []))
    half = 18 / cam.data.lens
    dist = max((W / 2 + 1.5) / half, (top + 3.2) / 2 / (half / aspect))
    z = deck["z"] + deck["d"] / 2
    pos, tgt = V(-W * 0.2, EYE, max(z + 3.5, face + dist)), V(W * 0.02, top * 0.42, 0)
else:
    cam.data.lens = 38
    # casas estreitas e altas: a altura também precisa caber, com folga para deck e piscina
    ext = max(W / 2 + 3, (top + 7.5) * 0.5 * max(aspect, 1.35))
    dist = ext / (18 / cam.data.lens) * max(1, 1.35 / aspect) + deck["d"] / 2
    pos, tgt = V(-dist * 0.52, dist * 0.2 + 2, dist * 0.92), V(0, top * 0.34, deck["z"] * 0.35)
cam.location = pos
cam.rotation_euler = (tgt - pos).to_track_quat("-Z", "Y").to_euler()
if A.cam == "fachada":
    # verticais retas, como em fotografia de arquitetura
    cam.rotation_euler.x = math.radians(90)
    cam.data.shift_y = (top * 0.42 - EYE) / (pos - tgt).length * cam.data.lens / 36

# ---------------------------------------------------------------- saída
sc.render.engine = "CYCLES"
c = sc.cycles
c.device = "CPU"
c.samples = A.samples
c.use_adaptive_sampling = True
c.adaptive_threshold = 0.03
c.use_denoising = True
c.denoiser = "OPENIMAGEDENOISE"
c.max_bounces = 8
c.transparent_max_bounces = 24
c.sample_clamp_indirect = 6
c.caustics_reflective = c.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = A.w, A.h
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = (0.75 if A.cam == "aerea" else 0.25) if DUSK else 0.3
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = A.out
bpy.ops.render.render(write_still=True)
