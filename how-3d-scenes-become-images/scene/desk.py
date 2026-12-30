"""Build the desk scene from the course and render its figures.

Build the scene and save it:   blender -b --factory-startup -P desk.py -- save desk.blend
Render every figure:           blender -b --factory-startup -P desk.py -- all
Render chosen figures:         blender -b --factory-startup -P desk.py -- final roughness

Written for Blender 5.3. Units are metres and Z is up.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "figures")

# Camera recovered from the photograph, which is 2000 x 1333 pixels before cropping.
PHOTO_W, PHOTO_H = 2000, 1333
FOCAL, SENSOR = 35.0, 36.0
F_PX = PHOTO_W * FOCAL / SENSOR
CAM_POS = Vector((0, 0, 0.364))
PITCH = math.radians(16.6)
CROP = (738, 0, 2000, 1333)      # the published photo
CLOSE = (715, 225, 1475, 1165)   # tumbler, coaster and notepad


# Helpers

def ray(px, py):
    """World-space direction through a pixel of the uncropped photograph."""
    x, up = (px - PHOTO_W / 2) / F_PX, (PHOTO_H / 2 - py) / F_PX
    forward = Vector((0, math.cos(PITCH), -math.sin(PITCH)))
    upward = Vector((0, math.sin(PITCH), math.cos(PITCH)))
    return Vector((1, 0, 0)) * x + upward * up + forward


def on_height(px, py, z=0.0):
    d = ray(px, py)
    return CAM_POS + d * ((z - CAM_POS.z) / d.z)


def on_wall(px, py, point, normal):
    d = ray(px, py)
    return CAM_POS + d * ((point - CAM_POS).dot(normal) / d.dot(normal))


def mesh(name, verts, faces, mats=(), smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return ob


def box(name, size, loc, mat=None, bevel=0.0, rot=0.0, parent=None):
    x, y, z = (s / 2 for s in size)
    v = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    ob = mesh(name, v, f, [mat] if mat else [])
    ob.location, ob.rotation_euler.z = loc, rot
    ob.parent = parent
    if bevel:
        b = ob.modifiers.new("Bevel", "BEVEL")
        b.width, b.segments = bevel, 3
    return ob


def lathe(name, profile, mats, segments=96, smooth=True):
    """Spin (radius, height, material) points about Z. Radius 0 closes the surface."""
    verts, faces, idx, uvs = [], [], [], []
    for r, z, _ in profile:
        for s in range(segments):
            a = 2 * math.pi * s / segments
            verts.append((r * math.cos(a), r * math.sin(a), z))
    top = max(p[1] for p in profile)
    for i in range(len(profile) - 1):
        for s in range(segments):
            t = (s + 1) % segments
            faces.append((i * segments + s, i * segments + t, (i + 1) * segments + t, (i + 1) * segments + s))
            idx.append(profile[i][2])
            u0, u1, v0, v1 = s / segments, (s + 1) / segments, profile[i][1] / top, profile[i + 1][1] / top
            uvs += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    ob = mesh(name, verts, faces, mats, smooth)
    for p, m in zip(ob.data.polygons, idx):
        p.material_index = m
    layer = ob.data.uv_layers.new(name="UVMap")
    for loop, uv in zip(layer.data, uvs):
        loop.uv = uv
    if smooth:
        ob.data.set_sharp_from_angle(angle=math.radians(35))
    return ob


# Materials

def material(name, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, **inputs):
    m = bpy.data.materials.new(name)
    if not m.node_tree or "Principled BSDF" not in m.node_tree.nodes:
        m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for key, value in inputs.items():
        b.inputs[key.replace("_", " ")].default_value = value
    return m


def nodes(m):
    return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def ramp(n, stops):
    r = n.new("ShaderNodeValToRGB")
    e = r.color_ramp.elements
    while len(e) < len(stops):
        e.new(0.5)
    for el, (pos, col) in zip(e, stops):
        el.position, el.color = pos, (*col, 1)
    return r


def paint_material():
    m = material("Painted steel", rough=0.42)
    n, l, b = nodes(m)
    tc, sep = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ")
    mr = n.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 0.0, 0.195
    cr = ramp(n, [(0.0, (0.52, 0.20, 0.21)), (0.36, (0.27, 0.075, 0.115)), (0.74, (0.56, 0.30, 0.28)), (1.0, (0.60, 0.36, 0.33))])
    noise, bump = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
    noise.inputs["Scale"].default_value = 1400
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.12, 0.0002
    l.new(tc.outputs["Object"], sep.inputs[0])
    l.new(sep.outputs["Z"], mr.inputs["Value"])
    l.new(mr.outputs[0], cr.inputs[0])
    l.new(cr.outputs[0], b.inputs["Base Color"])
    l.new(tc.outputs["Object"], noise.inputs["Vector"])
    l.new(noise.outputs[0], bump.inputs["Height"])
    l.new(bump.outputs[0], b.inputs["Normal"])
    return m


def wood_material(name, dark, light, rough, stretch, scale, bump_strength=0.15):
    m = material(name, rough=rough)
    n, l, b = nodes(m)
    tc, mp, noise = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexNoise")
    info, add = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeVectorMath")
    mp.inputs["Scale"].default_value = stretch
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 8
    noise.inputs["Distortion"].default_value = 0.6
    cr, bump = ramp(n, [(0.32, dark), (0.68, light)]), n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = bump_strength, 0.0004
    l.new(tc.outputs["Object"], add.inputs[0])
    l.new(info.outputs["Random"], add.inputs[1])
    l.new(add.outputs[0], mp.inputs[0])
    l.new(mp.outputs[0], noise.inputs["Vector"])
    l.new(noise.outputs[0], cr.inputs[0])
    l.new(cr.outputs[0], b.inputs["Base Color"])
    l.new(noise.outputs[0], bump.inputs["Height"])
    l.new(bump.outputs[0], b.inputs["Normal"])
    return m


def wall_material():
    m = material("Wall paint", (0.115, 0.095, 0.062), 0.75)
    n, l, b = nodes(m)
    tc, noise, bump = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 90, 4
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.5, 0.003
    l.new(tc.outputs["Object"], noise.inputs["Vector"])
    l.new(noise.outputs[0], bump.inputs["Height"])
    l.new(bump.outputs[0], b.inputs["Normal"])
    return m


def light_strip_material(strength):
    m = material("Light strip")
    n, l, _ = nodes(m)
    tc, sep, em = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeEmission")
    cr = ramp(n, [(0.0, (0.30, 1.0, 0.55)), (0.22, (0.75, 1.0, 0.55)), (0.42, (1.0, 0.50, 0.18)), (1.0, (1.0, 0.10, 0.06))])
    em.inputs["Strength"].default_value = strength
    em.name = "Strip"
    l.new(tc.outputs["Generated"], sep.inputs[0])
    l.new(sep.outputs["X"], cr.inputs[0])
    l.new(cr.outputs[0], em.inputs["Color"])
    l.new(em.outputs[0], n["Material Output"].inputs["Surface"])
    return m


# Objects

BODY = [  # radius, height, material: 0 paint, 1 steel, 2 lid plastic
    (0.0, 0.0, 0), (0.0305, 0.0, 0), (0.0335, 0.001, 0), (0.0350, 0.004, 0), (0.0375, 0.060, 0), (0.0385, 0.071, 0),
    (0.0415, 0.077, 0), (0.0465, 0.083, 0), (0.0488, 0.090, 0), (0.0492, 0.100, 0), (0.0495, 0.1945, 0),
    (0.0495, 0.1950, 1), (0.0490, 0.1953, 1), (0.0490, 0.2070, 2), (0.0503, 0.2075, 2), (0.0506, 0.2090, 2),
    (0.0506, 0.2125, 2), (0.0498, 0.2140, 2), (0.0465, 0.2140, 2), (0.0455, 0.2125, 2), (0.0, 0.2125, 2),
]


def tumbler(loc, segments=96):
    paint = paint_material()
    steel = material("Polished steel", (0.62, 0.60, 0.57), 0.09, 1.0)
    plastic = material("Satin plastic", (0.115, 0.018, 0.045), 0.32)
    ob = lathe("Tumbler", BODY, [paint, steel, plastic], segments)
    ob.location = loc
    straw = lathe("Straw", [(0.0, 0.2, 0), (0.0062, 0.2, 0), (0.0062, 0.294, 0), (0.0056, 0.2945, 0), (0.0048, 0.294, 0), (0.0048, 0.25, 0)], [plastic], 48)
    boss = lathe("Straw collar", [(0.013, 0.2125, 0), (0.0095, 0.2140, 0), (0.0075, 0.2175, 0), (0.0062, 0.2180, 0)], [plastic], 48)
    cu = bpy.data.curves.new("Handle", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", 0.0088, 8, 24
    sp = cu.splines.new("BEZIER")
    pts = [(-0.044, 0.201), (-0.070, 0.199), (-0.081, 0.180), (-0.081, 0.120), (-0.072, 0.100), (-0.044, 0.097)]
    sp.bezier_points.add(len(pts) - 1)
    for bp, (x, z) in zip(sp.bezier_points, pts):
        bp.co = (x, 0, z)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    cu.materials.append(plastic)
    handle = bpy.data.objects.new("Handle", cu)
    bpy.context.collection.objects.link(handle)
    handle.rotation_euler.z = math.radians(-12)
    for part in (straw, boss, handle):
        part.parent = ob
    return ob


def pallet(loc, rot):
    pine = wood_material("Pine", (0.42, 0.20, 0.06), (0.68, 0.42, 0.17), 0.55, (1.2, 14, 14), 14)
    root = bpy.data.objects.new("Coaster", None)
    bpy.context.collection.objects.link(root)
    root.location, root.rotation_euler.z = loc, rot
    w, d = 0.104, 0.088
    slat = d / 5
    for i in range(5):
        box(f"Slat {i + 1}", (w, slat - 0.0014, 0.004), (0, -d / 2 + slat * (i + 0.5), 0.018), pine, 0.0004, 0, root)
    for i, x in enumerate((-w / 2 + 0.004, 0, w / 2 - 0.004)):
        for j, y in enumerate((-d / 2 + 0.006, 0, d / 2 - 0.006)):
            box(f"Block {i}{j}", (0.008, 0.012, 0.012), (x, y, 0.010), pine, 0.0004, 0, root)
    for j, y in enumerate((-d / 2 + 0.006, 0, d / 2 - 0.006)):
        box(f"Runner {j + 1}", (w, 0.012, 0.004), (0, y, 0.002), pine, 0.0004, 0, root)
    return root


def notepad():
    orange = material("Orange cover", (0.80, 0.135, 0.022), 0.45)
    paper = material("Paper", (0.75, 0.72, 0.66), 0.8)
    black = material("Black plastic", (0.012, 0.012, 0.013), 0.4)
    a, b, c = on_height(1300, 945, 0.012), on_height(1815, 972, 0.012), on_height(1322, 826, 0.012)
    ex, ey = b - a, c - a
    w, d = ex.length, ey.length
    rot = math.atan2(ex.y, ex.x)
    mid = a + ex / 2 + ey / 2
    root = bpy.data.objects.new("Notepad", None)
    bpy.context.collection.objects.link(root)
    root.location, root.rotation_euler.z = (mid.x, mid.y, 0), rot
    box("Pages", (w * 0.985, d * 0.985, 0.0095), (0, 0, 0.00625), paper, 0, 0, root)
    box("Back cover", (w, d, 0.0012), (0, 0, 0.0008), orange, 0, 0, root)
    box("Front cover", (w, d, 0.0012), (0, 0, 0.0116), orange, 0.0003, 0, root)
    for i in range(26):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.0066, minor_radius=0.0006, major_segments=20, minor_segments=6)
        t = bpy.context.object
        t.name, t.parent = f"Ring {i + 1}", root
        t.location, t.rotation_euler = (w / 2, -d / 2 + d * (i + 0.5) / 26, 0.0062), (math.pi / 2, 0, 0)
        t.data.materials.append(black)
    p, q = on_height(1435, 850, 0.017), on_height(1690, 925, 0.017)
    pen = lathe("Pen", [(0, 0, 0), (0.0008, 0, 0), (0.0042, 0.016, 0), (0.0046, 0.03, 0), (0.0046, (q - p).length - 0.008, 0), (0.0025, (q - p).length - 0.007, 0), (0.0025, (q - p).length, 0), (0, (q - p).length, 0)], [black], 24)
    pen.location = q
    pen.rotation_mode = "QUATERNION"
    pen.rotation_quaternion = (p - q).to_track_quat("Z", "Y")


def cup(loc, ior=1.49, water=True):
    clear = material("Clear plastic", (0.95, 0.97, 0.98), 0.04, IOR=ior, Transmission_Weight=1.0)
    lid = material("Milky plastic", (0.55, 0.68, 0.74), 0.28, IOR=1.49, Transmission_Weight=0.55)
    t = 0.0009
    wall = [(0.0285, 0.0), (0.0295, 0.001), (0.0335, 0.055), (0.0355, 0.058), (0.0365, 0.075), (0.0425, 0.155), (0.0440, 0.157)]
    prof = [(0, 0, 0)] + [(r, z, 0) for r, z in wall] + [(r - t, z, 0) for r, z in reversed(wall[1:])] + [(0, 0.0012, 0)]
    ob = lathe("Cup", prof, [clear], 96)
    ob.location = loc
    top = lathe("Cup lid", [(0.0440, 0.150, 0), (0.0470, 0.151, 0), (0.0475, 0.157, 0), (0.0455, 0.162, 0), (0.0415, 0.162, 0), (0.0395, 0.157, 0), (0, 0.157, 0),
                            (0, 0.1562, 0), (0.0392, 0.1562, 0), (0.0412, 0.1610, 0), (0.0452, 0.1610, 0), (0.0465, 0.1565, 0), (0.0462, 0.1518, 0), (0.0440, 0.150, 0)], [lid], 96)
    top.parent = ob
    if water:
        w = material("Water", (1, 1, 1), 0.0, IOR=1.333, Transmission_Weight=1.0)
        # The water overlaps the inner wall slightly so no air gap is left between them.
        o = t * 0.6
        wp = [(0, 0.0010, 0), (0.0295 - o, 0.0010, 0), (0.0335 - o, 0.055, 0), (0.0355 - o, 0.058, 0), (0.0365 - o, 0.075, 0), (0.0410 - o, 0.135, 0), (0, 0.135, 0)]
        lathe("Water", wp, [w], 96).parent = ob
    return ob


def build(with_cup=False, lights=("window", "lamp", "bar"), with_notepad=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(1)
    sc = bpy.context.scene
    walnut = wood_material("Walnut veneer", (0.060, 0.026, 0.021), (0.175, 0.080, 0.060), 0.33, (0.9, 14, 14), 7, 0.08)
    wall = wall_material()

    corner, right, far = on_height(597, 1080), on_height(1080, 1345), on_height(1545, 716)
    along = (right - corner).normalized()
    p2, p3 = corner + along * 1.1, far + along * 1.1
    top = [corner, p2, p3, far]
    rot = math.atan2(along.y, along.x)
    c = sum(top, Vector()) / 4
    inv = Matrix.Rotation(-rot, 4, "Z")
    verts = [inv @ (v - c) for v in top]
    desk = mesh("Desk", [(v.x, v.y, 0) for v in verts] + [(v.x, v.y, -0.022) for v in verts],
                [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], [walnut])
    desk.location, desk.rotation_euler.z = c, rot
    bev = desk.modifiers.new("Bevel", "BEVEL")
    bev.width, bev.segments = 0.0015, 3

    # Two walls that meet at the vertical edge near x = 862 in the photo.
    edge = CAM_POS + ray(862, 666) * 2.15
    edge.z = 0
    wr, wl = Vector((1, -0.32, 0)).normalized(), Vector((-1, -0.42, 0)).normalized()
    for name, d in (("Wall right", wr), ("Wall left", wl)):
        a, b = edge, edge + d * 4
        mesh(name, [(a.x, a.y, -0.8), (b.x, b.y, -0.8), (b.x, b.y, 1.9), (a.x, a.y, 1.9)], [(0, 1, 2, 3)], [wall])
    mesh("Floor", [(-4, -3, -0.75), (4, -3, -0.75), (4, 4, -0.75), (-4, 4, -0.75)], [(0, 1, 2, 3)], [material("Floor", (0.05, 0.045, 0.045), 0.8)])

    n = Vector((wr.y, -wr.x, 0))
    if n.dot(CAM_POS - edge) < 0:
        n = -n
    p, q = on_wall(1678, 285, edge + n * 0.05, n), on_wall(2060, 60, edge + n * 0.05, n)
    d = (q - p).normalized()
    up = n.cross(d)
    basis = Matrix((d, up, n)).transposed().to_4x4()
    length = (q - p).length + 0.35
    bar = box("Light bar", (length, 0.032, 0.022), (0, 0, 0), material("Bar housing", (0.45, 0.40, 0.38), 0.5), 0.002)
    bar.matrix_world = Matrix.Translation(p + d * length / 2) @ basis
    if "bar" in lights:
        strip = box("Light strip", (length * 0.98, 0.026, 0.004), (0, 0, 0), light_strip_material(48))
        strip.matrix_world = Matrix.Translation(p + d * length / 2 - n * 0.016) @ basis

    t = tumbler(on_height(1115, 934))
    c0 = on_height(922, 1075, 0.0)
    pallet((c0.x, c0.y, 0), math.radians(-33))
    if with_notepad:
        notepad()
    if with_cup:
        cup(on_height(925, 1040, 0.0202))

    def area(name, loc, target, size, energy, color):
        L = bpy.data.lights.new(name, "AREA")
        L.shape, L.size, L.size_y, L.energy, L.color = "RECTANGLE", *size, energy, color
        ob = bpy.data.objects.new(name, L)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return ob

    if "window" in lights:
        area("Window", (-0.75, 1.15, 1.55), (0.0, 0.75, 0.1), (1.1, 0.8), 30, (0.70, 0.84, 1.0))
    if "lamp" in lights:
        area("Lamp", (0.95, -0.15, 0.75), (0.05, 0.8, 0.1), (0.22, 0.22), 6.5, (1.0, 0.72, 0.48))
    w = bpy.data.worlds.new("Room")
    sc.world = w
    if not w.node_tree:
        w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.022, 0.026, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.5

    cam = bpy.data.cameras.new("Camera")
    co = bpy.data.objects.new("Camera", cam)
    bpy.context.collection.objects.link(co)
    co.location, co.rotation_euler = CAM_POS, (math.pi / 2 - PITCH, 0, 0)
    cam.clip_start = 0.01
    cam.dof.focus_distance = 0.70
    sc.camera = co
    frame(CLOSE, 760)
    cycles(192)
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = 0.0
    return sc, t


# Camera framing and engines

def frame(rect, width):
    """Point the camera at part of the original photo by shifting the sensor, as cropping does."""
    x0, y0, x1, y1 = rect
    sc, cam = bpy.context.scene, bpy.context.scene.camera.data
    w, h = x1 - x0, y1 - y0
    cam.sensor_fit = "HORIZONTAL"
    cam.sensor_width, cam.lens = SENSOR * w / PHOTO_W, FOCAL
    cam.shift_x = ((x0 + x1) / 2 - PHOTO_W / 2) / w
    cam.shift_y = (PHOTO_H / 2 - (y0 + y1) / 2) / w
    sc.render.resolution_x, sc.render.resolution_y = width, round(width * h / w)
    sc.render.resolution_percentage = 100


def cycles(samples, denoise=True, bounces=12):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "HIP", "CUDA", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = "GPU"
            break
        except TypeError:
            continue
    sc.cycles.samples = samples
    sc.cycles.use_denoising = denoise
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.max_bounces = bounces


def eevee(samples=64, raytracing=True):
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = samples
    sc.eevee.use_raytracing = raytracing


def render(name):
    sc = bpy.context.scene
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(OUT, name + ".webp")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name, flush=True)


# Figures

FIGURES = {}


def figure(fn):
    FIGURES[fn.__name__] = fn
    return fn


@figure
def final():
    build(with_cup=True)
    bpy.context.scene.camera.data.dof.use_dof = True
    bpy.context.scene.camera.data.dof.aperture_fstop = 2.0
    frame(CROP, 1262)
    cycles(384)
    render("final")


def tint(name, color, rough=0.6):
    return material(name, color, rough)


def everything(mat):
    """Give every object the same material."""
    for ob in bpy.data.objects:
        if ob.type in ("MESH", "CURVE") and ob.name != "Light strip":
            ob.data.materials.clear()
            ob.data.materials.append(mat)


def close(name, rect=CLOSE, width=760, samples=96, **options):
    frame(rect, width)
    cycles(samples, **options)
    render(name)


@figure
def clean():
    build()
    close("clean", samples=192)


@figure
def blockout():
    build(with_notepad=False)
    for ob in [o for o in bpy.data.objects if o.name.startswith(("Tumbler", "Straw", "Handle", "Slat", "Block", "Runner"))]:
        bpy.data.objects.remove(ob)
    at, pot = on_height(1115, 934), on_height(922, 1075)
    for name, r0, r1, z0, z1 in (("Lower", 0.034, 0.039, 0, 0.075), ("Upper", 0.0495, 0.0495, 0.075, 0.214), ("Straw", 0.006, 0.006, 0.214, 0.294)):
        lathe(name, [(0, z0, 0), (r0, z0, 0), (r1, z1, 0), (0, z1, 0)], [], 32, False).location = at
    box("Coaster block", (0.104, 0.088, 0.020), (pot.x, pot.y, 0.010), rot=math.radians(-33))
    a, b, c = on_height(1300, 945), on_height(1815, 972), on_height(1322, 826)
    mid = a + (b - a) / 2 + (c - a) / 2
    box("Pad", ((b - a).length, (c - a).length, 0.012), (mid.x, mid.y, 0.006), rot=math.atan2(b.y - a.y, b.x - a.x))
    everything(tint("Clay", (0.5, 0.48, 0.46)))
    close("blockout")


@figure
def topology():
    for name, seg, smooth in (("mesh-12-flat", 12, False), ("mesh-12-smooth", 12, True), ("mesh-64-smooth", 64, True)):
        build(with_notepad=False)
        bpy.data.objects.remove(bpy.data.objects["Tumbler"])
        ob = lathe("Body", BODY, [], seg, smooth)
        ob.location = on_height(1115, 934)
        clay = tint("Clay", (0.5, 0.48, 0.46), 0.4)
        everything(clay)
        wire = lathe("Wires", BODY, [tint("Ink", (0.01, 0.01, 0.01))], seg, False)
        wire.location = ob.location
        w = wire.modifiers.new("Wireframe", "WIREFRAME")
        w.thickness, w.offset = 0.0006, 1
        for o in list(bpy.data.objects):
            if o.name.startswith(("Straw", "Handle")):
                bpy.data.objects.remove(o)
        close(name, (960, 400, 1270, 990), 420)


@figure
def uv():
    for name in ("uv-projected", "uv-unrolled"):
        _, t = build(with_notepad=False)
        img = bpy.data.images.new("Grid", 1024, 1024)
        img.source, img.generated_type = "GENERATED", "COLOR_GRID"
        m = tint("UV grid", (1, 1, 1), 0.5)
        n, l, b = nodes(m)
        tex = n.new("ShaderNodeTexImage")
        tex.image = img
        l.new(tex.outputs[0], b.inputs["Base Color"])
        t.data.materials[0] = m
        for loop, uv in zip(t.data.loops, t.data.uv_layers[0].data):
            x, y, z = t.data.vertices[loop.vertex_index].co
            if name == "uv-projected":
                # Projected from the right-hand side, so the grid smears where the surface turns away.
                uv.uv = (y / 0.2 + 0.5, z / 0.2)
            else:
                uv.uv = (uv.uv.x * 2 * math.pi * 0.0495 / 0.2, z / 0.2)
        close(name, (960, 400, 1270, 990), 420)


@figure
def maps():
    rect = (738, 965, 1108, 1160)
    build(with_notepad=False, lights=())
    # A small, low light shining across the grain makes relief visible.
    lamp = bpy.data.lights.new("Raking", "POINT")
    lamp.energy, lamp.shadow_soft_size = 3.5, 0.004
    ob = bpy.data.objects.new("Raking", lamp)
    bpy.context.view_layer.update()
    ob.location = bpy.data.objects["Coaster"].matrix_world @ Vector((-0.06, -0.24, 0.075))
    bpy.context.collection.objects.link(ob)
    pine = bpy.data.materials["Pine"]
    n, l, b = nodes(pine)
    normal, color = b.inputs["Normal"].links[0], b.inputs["Base Color"].links[0]
    n_from, c_from = normal.from_socket, color.from_socket
    l.remove(normal)
    l.remove(color)
    b.inputs["Base Color"].default_value = (0.55, 0.31, 0.11, 1)
    close("maps-plain", rect, 560)
    l.new(c_from, b.inputs["Base Color"])
    close("maps-color", rect, 560)
    bump = n_from.node
    bump.inputs["Strength"].default_value = 1.0
    l.new(n_from, b.inputs["Normal"])
    close("maps-bump", rect, 560)


@figure
def matte():
    build()
    m = tint("Matte", (0.5, 0.48, 0.46), 1.0)
    m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0
    everything(m)
    close("matte")


@figure
def roughness():
    build(with_notepad=False)
    for ob in [o for o in bpy.data.objects if o.name.startswith(("Tumbler", "Straw", "Handle", "Coaster", "Slat", "Block", "Runner"))]:
        bpy.data.objects.remove(ob)
    values = (0.0, 0.25, 0.5, 0.75, 1.0)
    for row, (metal, col) in enumerate(((0, (0.35, 0.05, 0.10)), (1, (0.62, 0.60, 0.57)))):
        for i, r in enumerate(values):
            p = on_height(845 + i * 125, 1000 - row * 155, 0.0)
            size = 0.026 * (p - CAM_POS).length / 0.75
            bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=size, location=(p.x, p.y, size))
            bpy.ops.object.shade_smooth()
            bpy.context.object.data.materials.append(material(f"Ball {row}{i}", col, r, metal))
    close("roughness", (765, 690, 1425, 1080), 900, 192)


@figure
def lights():
    for name in ("window", "lamp", "bar"):
        build(lights=(name,))
        bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
        close("light-" + name, CROP, 560)
    build()
    close("light-all", CROP, 560)


@figure
def steel():
    rect = (960, 415, 1270, 540)
    build(lights=(), with_notepad=False)
    for o in list(bpy.data.objects):
        if o.name.startswith(("Wall", "Desk", "Floor", "Light", "Slat", "Block", "Runner")):
            bpy.data.objects.remove(o)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    L = bpy.data.lights.new("Small", "POINT")
    L.energy, L.shadow_soft_size = 6, 0.01
    o = bpy.data.objects.new("Small", L)
    o.location = (-0.35, 0.1, 0.6)
    bpy.context.collection.objects.link(o)
    close("steel-empty", rect, 620)
    build()
    close("steel-room", rect, 620)


@figure
def engines():
    build()
    frame(CLOSE, 760)
    eevee(64, False)
    render("eevee-raster")
    eevee(64, True)
    render("eevee-raytraced")


@figure
def bounces():
    build()
    close("bounces-0", bounces=0)
    close("bounces-8", bounces=8)


@figure
def noise():
    build()
    rect = (960, 400, 1270, 710)
    for n in (1, 16, 256):
        close(f"samples-{n}", rect, 420, n, denoise=False)
    close("samples-16-denoised", rect, 420, 16)


@figure
def tonemap():
    build()
    sc = bpy.context.scene
    for name, view, look, ev in (("tone-standard", "Standard", "None", 1), ("tone-agx", "AgX", "None", 1), ("tone-under", "AgX", "None", -1.5)):
        sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = view, look, ev
        close(name, CROP, 560)


@figure
def refraction():
    rect = (738, 560, 1108, 1160)
    for name, ior, water in (("cup-empty", 1.49, False), ("cup-water", 1.49, True), ("cup-ior-1", 1.0, True)):
        build(with_cup=True, with_notepad=False)
        if ior == 1.0:
            nodes(bpy.data.materials["Clear plastic"])[2].inputs["IOR"].default_value = 1.0
            nodes(bpy.data.materials["Water"])[2].inputs["IOR"].default_value = 1.0
        if not water and "Water" in bpy.data.objects:
            bpy.data.objects.remove(bpy.data.objects["Water"])
        close(name, rect, 420, 192, bounces=24)


@figure
def aperture():
    build()
    dof = bpy.context.scene.camera.data.dof
    dof.use_dof = True
    for stop in (1.4, 4, 16):
        dof.aperture_fstop = stop
        close(f"aperture-f{str(stop).replace('.', '-')}", CROP, 560)


@figure
def occlusion():
    build()
    m = bpy.data.materials.new("AO")
    if not m.node_tree or "Principled BSDF" not in m.node_tree.nodes:
        m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    ao, em = n.new("ShaderNodeAmbientOcclusion"), n.new("ShaderNodeEmission")
    ao.inputs["Distance"].default_value = 0.05
    l.new(ao.outputs["AO"], em.inputs["Color"])
    l.new(em.outputs[0], n["Material Output"].inputs["Surface"])
    everything(m)
    bpy.data.objects.remove(bpy.data.objects["Light strip"])
    bpy.context.scene.view_settings.view_transform = "Standard"
    bpy.context.scene.view_settings.look = "None"
    close("ao-only")


@figure
def shadow_maps():
    build(lights=())
    lamp = bpy.data.lights.new("Bulb", "POINT")
    lamp.energy, lamp.shadow_soft_size, lamp.color = 9, 0.0, (1.0, 0.82, 0.64)
    ob = bpy.data.objects.new("Bulb", lamp)
    ob.location = (0.42, 0.42, 0.40)
    bpy.context.collection.objects.link(ob)
    frame(CLOSE, 760)
    eevee(32, False)
    for name, scale in (("shadow-low", 0.04), ("shadow-high", 1.0)):
        bpy.context.scene.eevee.shadow_resolution_scale = scale
        render(name)


@figure
def reflections():
    rect = (715, 700, 1475, 1165)
    build()
    n, l, b = nodes(bpy.data.materials["Walnut veneer"])
    for key in ("Base Color", "Normal"):
        l.remove(b.inputs[key].links[0])
    b.inputs["Base Color"].default_value = (0.01, 0.01, 0.012, 1)
    b.inputs["Roughness"].default_value = 0.03
    b.inputs["Metallic"].default_value = 0.0
    b.inputs["Coat Weight"].default_value = 1.0
    b.inputs["Coat IOR"].default_value = 2.2
    frame(rect, 760)
    eevee(64, True)
    bpy.context.scene.eevee.ray_tracing_method = "SCREEN"
    bpy.context.scene.render.use_border = False
    render("reflect-screen")
    close("reflect-traced", rect)


@figure
def volumetrics():
    build()
    m = bpy.data.materials.new("Haze")
    if not m.node_tree or "Material Output" not in m.node_tree.nodes:
        m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    for x in [x for x in n if x.type != "OUTPUT_MATERIAL"]:
        n.remove(x)
    v = n.new("ShaderNodeVolumeScatter")
    v.inputs["Density"].default_value, v.inputs["Anisotropy"].default_value = 0.35, 0.4
    out = next(x for x in n if x.type == "OUTPUT_MATERIAL")
    l.new(v.outputs[0], out.inputs["Volume"])
    box("Haze", (4, 4, 2.6), (0.3, 1.0, 0.5), m)
    close("volume-on", CROP, 560, 192)


@figure
def baked():
    """Bake the desk's diffuse light into a texture, then move the tumbler."""
    _, t = build()
    sc = bpy.context.scene
    desk = bpy.data.objects["Desk"]
    me = desk.data
    layer = me.uv_layers.new(name="Lightmap")
    xs, ys = [v.co.x for v in me.vertices], [v.co.y for v in me.vertices]
    for p in me.polygons:
        for i in p.loop_indices:
            c = me.vertices[me.loops[i].vertex_index].co
            inside = p.normal.z > 0.9
            layer.data[i].uv = ((c.x - min(xs)) / (max(xs) - min(xs)), (c.y - min(ys)) / (max(ys) - min(ys))) if inside else (0, 0)
    desk.modifiers.clear()
    img = bpy.data.images.new("Lightmap", 512, 512, float_buffer=True)
    n, l, b = nodes(bpy.data.materials["Walnut veneer"])
    tex = n.new("ShaderNodeTexImage")
    tex.image = img
    n.active = tex
    bpy.ops.object.select_all(action="DESELECT")
    desk.select_set(True)
    bpy.context.view_layer.objects.active = desk
    cycles(128)
    sc.render.bake.use_pass_color = False
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=2)
    out = n["Material Output"]
    mix, em = n.new("ShaderNodeVectorMath"), n.new("ShaderNodeEmission")
    mix.operation = "MULTIPLY"
    l.new(b.inputs["Base Color"].links[0].from_socket, mix.inputs[0])
    l.new(tex.outputs[0], mix.inputs[1])
    l.new(mix.outputs[0], em.inputs["Color"])
    l.new(em.outputs[0], out.inputs["Surface"])
    close("baked-in-place")
    t.location.x += 0.075
    t.location.y -= 0.035
    close("baked-moved")
    # The lightmap on its own.
    view = sc.view_settings
    img.scale(512, 512)
    sc.render.image_settings.file_format = "WEBP"
    img.save_render(os.path.join(OUT, "lightmap.webp"), scene=sc)
    print("RENDERED lightmap", view.view_transform)


@figure
def gbuffer():
    """Show the per-pixel surface data a deferred renderer stores."""
    for name in ("color", "normal", "roughness", "metal", "depth"):
        build()
        view = bpy.context.scene.view_settings
        view.view_transform, view.look = "Standard", "None"
        for m in bpy.data.materials:
            if not m.node_tree or "Principled BSDF" not in m.node_tree.nodes or m.name == "Light strip":
                continue
            n, l, b = nodes(m)
            em = n.new("ShaderNodeEmission")
            if name == "color":
                if b.inputs["Base Color"].links:
                    l.new(b.inputs["Base Color"].links[0].from_socket, em.inputs["Color"])
                else:
                    em.inputs["Color"].default_value = b.inputs["Base Color"].default_value
            elif name in ("roughness", "metal"):
                v = b.inputs["Roughness" if name == "roughness" else "Metallic"].default_value
                em.inputs["Color"].default_value = (*[v ** 2.2] * 3, 1)
            elif name == "normal":
                source = b.inputs["Normal"].links[0].from_socket if b.inputs["Normal"].links else n.new("ShaderNodeNewGeometry").outputs["Normal"]
                half = n.new("ShaderNodeVectorMath")
                half.operation = "MULTIPLY_ADD"
                half.inputs[1].default_value = half.inputs[2].default_value = (0.5, 0.5, 0.5)
                l.new(source, half.inputs[0])
                l.new(half.outputs[0], em.inputs["Color"])
            else:
                cam, remap = n.new("ShaderNodeCameraData"), n.new("ShaderNodeMapRange")
                remap.inputs["From Min"].default_value, remap.inputs["From Max"].default_value = 0.4, 2.4
                l.new(cam.outputs["View Z Depth"], remap.inputs["Value"])
                l.new(remap.outputs[0], em.inputs["Color"])
            l.new(em.outputs[0], n["Material Output"].inputs["Surface"])
        close("gbuffer-" + name, CLOSE, 420, 32)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args[:1] == ["save"]:
        build(with_cup=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args[1]))
    else:
        os.makedirs(OUT, exist_ok=True)
        for name in (FIGURES if args == ["all"] else args):
            FIGURES[name]()
