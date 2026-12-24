# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Nhân vật dựng 3D (hiện có Nón lá), xuất ảnh cả người và ảnh mặt theo từng màu người chơi ra shared/nhanvat. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py
# Xuất xong thì tăng AVA_V trong shared/avatars.js. Các nhân vật còn lại vẽ ở nguoi.js.
import json, os, subprocess, sys, tempfile
sys.dont_write_bytecode = True
GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path[:0] = [os.path.join(GOC, '..', *p) for p in (('covua', 've'), ('cangua', 've'))]
from hinh import *
V = Vector

# ---------- đồ nghề ----------
def cloth(h, rough=.75): return paint(h, rough, .08)
HAIR, INK, WHITE, LIP = paint('#241612', .62, .10), paint('#1a0f0b', .12, 1), paint('#ffffff', .2, .6), paint('#8c2f2a', .5, .1)
def skin_mat(h='#f3b68c'):
    m = paint(h, .5, .12); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value, b.inputs['Subsurface Scale'].default_value = .22, .12
    return m
SKIN = skin_mat()
def tint(ob, base='#f3b68c', blush=()):  # tô da bằng màu đỉnh, ửng hồng quanh các điểm blush
    c0, c1 = np.array(lin(rgb(base))), np.array(lin(rgb('#ee6f5e')))
    at_ = ob.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v, d in zip(ob.data.vertices, at_.data):
        k = max([.62 * math.exp(-((ob.matrix_world @ v.co - p).length / r) ** 2) for p, r in blush] or [0]); d.color = (*(c0 * (1 - k) + c1 * k), 1)
    return wear(ob, SKIN)
def limb(pts, radii, m):  # ống mềm qua các điểm, dày mỏng tuỳ chỗ: tay, chân, dây, cuống hoa
    cu = bpy.data.curves.new('ong', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', 1, 8, True
    sp = cu.splines.new('NURBS' if len(pts) > 2 else 'POLY'); sp.points.add(len(pts) - 1)
    for q, p, r in zip(sp.points, pts, radii): q.co, q.radius = (*p, 1), r
    if len(pts) > 2: sp.use_endpoint_u, sp.order_u = True, 3
    ob = bpy.data.objects.new('ong', cu); scene.collection.objects.link(ob); return wear(ob, m)
def hand(p, thumb=(0, 0, 1), r=.095, base=None):
    p = V(p); return tint(blob([ball(r, p, (1, .85, 1.08)), ball(r * .46, p + V(thumb).normalized() * r * 1.02)], .012, 4), base or TONE[0])
TONE = ['#f3b68c']
def blob(parts, voxel, times, m=None):  # gộp nhiều khối thành một khối liền, làm mịn
    ob = join(parts); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); soften(ob, voxel, times); finish(ob)
    return wear(ob, m) if m else ob
def head(tone='#f3b68c', jaw=(1.22, .80), nose=.052):
    TONE[0] = tone
    parts = [ball(.60, (0, 0, 1.74), (1.06, .96, 1)), ball(.43, (0, -.07, 1.46), (jaw[0], 1.02, jaw[1])), ball(nose, (0, -.60, 1.555), (1.1, .9, .85))]
    parts += [ball(.13, (s * .635, .03, 1.58), (.5, .75, 1)) for s in (-1, 1)]
    h = blob(parts, .022, 7)
    bpy.context.view_layer.update()
    return tint(h, tone, blush=[(face(h, s * .345, 1.455), .15) for s in (-1, 1)])
def face(h, x, z, lift=0):
    ok, p, n, _ = h.ray_cast(V((x, -3, z)), V((0, 1, 0))); assert ok, (x, z)
    return p + n * lift
def on_face(h, pts, r, m):  # nét vẽ ôm mặt: mày, miệng
    return limb([face(h, x, z, .004) for x, z in pts], [r * .45] + [r] * (len(pts) - 2) + [r * .45], m)
def eyes(h, dx=.235, z=1.60, w=.088, tall=1.28, lashes=False):
    for s in (-1, 1):
        p = face(h, s * dx, z); wear(ball(w, p + V((0, .012, 0)), (.92, .42, tall)), INK)
        wear(ball(w * .34, p + V((-w * .28, -.036, w * .52)), (1, .5, 1.1)), WHITE); wear(ball(w * .17, p + V((w * .34, -.034, -w * .45)), (1, .5, 1)), WHITE)
        if lashes:
            for a, b in ((.075, .10), (.095, .055)): on_face(h, [(s * (dx + a * .8), z + b), (s * (dx + a + .02), z + b + .025), (s * (dx + a + .055), z + b + .035)], .012, INK)
def skull_hair(cut):  # mũ tóc ôm đầu, khoét phần mặt bằng khối cut = (tâm, bán kính, tỉ lệ)
    cap = ball(.665, (0, .045, 1.765), (1.045, .97, .985)); bake(cap)
    tool = ball(cut[1], cut[0], cut[2]); md = cap.modifiers.new('mat', 'BOOLEAN'); md.operation, md.object, md.solver = 'DIFFERENCE', tool, 'EXACT'; bake(cap); bpy.data.objects.remove(tool)
    return cap
def legs(m, foot, gap=.15, top=.52, low=.16, r=(.165, .15)):
    for s in (-1, 1):
        limb([(s * gap * .9, 0, top), (s * gap, 0, low)], r, m)
        foot(s, s * gap)

def tilt_since(before, roll, yaw=0):
    bpy.context.view_layer.update()
    m = Matrix.Translation((0, 0, 1.12)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(roll), 4, 'Y') @ Matrix.Translation((0, 0, -1.12))
    for o in scene.objects:
        if o not in before and o.type in ('MESH', 'CURVE'): o.matrix_world = m @ o.matrix_world
def sleeve(pts, radii, m):
    wear(ball(radii[0] * 1.08, pts[0]), m); return limb(pts, radii, m)

# ---------- nhân vật ----------
def non_la(ao):  # cô gái hái sen, áo bà ba
    quan = cloth('#26222c')
    before = set(scene.objects); h = head('#f6bf98', jaw=(1.10, .84), nose=.042); eyes(h, dx=.225, z=1.585, w=.098, tall=1.30, lashes=True)
    for s in (-1, 1): on_face(h, [(s * .165, 1.785), (s * .245, 1.815), (s * .325, 1.785)], .014, HAIR)
    on_face(h, [(-.095, 1.415), (-.045, 1.375), (.045, 1.375), (.095, 1.415)], .019, LIP)
    cap = skull_hair(((0, -.60, 1.42), .64, (.93, .80, 1.0)))
    side = [ball(.17, (s * .535, -.16, 1.42), (.62, .75, 2.2)) for s in (-1, 1)] + [ball(.36, (0, .30, 1.28), (1.5, .62, 1.75))]
    bang = [ball(.17, p, k) for p, k in (((-.24, -.48, 1.98), (1.35, .5, .7)), ((.10, -.52, 2.0), (1.5, .45, .7)), ((.40, -.38, 1.95), (.9, .6, .9)))]
    blob([cap, *side, *bang], .02, 5, HAIR)
    # nón: nan tre là các gờ tròn
    prof = [(0, .66, 1)]
    for i in range(1, 17): r_, z_ = .97 * i / 16, .66 * (1 - i / 16); prof += [(r_ - .030, z_ + .026, 1), (r_ - .008, z_ + .016, 1), (r_, z_ + .002, 1)]
    prof += [(.965, -.03, 1), (.93, -.03, 1), (0, .58, 1)]
    hat = wear(finish(lathe('non', prof, 96), 0, False), wood('#e6c78a', '#c0954e', (6, 6, 2), .7, .08))
    hat.matrix_world = Matrix.Translation((0, .06, 2.02)) @ Matrix.Rotation(math.radians(-13), 4, 'X')
    limb([(-.60, -.08, 2.04), (-.665, -.10, 1.60), (-.36, -.34, 1.17), (0, -.42, 1.075), (.36, -.34, 1.17), (.665, -.10, 1.60), (.60, -.08, 2.04)], [.022] * 7, paint('#ef5da0', .5, .2))
    tilt_since(before, 5, -5)
    body = wear(lathe('ao', [(0, .40, 1), (.40, .40, 1), (.41, .44), (.365, .62), (.275, .86), (.225, 1.04), (.14, 1.16, 1), (0, 1.17, 1)]), ao); body.scale = (1, .80, 1)
    for z in (.55, .70, .85, 1.0): wear(ball(.024, (0, -.335 + (z - .55) * .28, z)), paint('#fff2cf', .3, .6))
    legs(quan, lambda s, x: wear(ball(.12, (x, -.07, .07), (.95, 1.5, .6)), paint('#8a4b2a', .5, .2)), top=.48, low=.10, r=(.17, .19))
    sleeve([(-.18, 0, .99), (-.44, -.06, .80), (-.20, -.36, .72)], (.11, .10, .13), ao); hand((-.10, -.44, .72), (.4, -.3, 1))
    sleeve([(.18, 0, .99), (.45, -.06, .84), (.28, -.36, .84)], (.11, .10, .13), ao); hand((.19, -.44, .86), (-.4, -.3, 1))
    # sen
    stem, pink, deep, leaf = paint('#4f8f3a', .5, .2), paint('#f48fb6', .45, .25), paint('#e0578f', .45, .25), paint('#3f9a4b', .5, .25)
    def lotus(c, k):
        for ring_, (n, tilt_, up) in enumerate(((7, 62, .0), (6, 36, .04), (4, 14, .06))):
            for i in range(n):
                a = 2 * math.pi * i / n + ring_ * .4; e = ball(.12 * k, (0, 0, 0), (.62, .26, 1.35))
                e.matrix_world = Matrix.Translation(c + V((0, 0, up * k))) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.radians(tilt_), 4, 'X') @ Matrix.Translation((0, 0, .14 * k)) @ Matrix.Diagonal((.62, .26, 1.35, 1)); wear(e, pink if ring_ else deep)
        wear(ball(.05 * k, c + V((0, 0, .10 * k))), paint('#f6d14a', .5, .2))
    a, b = V((.60, -.46, 1.10)), V((.80, -.38, .86))
    limb([(.02, -.46, .50), (.20, -.47, .84), tuple(a)], (.02, .02, .02), stem); limb([(.06, -.46, .52), (.24, -.47, .82), tuple(b)], (.018, .018, .018), stem); lotus(a, 1.1); lotus(b, .78)
    lf = wear(lathe('la', [(0, .0), (.10, .012), (.20, .05), (.235, .075), (.20, .06), (0, .012)], 40), leaf); lf.matrix_world = Matrix.Translation((.62, -.48, .58)) @ Matrix.Rotation(math.radians(52), 4, 'X')

# ---------- xuất ảnh ----------
def save(png, file, w, h, full):  # viền tối mảnh, bóng tròn dưới chân (chỉ ảnh cả người), thu nhỏ 3 lần, lưu WebP
    W3, H3 = w * 3, h * 3; src = bpy.data.images.load(png); px = np.empty(W3 * H3 * 4, 'f4'); src.pixels.foreach_get(px); bpy.data.images.remove(src)
    px = px.reshape(H3, W3, 4); a = px[..., 3]; solid = a > .935; r = round(W3 * (.007 if full else .010)); pad = np.pad(solid, r); line = np.zeros_like(solid)
    for dy in range(2 * r + 1):
        for dx in range(2 * r + 1):
            if (dx - r) ** 2 + (dy - r) ** 2 <= r * r: line |= pad[dy:dy + H3, dx:dx + W3]
    y, x = np.mgrid[0:H3, 0:W3]; d = np.hypot((x - W3 / 2) / (W3 * .34), (y - H3 * .06) / (H3 * .035))
    shade = np.clip((1.4 - d) / .8, 0, 1) * .45 if full else np.zeros((H3, W3)); ink = np.where(line, .85, 0)
    al = np.where(solid, a, shade * (1 - ink) + ink); pre = np.where(solid[..., None], px[..., :3] * a[..., None], np.array([.16, .11, .08]) * (shade * (1 - ink))[..., None] + np.array([.169, .102, .059]) * ink[..., None])
    small = np.concatenate((pre, al[..., None]), 2).reshape(h, 3, w, 3, 4).mean((1, 3)); small[..., :3] /= np.maximum(small[..., 3:], 1e-4)
    img = bpy.data.images.new('ra', w, h, alpha=True); img.pixels.foreach_set(small.clip(0, 1).astype('f4').ravel()); img.file_format, img.filepath_raw = 'WEBP', file; img.save(quality=88)

if __name__ == '__main__':
    mau = json.loads(subprocess.run(['node', '--input-type=module', '-e', "console.log(JSON.stringify((await import('./avatars.js')).AVATAR_COLORS))"], cwd=GOC, capture_output=True, text=True, check=True).stdout)
    for o in [o for o in scene.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    for p, size, w, c in (((-3.2, -4.6, 6.2), 2.6, 500, (1, .96, .89)), ((3.6, -5.0, 2.6), 3.2, 165, (.93, .96, 1)), ((2.2, 3.8, 4.6), 1.6, 190, (1, .95, .86)), ((-3.2, 3.0, 3.2), 1.6, 90, (1, .93, .85))): area(p, size, w, c)
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .40
    scene.cycles.samples = 48
    ao = cloth('#8e3fc0'); non_la(ao); son = next(n for n in ao.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']
    for k, c in enumerate(['#8e3fc0', *mau]):  # màu riêng, rồi từng màu người chơi; chỉ áo đổi màu
        son.default_value = (*lin(rgb(c)), 1)
        for part, w, h, x, z, ortho, deg in (('', 240, 340, .02, 1.33, 2.98, 9), ('-dau', 144, 144, 0, 1.78, 1.80, 6)):
            if not part and k > 6: continue  # vàng của Cờ cá ngựa chỉ dùng ảnh mặt
            aim(x, z, ortho, deg); scene.render.resolution_x, scene.render.resolution_y = w * 3, h * 3
            with tempfile.TemporaryDirectory() as tmp:
                scene.render.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True)
                save(scene.render.filepath, os.path.join(GOC, 'nhanvat', f"non-la{part}{f'-{k - 1}' if k else ''}.webp"), w, h, not part)
    print('XONG non-la')
