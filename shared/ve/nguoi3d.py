# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# 12 nhân vật dùng chung mọi game, dựng 3D; xuất ảnh cả người và ảnh mặt theo từng màu người chơi ra shared/nhanvat. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py                    cả 12
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py -- non-la ong-dia  chỉ hai người
# Xuất xong thì tăng AVA_V trong shared/avatars.js.
import json, os, subprocess, sys, tempfile
sys.dont_write_bytecode = True
GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path[:0] = [os.path.join(GOC, '..', *p) for p in (('covua', 've'), ('cangua', 've'))]
from hinh import *
V, RA = Vector, os.path.join(GOC, 'nhanvat')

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

# ---------- đồ nghề cho 11 người ----------
VANG, TRANG, DO, BAC = paint('#f0b93a', .3, .5, .35), cloth('#f7f1e6'), cloth('#d62f2f'), paint('#e6eaf0', .22, .6, .6)
NGAN = [(0, .44, 1), (.37, .44, 1), (.385, .48), (.36, .66), (.31, .88), (.235, 1.06), (.15, 1.16, 1), (0, 1.17, 1)]
DAI = [(0, .24, 1), (.38, .24, 1), (.395, .28), (.35, .50), (.30, .80), (.235, 1.04), (.15, 1.16, 1), (0, 1.17, 1)]
def than(prof, sy, m):  # thân áo; ép dẹt thẳng vào lưới để face() dò được mặt áo
    o = wear(lathe('ao', prof), m)
    for v in o.data.vertices: v.co.y *= sy
    return o
def ho(prof, sy, goc, m, day=.03):  # áo mở vạt trước, hở goc độ mỗi bên
    p, n = curve(prof), 72; a = [math.radians(-90 + goc + (360 - 2 * goc) * k / n) for k in range(n + 1)]
    o = mesh('ho', [(r * math.cos(t), r * math.sin(t) * sy, z) for r, z in p for t in a], [(i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k) for i in range(len(p) - 1) for k in range(n)])
    md = o.modifiers.new('day', 'SOLIDIFY'); md.thickness, md.offset = day, 1; return wear(finish(o), m)
def patch(h, pts, m, lift=.008):  # miếng dán ôm mặt cong: miệng, răng, sao, hoa văn
    cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts); n, k_ = len(pts), 5
    verts = [face(h, cx, cz, lift)] + [face(h, cx + (x - cx) * k / k_, cz + (z - cz) * k / k_, lift) for k in range(1, k_ + 1) for x, z in pts]
    return wear(finish(mesh('dan', verts, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (k - 1) * n + i, 1 + (k - 1) * n + (i + 1) % n, 1 + k * n + (i + 1) % n, 1 + k * n + i) for k in range(1, k_) for i in range(n)])), m)
def smile_open(h, z=1.40, w=.135, d=.115):
    patch(h, [(-w + 2 * w * t / 12, z + .018 * (abs(t - 6) / 6) ** 2) for t in range(13)] + [(w * math.cos(math.pi * t / 16), z - d * math.sin(math.pi * t / 16)) for t in range(1, 16)], paint('#6b1a18', .5, .2))
    patch(h, [(w * .50 * math.cos(math.pi * t / 7), z - d * .70 - d * .20 * math.sin(math.pi * t / 7)) for t in range(14)], paint('#e8756a', .4, .3), .013)
    patch(h, [(-w * .82, z + .006), (0, z - .004), (w * .82, z + .006), (w * .74, z - .030), (0, z - .036), (-w * .74, z - .030)], WHITE, .014)
def rot_(o, y): o.rotation_euler = (0, y, 0); return o
sao5 = lambda x, z, r, k=.42: [(x + (r if t % 2 == 0 else r * k) * math.sin(math.pi * t / 5), z + (r if t % 2 == 0 else r * k) * math.cos(math.pi * t / 5)) for t in range(10)]
thoi = lambda x, z, w, h: [(x, z + h), (x + w, z), (x, z - h), (x - w, z)]
def vong(ob, z, r, m, lift=0):  # dải vòng ôm quanh vật ở độ cao z
    ps = []
    for k in range(49): a = 2 * math.pi * k / 48; d = V((math.cos(a), math.sin(a), 0)); ok, p, *_ = ob.ray_cast(V((0, 0, z)) + d * 3, -d); assert ok, z; ps.append(p + d * lift)
    return limb(ps, [r] * 49, m)
def torus(R, r, at, rot=(0, 0, 0), m=None, k=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=20); o = finish(bpy.context.object)
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(rot[2]), 4, 'Z') @ Matrix.Rotation(math.radians(rot[1]), 4, 'Y') @ Matrix.Rotation(math.radians(rot[0]), 4, 'X') @ Matrix.Diagonal((*k, 1)); return wear(o, m)
def dat(o, at, x=0, y=0, z=0): o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(z), 4, 'Z') @ Matrix.Rotation(math.radians(y), 4, 'Y') @ Matrix.Rotation(math.radians(x), 4, 'X'); return o
def tam(pts, day, m): n = len(pts); return wear(finish(mesh('tam', [(x, -day / 2, z) for x, z in pts] + [(x, day / 2, z) for x, z in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]), .008, False), m)  # tấm phẳng đứng, mặt quay về trước
def khuy(b, zs, m=VANG):  # khuy tết
    for z in zs: p = face(b, 0, z, .008); wear(ball(.024, p), m); limb([face(b, -.095, z, .006), p, face(b, .095, z, .006)], (.010, .012, .010), m)
def may(h, m, r=.018, cao=.04, z=1.79, xoe=0):  # lông mày; cao: độ cong, xoe: đuôi mày nhếch lên
    for s in (-1, 1): on_face(h, [(s * .155, z), (s * .245, z + cao), (s * .335, z + xoe)], r, m)
def toc(khoi, mat_=(0, -.60, 1.44), r=.62, k=(1.0, .80, .92), voxel=.018): return blob([skull_hair((mat_, r, k)), *khoi], voxel, 5, HAIR)
MAI = ((.17, (-.30, -.45, 1.99), (1.25, .55, .8)), (.18, (-.02, -.53, 2.03), (1.2, .5, .75)), (.16, (.27, -.47, 1.99), (1.2, .55, .8)))
mai = lambda: [ball(r, p, k) for r, p, k in MAI]
xoa = lambda: [ball(.17, (s * .535, -.16, 1.42), (.62, .75, 2.2)) for s in (-1, 1)] + [ball(.38, (0, .30, 1.22), (1.5, .62, 1.95))]  # tóc dài xoã lưng
def giay(m, de=None):  # giày; de: đế khác màu
    def f(s, x):
        wear(ball(.125, (x, -.07, .085), (.95, 1.5, .62)), m)
        if de: wear(ball(.128, (x, -.07, .045), (1.0, 1.52, .30)), de)
    return f
def chan_tran(s, x): tint(blob([ball(.12, (x, -.07, .075), (.95, 1.5, .65)), ball(.085, (x, 0, .16), (1, 1, 1.3))], .014, 4), TONE[0])
def tay(s, m, khuyu, co_, cai=(0, -.3, 1)): sleeve([(s * .20, 0, .99), khuyu, co_], (.115, .105, .12), m); d = (V(co_) - V(khuyu)).normalized(); hand(V(co_) + d * .10, cai)
XUOI = ((-.43, -.04, .78), (-.48, -.12, .60))

# ---------- 11 người ----------
def toc_ngan(ao):  # cậu bé chăn trâu, vẫy tay, sáo trúc
    truoc = set(scene.objects); h = head('#eeae80', jaw=(1.30, .84), nose=.060); eyes(h, dx=.25, w=.086, tall=1.22); smile_open(h, w=.155, d=.135); may(h, HAIR, .021, .045)
    chom = [ball(r, (x, .05, z), (.55, .55, 1.45)) for x, z, r in ((-.05, 2.44, .13), (.09, 2.46, .12), (.02, 2.50, .11))]
    for t, a in zip(chom, (-.35, .35, 0)): t.rotation_euler = (0, a, 0)
    toc([*mai(), *chom]); tilt_since(truoc, -6, 6); b = than(NGAN, .82, ao); khuy(b, (.62, .77, .92)); wear(ball(.19, (0, -.01, 1.13), (1.05, .95, .42)), ao)
    legs(cloth('#4c3524'), chan_tran, low=.21); tay(-1, ao, (-.50, -.06, .90), (-.62, -.14, 1.12), (1, -.2, .5)); tay(1, ao, (.47, -.10, .82), (.34, -.36, .80), (-.3, -.5, 1))
    c, d = V((-.10, -.47, .60)), V((.66, -.41, 1.02)); rod(c, d, .038, wood('#e2b55c', '#b98528', (12, 2, 2), .35, .5)); [wear(ball(.014, c.lerp(d, t) + V((0, -.036, .006))), INK) for t in (.52, .62, .72, .82)]
    limb([(-.06, -.47, .62), (-.10, -.48, .52), (-.09, -.47, .44)], (.012, .012, .035), DO)

def mu_luoi_trai(ao):  # cổ động viên, cờ đỏ sao vàng
    truoc = set(scene.objects); h = head('#f3b68c', jaw=(1.24, .82)); eyes(h, dx=.245, w=.088); smile_open(h, w=.165, d=.145); may(h, HAIR, .020, .05, 1.77)
    toc([]); mu = wear(lathe('mu', [(0, 2.51), (.30, 2.46), (.54, 2.30), (.685, 2.06), (.715, 1.90, 1), (.69, 1.87, 1), (0, 1.90, 1)]), DO); wear(ball(.045, (0, 0, 2.52)), DO)
    patch(mu, sao5(0, 2.17, .15), paint('#ffd42a', .4, .3), .010); wear(ball(.40, (0, 0, 0)), cloth('#8f1a1f')).matrix_world = Matrix.Translation((0, -.70, 1.985)) @ Matrix.Rotation(math.radians(21), 4, 'X') @ Matrix.Diagonal((1.30, 1.05, .10, 1)); vong(mu, 1.93, .026, cloth('#8f1a1f')); tilt_since(truoc, 5, -5)
    b = than(NGAN, .82, ao); patch(b, sao5(0, .84, .115), paint('#ffd42a', .4, .3)); vong(b, .56, .034, TRANG); torus(.205, .035, (0, -.01, 1.10), m=TRANG); legs(TRANG, giay(DO, WHITE), low=.14)
    tay(-1, ao, *XUOI); tay(1, ao, (.54, -.06, .88), (.74, -.16, 1.08), (-1, -.2, .4)); rod(V((.80, -.24, .92)), V((.84, -.24, 1.98)), .022, wood('#d9a95a', '#a87432', (2, 2, 9), .4, .3)); wear(ball(.035, (.84, -.24, 2.0)), VANG)
    g = [(x, z) for z in range(9) for x in range(15)]; co_ = mesh('co', [(.85 + .30 * x / 14, -.24 + .035 * math.sin(x * .75) * x / 14, 1.70 + .25 * z / 8 + .012 * math.sin(x * .6)) for x, z in g], [(z * 15 + x, z * 15 + x + 1, (z + 1) * 15 + x + 1, (z + 1) * 15 + x) for z in range(8) for x in range(14)]); wear(finish(co_), DO); patch(co_, sao5(1.00, 1.83, .070), paint('#ffd42a', .4, .3), -.012); patch(co_, sao5(1.00, 1.83, .070), paint('#ffd42a', .4, .3), .012)

def bui_toc(ao):  # bé rước đèn ông sao, kiềng vàng
    truoc = set(scene.objects); h = head('#f2bd97', jaw=(1.28, .82), nose=.040); eyes(h, dx=.25, z=1.575, w=.102, tall=1.22, lashes=True); smile_open(h, z=1.385, w=.115, d=.115); may(h, HAIR, .014, .035)
    toc([ball(.15, (x, -.50 + abs(x) * .32, 1.96), (.95, .5, 1.0)) for x in (-.42, -.21, 0, .21, .42)] + [ball(.25, (s * .54, .04, 2.27)) for s in (-1, 1)])
    for s in (-1, 1): torus(.135, .036, (s * .43, .03, 2.13), (0, s * 42, 0), DO)
    tilt_since(truoc, -5, -4); b = than(NGAN, .82, ao); [patch(b, sao5(x, z, .052, .5), paint('#fff1b8', .5, .2), .006) for x, z in ((-.20, .58), (0, .66), (.20, .58), (-.12, .82), (.13, .84), (0, .50))]; torus(.225, .032, (0, -.02, 1.09), (6, 0, 0), VANG)
    legs(TRANG, giay(DO), low=.14); tay(-1, ao, *XUOI); tay(1, ao, (.52, -.06, .86), (.70, -.18, 1.04), (-1, -.2, .4)); rod(V((.77, -.26, .92)), V((.85, -.28, 1.36)), .018, wood('#d9a95a', '#a87432', (2, 2, 9), .4, .3))
    def den(c): m = paint(c, .4, .2); q = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); q.inputs['Emission Color'].default_value, q.inputs['Emission Strength'].default_value = (*lin(rgb(c)), 1), .45; return m
    o = V((.90, -.28, 1.64)); torus(.265, .022, o, (90, 0, 0), VANG); dat(tam(sao5(0, 0, .255, .45), .05, den('#f0442e')), o); dat(tam(sao5(0, 0, .13, .45), .08, den('#ffd84a')), o); [limb([o + V((s * .17, 0, -.21)), o + V((s * .18, 0, -.33))], (.012, .032), VANG) for s in (-1, 1)]

def toc_dai(ao):  # liền chị quan họ, áo tứ thân, nón quai thao
    truoc = set(scene.objects); h = head('#f2ba95', jaw=(1.06, .84), nose=.040); eyes(h, dx=.225, z=1.575, w=.090, tall=1.12, lashes=True); on_face(h, [(-.075, 1.405), (-.03, 1.378), (.03, 1.378), (.075, 1.405)], .021, LIP); may(h, HAIR, .013, .03, 1.775, -.012)
    toc([*xoa(), ball(.20, (-.30, -.42, 2.0), (1.3, .5, .85)), ball(.20, (.30, -.42, 2.0), (1.3, .5, .85))], (0, -.60, 1.44), .64, (.93, .80, 1.02), .02); limb([(-.66, .02, 1.86), (-.52, .0, 2.24), (0, -.02, 2.475), (.52, .0, 2.24), (.66, .02, 1.86)], [.034] * 5, DO)
    for s in (-1, 1): wear(dat(ball(.10, (0, 0, 0)), (.40 + s * .085, -.13, 2.40)), DO).scale = (1.05, .55, .72)
    wear(ball(.045, (.40, -.18, 2.40)), DO); tilt_since(truoc, 7, -7)
    than([(0, .16, 1), (.36, .16, 1), (.35, .40), (.27, .72), (.20, .95), (.14, 1.14, 1), (0, 1.15, 1)], .80, cloth('#2b2430')); y = than([(0, .72, 1), (.262, .72, 1), (.25, .86), (.205, 1.02), (.155, 1.16, 1), (0, 1.17, 1)], .84, TRANG); ho([(.40, .22, 1), (.375, .45), (.315, .74), (.27, .92), (.19, 1.12), (.165, 1.17, 1)], .84, 30, ao)
    xanh = cloth('#2f9a55'); vong(than([(0, .68, 1), (.325, .68, 1), (.32, .78, 1), (0, .78, 1)], .84, xanh), .73, .045, xanh); [limb([(x, -.30, .72), (x * 1.5, -.36, .52), (x * 1.7, -.37, .32)], (.030, .045, .055), m) for x, m in ((-.05, xanh), (.06, cloth('#d6336c')))]
    legs(cloth('#2b2430'), giay(paint('#a8322c', .5, .2)), top=.40, low=.12); tay(-1, ao, (-.45, -.05, .78), (-.26, -.36, .78), (.4, -.3, 1)); tay(1, ao, (.46, -.05, .80), (.44, -.32, .80), (0, -.4, 1))
    n = lathe('non', [(0, .055, 1), (.10, .05), (.36, .03), (.385, .02), (.385, -.05), (.36, -.05, 1), (0, .0, 1)], 72); dat(wear(n, wood('#e8ca8c', '#c49a56', (9, 9, 2), .65, .1)), (.68, -.46, .72), 84, 0, 8); torus(.27, .008, (.675, -.515, .725), (84, 0, 8), paint('#a87a3a', .6, .1)); torus(.17, .008, (.672, -.52, .725), (84, 0, 8), paint('#a87a3a', .6, .1)); wear(ball(.055, (.67, -.52, .73), (1, .5, 1)), DO)
    [limb([(.62 + .05 * k, -.50, .36), (.62 + .05 * k, -.50, .20)], (.010, .024), cloth('#2b2430')) for k in range(3)]

def kinh_can(ao):  # ông đồ trẻ, bút lông, chữ Phúc
    truoc = set(scene.objects); h = head('#efb78f', jaw=(1.12, .87), nose=.050); gong = paint('#4a2c1a', .25, .7); eyes(h, dx=.235, z=1.60, w=.074, tall=1.15); may(h, HAIR, .020, .032, 1.80, .0); on_face(h, [(-.085, 1.392), (0, 1.378), (.095, 1.402)], .017, LIP)
    for s in (-1, 1): p = face(h, s * .235, 1.60); torus(.158, .018, p + V((0, -.055, 0)), (90, 0, s * 12), gong); limb([p + V((s * .155, -.035, .02)), (s * .60, -.28, 1.64), (s * .655, .0, 1.63)], [.014] * 3, gong)
    limb([(-.082, -.655, 1.61), (0, -.675, 1.635), (.082, -.655, 1.61)], [.015] * 3, gong); t = [ball(.21, (.16, -.40, 2.06), (1.7, .55, .62)), ball(.15, (-.36, -.40, 2.0), (1.0, .6, .9))]; t[0].rotation_euler = (0, .22, 0); toc(t, (0, -.60, 1.46), .63, (.98, .80, .95)); tilt_since(truoc, 0, 7)
    b = than(DAI, .80, ao); khuy(b, (.62, .77, .92)); torus(.175, .042, (0, -.01, 1.135), m=TRANG); legs(TRANG, giay(paint('#2a2326', .45, .3), WHITE), top=.34, low=.12); tay(-1, ao, *XUOI); tay(1, ao, (.46, -.06, .82), (.36, -.36, .82), (-.3, -.4, 1))
    rod(V((-.52, -.27, .72)), V((-.49, -.24, .36)), .020, wood('#c99a55', '#8f6428', (2, 2, 9), .4, .3)); wear(ball(.042, (-.487, -.235, .30), (.9, .9, 1.9)), INK)
    o = V((.56, -.52, .80)); dat(tam(thoi(0, 0, .29, .29), .02, DO), o); dat(tam(thoi(0, 0, .255, .255), .03, VANG), o); dat(tam(thoi(0, 0, .243, .243), .036, DO), o)
    cu = bpy.data.curves.new('phuc', 'FONT'); cu.body, cu.size, cu.align_x, cu.align_y, cu.offset, cu.extrude = 'Phúc', .165, 'CENTER', 'CENTER', .004, .006; f = bpy.data.objects.new('phuc', cu); scene.collection.objects.link(f); f.location, f.rotation_euler = o + V((0, -.028, .0)), (math.pi / 2, 0, 0); cu.materials.append(VANG)

def khan_dong(ao):  # áo ngũ thân, khăn vấn, quạt giấy
    truoc = set(scene.objects); h = head('#efb389', jaw=(1.18, .86), nose=.056); eyes(h, dx=.24, w=.084, tall=1.25); may(h, HAIR, .023, .035, 1.775, .02); on_face(h, [(-.125, 1.425), (-.06, 1.365), (.06, 1.365), (.125, 1.425)], .021, LIP)
    toc([]); kv = cloth('#2c3f7d'); [torus(.625 - .012 * i * i, .070, (0, .02, 1.93 + .092 * i), (-7, 0, 0), kv, (1.03, .97, 1)) for i in range(5)]; tilt_since(truoc, -5, 5)
    b = than(DAI, .80, ao); [limb([face(b, x + .072 * math.cos(math.pi * t / 8), z + .072 * math.sin(math.pi * t / 8), .003) for t in range(17)], [.007] * 17, VANG) or patch(b, thoi(x, z, .034, .034), VANG, .005) for x, z in ((-.20, .42), (.20, .42), (0, .56), (-.19, .70), (0, .34))]
    limb([face(b, x, z, .006) for x, z in ((0, 1.08), (.10, .98), (.165, .86))], [.010] * 3, VANG); [wear(ball(.024, face(b, x, z, .010)), VANG) for x, z in ((0, 1.08), (.10, .98), (.165, .86))]; torus(.170, .040, (0, -.01, 1.135), m=TRANG)
    legs(TRANG, giay(paint('#5a2f22', .4, .4)), top=.34, low=.12); tay(-1, ao, *XUOI); tay(1, ao, (.46, -.06, .80), (.42, -.36, .74), (-.4, -.4, 1)); o = V((.46, -.52, .72)); a = [math.radians(-8 + 118 * k / 24) for k in range(25)]
    q = mesh('quat', [(r * math.cos(t), (.016 if k % 2 else -.016) - .02, r * math.sin(t)) for r in (.13, .47) for k, t in enumerate(a)], [(k, k + 1, k + 26, k + 25) for k in range(24)]); md = q.modifiers.new('day', 'SOLIDIFY'); md.thickness = .006; dat(wear(finish(q, 0, False), cloth('#fbf1da')), o)
    [rod(o + V((0, .005, 0)), o + V((.46 * math.cos(t), .005, .46 * math.sin(t))), .009, wood('#8a5a2c', '#5e3a18', (3, 3, 3), .4, .3)) for t in a[::4]]; [wear(dat(ball(.035, (0, 0, 0)), o + V((r * math.cos(t), -.045, r * math.sin(t))), 0, g), cloth('#3f8f4a')).__setattr__('scale', (.35, .3, 1.7)) for r, t, g in ((.30, .55, 20), (.36, .80, -30), (.32, 1.05, 35), (.38, 1.25, -10), (.37, .42, 60))]

def ao_dai(ao):  # áo dài hoa sen, đội mấn, cành đào
    truoc = set(scene.objects); h = head('#f3bf9b', jaw=(1.04, .85), nose=.038); eyes(h, dx=.225, z=1.585, w=.094, tall=1.30, lashes=True); may(h, HAIR, .014, .04, 1.79, -.01); on_face(h, [(-.09, 1.42), (-.04, 1.378), (.04, 1.378), (.09, 1.42)], .024, paint('#c9302f', .4, .4))
    toc([*xoa(), ball(.20, (-.28, -.42, 2.0), (1.3, .5, .9)), ball(.20, (.28, -.42, 2.0), (1.3, .5, .9))], (0, -.60, 1.44), .64, (.93, .80, 1.02), .02); [torus(.59 + .028 * i, .056, (0, .10 + .035 * i, 2.02 + .044 * i), (-48, 0, 0), (DO, VANG, DO, VANG, DO)[i], (1.03, 1, 1) if i % 2 == 0 else (1.03, 1, .45)) for i in range(5)]; tilt_since(truoc, 5, -6)
    legs(TRANG, giay(DO), gap=.17, top=.62, low=.10, r=(.17, .215)); b = than([(0, .20, 1), (.31, .20, 1), (.31, .24), (.30, .50), (.27, .74), (.245, .92), (.20, 1.06), (.145, 1.17, 1), (0, 1.18, 1)], .88, ao); torus(.152, .040, (0, -.01, 1.145), m=ao)
    def sen(x, z, k): [patch(b, [(x + k * (.022 * math.sin(math.pi * 2 * t / 10) * math.cos(g) + (.055 + .055 * math.cos(math.pi * 2 * t / 10)) * math.sin(g)), z + k * ((.055 + .055 * math.cos(math.pi * 2 * t / 10)) * math.cos(g) - .022 * math.sin(math.pi * 2 * t / 10) * math.sin(g))) for t in range(10)], paint('#ffe3c4', .5, .2), .005) for g in (-1.1, -.55, 0, .55, 1.1)]
    [sen(*q) for q in ((-.12, .32, .9), (.13, .42, .8), (-.10, .60, .8), (.12, .72, .7), (0, .88, .7))]; tay(-1, ao, (-.42, -.05, .80), (-.24, -.36, .80), (.4, -.3, 1)); tay(1, ao, (.44, -.06, .82), (.34, -.36, .84), (-.3, -.4, 1))
    nau = wood('#7a4a30', '#4a2a1a', (5, 5, 5), .7, 0); limb([(.16, -.50, .62), (.36, -.52, .92), (.60, -.50, 1.14), (.84, -.46, 1.44)], (.022, .020, .015, .006), nau); limb([(.50, -.51, 1.06), (.74, -.50, 1.08), (.90, -.48, .98)], (.012, .010, .004), nau); hong, nhuy = paint('#fb9fc0', .5, .2), paint('#ffe07a', .5, .2)
    for i, (x, z, r) in enumerate(((.58, 1.22, .085), (.70, 1.24, .08), (.80, 1.38, .075), (.74, 1.06, .08), (.87, 1.00, .07), (.62, 1.05, .075), (.86, 1.50, .055), (.50, 1.12, .07), (.72, 1.38, .06))):
        o = V((x, -.55, z)); [wear(ball(r * .55, o + V((r * .72 * math.cos(g), .0, r * .72 * math.sin(g))), (1, .45, 1)), hong) for g in [2 * math.pi * k / 5 + i for k in range(5)]]; wear(ball(r * .30, o + V((0, -.02, 0))), nhuy)

def mu_bao_hiem(ao):  # anh xe ôm bưng bát phở
    truoc = set(scene.objects); h = head('#e9a877', jaw=(1.30, .86), nose=.062); eyes(h, dx=.25, w=.080, tall=1.18); smile_open(h, z=1.405, w=.175, d=.12); may(h, HAIR, .024, .05, 1.765)
    toc([]); m = lathe('mu', [(0, 2.58), (.33, 2.53), (.60, 2.36), (.745, 2.08), (.765, 1.90, 1), (.74, 1.87, 1), (0, 1.92, 1)]); wear(m, paint('#24803a', .16, 1)); xam = paint('#23262b', .5, .2); vong(m, 1.91, .034, xam)
    dai = lambda w: [(-w, 1.96 + .5 * t / 10) for t in range(11)] + [(w, 2.46 - .5 * t / 10) for t in range(11)]; patch(m, dai(.165), WHITE, .006); patch(m, dai(.125), paint('#d62f2f', .2, .8), .010); patch(m, sao5(0, 2.17, .095), paint('#ffd42a', .3, .5), .016)
    limb([(-.68, -.02, 1.90), (-.675, -.10, 1.56), (-.38, -.34, 1.16), (0, -.43, 1.06), (.38, -.34, 1.16), (.675, -.10, 1.56), (.68, -.02, 1.90)], [.026] * 7, xam); tilt_since(truoc, 4, 5)
    b = than(NGAN, .82, ao); torus(.205, .040, (0, -.01, 1.10), m=ao); limb([face(b, 0, z, .004) for z in (.46, .70, .90, 1.05)], [.010] * 4, BAC); legs(cloth('#38506f'), giay(paint('#25262b', .45, .3), WHITE), low=.14); tay(-1, ao, (-.46, -.08, .78), (-.30, -.42, .74), (.6, -.1, 1)); tay(1, ao, (.46, -.08, .78), (.30, -.42, .74), (-.6, -.1, 1))
    o = V((0, -.62, .70)); su = paint('#f6f4ee', .15, .9); q = lathe('bat', [(0, 0, 1), (.12, 0, 1), (.12, .04, 1), (.17, .07), (.25, .16), (.28, .27, 1), (.262, .27, 1), (.235, .20), (0, .20, 1)], 64); q.location = o; wear(q, su); lam = paint('#2f62b8', .2, .8); [torus(R, .009, o + V((0, 0, z)), m=lam) for R, z in ((.272, .225), (.222, .125))]
    q = lathe('nuoc', [(0, .235, 1), (.258, .235, 1), (.258, .225, 1), (0, .225, 1)], 48); q.location = o; wear(q, paint('#c9782e', .12, .9)); r_ = np.random.default_rng(3)
    for i in range(9): x, y = r_.uniform(-.15, .15, 2); limb([o + V((x - .07, y, .238)), o + V((x, y + .04, .262)), o + V((x + .08, y - .01, .238))], [.012] * 3, cloth('#fbf3df'))
    [wear(ball(.052, o + V((x, y, .258)), (1.35, 1, .30)), paint('#8a4a34', .5, .3)) for x, y in ((-.10, -.08), (.03, -.13), (.12, -.03), (-.02, .06))]; [wear(ball(.016, o + V((*r_.uniform(-.17, .17, 2), .268)), (1, 1, .5)), paint('#5aa83c', .5, .2)) for _ in range(16)]
    [rod(o + V((.10, .02 + d, .24)), o + V((.40, .08 + d * 2, .50)), .011, wood('#a86a34', '#7a4720', (3, 3, 3), .4, .4)) for d in (-.02, .025)]

def caro_ran():  # vải khăn rằn
    m = cloth('#ffffff'); t = m.node_tree; c, x = t.nodes.new('ShaderNodeTexChecker'), t.nodes.new('ShaderNodeTexCoord'); c.inputs['Scale'].default_value, c.inputs['Color1'].default_value, c.inputs['Color2'].default_value = 13, (*lin(rgb('#fbf7ef')), 1), (*lin(rgb('#2b2a30')), 1)
    t.links.new(x.outputs['Object'], c.inputs['Vector']); t.links.new(c.outputs[0], next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']); return m
def khan_ran(ao):  # anh Hai Nam Bộ nháy mắt, trái dừa
    truoc = set(scene.objects); h = head('#dc9c69', jaw=(1.24, .88), nose=.064); con = set(scene.objects); eyes(h, dx=.245, w=.084, tall=1.2)
    for o in [o for o in scene.objects if o not in con and o.location.x > 0]: bpy.data.objects.remove(o)
    on_face(h, [(.15, 1.585), (.245, 1.635), (.34, 1.585)], .022, INK); on_face(h, [(-.155, 1.80), (-.245, 1.845), (-.335, 1.81)], .024, HAIR); on_face(h, [(.155, 1.755), (.245, 1.785), (.335, 1.755)], .024, HAIR); smile_open(h, z=1.375, w=.14, d=.10); [on_face(h, [(s * .015, 1.462), (s * .10, 1.468), (s * .175, 1.425)], .024, HAIR) for s in (-1, 1)]
    toc([rot_(ball(.15, (x, -.22, 2.36), (1.0, 1.2, .55)), a) for x, a in ((-.26, .35), (-.08, .12), (.10, -.12), (.28, -.35))]); kr = caro_ran(); limb([(.70 * math.cos(a), .02 + .665 * math.sin(a), 1.99 + .05 * math.sin(-a)) for a in [2 * math.pi * k / 40 for k in range(41)]], [.085] * 41, kr); wear(ball(.10, (.60, -.30, 2.03)), kr); limb([(.62, -.33, 2.03), (.80, -.36, 1.95), (.90, -.34, 1.78)], (.05, .075, .085), kr); limb([(.62, -.33, 2.05), (.82, -.32, 2.12), (.97, -.30, 2.06)], (.05, .07, .075), kr); tilt_since(truoc, -5, -4)
    b = than(NGAN, .82, ao); khuy(b, (.56, .70)); torus(.215, .085, (0, -.03, 1.075), (5, 0, 0), kr); limb([(-.09, -.26, 1.05), (-.15, -.38, .82), (-.14, -.39, .60)], (.07, .085, .09), kr); legs(cloth('#26222c'), chan_tran, low=.19); tay(-1, ao, *XUOI); tay(1, ao, (.47, -.08, .78), (.40, -.36, .74), (-.3, -.2, 1))
    o = V((.52, -.54, .88)); wear(ball(.225, o, (1, .95, 1.08)), paint('#5fa83a', .4, .4)); q = lathe('dua', [(0, .02, 1), (.115, .02, 1), (.125, 0), (.12, -.03, 1), (0, -.03, 1)], 40); q.location = o + V((0, -.02, .225)); wear(q, cloth('#fbf6e6')); [rod(o + V((.02 + .012 * k, -.02, .22 + .045 * k)), o + V((.02 + .012 * (k + 1), -.02, .22 + .045 * (k + 1))), .016, (WHITE, DO)[k % 2]) for k in range(7)]

def toc_tet(ao):  # cô gái vùng cao, thổ cẩm, vòng bạc
    truoc = set(scene.objects); h = head('#f3b98f', jaw=(1.18, .85), nose=.046); eyes(h, dx=.235, z=1.58, w=.094, tall=1.25, lashes=True); may(h, HAIR, .016, .035); on_face(h, [(-.115, 1.43), (-.055, 1.378), (.055, 1.378), (.115, 1.43)], .021, LIP); MAUTC = [paint(c, .7, .05) for c in ('#e8402f', '#ffd042', '#f7f2e6', '#3fae62', '#f07ab0')]
    toc([ball(.17, (s * .25, -.45, 1.97), (1.4, .5, .75)) for s in (-1, 1)]); cham = cloth('#27408f'); m = wear(lathe('mu', [(0, 2.50), (.32, 2.44), (.57, 2.27), (.70, 2.05), (.715, 1.93, 1), (.69, 1.90, 1), (0, 1.93, 1)]), cham); den = cloth('#1d1a2c'); vong(m, 2.00, .072, den); dem = 0
    for k in range(-5, 6): a = -math.pi / 2 + k * .235; p = V((.785 * math.cos(a), .785 * math.sin(a), 2.0)); dat(tam(thoi(0, 0, .058, .062), .02, MAUTC[k % 5]), p, 0, 0, math.degrees(a) + 90); wear(ball(.022, p + V((0, 0, -.095))), BAC)
    for s in (-1, 1):  # bím tóc
        for i in range(9): wear(ball(.092 - .003 * i, (s * (.615 + .012 * math.sin(i * 1.6)), -.13 - .012 * i, 1.50 - .085 * i), (1.0, .85, .72)), HAIR)
        wear(ball(.062, (s * .615, -.23, .735), (1.1, 1.1, .6)), DO); wear(ball(.055, (s * .615, -.235, .655), (.8, .8, 1.4)), HAIR)
    tilt_since(truoc, 4, 4); b = than(NGAN, .82, ao); v = than([(0, .17, 1), (.46, .17, 1), (.45, .20), (.37, .44), (.33, .58, 1), (0, .58, 1)], .86, ao)
    for q in v.data.vertices: a = math.atan2(q.co.y, q.co.x); k = 1 + .035 * math.sin(26 * a) * max(0, min(1, (.56 - q.co.z) / .25)); q.co.x *= k; q.co.y *= k
    vong(b, .56, .045, DO); vong(v, .27, .034, den, -.004); [patch(b, thoi(0, z, .070, .062), MAUTC[i % 5], .006) or patch(b, thoi(0, z, .032, .030), den, .010) for i, z in enumerate((.68, .81, .94))]; [patch(b, thoi(s * .115, z, .034, .034), MAUTC[(i + 2) % 5], .006) for s in (-1, 1) for i, z in enumerate((.68, .745, .81, .875, .94))]
    for k in range(-4, 5): p = face(v, k * .085, .27, .030); dat(tam(thoi(0, 0, .034, .034), .014, MAUTC[k % 5]), p, 0, 0, math.degrees(math.atan2(p.x, -p.y)))
    [torus(R, .016, (0, -.05 - .03 * i, 1.09 - .035 * i), (12 + 7 * i, 0, 0), BAC) for i, R in enumerate((.215, .25, .285))]; legs(cloth('#1d1a2c'), giay(DO), top=.30, low=.12, r=(.12, .12)); tay(-1, ao, *XUOI); tay(1, ao, (.46, -.06, .80), (.36, -.38, .82), (-.3, -.4, 1))
    la, r_ = paint('#4f9a45', .6, .1), np.random.default_rng(6); [limb([(.26, -.50, .60), (.32 + x * .4, -.52, .86), (.42 + x, -.52, 1.04 + z)], (.010, .010, .007), la) for x, z in ((-.10, .02), (0, .08), (.10, .04), (.16, -.04))]
    for i in range(11): o = V((.44 + r_.uniform(-.15, .17), -.56 + r_.uniform(-.05, .03), 1.10 + r_.uniform(-.11, .11))); [wear(ball(.036, o + V((.040 * math.cos(g), 0, .040 * math.sin(g))), (1, .5, 1)), MAUTC[4 if i % 3 else 2]) for g in [2 * math.pi * k / 5 + i for k in range(5)]]; wear(ball(.022, o + V((0, -.015, 0))), MAUTC[1])

def ong_dia(ao):  # Ông Địa cười híp mắt, quạt lá, thỏi vàng
    truoc = set(scene.objects); h = head('#eaa376', jaw=(1.36, .92), nose=.088); [tint(ball(.10, (s * .655, .02, 1.44), (.5, .8, 1.35)), TONE[0]) for s in (-1, 1)]; [on_face(h, [(s * .14, 1.60), (s * .245, 1.675), (s * .35, 1.60)], .025, INK) for s in (-1, 1)]; bac = cloth('#f4f1ea', .9); smile_open(h, z=1.40, w=.20, d=.155)
    [blob([ball(.062, face(h, s * x, z), (1.3, .6, .75)) for x, z in ((.16, 1.80), (.23, 1.835), (.30, 1.83), (.37, 1.79))], .014, 3, bac) for s in (-1, 1)]; [blob([ball(r, face(h, s * x, z, .02), (1.2, .7, .8)) for x, z, r in ((.045, 1.455, .050), (.11, 1.462, .052), (.18, 1.45, .045), (.24, 1.425, .032))], .012, 3, bac) for s in (-1, 1)]
    blob([ball(r, (0, y, z), (1.1, .75, 1.1)) for r, y, z in ((.13, -.46, 1.17), (.105, -.49, 1.05), (.075, -.50, .94), (.042, -.50, .85))], .014, 4, bac); nhan = paint('#c9805a', .6, 0); [on_face(h, [(-w, z), (0, z + .018), (w, z)], .009, nhan) for w, z in ((.20, 1.96), (.16, 2.04), (.11, 2.115))]; tilt_since(truoc, -6, 4)
    d = tint(blob([ball(.40, (0, -.06, .74), (1.02, .98, .94)), ball(.26, (0, -.02, 1.02), (1.05, .85, .75))], .016, 6), TONE[0]); wear(ball(.022, face(d, 0, .70, -.006), (1, .5, 1)), nhan); ho([(.455, .42, 1), (.460, .56), (.445, .78), (.36, .98), (.23, 1.13), (.18, 1.17, 1)], .98, 42, ao); den = cloth('#2c2733'); than([(0, .30, 1), (.37, .30, 1), (.40, .44), (.385, .54, 1), (0, .54, 1)], .92, den)
    vong(than([(0, .47, 1), (.405, .47, 1), (.405, .56, 1), (0, .56, 1)], .95, DO), .515, .045, DO); [limb([(x, -.40, .50), (x * 1.6, -.47, .38), (x * 1.8, -.46, .26)], (.03, .045, .05), DO) for x in (-.05, .05)]; legs(den, chan_tran, top=.40, low=.23, r=(.17, .16))
    [wear(ball(.036, face(d, .215 * math.sin(a), 1.04 - .19 * math.cos(a), .022)), paint('#7a3f22', .35, .5)) for a in [math.radians(-86 + 172 * k / 12) for k in range(13)]]; tay(-1, ao, (-.52, -.10, .78), (-.62, -.32, .86), (.5, -.2, 1)); tay(1, ao, (.52, -.08, .80), (.66, -.24, .98), (-1, -.2, .5))
    o = V((-.70, -.46, 1.06)); blob([ball(.075, o + V((x, 0, .035 * (x / .12) ** 2)), (1, .85, .75)) for x in (-.15, -.10, -.05, 0, .05, .10, .15)] + [ball(.078, o + V((0, 0, .055)))], .010, 4, VANG); q = V((.76, -.34, 1.02)); wd = wood('#c9954a', '#8f6428', (3, 3, 9), .5, .2); rod(q - V((0, 0, .16)), q + V((.02, 0, .22)), .020, wd)
    o = q + V((.05, -.01, .44)); wear(ball(.255, o, (.95, .10, 1.05)), cloth('#dcc27c')); torus(.250, .016, o, (90, 0, 0), wd, (.95, 1.05, 1)); [limb([o + V((-.01, -.028, -.22)), o + V((.21 * math.sin(a), -.030, .22 * math.cos(a) - .01))], (.006, .004), wd) for a in [math.radians(-75 + 25 * k) for k in range(7)]]

# id: (hàm dựng, màu áo riêng, tâm ngang ảnh cả người, tâm cao và khung ảnh mặt)
CAST = {
    'toc-ngan': (toc_ngan, '#8a5a34', .0, 1.88, 1.74), 'mu-luoi-trai': (mu_luoi_trai, '#e03131', .15, 1.82, 1.70), 'bui-toc': (bui_toc, '#f08c00', .16, 1.84, 1.86), 'non-la': (non_la, '#8e3fc0', .02, 1.78, 1.80),
    'toc-dai': (toc_dai, '#d6336c', .12, 1.78, 1.62), 'kinh-can': (kinh_can, '#2f6f8f', .06, 1.77, 1.58), 'khan-dong': (khan_dong, '#1c7ed6', .12, 1.82, 1.66), 'ao-dai': (ao_dai, '#e03131', .08, 1.92, 1.92),
    'mu-bao-hiem': (mu_bao_hiem, '#2f9e44', .0, 1.84, 1.74), 'khan-ran': (khan_ran, '#15aabf', .08, 1.78, 1.66), 'toc-tet': (toc_tet, '#4263eb', .0, 1.80, 1.70), 'ong-dia': (ong_dia, '#2f9e44', .06, 1.72, 1.62),
}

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
    assert set(want) <= set(CAST), f'tên lạ trong {want}'
    for id_, (dung, rieng, cx, zmat, khung) in CAST.items():
        if want and id_ not in want: continue
        for o in [o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT') and o is not floor]: bpy.data.objects.remove(o)
        ao = cloth(rieng); dung(ao); son = next(n for n in ao.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']
        for k, c in enumerate([rieng, *mau]):  # màu riêng, rồi từng màu người chơi; chỉ áo đổi màu
            son.default_value = (*lin(rgb(c)), 1)
            for part, w, h, x, z, ortho, deg in (('', 240, 340, cx, 1.33, 2.98, 9), ('-dau', 144, 144, 0, zmat, khung, 6)):
                if not part and k > 6: continue  # vàng của Cờ cá ngựa chỉ dùng ảnh mặt
                aim(x, z, ortho, deg); scene.render.resolution_x, scene.render.resolution_y = w * 3, h * 3
                with tempfile.TemporaryDirectory() as tmp:
                    scene.render.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True)
                    save(scene.render.filepath, os.path.join(RA, f"{id_}{part}{f'-{k - 1}' if k else ''}.webp"), w, h, not part)
        print('XONG', id_)
