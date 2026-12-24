# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Dựng 12 quân cờ vua 3D rồi xuất ảnh WebP nền trong ra covua/hinh. Chỉ cần chạy khi sửa hình, cần Blender 5.3:
#   blender -b --factory-startup --python-exit-code 1 -P covua/ve/quan.py              xuất hết
#   blender -b --factory-startup --python-exit-code 1 -P covua/ve/quan.py -- wQ bQ     chỉ Hậu; ghi "w" thì cả bên trắng
# cangua/ve/hinh.py mượn đồ nghề ở đây (khối, đầu ngựa, đèn, xuất ảnh).
import math, os, sys, tempfile
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hinh')
PX, K = 192, 3  # cỡ ảnh ra; render lớn gấp K rồi thu nhỏ cho mịn
want = tuple(sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else ()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- máy render ----------
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = kind
        prefs.refresh_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = 'GPU'
            break
    except TypeError:
        pass  # máy không có loại card này: thử loại sau, cuối cùng dùng CPU
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = PX * K
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'

# ---------- vật liệu ----------
def material(name, base, dark, rough, coat):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    wood = nt.nodes.new('ShaderNodeTexNoise')
    wood.inputs['Scale'].default_value = 3.0
    wood.inputs['Detail'].default_value = 6
    co, mp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (4, 4, .5)  # vân gỗ kéo dọc thân quân
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .35, .68
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*dark, 1), (*base, 1)
    nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], wood.inputs['Vector'])
    nt.links.new(wood.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    return m

MAT = {
    'w': material('trang', (.93, .87, .74), (.84, .74, .56), .34, .5),
    'b': material('den', (.026, .013, .008), (.009, .005, .004), .30, .5),
}
DETAIL = {'w': material('khacw', (.10, .05, .02), (.08, .04, .02), .6, 0), 'b': material('khacb', (.75, .52, .25), (.62, .40, .18), .5, .2)}

# ---------- hình khối ----------
def finish(ob, bevel=0.0, smooth=True):
    if bevel:
        md = ob.modifiers.new('bevel', 'BEVEL')
        md.width, md.segments, md.limit_method = bevel, 3, 'ANGLE'
    if smooth:
        for p in ob.data.polygons: p.use_smooth = True
    return ob

def mesh(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob

def curve(points, n=10):  # Catmull-Rom qua các điểm (r, z); điểm thứ 3 = True là góc gắt
    out = []
    for i in range(len(points) - 1):
        p1, p2 = points[i], points[i + 1]
        sharp1, sharp2 = len(p1) > 2, len(p2) > 2
        p0 = p1 if sharp1 or i == 0 else points[i - 1]
        p3 = p2 if sharp2 or i + 2 >= len(points) else points[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    out.append(points[-1][:2])
    return [(max(r, 0), z) for r, z in out]

def lathe(name, points, seg=96):
    prof = curve(points)
    verts, faces = [], []
    for r, z in prof:
        for k in range(seg):
            a = 2 * math.pi * k / seg
            verts.append((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z))
    for i in range(len(prof) - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    faces.append(tuple(reversed(range(seg))))
    faces.append(tuple(range((len(prof) - 1) * seg, len(prof) * seg)))
    return finish(mesh(name, verts, faces))

def ball(r, at, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=32, ring_count=16)
    ob = bpy.context.object
    ob.scale = scale
    return finish(ob)

def box(size, at, rot=(0, 0, 0), bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    ob = bpy.context.object
    ob.scale = size
    bpy.context.view_layer.update()
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(ob, bevel, False)

def cut(ob, tool):
    md = ob.modifiers.new('cat', 'BOOLEAN')
    md.operation, md.object, md.solver = 'DIFFERENCE', tool, 'EXACT'
    tool.hide_render = True
    return ob

# Đế chung: bán kính .46, cao .30
FOOT = [(0, 0, 1), (.44, 0, 1), (.47, .03), (.47, .09), (.43, .13, 1), (.40, .15), (.41, .20), (.36, .25), (.30, .29, 1)]

def pawn():
    return [lathe('P', FOOT + [(.21, .40), (.155, .58), (.15, .70, 1), (.25, .73), (.25, .77), (.16, .80, 1), (.15, .82, 1), (.235, .92), (.25, 1.02), (.21, 1.15), (.11, 1.235), (0, 1.26)])], []

def rook():
    body = lathe('R', FOOT + [(.25, .42), (.225, .62), (.235, .82, 1), (.33, .86), (.335, .90), (.315, .92, 1), (.335, 1.24, 1), (.25, 1.24, 1), (.24, 1.06, 1), (0, 1.06, 1)])
    for k in range(3):
        t = box((1, .13, .30), (0, 0, 1.26), (0, 0, math.pi * k / 3 + math.pi / 6), 0)
        cut(body, t)
    return [finish(body, .012)], []

def bishop():
    body = lathe('B', FOOT + [(.22, .42), (.15, .66), (.145, .84, 1), (.26, .87), (.26, .91), (.17, .94, 1), (.15, .97, 1), (.235, 1.10), (.245, 1.20), (.17, 1.40), (.06, 1.52), (0, 1.54)])
    cut(body, box((.5, .6, .045), (.16, 0, 1.33), (0, math.radians(-52), 0), 0))
    return [body, ball(.062, (0, 0, 1.58))], []

def queen():
    parts = [lathe('Q', FOOT + [(.24, .44), (.175, .66), (.165, .82, 1), (.30, .85), (.30, .89), (.20, .92, 1), (.165, .96, 1), (.19, 1.07), (.32, 1.20, 1), (.28, 1.20, 1), (0, 1.15, 1)])]
    # Vương miện 5 gai xoè trên một mặt phẳng (máy quay đứng yên): nhìn thấy khe giữa các gai nên không lẫn với Vua.
    for x, z in ((-.40, 1.42), (-.215, 1.55), (0, 1.61), (.215, 1.55), (.40, 1.42)):
        foot, tip = Vector((x * .40, 0, 1.14)), Vector((x, 0, z))
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=.075, radius2=.028, depth=(tip - foot).length, location=(foot + tip) / 2, rotation=(tip - foot).to_track_quat('Z', 'Y').to_euler())
        parts += [finish(bpy.context.object), ball(.068, tip)]
    return parts, []

def king():
    parts = [lathe('K', FOOT + [(.25, .46), (.19, .70), (.18, .90, 1), (.31, .93), (.31, .975), (.21, 1.005, 1), (.20, 1.04, 1), (.24, 1.18), (.31, 1.36, 1), (.29, 1.395, 1), (.17, 1.47), (.07, 1.51), (0, 1.52)])]
    parts += [box((.125, .11, .34), (0, 0, 1.64), bevel=.02), box((.32, .125, .125), (0, 0, 1.67), bevel=.02)]
    return parts, []

def bake(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for md in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)

def soften(ob, voxel, times):
    rm = ob.modifiers.new('voxel', 'REMESH'); rm.mode, rm.voxel_size = 'VOXEL', voxel
    sm = ob.modifiers.new('min', 'SMOOTH'); sm.factor, sm.iterations = .5, times
    bake(ob)

def join(obs):
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for ob in obs: ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    return obs[0]

def horse_head(ear=(.06, -.045, .075, 1.40)):  # trả các khối của đầu và các lọn bờm, chưa gộp; ear = cỡ, x, y, z của tai
    # Đầu ngựa nhìn nghiêng (x, z), mặt quay sang trái như quân cũ.
    pts = [(-.24, .24), (-.29, .40), (-.21, .58), (-.09, .70), (-.05, .80), (-.15, .80), (-.25, .72), (-.34, .66), (-.43, .69), (-.46, .78), (-.42, .88), (-.32, 1.02), (-.24, 1.15), (-.14, 1.26), (-.10, 1.33),
           (-.07, 1.46), (.01, 1.36), (.13, 1.29), (.24, 1.16), (.31, .97), (.33, .75), (.30, .50), (.25, .24)]
    n, ring = len(pts), []
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        for k in range(6):
            t = k / 6
            ring.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    m, half = len(ring), .2
    verts = [(x, -half, z) for x, z in ring] + [(x, half, z) for x, z in ring]
    faces = [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, (i + 1) % m, (i + 1) % m + m, i + m) for i in range(m)]
    head = mesh('N', verts, faces)
    soften(head, .016, 3)
    # Phồng tròn theo khoảng cách tới viền: tấm phẳng thành khối có má, có cổ.
    segs = [(Vector(ring[i]), Vector(ring[(i + 1) % m])) for i in range(m)]
    def edge(p):
        best = 9
        for u, w in segs:
            d = w - u
            best = min(best, (p - u - d * max(0, min(1, (p - u).dot(d) / d.length_squared))).length)
        return best
    cache = {}
    for v in head.data.vertices:
        key = (round(v.co.x, 2), round(v.co.z, 2))
        d = cache.setdefault(key, edge(Vector((v.co.x, v.co.z))))
        thick = .19 + .07 * max(0, min(1, (.95 - v.co.z) / .5))
        if v.co.x < -.20 and v.co.z > .60: thick -= .06 * min(1, (-.20 - v.co.x) / .2)
        r = 1 - min(1, d / .17)
        v.co.y = v.co.y / half * thick * (.22 + .78 * math.sqrt(1 - r * r))
    # Má, gờ mày, tai, các lọn bờm: gộp vào rồi làm mịn chung nên trông như đẽo từ một khối.
    extra = [ball(.30, (.0, 0, .36), (.98, .86, .62))]
    for s in (-1, 1):
        extra.append(ball(.13, (-.09, s * .115, .93), (1.05, .62, 1.05)))
        extra.append(ball(.055, (-.205, s * .125, 1.125), (1.5, .6, .55)))
        extra.append(ball(.06, (-.395, s * .075, .775), (1, .75, .95)))
        e = ball(ear[0], (ear[1], s * ear[2], ear[3]), (.75, .55, 1.9)); e.rotation_euler = (s * -.18, -.15, 0); extra.append(e)
    locks, spine = [], [(.04, 1.345, .5), (.13, 1.285, .75), (.21, 1.19, 1.0), (.27, 1.08, 1.2), (.305, .96, 1.35), (.325, .83, 1.45), (.33, .70, 1.5), (.325, .57, 1.55)]
    for x, z, tilt_ in spine:
        lock = ball(.12, (x - .035, 0, z), (1.05, 1.45, .50)); lock.rotation_euler = (0, tilt_ - .55, 0); locks.append(lock)
    return [head, *extra], locks

def knight():
    base = lathe('Nde', FOOT + [(.31, .33, 1), (0, .33, 1)])
    parts, locks = horse_head()
    head = join(parts + locks)
    soften(head, .012, 4)
    finish(head)
    eyes = []
    for (x, z, r) in ((-.195, 1.075, .030), (-.415, .795, .017)):
        for s in (-1, 1):
            hit, at, *_ = head.ray_cast(Vector((x, s, z)), Vector((0, -s, 0)))
            assert hit, 'mắt/mũi không chạm đầu ngựa'
            eyes.append(ball(r, at))
    turn = math.radians(20)  # xoay nhẹ cho thấy ngực và bề dày
    bpy.context.view_layer.update()
    for ob in (head, *eyes): ob.matrix_world = Matrix.Rotation(turn, 4, 'Z') @ ob.matrix_world
    return [base, head], eyes

BUILD = {'P': pawn, 'R': rook, 'B': bishop, 'N': knight, 'Q': queen, 'K': king}

# ---------- máy quay, đèn, bóng ----------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scene.collection.objects.link(cam)
cam.data.type, cam.data.ortho_scale = 'ORTHO', 2.0
tilt = math.radians(19)
target = Vector((.05, 0, .83))
cam.location = target + Vector((0, -math.cos(tilt), math.sin(tilt))) * 8
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

def area(at, size, power, color):
    l = bpy.data.lights.new('den', 'AREA')
    l.size, l.energy, l.color = size, power, color
    ob = bpy.data.objects.new('den', l)
    ob.location = at
    ob.rotation_euler = (Vector((0, 0, .8)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(ob)

area((-1.7, -1.9, 5.2), 1.5, 230, (1, .96, .88))   # nắng trên-trái, giống mọi hình khác trong game
area((3.2, -2.0, 1.8), 2.4, 30, (.85, .92, 1))     # đèn phụ
area((1.6, 3.2, 2.6), 1.0, 120, (1, .95, .88))     # viền sáng sau lưng để quân đen tách khỏi ô nâu
area((-2.6, 2.4, 2.0), 1.0, 70, (1, .95, .88))
world = bpy.data.worlds.new('w'); scene.world = world
world.use_nodes = True
bg = next((n for n in world.node_tree.nodes if n.type == 'BACKGROUND'), None)
if bg: bg.inputs[0].default_value, bg.inputs[1].default_value = (.9, .95, 1, 1), .25

bpy.ops.mesh.primitive_plane_add(size=12)
floor = bpy.context.object
floor.is_shadow_catcher = True

# ---------- xuất ảnh ----------
def export(png, file, dark, line_w=.013):  # viền tối mảnh quanh quân (để đọc được ở ô 39px), bóng mờ dần sát mép ô, thu nhỏ, lưu WebP
    n, src = PX * K, bpy.data.images.load(png)
    px = np.empty(n * n * 4, 'f4'); src.pixels.foreach_get(px); bpy.data.images.remove(src)
    px = px.reshape(n, n, 4); rgb, a = px[..., :3], px[..., 3]
    solid = a > .935  # đậm hơn mức này là thân quân, nhạt hơn là bóng đổ
    r, line = round(n * line_w), np.zeros((n, n), bool)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: line |= np.roll(solid, (dy, dx), (0, 1))
    ramp = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (n * .05))
    shade = a * ramp[None, :] * np.minimum(1, ramp[:, None] * 2)
    ink = np.where(line, .9, 0)
    alpha = np.where(solid, a, shade * (1 - ink) + ink)
    pre = np.where(solid[..., None], rgb * a[..., None], rgb * (shade * (1 - ink))[..., None] + np.array(dark) * ink[..., None])
    small = np.concatenate((pre, alpha[..., None]), 2).reshape(PX, K, PX, K, 4).mean((1, 3))
    small[..., :3] /= np.maximum(small[..., 3:], 1e-4)
    img = bpy.data.images.new('ra', PX, PX, alpha=True)
    img.pixels.foreach_set(small.clip(0, 1).astype('f4').ravel())
    img.file_format, img.filepath_raw = 'WEBP', file
    img.save(quality=86)

if __name__ == '__main__':
    names = [c + p for c in 'wb' for p in 'PRNBQK' if not want or (c + p).startswith(want)]
    assert names, f'không có quân nào khớp {want}'
    os.makedirs(OUT, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name in names:
            main, detail = BUILD[name[1]]()
            for obs, mat in ((main, MAT), (detail, DETAIL)):
                for ob in obs: ob.data.materials.clear(); ob.data.materials.append(mat[name[0]])
            bpy.context.view_layer.update()
            made = [ob for ob in scene.objects if ob.type == 'MESH' and ob is not floor]
            for ob in made: ob.matrix_world = Matrix.Diagonal((1.2, 1.2, 1, 1)) @ ob.matrix_world  # dáng mập cho dễ nhận ở ô nhỏ
            scene.render.filepath = os.path.join(tmp, f'{name}.png')
            bpy.ops.render.render(write_still=True)
            export(scene.render.filepath, os.path.join(OUT, f'{name}.webp'), (.231, .165, .102) if name[0] == 'w' else (.043, .027, .016))
            for ob in made: bpy.data.objects.remove(ob)
            print('XONG', name)
