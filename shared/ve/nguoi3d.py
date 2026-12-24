# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# 20 nhân vật dùng chung mọi game, dựng 3D; xuất ảnh cả người và ảnh mặt theo từng màu người chơi ra shared/nhanvat. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/nguoi3d.py                    cả 20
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
HAIR, INK, WHITE, LIP, MOI = paint('#241612', .62, .10), paint('#1a0f0b', .12, 1), paint('#ffffff', .2, .6), paint('#8c2f2a', .5, .1), paint('#d1445a', .4, .4)
def skin_mat(h='#f3b68c'):
    m = paint(h, .5, .12); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value, b.inputs['Subsurface Scale'].default_value = .22, .12
    return m
SKIN = skin_mat()
def tint(ob, base='#f3b68c', blush=(), dam=.62):  # tô da bằng màu đỉnh, ửng hồng quanh các điểm blush
    c0, c1 = np.array(lin(rgb(base))), np.array(lin(rgb('#ee6f5e')))
    at_ = ob.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for v, d in zip(ob.data.vertices, at_.data):
        k = max([dam * math.exp(-((ob.matrix_world @ v.co - p).length / r) ** 2) for p, r in blush] or [0]); d.color = (*(c0 * (1 - k) + c1 * k), 1)
    return wear(ob, SKIN)
def limb(pts, radii, m):  # ống mềm qua các điểm, dày mỏng tuỳ chỗ: tay, chân, dây, cuống hoa
    cu = bpy.data.curves.new('ong', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', 1, 8, True
    sp = cu.splines.new('NURBS' if len(pts) > 2 else 'POLY'); sp.points.add(len(pts) - 1)
    for q, p, r in zip(sp.points, pts, radii): q.co, q.radius = (*p, 1), r
    if len(pts) > 2: sp.use_endpoint_u, sp.order_u = True, 3
    ob = bpy.data.objects.new('ong', cu); scene.collection.objects.link(ob); return wear(ob, m)
def hand(p, thumb=(0, 0, 1), r=.095, base=None):
    p = V(p); return tint(blob([ball(r, p, (1, .85, 1.08)), ball(r * .46, p + V(thumb).normalized() * r * 1.02)], .012, 4), base or TONE[0])
TONE, NU = ['#f3b68c'], [False]  # màu da và giới của người đang dựng, head() đặt
def blob(parts, voxel, times, m=None):  # gộp nhiều khối thành một khối liền, làm mịn
    ob = join(parts); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); soften(ob, voxel, times); finish(ob)
    return wear(ob, m) if m else ob
# Mặt nam và nữ khác nhau từ khối đầu (ANam chốt kiểu có lòng trắng). Nữ: má thon, cằm nhỏ, mũi bé. Nam: hàm rộng, vuong là bề ngang cằm (0 = cằm tròn trẻ con). hong: độ hồng của má.
def head(tone='#f3b68c', jaw=(1.24, .86), nose=.060, nu=False, vuong=0, hong=None):
    TONE[0], NU[0] = tone, nu
    parts = [ball(.60, (0, 0, 1.74), (1.06, .96, 1)), *[ball(.115 if nu else .145, (s * .635, .03, 1.58), (.5, .75, 1)) for s in (-1, 1)]]
    if nu: parts += [ball(.41, (0, -.08, 1.47), (jaw[0], 1.02, jaw[1])), ball(.17, (0, -.22, 1.225), (1.25, .95, .75)), ball(nose, (0, -.605, 1.525), (1, .8, .8))]
    else: parts += [ball(.43, (0, -.06, 1.46), (jaw[0], 1.0, jaw[1])), ball(nose, (0, -.60, 1.535), (1.2, .95, .9))] + ([ball(.27, (0, -.13, 1.265), (vuong, 1.05, .72))] if vuong else [])
    h = blob(parts, .022, 7); bpy.context.view_layer.update()
    return tint(h, tone, blush=[(face(h, s * .36, 1.43), .15) for s in (-1, 1)], dam=(.62 if nu else .12) if hong is None else hong)
def face(h, x, z, lift=0):
    ok, p, n, _ = h.ray_cast(V((x, -3, z)), V((0, 1, 0))); assert ok, (x, z)
    return p + n * lift
def on_face(h, pts, r, m):  # nét vẽ ôm mặt: mày, miệng
    return limb([face(h, x, z, .004) for x, z in pts], [r * .45] + [r] * (len(pts) - 2) + [r * .45], m)
# Mỗi người một kiểu mắt (ANam chốt 24/12/2026: cùng giới cũng không được chung mẫu). Khai theo mắt nằm bên phải ảnh, mắt kia lật lại; u: từ khoé trong (-1) ra đuôi mắt (1), v: từ mí dưới (-1) lên mí trên (1).
#   w, t: nửa bề ngang, nửa độ cao    tren, duoi: đường mí trên, mí dưới    goc: đuôi mắt nhếch lên bao nhiêu độ (âm là cụp)
#   R, mau, duoi_mau: bán kính tròng, màu tròng, màu nửa dưới tròng    con: tỉ lệ con ngươi    nhin: hướng nhìn theo ảnh    sang: đốm sáng (kiểu, lệch ngang, lệch cao, cỡ) so với tròng
#   vien, vien_duoi: nét mí trên, mí dưới    hat: nét kéo dài ở đuôi mắt    mi, mi_duoi: từng sợi mi (gốc u, dài ngang, dài cao)    nep: nếp mí    phan: màu bầu mắt    nham: mắt nhắm cười
TRON = dict(tren=[(-1, 0), (-.72, .70), (0, 1), (.72, .70), (1, 0)], duoi=[(-1, 0), (-.72, -.70), (0, -1), (.72, -.70), (1, 0)])
LA = dict(tren=[(-1, -.15), (-.55, .62), (0, 1), (.55, .82), (1, .12)], duoi=[(-1, -.15), (-.45, -.80), (.10, -1), (.62, -.62), (1, .12)])  # hình lá
MAT = {
    # nam
    'toc-ngan': dict(**TRON, w=.100, t=.110, R=.074, mau='#5a3420', vien=.015),  # tròn xoe
    'mu-luoi-trai': dict(**TRON, w=.084, t=.116, R=.080, mau='#2c1a12', vien=.022, sang=[('sao', -.12, .18, .78), ('tron', .42, -.48, .16)]),  # cao, long lanh ánh sao
    'kinh-can': dict(tren=[(-1, 0), (-.6, .80), (0, .95), (.6, .85), (1, .05)], duoi=[(-1, 0), (-.5, -.80), (0, -.95), (.5, -.85), (1, .05)], w=.084, t=.046, R=.050, mau='#2c1a12', vien=.017, sang=[('tron', -.30, .30, .28)]),  # một mí, nhỏ
    'khan-dong': dict(**LA, w=.118, t=.062, goc=11, R=.060, mau='#4a2a18', vien=.022, hat=[(1.10, .42)], nhin=(.016, 0), sang=[('tron', -.32, .34, .27)]),  # mắt phượng
    'mu-bao-hiem': dict(tren=[(-1, -.35), (-.62, .55), (0, 1), (.62, .55), (1, -.35)], duoi=[(-1, -.35), (-.55, -.02), (0, .10), (.55, -.02), (1, -.35)], w=.106, t=.088, R=.066, tam=.030, mau='#3a2014', vien=.028, vien_duoi=.015),  # cười tít, mí dưới đẩy lên
    'khan-ran': dict(tren=[(-1, .15), (-.62, .52), (0, .56), (.62, .46), (1, .0)], duoi=[(-1, .15), (-.55, -.72), (0, -1), (.55, -.78), (1, .0)], w=.104, t=.074, R=.066, mau='#3a2014', vien=.030, nep=.62, nhin=(.022, .006), sang=[('tron', -.34, .10, .26)]),  # mí nặng, lém lỉnh
    'thanh-giong': dict(tren=[(-1, -.25), (-.5, .48), (0, .80), (.55, .98), (1, .55)], duoi=[(-1, -.25), (-.5, -.85), (0, -1), (.58, -.62), (1, .55)], w=.112, t=.086, R=.070, mau='#c4741c', duoi_mau='#f3b13c', con=.50, vien=.034, hat=[(1.18, .85)], sang=[('tron', -.32, .34, .27)]),  # mắt hổ
    'chu-teu': dict(**TRON, w=.112, t=.112, R=.052, mau='#17100c', vien=.017, vien_duoi=.017, nhin=(.034, .018), sang=[('tron', -.34, .36, .30)]),  # mắt rối, con ngươi nhỏ liếc ngang
    'ong-tao': dict(tren=[(-1, .30), (-.55, .92), (0, .95), (.55, .55), (1, -.35)], duoi=[(-1, .30), (-.5, -.62), (0, -.95), (.55, -.90), (1, -.35)], w=.098, t=.060, goc=-7, R=.055, mau='#3a2014', vien=.024, nep=.55, tui=True, sang=[('tron', -.32, .30, .27)]),  # cụp hiền, có bọng
    'mua-lan': dict(**TRON, w=.110, t=.120, R=.106, mau='#24130d', duoi_mau='#6b3a22', vien=.011, sang=[('tron', -.30, .36, .34), ('tron', .34, -.36, .20), ('tron', .40, .22, .09)]),  # hạt nhãn, gần kín tròng
    # nữ
    'bui-toc': dict(**TRON, w=.106, t=.114, R=.088, mau='#6b3a1e', vien=.017, mi=[(.40, .030, .050), (.68, .050, .042), (.92, .060, .026)]),  # tròn, ba sợi mi rời
    'non-la': dict(tren=[(-1, -.10), (-.55, .24), (0, .34), (.55, .16), (1, -.38)], duoi=[(-1, -.10), (-.55, -.78), (0, -1), (.55, -.92), (1, -.38)], w=.114, t=.080, R=.068, tam=-.020, mau='#5a3420', vien=.021, phan='#e79a86', nep=.80, mi=[(.55, .035, -.004), (.80, .048, -.014), (1, .055, -.030)], sang=[('tron', -.34, .02, .24)]),  # e lệ, nhìn xuống
    'toc-dai': dict(**LA, w=.118, t=.070, goc=5, R=.064, mau='#7a4426', vien=.020, hat=[(1.25, .60), (1.45, .95)], nhin=(.036, .002), not_ruoi=True, sang=[('tron', -.32, .34, .27)]),  # lúng liếng liếc ngang, nốt ruồi
    'ao-dai': dict(**LA, w=.120, t=.082, goc=13, R=.076, mau='#4a2414', duoi_mau='#9a5a2c', vien=.024, hat=[(1.25, .70), (1.60, 1.45)], phan='#e2553f'),  # mắt mèo kẻ đậm, phấn đỏ
    'toc-tet': dict(**TRON, w=.112, t=.096, R=.080, mau='#a86a22', duoi_mau='#e0a94a', con=.48, vien=.018, nep=.42, mi=[(.70, .046, .040), (.95, .058, .022)], mi_duoi=[(.30, .010, -.022), (.60, .018, -.018)]),  # hổ phách, có mi dưới
    'ba-cu': dict(tren=[(-1, -.30), (-.55, .62), (0, .90), (.55, .55), (1, -.55)], duoi=[(-1, -.30), (-.5, -.42), (0, -.40), (.5, -.55), (1, -.55)], w=.088, t=.054, R=.044, tam=.012, mau='#5b4a3e', vien=.015, vien_duoi=.008, nep=.75, sang=[('tron', -.30, .28, .28)]),  # móm mém cười
    'chi-hang': dict(tren=[(-1, -.05), (-.55, .42), (0, .55), (.55, .50), (1, .18)], duoi=[(-1, -.05), (-.5, -.80), (0, -1), (.58, -.68), (1, .18)], w=.120, t=.092, goc=6, R=.078, mau='#5a3fa8', duoi_mau='#b9a2f2', con=.46, vien=.023, hat=[(1.28, .62)], phan='#b79be8', mi=[(.72, .050, .040)], sang=[('trang', 0, -.10, .72), ('tron', -.34, .22, .20)]),  # mơ màng, đốm sáng trăng khuyết
    'tra-sua': dict(**TRON, w=.112, t=.132, R=.104, doc=1.16, mau='#5b34c9', duoi_mau='#ff8fc7', con=.48, vien=.028, vien_duoi=.008, hat=[(1.30, .42)], sang=[('sao', -.26, .34, .62), ('tron', .36, -.42, .22), ('tron', .02, -.62, .10)]),  # anime, tím chuyển hồng
    'dau-bep': dict(nham=[(-1, -.45), (-.55, .55), (0, .95), (.55, .55), (1, -.45)], w=.110, t=.070, vien=.026, mi=[(.55, .034, .036), (.80, .050, .022), (1, .056, -.004)]),  # nhắm cười
}
def duong(ps, n=8): return [(x - 2, z) for x, z in curve([(x + 2, z) for x, z in ps], n)]  # đường cong trơn qua các điểm
def eyes(h, ten, dx=.228, z=1.575, ben=(-1, 1)):
    d = dict(goc=0, con=.56, nhin=(0, 0), tam=0, doc=1.04, vien_duoi=0, hat=(), mi=(), mi_duoi=(), sang=[('tron', -.32, .36, .27), ('tron', .34, -.36, .13)], R=0) | MAT[ten]; w, t, R = d['w'], d['t'], d['R']
    ca, sa = math.cos(math.radians(d['goc'])), math.sin(math.radians(d['goc'])); toi = paint(mix(TONE[0], '#7a3a24', .55), .6, 0)
    for s in ben:
        P = lambda a, b: (s * (dx + a * ca - b * sa), z + a * sa + b * ca)
        ke = lambda ps, r, m=INK, nang=.018: limb([face(h, *P(a, b), nang) for a, b in ps], r, m)
        soi = lambda f, ds: [ke([(u * w, f(u * w)), (u * w + x * .55, f(u * w) + y * .45), (u * w + x, f(u * w) + y)], (.012, .010, .003)) for u, x, y in ds]
        if 'nham' in d:
            c = duong(d['nham']); f = lambda a: float(np.interp(a / w, *zip(*c))) * t; ke([(u * w, f(u * w)) for u in np.linspace(-1, 1, 11)], [d['vien'] * .5] + [d['vien']] * 9 + [d['vien'] * .5]); soi(f, d['mi']); continue
        tr, du = duong(d['tren']), duong(d['duoi']); hi, lo = (lambda a, c=c: float(np.interp(a / w, *zip(*c))) * t for c in (tr, du))
        vom = lambda a, b: .030 * max(0, 1 - (a / w) ** 2 - (b / t) ** 2)  # tròng mắt hơi phồng
        def mang(cot, lop, m, hang=8):  # tấm mỏng ôm mắt; cot: (a, từ b0, đến b1)
            vs = [face(h, *P(a, b0 + (b1 - b0) * j / hang), .003 + .0032 * lop + vom(a, b0 + (b1 - b0) * j / hang)) for a, b0, b1 in cot for j in range(hang + 1)]; k = hang + 1
            wear(finish(mesh('mat', vs, [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(len(cot) - 1) for j in range(hang)])), m)
        def hinh(a0, b0, r, lop, m, doc=1, mu=2, day=lambda v, b: (b - v, b + v)):  # hình tròn (mu=2) hay ngôi sao bốn cánh (mu nhỏ), phần lấn ra ngoài mí thì cắt
            cot = []
            for k in range(29): x = -math.cos(math.pi * k / 28); a = a0 + r * x; v = r * doc * max(0, 1 - abs(x) ** mu) ** (1 / mu); a_ = min(max(a, -w), w); q0, q1 = day(v, b0); q0 = min(max(q0, lo(a_)), hi(a_)); cot.append((a_, q0, max(q0, min(q1, hi(a_)))))
            mang(cot, lop, m)
        us = [-math.cos(math.pi * k / 24) * w for k in range(25)]; mang([(a, lo(a), hi(a)) for a in us], 0, WHITE); a0, b0 = s * d['nhin'][0], d['tam'] + d['nhin'][1]
        if 'phan' in d: mang([(a, hi(a), hi(a) + t * (.62 if ten == 'non-la' else .72) * max(0, 1 - (a / w) ** 2) ** .5) for a in us], 0, paint(d['phan'], .6, .1))
        hinh(a0, b0, R, 1, paint(mix(d['mau'], '#120a08', .55), .2, .8), d['doc']); hinh(a0, b0, R * .86, 2, paint(d['mau'], .2, .8), d['doc'])
        if 'duoi_mau' in d: hinh(a0, b0, R * .80, 3, paint(d['duoi_mau'], .2, .8), d['doc'], day=lambda v, b: (b - v, max(b - v, b - R * .22)))
        hinh(a0, b0, R * d['con'], 4, INK, d['doc'])
        for kieu, x, y, r in d['sang']: hinh(a0 + s * R * x, b0 + R * y, R * r, 5, paint('#ffffff', .3, .3), mu=.62 if kieu == 'sao' else 2, day=(lambda v, b: (b - v, b - v * .42)) if kieu == 'trang' else (lambda v, b: (b - v, b + v)))
        v = d['vien']; ps = [(u * w, hi(u * w) + v * .3) for u in np.linspace(-1, 1, 11)] + [(x * w, y * t) for x, y in d['hat']]; ke(ps, [v * .45, v * .8] + [v] * (len(ps) - 3) + [v * (.25 if d['hat'] else .5)])
        if d['vien_duoi']: ke([(u * w, lo(u * w)) for u in np.linspace(-1, 1, 11)], [d['vien_duoi']] * 11)
        soi(hi, d['mi']); soi(lo, d['mi_duoi'])
        if 'nep' in d: ke([(u * w, hi(u * w) + t * d['nep'] * (1 - .35 * u * u)) for u in np.linspace(-.85, .9, 9)], [.004] + [.008] * 7 + [.004], toi, .006)
        if 'tui' in d: ke([(u * w, lo(u * w) - .030) for u in np.linspace(-.7, .8, 7)], [.003] + [.008] * 5 + [.003], toi, .005)
        if 'not_ruoi' in d and s < 0: wear(ball(.013, face(h, *P(w * .75, -t * 1.75), .002)), INK)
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
    before = set(scene.objects); h = head('#f6bf98', jaw=(1.10, .84), nose=.034, nu=True); eyes(h, 'non-la', .230)
    may(h, HAIR, .013, .032, 1.785, 0)
    on_face(h, [(-.095, 1.415), (-.045, 1.375), (.045, 1.375), (.095, 1.415)], .020, MOI)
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
def smile_open(h, z=1.37, w=.165, d=.115):
    patch(h, [(-w + 2 * w * t / 12, z + .018 * (abs(t - 6) / 6) ** 2) for t in range(13)] + [(w * math.cos(math.pi * t / 16), z - d * math.sin(math.pi * t / 16)) for t in range(1, 16)], paint('#6b1a18', .5, .2))
    patch(h, [(w * .50 * math.cos(math.pi * t / 7), z - d * .70 - d * .20 * math.sin(math.pi * t / 7)) for t in range(14)], paint('#e8756a', .4, .3), .013)
    patch(h, [(-w * .82, z + .006), (0, z - .004), (w * .82, z + .006), (w * .74, z - .030), (0, z - .036), (-w * .74, z - .030)], WHITE, .014)
    if NU[0]: on_face(h, [(-w * 1.10, z + .012), (0, z - .002), (w * 1.10, z + .012)], .012, MOI)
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
def may(h, m, r=.028, cao=.04, z=1.745, xoe=.01):  # lông mày; cao: độ cong, xoe: đuôi mày nhếch lên; nữ mảnh, nam dày và thuôn về đuôi
    for s in (-1, 1):
        if NU[0]: on_face(h, [(s * .155, z), (s * .245, z + cao), (s * .335, z + xoe)], r, m)
        else: limb([face(h, s * x, b, .012) for x, b in ((.120, z), (.225, z + cao), (.335, z + xoe))], [r * .75, r, r * .55], m)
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
    truoc = set(scene.objects); h = head('#eeae80', jaw=(1.28, .85), nose=.058, hong=.35); eyes(h, 'toc-ngan', .235); smile_open(h, z=1.385, w=.160, d=.135); may(h, HAIR, .025, .050, 1.755)
    chom = [ball(r, (x, .05, z), (.55, .55, 1.45)) for x, z, r in ((-.05, 2.44, .13), (.09, 2.46, .12), (.02, 2.50, .11))]
    for t, a in zip(chom, (-.35, .35, 0)): t.rotation_euler = (0, a, 0)
    toc([*mai(), *chom]); tilt_since(truoc, -6, 6); b = than(NGAN, .82, ao); khuy(b, (.62, .77, .92)); wear(ball(.19, (0, -.01, 1.13), (1.05, .95, .42)), ao)
    legs(cloth('#4c3524'), chan_tran, low=.21); tay(-1, ao, (-.50, -.06, .90), (-.62, -.14, 1.12), (1, -.2, .5)); tay(1, ao, (.47, -.10, .82), (.34, -.36, .80), (-.3, -.5, 1))
    c, d = V((-.10, -.47, .60)), V((.66, -.41, 1.02)); rod(c, d, .038, wood('#e2b55c', '#b98528', (12, 2, 2), .35, .5)); [wear(ball(.014, c.lerp(d, t) + V((0, -.036, .006))), INK) for t in (.52, .62, .72, .82)]
    limb([(-.06, -.47, .62), (-.10, -.48, .52), (-.09, -.47, .44)], (.012, .012, .035), DO)

def mu_luoi_trai(ao):  # cổ động viên, cờ đỏ sao vàng
    truoc = set(scene.objects); h = head('#f3b68c', jaw=(1.22, .85), nose=.062, vuong=1.28); eyes(h, 'mu-luoi-trai', .222); smile_open(h, z=1.385, w=.180, d=.150); may(h, HAIR, .027, .040, 1.730, .0)
    toc([]); mu = wear(lathe('mu', [(0, 2.51), (.30, 2.46), (.54, 2.30), (.685, 2.06), (.715, 1.90, 1), (.69, 1.87, 1), (0, 1.90, 1)]), DO); wear(ball(.045, (0, 0, 2.52)), DO)
    patch(mu, sao5(0, 2.17, .15), paint('#ffd42a', .4, .3), .010); wear(ball(.40, (0, 0, 0)), cloth('#8f1a1f')).matrix_world = Matrix.Translation((0, -.70, 1.985)) @ Matrix.Rotation(math.radians(21), 4, 'X') @ Matrix.Diagonal((1.30, 1.05, .10, 1)); vong(mu, 1.93, .026, cloth('#8f1a1f')); tilt_since(truoc, 5, -5)
    b = than(NGAN, .82, ao); patch(b, sao5(0, .84, .115), paint('#ffd42a', .4, .3)); vong(b, .56, .034, TRANG); torus(.205, .035, (0, -.01, 1.10), m=TRANG); legs(TRANG, giay(DO, WHITE), low=.14)
    tay(-1, ao, *XUOI); tay(1, ao, (.54, -.06, .88), (.74, -.16, 1.08), (-1, -.2, .4)); rod(V((.80, -.24, .92)), V((.84, -.24, 1.98)), .022, wood('#d9a95a', '#a87432', (2, 2, 9), .4, .3)); wear(ball(.035, (.84, -.24, 2.0)), VANG)
    g = [(x, z) for z in range(9) for x in range(15)]; co_ = mesh('co', [(.85 + .30 * x / 14, -.24 + .035 * math.sin(x * .75) * x / 14, 1.70 + .25 * z / 8 + .012 * math.sin(x * .6)) for x, z in g], [(z * 15 + x, z * 15 + x + 1, (z + 1) * 15 + x + 1, (z + 1) * 15 + x) for z in range(8) for x in range(14)]); wear(finish(co_), DO); patch(co_, sao5(1.00, 1.83, .070), paint('#ffd42a', .4, .3), -.012); patch(co_, sao5(1.00, 1.83, .070), paint('#ffd42a', .4, .3), .012)

def bui_toc(ao):  # bé rước đèn ông sao, kiềng vàng
    truoc = set(scene.objects); h = head('#f2bd97', jaw=(1.24, .84), nose=.032, nu=True); eyes(h, 'bui-toc', .240, 1.565); smile_open(h, z=1.375, w=.105, d=.105); may(h, HAIR, .013, .035, 1.795, .005)
    toc([ball(.15, (x, -.50 + abs(x) * .32, 1.96), (.95, .5, 1.0)) for x in (-.42, -.21, 0, .21, .42)] + [ball(.25, (s * .54, .04, 2.27)) for s in (-1, 1)])
    for s in (-1, 1): torus(.135, .036, (s * .43, .03, 2.13), (0, s * 42, 0), DO)
    tilt_since(truoc, -5, -4); b = than(NGAN, .82, ao); [patch(b, sao5(x, z, .052, .5), paint('#fff1b8', .5, .2), .006) for x, z in ((-.20, .58), (0, .66), (.20, .58), (-.12, .82), (.13, .84), (0, .50))]; torus(.225, .032, (0, -.02, 1.09), (6, 0, 0), VANG)
    legs(TRANG, giay(DO), low=.14); tay(-1, ao, *XUOI); tay(1, ao, (.52, -.06, .86), (.70, -.18, 1.04), (-1, -.2, .4)); rod(V((.77, -.26, .92)), V((.85, -.28, 1.36)), .018, wood('#d9a95a', '#a87432', (2, 2, 9), .4, .3))
    def den(c): m = paint(c, .4, .2); q = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); q.inputs['Emission Color'].default_value, q.inputs['Emission Strength'].default_value = (*lin(rgb(c)), 1), .45; return m
    o = V((.90, -.28, 1.64)); torus(.265, .022, o, (90, 0, 0), VANG); dat(tam(sao5(0, 0, .255, .45), .05, den('#f0442e')), o); dat(tam(sao5(0, 0, .13, .45), .08, den('#ffd84a')), o); [limb([o + V((s * .17, 0, -.21)), o + V((s * .18, 0, -.33))], (.012, .032), VANG) for s in (-1, 1)]

def toc_dai(ao):  # liền chị quan họ, áo tứ thân, nón quai thao
    truoc = set(scene.objects); h = head('#f2ba95', jaw=(1.06, .84), nose=.034, nu=True); eyes(h, 'toc-dai'); on_face(h, [(-.075, 1.405), (-.03, 1.378), (.03, 1.378), (.075, 1.405)], .022, MOI); may(h, HAIR, .013, .030, 1.765, -.012)
    toc([*xoa(), ball(.20, (-.30, -.42, 2.0), (1.3, .5, .85)), ball(.20, (.30, -.42, 2.0), (1.3, .5, .85))], (0, -.60, 1.44), .64, (.93, .80, 1.02), .02); limb([(-.66, .02, 1.86), (-.52, .0, 2.24), (0, -.02, 2.475), (.52, .0, 2.24), (.66, .02, 1.86)], [.034] * 5, DO)
    for s in (-1, 1): wear(dat(ball(.10, (0, 0, 0)), (.40 + s * .085, -.13, 2.40)), DO).scale = (1.05, .55, .72)
    wear(ball(.045, (.40, -.18, 2.40)), DO); tilt_since(truoc, 7, -7)
    than([(0, .16, 1), (.36, .16, 1), (.35, .40), (.27, .72), (.20, .95), (.14, 1.14, 1), (0, 1.15, 1)], .80, cloth('#2b2430')); y = than([(0, .72, 1), (.262, .72, 1), (.25, .86), (.205, 1.02), (.155, 1.16, 1), (0, 1.17, 1)], .84, TRANG); ho([(.40, .22, 1), (.375, .45), (.315, .74), (.27, .92), (.19, 1.12), (.165, 1.17, 1)], .84, 30, ao)
    xanh = cloth('#2f9a55'); vong(than([(0, .68, 1), (.325, .68, 1), (.32, .78, 1), (0, .78, 1)], .84, xanh), .73, .045, xanh); [limb([(x, -.30, .72), (x * 1.5, -.36, .52), (x * 1.7, -.37, .32)], (.030, .045, .055), m) for x, m in ((-.05, xanh), (.06, cloth('#d6336c')))]
    legs(cloth('#2b2430'), giay(paint('#a8322c', .5, .2)), top=.40, low=.12); tay(-1, ao, (-.45, -.05, .78), (-.26, -.36, .78), (.4, -.3, 1)); tay(1, ao, (.46, -.05, .80), (.44, -.32, .80), (0, -.4, 1))
    n = lathe('non', [(0, .055, 1), (.10, .05), (.36, .03), (.385, .02), (.385, -.05), (.36, -.05, 1), (0, .0, 1)], 72); dat(wear(n, wood('#e8ca8c', '#c49a56', (9, 9, 2), .65, .1)), (.68, -.46, .72), 84, 0, 8); torus(.27, .008, (.675, -.515, .725), (84, 0, 8), paint('#a87a3a', .6, .1)); torus(.17, .008, (.672, -.52, .725), (84, 0, 8), paint('#a87a3a', .6, .1)); wear(ball(.055, (.67, -.52, .73), (1, .5, 1)), DO)
    [limb([(.62 + .05 * k, -.50, .36), (.62 + .05 * k, -.50, .20)], (.010, .024), cloth('#2b2430')) for k in range(3)]

def kinh_can(ao):  # ông đồ trẻ, bút lông, chữ Phúc
    truoc = set(scene.objects); h = head('#efb78f', jaw=(1.14, .87), nose=.054, vuong=1.12); gong = paint('#4a2c1a', .25, .7); eyes(h, 'kinh-can', .235, 1.595); may(h, HAIR, .024, .028, 1.795, .0); on_face(h, [(-.085, 1.392), (0, 1.378), (.095, 1.402)], .017, LIP)
    for s in (-1, 1): p = face(h, s * .235, 1.60); torus(.158, .018, p + V((0, -.055, 0)), (90, 0, s * 12), gong); limb([p + V((s * .155, -.035, .02)), (s * .60, -.28, 1.64), (s * .655, .0, 1.63)], [.014] * 3, gong)
    limb([(-.082, -.655, 1.61), (0, -.675, 1.635), (.082, -.655, 1.61)], [.015] * 3, gong); t = [ball(.21, (.16, -.40, 2.06), (1.7, .55, .62)), ball(.15, (-.36, -.40, 2.0), (1.0, .6, .9))]; t[0].rotation_euler = (0, .22, 0); toc(t, (0, -.60, 1.46), .63, (.98, .80, .95)); tilt_since(truoc, 0, 7)
    b = than(DAI, .80, ao); khuy(b, (.62, .77, .92)); torus(.175, .042, (0, -.01, 1.135), m=TRANG); legs(TRANG, giay(paint('#2a2326', .45, .3), WHITE), top=.34, low=.12); tay(-1, ao, *XUOI); tay(1, ao, (.46, -.06, .82), (.36, -.36, .82), (-.3, -.4, 1))
    rod(V((-.52, -.27, .72)), V((-.49, -.24, .36)), .020, wood('#c99a55', '#8f6428', (2, 2, 9), .4, .3)); wear(ball(.042, (-.487, -.235, .30), (.9, .9, 1.9)), INK)
    o = V((.56, -.52, .80)); dat(tam(thoi(0, 0, .29, .29), .02, DO), o); dat(tam(thoi(0, 0, .255, .255), .03, VANG), o); dat(tam(thoi(0, 0, .243, .243), .036, DO), o)
    cu = bpy.data.curves.new('phuc', 'FONT'); cu.body, cu.size, cu.align_x, cu.align_y, cu.offset, cu.extrude = 'Phúc', .165, 'CENTER', 'CENTER', .004, .006; f = bpy.data.objects.new('phuc', cu); scene.collection.objects.link(f); f.location, f.rotation_euler = o + V((0, -.028, .0)), (math.pi / 2, 0, 0); cu.materials.append(VANG)

def khan_dong(ao):  # áo ngũ thân, khăn vấn, quạt giấy
    truoc = set(scene.objects); h = head('#efb389', jaw=(1.24, .86), nose=.064, vuong=1.42); eyes(h, 'khan-dong', .230); may(h, HAIR, .031, .032, 1.745, .025); on_face(h, [(-.125, 1.425), (-.06, 1.365), (.06, 1.365), (.125, 1.425)], .021, LIP)
    toc([]); kv = cloth('#2c3f7d'); [torus(.625 - .012 * i * i, .070, (0, .02, 1.93 + .092 * i), (-7, 0, 0), kv, (1.03, .97, 1)) for i in range(5)]; tilt_since(truoc, -5, 5)
    b = than(DAI, .80, ao); [limb([face(b, x + .072 * math.cos(math.pi * t / 8), z + .072 * math.sin(math.pi * t / 8), .003) for t in range(17)], [.007] * 17, VANG) or patch(b, thoi(x, z, .034, .034), VANG, .005) for x, z in ((-.20, .42), (.20, .42), (0, .56), (-.19, .70), (0, .34))]
    limb([face(b, x, z, .006) for x, z in ((0, 1.08), (.10, .98), (.165, .86))], [.010] * 3, VANG); [wear(ball(.024, face(b, x, z, .010)), VANG) for x, z in ((0, 1.08), (.10, .98), (.165, .86))]; torus(.170, .040, (0, -.01, 1.135), m=TRANG)
    legs(TRANG, giay(paint('#5a2f22', .4, .4)), top=.34, low=.12); tay(-1, ao, *XUOI); tay(1, ao, (.46, -.06, .80), (.42, -.36, .74), (-.4, -.4, 1)); o = V((.46, -.52, .72)); a = [math.radians(-8 + 118 * k / 24) for k in range(25)]
    q = mesh('quat', [(r * math.cos(t), (.016 if k % 2 else -.016) - .02, r * math.sin(t)) for r in (.13, .47) for k, t in enumerate(a)], [(k, k + 1, k + 26, k + 25) for k in range(24)]); md = q.modifiers.new('day', 'SOLIDIFY'); md.thickness = .006; dat(wear(finish(q, 0, False), cloth('#fbf1da')), o)
    [rod(o + V((0, .005, 0)), o + V((.46 * math.cos(t), .005, .46 * math.sin(t))), .009, wood('#8a5a2c', '#5e3a18', (3, 3, 3), .4, .3)) for t in a[::4]]; [wear(dat(ball(.035, (0, 0, 0)), o + V((r * math.cos(t), -.045, r * math.sin(t))), 0, g), cloth('#3f8f4a')).__setattr__('scale', (.35, .3, 1.7)) for r, t, g in ((.30, .55, 20), (.36, .80, -30), (.32, 1.05, 35), (.38, 1.25, -10), (.37, .42, 60))]

def ao_dai(ao):  # áo dài hoa sen, đội mấn, cành đào
    truoc = set(scene.objects); h = head('#f3bf9b', jaw=(1.05, .85), nose=.033, nu=True); eyes(h, 'ao-dai', .230); may(h, HAIR, .013, .045, 1.785, .010); on_face(h, [(-.09, 1.42), (-.04, 1.378), (.04, 1.378), (.09, 1.42)], .024, paint('#c9302f', .4, .4))
    toc([*xoa(), ball(.20, (-.28, -.42, 2.0), (1.3, .5, .9)), ball(.20, (.28, -.42, 2.0), (1.3, .5, .9))], (0, -.60, 1.44), .64, (.93, .80, 1.02), .02); [torus(.59 + .028 * i, .056, (0, .10 + .035 * i, 2.02 + .044 * i), (-48, 0, 0), (DO, VANG, DO, VANG, DO)[i], (1.03, 1, 1) if i % 2 == 0 else (1.03, 1, .45)) for i in range(5)]; tilt_since(truoc, 5, -6)
    legs(TRANG, giay(DO), gap=.17, top=.62, low=.10, r=(.17, .215)); b = than([(0, .20, 1), (.31, .20, 1), (.31, .24), (.30, .50), (.27, .74), (.245, .92), (.20, 1.06), (.145, 1.17, 1), (0, 1.18, 1)], .88, ao); torus(.152, .040, (0, -.01, 1.145), m=ao)
    def sen(x, z, k): [patch(b, [(x + k * (.022 * math.sin(math.pi * 2 * t / 10) * math.cos(g) + (.055 + .055 * math.cos(math.pi * 2 * t / 10)) * math.sin(g)), z + k * ((.055 + .055 * math.cos(math.pi * 2 * t / 10)) * math.cos(g) - .022 * math.sin(math.pi * 2 * t / 10) * math.sin(g))) for t in range(10)], paint('#ffe3c4', .5, .2), .005) for g in (-1.1, -.55, 0, .55, 1.1)]
    [sen(*q) for q in ((-.12, .32, .9), (.13, .42, .8), (-.10, .60, .8), (.12, .72, .7), (0, .88, .7))]; tay(-1, ao, (-.42, -.05, .80), (-.24, -.36, .80), (.4, -.3, 1)); tay(1, ao, (.44, -.06, .82), (.34, -.36, .84), (-.3, -.4, 1))
    nau = wood('#7a4a30', '#4a2a1a', (5, 5, 5), .7, 0); limb([(.16, -.50, .62), (.36, -.52, .92), (.60, -.50, 1.14), (.84, -.46, 1.44)], (.022, .020, .015, .006), nau); limb([(.50, -.51, 1.06), (.74, -.50, 1.08), (.90, -.48, .98)], (.012, .010, .004), nau); hong, nhuy = paint('#fb9fc0', .5, .2), paint('#ffe07a', .5, .2)
    for i, (x, z, r) in enumerate(((.58, 1.22, .085), (.70, 1.24, .08), (.80, 1.38, .075), (.74, 1.06, .08), (.87, 1.00, .07), (.62, 1.05, .075), (.86, 1.50, .055), (.50, 1.12, .07), (.72, 1.38, .06))):
        o = V((x, -.55, z)); [wear(ball(r * .55, o + V((r * .72 * math.cos(g), .0, r * .72 * math.sin(g))), (1, .45, 1)), hong) for g in [2 * math.pi * k / 5 + i for k in range(5)]]; wear(ball(r * .30, o + V((0, -.02, 0))), nhuy)

def mu_bao_hiem(ao):  # anh xe ôm bưng bát phở
    truoc = set(scene.objects); h = head('#e9a877', jaw=(1.30, .88), nose=.074, vuong=1.55); eyes(h, 'mu-bao-hiem', .232); smile_open(h, z=1.375, w=.185, d=.110); may(h, HAIR, .036, .045, 1.735, .0)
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
    truoc = set(scene.objects); h = head('#dc9c69', jaw=(1.26, .88), nose=.068, vuong=1.36); eyes(h, 'khan-ran', ben=(-1,))
    on_face(h, [(.13, 1.560), (.225, 1.610), (.32, 1.560)], .024, INK); on_face(h, [(-.125, 1.775), (-.225, 1.830), (-.335, 1.790)], .031, HAIR); on_face(h, [(.125, 1.705), (.225, 1.735), (.335, 1.700)], .031, HAIR); smile_open(h, z=1.375, w=.14, d=.10); [on_face(h, [(s * .015, 1.462), (s * .10, 1.468), (s * .175, 1.425)], .024, HAIR) for s in (-1, 1)]
    toc([rot_(ball(.15, (x, -.22, 2.36), (1.0, 1.2, .55)), a) for x, a in ((-.26, .35), (-.08, .12), (.10, -.12), (.28, -.35))]); kr = caro_ran(); limb([(.70 * math.cos(a), .02 + .665 * math.sin(a), 1.99 + .05 * math.sin(-a)) for a in [2 * math.pi * k / 40 for k in range(41)]], [.085] * 41, kr); wear(ball(.10, (.60, -.30, 2.03)), kr); limb([(.62, -.33, 2.03), (.80, -.36, 1.95), (.90, -.34, 1.78)], (.05, .075, .085), kr); limb([(.62, -.33, 2.05), (.82, -.32, 2.12), (.97, -.30, 2.06)], (.05, .07, .075), kr); tilt_since(truoc, -5, -4)
    b = than(NGAN, .82, ao); khuy(b, (.56, .70)); torus(.215, .085, (0, -.03, 1.075), (5, 0, 0), kr); limb([(-.09, -.26, 1.05), (-.15, -.38, .82), (-.14, -.39, .60)], (.07, .085, .09), kr); legs(cloth('#26222c'), chan_tran, low=.19); tay(-1, ao, *XUOI); tay(1, ao, (.47, -.08, .78), (.40, -.36, .74), (-.3, -.2, 1))
    o = V((.52, -.54, .88)); wear(ball(.225, o, (1, .95, 1.08)), paint('#5fa83a', .4, .4)); q = lathe('dua', [(0, .02, 1), (.115, .02, 1), (.125, 0), (.12, -.03, 1), (0, -.03, 1)], 40); q.location = o + V((0, -.02, .225)); wear(q, cloth('#fbf6e6')); [rod(o + V((.02 + .012 * k, -.02, .22 + .045 * k)), o + V((.02 + .012 * (k + 1), -.02, .22 + .045 * (k + 1))), .016, (WHITE, DO)[k % 2]) for k in range(7)]

def toc_tet(ao):  # cô gái vùng cao, thổ cẩm, vòng bạc
    truoc = set(scene.objects); h = head('#f3b98f', jaw=(1.18, .85), nose=.036, nu=True); eyes(h, 'toc-tet', .235); may(h, HAIR, .015, .035, 1.785, .005); on_face(h, [(-.115, 1.43), (-.055, 1.378), (.055, 1.378), (.115, 1.43)], .022, MOI); MAUTC = [paint(c, .7, .05) for c in ('#e8402f', '#ffd042', '#f7f2e6', '#3fae62', '#f07ab0')]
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
    truoc = set(scene.objects); h = head('#eaa376', jaw=(1.36, .92), nose=.088, hong=.62); [tint(ball(.10, (s * .655, .02, 1.44), (.5, .8, 1.35)), TONE[0]) for s in (-1, 1)]; [on_face(h, [(s * .14, 1.60), (s * .245, 1.675), (s * .35, 1.60)], .025, INK) for s in (-1, 1)]; bac = cloth('#f4f1ea', .9); smile_open(h, z=1.40, w=.20, d=.155)
    [blob([ball(.062, face(h, s * x, z), (1.3, .6, .75)) for x, z in ((.16, 1.80), (.23, 1.835), (.30, 1.83), (.37, 1.79))], .014, 3, bac) for s in (-1, 1)]; [blob([ball(r, face(h, s * x, z, .02), (1.2, .7, .8)) for x, z, r in ((.045, 1.455, .050), (.11, 1.462, .052), (.18, 1.45, .045), (.24, 1.425, .032))], .012, 3, bac) for s in (-1, 1)]
    blob([ball(r, (0, y, z), (1.1, .75, 1.1)) for r, y, z in ((.13, -.46, 1.17), (.105, -.49, 1.05), (.075, -.50, .94), (.042, -.50, .85))], .014, 4, bac); nhan = paint('#c9805a', .6, 0); [on_face(h, [(-w, z), (0, z + .018), (w, z)], .009, nhan) for w, z in ((.20, 1.96), (.16, 2.04), (.11, 2.115))]; tilt_since(truoc, -6, 4)
    d = tint(blob([ball(.40, (0, -.06, .74), (1.02, .98, .94)), ball(.26, (0, -.02, 1.02), (1.05, .85, .75))], .016, 6), TONE[0]); wear(ball(.022, face(d, 0, .70, -.006), (1, .5, 1)), nhan); ho([(.455, .42, 1), (.460, .56), (.445, .78), (.36, .98), (.23, 1.13), (.18, 1.17, 1)], .98, 42, ao); den = cloth('#2c2733'); than([(0, .30, 1), (.37, .30, 1), (.40, .44), (.385, .54, 1), (0, .54, 1)], .92, den)
    vong(than([(0, .47, 1), (.405, .47, 1), (.405, .56, 1), (0, .56, 1)], .95, DO), .515, .045, DO); [limb([(x, -.40, .50), (x * 1.6, -.47, .38), (x * 1.8, -.46, .26)], (.03, .045, .05), DO) for x in (-.05, .05)]; legs(den, chan_tran, top=.40, low=.23, r=(.17, .16))
    [wear(ball(.036, face(d, .215 * math.sin(a), 1.04 - .19 * math.cos(a), .022)), paint('#7a3f22', .35, .5)) for a in [math.radians(-86 + 172 * k / 12) for k in range(13)]]; tay(-1, ao, (-.52, -.10, .78), (-.62, -.32, .86), (.5, -.2, 1)); tay(1, ao, (.52, -.08, .80), (.66, -.24, .98), (-1, -.2, .5))
    o = V((-.70, -.46, 1.06)); blob([ball(.075, o + V((x, 0, .035 * (x / .12) ** 2)), (1, .85, .75)) for x in (-.15, -.10, -.05, 0, .05, .10, .15)] + [ball(.078, o + V((0, 0, .055)))], .010, 4, VANG); q = V((.76, -.34, 1.02)); wd = wood('#c9954a', '#8f6428', (3, 3, 9), .5, .2); rod(q - V((0, 0, .16)), q + V((.02, 0, .22)), .020, wd)
    o = q + V((.05, -.01, .44)); wear(ball(.255, o, (.95, .10, 1.05)), cloth('#dcc27c')); torus(.250, .016, o, (90, 0, 0), wd, (.95, 1.05, 1)); [limb([o + V((-.01, -.028, -.22)), o + V((.21 * math.sin(a), -.030, .22 * math.cos(a) - .01))], (.006, .004), wd) for a in [math.radians(-75 + 25 * k) for k in range(7)]]

# ---------- 8 người thêm ----------
def day_lua(pts, w, m):  # dải lụa mềm qua các điểm, rộng 2w
    o = limb(pts, [1] * len(pts), m); o.data.bevel_depth, o.data.extrude, o.data.twist_mode = .010, w, 'Z_UP'; return o
def khuyet(R, r, lech, day, m, n=28):  # trăng khuyết: vòng tròn R bị vòng tròn r lệch sang phải khoét
    c = (R * R - r * r + lech * lech) / (2 * lech); a, b = math.acos(c / R), math.acos((c - lech) / r); return tam([(R * math.cos(a + (2 * math.pi - 2 * a) * k / n), R * math.sin(a + (2 * math.pi - 2 * a) * k / n)) for k in range(n + 1)] + [(lech + r * math.cos(-b - (2 * math.pi - 2 * b) * k / n), r * math.sin(-b - (2 * math.pi - 2 * b) * k / n)) for k in range(1, n)], day, m)

def ba_cu(ao):  # bà cụ khăn mỏ quạ, quạt mo, miếng trầu
    truoc = set(scene.objects); h = head('#e9b08a', jaw=(1.18, .87), nose=.046, nu=True); bac, den, nhan = cloth('#efece6', .85), cloth('#221c26', .8), paint('#c07a58', .6, 0); eyes(h, 'ba-cu', .228, 1.585); may(h, bac, .020, .030, 1.745, -.025)
    on_face(h, [(-.155, 1.445), (-.075, 1.368), (.075, 1.368), (.155, 1.445)], .024, paint('#b02a24', .4, .4)); [on_face(h, q, .008, nhan) for s in (-1, 1) for q in ([(s * .335, 1.635), (s * .360, 1.648), (s * .385, 1.668)], [(s * .335, 1.590), (s * .365, 1.588), (s * .390, 1.578)], [(s * .175, 1.500), (s * .225, 1.450), (s * .235, 1.395)])]
    t = wear(toc([], (0, -.60, 1.42), .62, (1.0, .80, .90)), bac); on_face(t, [(0, 1.99), (0, 2.10), (0, 2.22)], .012, paint('#b9b3aa', .8, 0))
    k = blob([ball(.725, (0, .045, 1.745), (1.05, .985, 1.0)), *[ball(.52, (0, -.12, z), (k, 1.04, 1.06)) for k, z in ((.26, 2.06), (.50, 2.03), (.78, 1.99))], *[ball(.17, (s * .50, -.02, 1.16), (.75, 1.1, 1.1)) for s in (-1, 1)]], .018, 14, den); d = tam([(0, 2.215), (.16, 2.10), (.36, 1.93), (.50, 1.72), (.525, 1.50), (.47, 1.20), (.42, .80), (-.42, .80), (-.47, 1.20), (-.525, 1.50), (-.50, 1.72), (-.36, 1.93), (-.16, 2.10)], 2, den); d.location.y = -1.13
    q = k.modifiers.new('mat', 'BOOLEAN'); q.operation, q.object, q.solver = 'DIFFERENCE', d, 'EXACT'; bake(k); bpy.data.objects.remove(d); k = blob([k], .014, 3, den)
    [on_face(k, [(s * .10, 2.27), (s * .36, 2.06), (s * .575, 1.80), (s * .61, 1.52)], .016, paint('#4a3f52', .6, .1)) for s in (-1, 1)]; tilt_since(truoc, -5, 5)
    than([(0, .15, 1), (.37, .15, 1), (.365, .40), (.31, .70), (.25, .90, 1), (0, .90, 1)], .82, den); b = than(NGAN, .82, ao); khuy(b, (.58, .72, .86)); torus(.185, .036, (0, -.01, 1.12), m=ao); hat = paint('#e9c46a', .3, .6); [wear(ball(.026, face(b, .17 * math.sin(a), 1.02 - .17 * math.cos(a), .014)), hat) for a in [math.radians(-80 + 160 * i / 10) for i in range(11)]]
    legs(den, giay(paint('#8a4b2a', .5, .2)), top=.40, low=.12); tay(-1, ao, (-.48, -.08, .80), (-.40, -.36, .84), (.6, -.2, 1)); tay(1, ao, (.52, -.08, .80), (.66, -.24, .96), (-1, -.2, .5))
    o = V((-.40, -.54, 1.02)); la = paint('#3f9a45', .35, .5); dat(tam([(.22 * math.sin(a) * (1 - .35 * math.cos(a)) * .9, .20 * math.cos(a) + (.05 if i == 0 else 0)) for i, a in enumerate([2 * math.pi * k / 24 for k in range(24)])], .03, la), o, 0, -14); limb([o + V((.03, -.03, -.17)), o + V((-.01, -.03, .0)), o + V((-.06, -.03, .20))], (.010, .010, .006), paint('#a9d48a', .5, .2)); [wear(ball(.060, o + V((x, -.06, z)), (1, .7, .9)), m) for x, z, m in ((-.03, -.06, paint('#f3e2c4', .4, .3)), (.07, -.03, paint('#d9632f', .4, .3)))]
    q = V((.78, -.34, 1.04)); mo = wood('#e3bf8a', '#b98a50', (14, 2, 1.2), .6, .15); rod(q - V((0, 0, .18)), q + V((.02, 0, .16)), .026, mo); dat(tam([(-.09, 0), (.09, 0), (.18, .10), (.235, .30), (.245, .48), (.19, .57), (0, .60), (-.19, .57), (-.245, .48), (-.235, .30), (-.18, .10)], .035, mo), q + V((.02, -.01, .08)), 0, 6); [limb([q + V((x * .35 + .02, -.035, .12)), q + V((x * .9 + .045, -.035, .40)), q + V((x + .06, -.035, .63))], (.007, .007, .005), paint('#a9793f', .6, .1)) for x in (-.16, -.08, 0, .08, .16)]

def chi_hang(ao):  # Chị Hằng cài trăng khuyết, ôm thỏ ngọc
    truoc = set(scene.objects); h = head('#f8cdb2', jaw=(1.04, .85), nose=.032, nu=True); trang = paint('#ffd75e', .28, .6, .15); eyes(h, 'chi-hang', .230); may(h, HAIR, .012, .040, 1.775, .0); on_face(h, [(-.08, 1.415), (-.035, 1.378), (.035, 1.378), (.08, 1.415)], .023, paint('#d1414f', .4, .4)); patch(h, thoi(0, 1.90, .026, .042), paint('#d1414f', .4, .4), .006)
    toc([*xoa(), ball(.20, (-.30, -.42, 2.02), (1.3, .5, .85)), ball(.20, (.30, -.42, 2.02), (1.3, .5, .85)), ball(.23, (0, .06, 2.46), (1.1, .9, .75))], (0, -.60, 1.44), .64, (.93, .80, 1.02), .02)
    [limb([(s * .06, .08, 2.40), (s * .12, .06, 2.66), (s * .28, .05, 2.735), (s * .41, .05, 2.57), (s * .33, .05, 2.40), (s * .20, .08, 2.32)], [.062] * 6, HAIR) for s in (-1, 1)]; vong_ = [(-.30, -.36, 2.34), (-.16, -.45, 2.40), (0, -.48, 2.42), (.16, -.45, 2.40), (.30, -.36, 2.34)]; limb(vong_, [.022] * 5, trang); [wear(ball(.030, p), paint('#ffffff', .15, 1)) for p in vong_[1:4]]
    dat(khuyet(.27, .225, .125, .07, trang), (.53, -.62, 2.20), 0, -52); limb([(-.60, -.22, 2.02), (-.62, -.24, 1.89)], (.010, .022), trang); tilt_since(truoc, 5, -6)
    b = than([(0, .16, 1), (.42, .16, 1), (.43, .20), (.36, .48), (.285, .78), (.225, 1.02), (.15, 1.16, 1), (0, 1.17, 1)], .82, ao); kem = cloth('#fff6dd'); vong(b, .215, .034, kem); vong(b, .76, .050, kem); [limb([face(b, s * .15, 1.09, .012), face(b, s * .06, .96, .012), face(b, -s * .05, .82, .012)], [.030] * 3, kem) for s in (-1, 1)]; legs(TRANG, giay(paint('#f2a7bd', .4, .3)), top=.30, low=.12)
    tay(-1, ao, (-.46, -.06, .80), (-.26, -.40, .70), (.5, -.2, 1)); tay(1, ao, (.46, -.06, .80), (.26, -.40, .70), (-.5, -.2, 1)); lua = cloth('#ffe9a8', .6)
    day_lua([(-.44, -.14, .74), (-.74, .02, .58), (-.86, .12, .92), (-.80, .16, 1.30), (-.92, .14, 1.62)], .055, lua); day_lua([(.44, -.14, .74), (.74, .02, .58), (.84, .12, .90), (.78, .16, 1.22), (.92, .14, 1.48)], .055, lua)
    long = cloth('#ffffff', .85); tho = blob([ball(.175, (0, -.50, .66), (1.05, .85, 1.0)), ball(.145, (0, -.58, .87), (1.08, .95, .95)), *[ball(.048, (s * .07, -.55, 1.06), (.85, .6, 2.5)) for s in (-1, 1)], *[ball(.05, (s * .09, -.62, .60), (1, 1, .9)) for s in (-1, 1)]], .011, 4, long)
    hong = paint('#f7a3b8', .5, .2); [wear(ball(.024, face(tho, s * .062, .885), (1, .5, 1.2)), INK) for s in (-1, 1)]; wear(ball(.016, face(tho, 0, .850), (1.3, .6, .9)), hong); [wear(ball(.026, face(tho, s * .10, .845), (1, .3, .7)), hong) for s in (-1, 1)]; [wear(ball(.024, (s * .07, -.585, 1.07), (.8, .5, 2.9)), hong) for s in (-1, 1)]

def tra_sua(ao):  # cô gái tóc hồng, tai nghe tai mèo, ly trà sữa trân châu
    truoc = set(scene.objects); h = head('#f6c3a0', jaw=(1.14, .84), nose=.032, nu=True); hong, trang = paint('#f27fb0', .55, .15), paint('#fbfaf7', .25, .7); eyes(h, 'tra-sua', .238, 1.555); may(h, paint('#b8517f', .6, 0), .014, .032, 1.785, .005); smile_open(h, z=1.375, w=.085, d=.080)
    wear(toc([ball(.21, (s * .56, -.12, 1.38), (.72, .95, 1.55)) for s in (-1, 1)] + [ball(.40, (0, .24, 1.40), (1.45, .75, 1.10))] + [ball(.15, (x, -.50 + abs(x) * .32, 1.94), (.95, .5, 1.05)) for x in (-.42, -.21, 0, .21, .42)]), hong)
    limb([(-.755, -.02, 1.60), (-.76, -.02, 2.06), (-.43, -.02, 2.44), (0, -.02, 2.50), (.43, -.02, 2.44), (.76, -.02, 2.06), (.755, -.02, 1.60)], [.050] * 7, trang); tim = paint('#8d6bf0', .35, .5)
    for s in (-1, 1):
        wear(ball(.205, (s * .755, -.06, 1.58), (.50, 1, 1.12)), trang); wear(ball(.135, (s * .835, -.07, 1.58), (.35, 1, 1.12)), tim)
        dat(tam([(-.145, 0), (.145, 0), (.02, .27), (-.02, .27)], .10, trang), (s * .40, -.03, 2.38), 0, s * 26); dat(tam([(-.080, 0), (.080, 0), (.01, .16), (-.01, .16)], .12, tim), (s * .415, -.03, 2.41), 0, s * 26)
    limb([(-.77, -.24, 1.46), (-.62, -.52, 1.33), (-.36, -.62, 1.31)], (.018, .018, .018), trang); wear(ball(.040, (-.34, -.63, 1.31)), tim); tilt_since(truoc, -6, 5)
    b = than(NGAN, .84, ao); torus(.235, .080, (0, .0, 1.09), (6, 0, 0), ao); vong(b, .49, .040, ao); [limb([(s * .07, -.29, 1.04), (s * .085, -.335, .92), (s * .085, -.355, .82)], (.013, .013, .018), trang) for s in (-1, 1)]; patch(b, sao5(-.12, .67, .075, .5), trang, .008); legs(cloth('#4a5f8c'), giay(trang, hong), low=.14)
    tay(-1, ao, (-.50, -.06, .90), (-.63, -.16, 1.10), (1, -.2, .5)); tay(1, ao, (.47, -.08, .78), (.40, -.38, .74), (-.3, -.2, 1)); o = V((.54, -.54, .60)); ly = lathe('ly', [(0, 0, 1), (.125, 0, 1), (.135, .02), (.175, .40, 1), (0, .40, 1)], 56); ly.location = o; wear(ly, paint('#d9a373', .18, 1)); bpy.context.view_layer.update()
    r_ = np.random.default_rng(2); chau = paint('#2c1712', .2, .9)
    for i in range(17): z = .035 + .042 * (i // 5) + r_.uniform(-.008, .008); a = math.radians(-160 + 35 * (i % 5) + 17 * (i // 5 % 2)); R = .128 + .10 * z; wear(ball(.026, o + V((R * math.cos(a), R * math.sin(a), z))), chau)
    q = lathe('nap', [(0, .40, 1), (.190, .40, 1), (.190, .435, 1), (.172, .44), (.13, .53), (.05, .565), (0, .57)], 56); q.location = o; wear(q, paint('#fdf3e4', .15, 1)); torus(.186, .014, o + V((0, 0, .42)), m=tim); rod(o + V((.03, 0, .50)), o + V((.17, -.04, .84)), .028, tim); nhan = tam([(.052 * math.cos(math.pi * 2 * t / 20), .052 * math.sin(math.pi * 2 * t / 20)) for t in range(20)], .01, trang); dat(nhan, o + V((0, -.168, .27)), 6)

def dau_bep(ao):  # cô đầu bếp mũ trắng, ổ bánh mì
    truoc = set(scene.objects); h = head('#f0b78f', jaw=(1.20, .84), nose=.038, nu=True); eyes(h, 'dau-bep', .235); may(h, HAIR, .015, .045, 1.780, .005); smile_open(h, z=1.380, w=.125, d=.105); [wear(ball(.011, face(h, s * x, z), (1, .4, 1)), paint('#c9805a', .6, 0)) for s in (-1, 1) for x, z in ((.10, 1.53), (.155, 1.505), (.165, 1.555))]
    toc([ball(.19, (-.24, -.46, 1.98), (1.35, .5, .75)), ball(.17, (.27, -.45, 1.96), (1.25, .5, .75)), *[ball(.15, (s * .58, -.10, 1.46), (.60, .85, 1.6)) for s in (-1, 1)], ball(.24, (.52, .30, 1.36), (1, .9, 1))]); torus(.10, .034, (.50, .22, 1.52), (20, 30, 0), DO)
    mu = [lathe('dai', [(0, 1.96, 1), (.672, 1.96, 1), (.672, 2.22, 1), (0, 2.22, 1)])]; mu[0].scale = (1.03, .97, 1); mu += [ball(.265, (.50 * math.cos(a), .02 + .47 * math.sin(a), 2.38 + .03 * (i % 2)), (1, 1, 1)) for i, a in enumerate([2 * math.pi * k / 10 for k in range(10)])] + [ball(.54, (0, .02, 2.42), (1, 1, .50))]
    m = blob(mu, .016, 3, TRANG); vong(m, 2.00, .020, ao); vong(m, 2.185, .020, ao); tilt_since(truoc, 5, -5)
    b = than(NGAN, .82, ao); torus(.200, .046, (0, -.01, 1.105), m=DO); wear(ball(.050, (0, -.225, 1.075), (1.1, .8, 1)), DO); [limb([(0, -.24, 1.07), (s * .07, -.29, .99), (s * .09, -.30, .93)], (.022, .036, .030), DO) for s in (-1, 1)]; [wear(ball(.024, face(b, s * .10, z, .008), (1, .7, 1)), TRANG) for s in (-1, 1) for z in (.80, .92)]
    y = ho([(.400, .36, 1), (.405, .48), (.375, .68, 1)], .86, 62, TRANG, .02); y.rotation_euler = (0, 0, math.pi); bpy.context.view_layer.update(); vong(b, .70, .030, TRANG); legs(cloth('#38405a'), giay(paint('#c23b32', .4, .4), WHITE), low=.14)
    tay(-1, ao, (-.46, -.08, .80), (-.28, -.42, .70), (.5, -.2, 1)); tay(1, ao, (.48, -.08, .82), (.40, -.40, .84), (-.3, -.4, 1)); vo = wood('#e8a24a', '#c4742a', (3, 3, 3), .4, .4); a, c = V((-.26, -.56, .66)), V((.80, -.52, 1.04)); d = c - a; n = V((-d.z, 0, d.x)).normalized(); f = lambda t, u, y=0: a + d * t + n * u + V((0, y, 0))
    limb([f(0, 0), f(.12, -.02), f(.5, -.035), f(.88, -.02), f(1, 0)], (.03, .10, .125, .10, .03), vo); limb([f(.02, .09), f(.14, .115), f(.5, .125), f(.86, .115), f(.98, .09)], (.03, .085, .105, .085, .03), vo); [limb([f(t - .045, .165, -.075), f(t, .135, -.098), f(t + .045, .10, -.092)], (.008, .018, .008), paint('#fbe3b4', .6, .1)) for t in (.24, .42, .60, .78)]
    xanh = paint('#5fb544', .45, .3); limb([f(.06 + .88 * k / 26, .055 + (.022 if k % 2 else -.006), -.115) for k in range(27)], [.024] * 27, xanh); [limb([f(t, .035, -.115), f(t + .05, .050, -.128), f(t + .10, .035, -.115)], (.018, .022, .018), m_) for t, m_ in ((.16, DO), (.34, paint('#f39a3a', .4, .4)), (.52, paint('#f6b9a6', .4, .4)), (.70, DO))]

def thanh_giong(ao):  # Thánh Gióng mũ sắt giáp sắt, tre đằng ngà
    truoc = set(scene.objects); h = head('#eeb286', jaw=(1.24, .87), nose=.062, vuong=1.48); eyes(h, 'thanh-giong'); may(h, HAIR, .036, .038, 1.750, .022); smile_open(h, w=.150, d=.100); toc(mai()); thep, sam = paint('#93a2b3', .30, .6, .5), paint('#5d6977', .35, .5, .5)
    m = wear(lathe('mu', [(0, 2.47), (.30, 2.43), (.57, 2.28), (.71, 2.06), (.735, 1.93, 1), (.71, 1.90, 1), (0, 1.93, 1)]), thep); [limb([(r * math.cos(a), r * math.sin(a), z) for r, z in ((.10, 2.475), (.31, 2.435), (.58, 2.285), (.72, 2.065), (.745, 1.96))], [.015] * 5, VANG) for a in [math.radians(-90 + 45 * k) for k in range(8)]]; vong(m, 1.95, .046, VANG)
    wear(ball(.125, face(m, 0, 2.08), (1, .45, 1)), VANG); wear(ball(.060, face(m, 0, 2.08, .045), (1, .6, 1)), DO); q = wear(lathe('chop', [(0, 2.44, 1), (.115, 2.44, 1), (.10, 2.48), (.040, 2.54), (.036, 2.60), (0, 2.61)]), VANG); [limb([(0, 0, 2.62), (.11 * math.cos(a), .11 * math.sin(a), 2.69), (.20 * math.cos(a), .20 * math.sin(a), 2.62), (.23 * math.cos(a), .23 * math.sin(a), 2.50)], (.03, .040, .036, .012), DO) for a in [2 * math.pi * k / 11 for k in range(11)]]
    gay = [(.735, 1.93, 1), (.765, 1.72), (.80, 1.45), (.86, 1.22, 1)]; ho(gay, .98, 60, thep, .03); [limb([(r * math.cos(t), r * math.sin(t) * .98 - .01, z) for r, z in curve(gay, 4)], [.024] * 13, VANG) for t in (math.radians(-30), math.radians(-150))]; tilt_since(truoc, -5, 5)
    b = than(NGAN, .82, ao); g = than([(0, .60, 1), (.355, .60, 1), (.365, .64), (.325, .86), (.26, 1.03), (.17, 1.14, 1), (0, 1.15, 1)], .86, thep); vong(g, .625, .030, VANG); [vong(g, z, .011, sam) for z in (.75, .97)]; wear(ball(.105, face(g, 0, .86), (1, .40, 1)), VANG); wear(ball(.050, face(g, 0, .86, .035), (1, .6, 1)), DO); torus(.205, .046, (0, -.01, 1.12), m=DO)
    for x in (-.24, 0, .24): p = face(b, x, .50, .018); dat(tam([(-.085, .075), (.085, .075), (.085, -.045), (0, -.095), (-.085, -.045)], .03, thep), p, 0, 0, math.degrees(math.atan2(p.x, -p.y)) * .8); wear(ball(.022, p + V((0, -.02, 0))), VANG)
    [wear(ball(.165, (s * .27, -.01, 1.00), (1.1, 1.05, .82)), thep) for s in (-1, 1)]; ho([(.25, 1.12, 1), (.44, .82), (.58, .46), (.64, .20, 1)], .80, 112, ao); legs(cloth('#4a3527'), giay(sam), low=.14)
    tay(-1, ao, (-.55, .0, .80), (-.42, -.26, .66), (.6, -.2, .8)); tay(1, ao, (.52, -.06, .84), (.68, -.20, 1.00), (-1, -.2, .4)); tre, dot, la = paint('#e9c53f', .35, .5), paint('#b48a1d', .45, .3), paint('#5da63f', .45, .3); a, c = V((.76, -.32, .10)), V((.90, -.28, 2.12)); rod(a, c, .052, tre)
    [wear(dat(ball(.064, (0, 0, 0)), a.lerp(c, k / 7)), dot).__setattr__('scale', (1, 1, .32)) for k in range(1, 8)]; [dat(tam([(0, 0), (.25 * L, .040), (.6 * L, .034), (L, 0), (.6 * L, -.034), (.25 * L, -.040)], .014, la), a.lerp(c, t) + V((0, -.05 - .008 * i, 0)), 0, -g_) for i, (t, L, g_) in enumerate(((1, .30, 82), (1, .27, 35), (1, .30, 128), (.99, .24, 0), (.99, .26, 165), (.86, .24, 48), (.86, .22, 8), (.71, .20, 40)))]

def chu_teu(ao):  # chú Tễu múa rối nước: da sơn mài, tóc trái đào, cờ hội
    mau_da = '#d9683f'; truoc = set(scene.objects); h = head(mau_da, jaw=(1.28, .90), nose=.074, hong=.5); eyes(h, 'chu-teu', .236); may(h, HAIR, .026, .065, 1.765); smile_open(h, z=1.40, w=.205, d=.155); da = paint(mau_da, .34, .5)
    for p, r, k in (((0, -.18, 2.33), .20, (1.1, 1.1, .35)), ((-.575, -.05, 1.95), .17, (.50, 1, 1)), ((.575, -.05, 1.95), .17, (.50, 1, 1))): wear(ball(r, p, k), HAIR)
    for p, r, xoay in (((0, -.18, 2.42), .135, (0, 0, 0)), ((-.595, -.05, 2.07), .105, (0, -42, 0)), ((.595, -.05, 2.07), .105, (0, 42, 0))): n = V((math.sin(math.radians(xoay[1])), 0, math.cos(math.radians(xoay[1])))); torus(r * .62, .030, p, xoay, DO); wear(ball(r, V(p) + n * r * .95), HAIR)
    tilt_since(truoc, -6, 5); d = tint(blob([ball(.36, (0, -.05, .76), (1, .96, .98)), ball(.25, (0, -.02, 1.02), (1.05, .85, .75))], .016, 6), mau_da); wear(ball(.020, face(d, 0, .72, -.006), (1, .5, 1)), paint('#9c4a2c', .5, .2))
    g = [(.425, .50, 1), (.420, .62), (.390, .82), (.325, .98), (.225, 1.12), (.185, 1.17, 1)]; ho(g, .96, 40, ao); [limb([(r * 1.04 * math.cos(t), r * .96 * 1.04 * math.sin(t), z) for r, z in curve(g, 4)], [.022] * 21, VANG) for t in (math.radians(-50), math.radians(-130))]; [wear(ball(.150, (s * .25, 0, 1.0), (1, 1, .95)), ao) for s in (-1, 1)]
    kho = than([(0, .28, 1), (.33, .28, 1), (.375, .40), (.37, .53, 1), (0, .53, 1)], .92, DO); vong(kho, .50, .040, VANG); dat(tam([(-.095, 0), (.095, 0), (.075, -.24), (0, -.29), (-.075, -.24)], .03, VANG), (0, -.375, .50), -6); legs(da, chan_tran, top=.36, low=.20, r=(.150, .135))
    tay(-1, da, (-.52, -.06, .92), (-.68, -.16, 1.12), (1, -.2, .5)); tay(1, da, (.52, -.06, .84), (.70, -.18, 1.00), (-1, -.2, .4)); [wear(ball(.116, p), da) for p in ((-.68, -.16, 1.12), (.70, -.18, 1.00))]; rod(V((.77, -.26, .70)), V((.80, -.26, 2.02)), .024, wood('#c98f4a', '#8f5a26', (2, 2, 9), .4, .3)); wear(ball(.038, (.80, -.26, 2.04)), VANG)
    canh = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; rang = [((x0 + (x1 - x0) * k / 10) * (.170 if k % 2 == 0 else .200), (z0 + (z1 - z0) * k / 10) * (.170 if k % 2 == 0 else .200)) for (x0, z0), (x1, z1) in zip(canh, canh[1:] + canh[:1]) for k in range(10)]; o = V((.965, -.27, 1.81)); dat(tam(rang, .020, paint('#2f9e44', .5, .2)), o, 0, 2)
    [dat(tam([(x * r, z * r) for x, z in canh], .028 + .010 * i, paint(c, .5, .2)), o, 0, 2) for i, (r, c) in enumerate(((.160, '#e8342c'), (.123, '#ffd23c'), (.086, '#2f7fd6'), (.048, '#fbf7ee')))]
    son = skin_mat(); q = next(n for n in son.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); q.inputs['Roughness'].default_value, q.inputs['Coat Weight'].default_value = .34, .5
    for o in scene.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] is SKIN: wear(o, son)

def ong_tao(ao):  # Ông Táo mũ cánh chuồn, ôm cá chép, cầm sớ
    truoc = set(scene.objects); h = head('#efb38c', jaw=(1.24, .90), nose=.070, vuong=1.40); den, da = paint('#241f2c', .55, .2), paint('#efb38c', .5, .12); eyes(h, 'ong-tao', .228); may(h, HAIR, .036, .050, 1.735, -.005); smile_open(h, z=1.375, w=.115, d=.085); [on_face(h, [(s * .015, 1.462), (s * .12, 1.475), (s * .23, 1.425), (s * .30, 1.330)], .028, HAIR) for s in (-1, 1)]
    blob([ball(r, (0, y, z), (1.05, .75, 1.1)) for r, y, z in ((.095, -.465, 1.155), (.080, -.49, 1.06), (.058, -.50, .975), (.030, -.50, .905))], .012, 4, HAIR); toc([]); mu = blob([wear(lathe('mu', [(0, 2.36), (.35, 2.32), (.60, 2.18), (.71, 2.02), (.725, 1.90, 1), (.70, 1.87, 1), (0, 1.90, 1)]), den), ball(.37, (0, .20, 2.36), (1.15, .78, .92))], .018, 4, den)
    vong(mu, 1.93, .032, VANG); on_face(mu, [(-.44, 2.06), (-.22, 2.13), (0, 2.24), (.22, 2.13), (.44, 2.06)], .020, VANG); wear(ball(.075, face(mu, 0, 2.10), (1, .5, 1)), DO); torus(.080, .018, face(mu, 0, 2.10, .008), (74, 0, 0), VANG); [wear(ball(.030, face(mu, x, 2.44)), VANG) for x in (-.18, 0, .18)]
    canh = lambda k: [(.28 * k * math.cos(t), .125 * k * math.sin(t) * (1 + .35 * math.cos(t))) for t in [2 * math.pi * i / 40 for i in range(40)]]
    for s in (-1, 1): p = V((s * .63, .10, 2.40)); dat(tam(canh(1.06), .030, VANG), p, 0, -8 * s, 0 if s > 0 else 180); dat(tam(canh(.90), .044, den), p, 0, -8 * s, 0 if s > 0 else 180); limb([p + V((-s * .32, 0, -.045)), p + V((s * .20, 0, .028))], (.018, .012), VANG)
    tilt_since(truoc, 4, 4); b = than([(0, .33, 1), (.40, .33, 1), (.41, .37), (.36, .58), (.30, .84), (.235, 1.05), (.15, 1.16, 1), (0, 1.17, 1)], .82, ao); vong(b, .385, .030, VANG); torus(.175, .042, (0, -.01, 1.135), m=TRANG); o4 = lambda w, z0, z1: [(-w, z0), (0, z0), (w, z0), (w, (z0 + z1) / 2), (w, z1), (0, z1), (-w, z1), (-w, (z0 + z1) / 2)]; patch(b, o4(.135, .755, .985), VANG, .006); patch(b, o4(.108, .780, .960), DO, .011); patch(b, sao5(0, .87, .075, .5), paint('#ffe08a', .3, .5), .016)
    torus(.375, .032, (0, -.01, .640), (7, 0, 0), DO, (1, .88, 1)); [wear(ball(.040, (.40 * math.cos(a), -.01 + .355 * math.sin(a), .640 + .046 * math.sin(a)), (1, 1, .85)), VANG) for a in [math.radians(-90 + 32 * k) for k in range(-2, 3)]]
    def hia(s, x): giay(den, TRANG)(s, x); limb([(x, .01, .12), (x, .01, .25)], (.105, .118), den); torus(.112, .018, (x, .01, .26), m=VANG)
    legs(da, hia, top=.42, low=.20, r=(.110, .095)); tay(-1, ao, (-.50, -.08, .82), (-.46, -.36, .92), (.6, -.2, 1)); tay(1, ao, (.50, -.08, .78), (.42, -.38, .66), (.2, -.4, 1)); a, c = V((-.52, -.52, .84)), V((-.46, -.50, 1.34)); rod(a, c, .068, cloth('#fbf0d2')); [rod(a.lerp(c, t), a.lerp(c, u), r, m) for t, u, r, m in ((-.08, .02, .040, VANG), (.98, 1.08, .040, VANG), (.42, .56, .074, DO))]
    cam_, kim = paint('#f2592a', .22, .9), paint('#ffc24d', .3, .6); cot = ((.30, .40, .045), (.35, .50, .075), (.43, .63, .140), (.53, .77, .180), (.63, .90, .172), (.71, 1.02, .130), (.76, 1.11, .080)); ca = blob([ball(r, (x, -.58, z), (1, .70, 1)) for x, z, r in [[np.interp(k / 5, range(7), c) for c in zip(*cot)] for k in range(31)]], .011, 5, cam_); vay = lambda ps, y: setattr(tam(ps, .03, kim), 'location', (0, y, 0))
    vay([(.34, .47), (.22, .49), (.05, .46), (.15, .34), (.16, .16), (.27, .24), (.34, .32), (.36, .42)], -.58); vay([(.37, .70), (.25, .84), (.28, .99), (.42, 1.07), (.55, 1.05), (.50, .84)], -.56); vay([(.68, .76), (.82, .68), (.84, .80), (.74, .87)], -.64); p = face(ca, .705, 1.035); wear(ball(.040, p, (1, .5, 1)), WHITE); wear(ball(.022, p + V((.004, -.020, .004)), (1, .5, 1)), INK)
    on_face(ca, [(.545, 1.00), (.640, .955), (.720, .860)], .012, kim); [on_face(ca, [(x - .040, z + .022), (x + .004, z - .034), (x + .052, z - .020)], .009, kim) for x, z in ((.44, .74), (.52, .68), (.54, .84), (.62, .77), (.39, .62), (.46, .56))]; [limb([(.80, -.63, 1.12), (.87, -.66, 1.13 + .05 * s), (.90, -.66, 1.08 + .11 * s)], (.012, .010, .006), kim) for s in (-1, 1)]

def mua_lan(ao):  # bé múa lân đội đầu lân, hai dùi trống
    truoc = set(scene.objects); h = head('#f3b98f', jaw=(1.30, .85), nose=.050, hong=.5); eyes(h, 'mua-lan', .236, 1.555); smile_open(h, z=1.365, w=.150, d=.125); may(h, HAIR, .020, .040, 1.765, -.012); lan, long, vang = paint('#dc2f2b', .35, .5), cloth('#fff9ec', .9), cloth('#ffc93c', .85)
    def bong(ps, r, m=long): return blob([ball(r * (1.12 if i % 2 else .92), p) for i, p in enumerate(ps)], .014, 3, m)  # viền lông xù
    v = ball(.80, (0, .10, 1.83), (1.02, .96, .96)); bake(v); d = ball(.60, (0, -.62, 1.44), (1.0, .85, .97)); q = v.modifiers.new('mat', 'BOOLEAN'); q.operation, q.object, q.solver = 'DIFFERENCE', d, 'EXACT'; bake(v); bpy.data.objects.remove(d); v = blob([v, ball(.20, (0, -.62, 2.10), (1.9, .75, .60))], .018, 4, lan)
    bong([(x, .09 - .768 * math.sqrt(max(0, 1 - (x / .816) ** 2 - ((z - 1.83) / .768) ** 2)), z) for x, z in [(.60 * math.cos(a), 1.44 + .60 * math.sin(a)) for a in [math.radians(-28 + 236 * k / 20) for k in range(21)]]], .066); wear(ball(.115, face(v, 0, 2.175), (1.35, .8, .85)), VANG); [wear(ball(.026, face(v, s * .06, 2.150) + V((0, -.085, 0))), INK) for s in (-1, 1)]
    for s in (-1, 1):
        p = face(v, s * .31, 2.31); torus(.150, .034, p + V((0, -.03, 0)), (66, 0, s * 18), VANG); wear(ball(.150, p, (1, .72, 1)), WHITE); wear(ball(.082, p + V((-s * .015, -.088, -.015)), (1, .5, 1.1)), INK); wear(ball(.026, p + V((-s * .015 - .025, -.130, .030))), WHITE)
        bong([face(v, s * x, z, .02) for x, z in ((.10, 2.44), (.19, 2.50), (.29, 2.515), (.39, 2.48), (.47, 2.41))], .058, vang); bong([(s * .70, -.40, 1.90), (s * .765, -.32, 1.96), (s * .79, -.24, 1.88), (s * .74, -.34, 1.82)], .070, vang)
        e = dat(ball(.17, (0, 0, 0)), (s * .70, .02, 2.36), 0, s * 38); e.scale = (.62, .40, 1.15); wear(e, lan); e = dat(ball(.11, (0, 0, 0)), (s * .705, -.035, 2.36), 0, s * 38); e.scale = (.60, .40, 1.2); wear(e, paint('#ffb3a0', .5, .2)); bong([(s * .57, -.02, 2.27), (s * .62, -.06, 2.20), (s * .68, -.04, 2.14)], .055)
    limb([(0, -.22, 2.50), (0, -.30, 2.64), (0, -.22, 2.75)], (.085, .058, .020), VANG); wear(ball(.060, face(v, 0, 2.40), (1, .5, 1)), BAC); torus(.066, .018, face(v, 0, 2.40, .006), (58, 0, 0), VANG); tilt_since(truoc, 5, -5)
    b = than(NGAN, .84, ao); [on_face(b, [(x - .052, z + .030), (x, z - .036), (x + .052, z + .030)], .012, VANG) for z, xs in ((.60, (-.21, -.07, .07, .21)), (.71, (-.14, 0, .14)), (.82, (-.07, .07)), (.93, (0,))) for x in xs]; vonglong = lambda R, z, r, n, x=0, sy=.9: bong([(x + R * math.cos(2 * math.pi * k / n), R * sy * math.sin(2 * math.pi * k / n) - .01, z) for k in range(n)], r)
    vonglong(.225, 1.09, .072, 14); vonglong(.375, .47, .060, 20, sy=.84); legs(ao, giay(lan, VANG), low=.16, r=(.165, .160)); [vonglong(.135, .205, .050, 10, s * .15) for s in (-1, 1)]
    tay(-1, ao, (-.52, -.10, .82), (-.54, -.36, .92), (.6, -.2, 1)); tay(1, ao, (.52, -.10, .82), (.62, -.34, .96), (-.8, -.2, .6)); [wear(ball(.128, p, (1, 1, .8)), long) for p in ((-.54, -.36, .92), (.62, -.34, .96))]; go = wood('#e2b06a', '#b57d3a', (3, 3, 9), .45, .3)
    for a, c in ((V((-.50, -.50, .90)), V((-.92, -.52, 1.36))), (V((.58, -.50, .94)), V((.98, -.48, 1.42)))): rod(a, c, .032, go); wear(ball(.060, c), lan); d = (c - a) * .16; rod(a - d * .4, a + d * .1, .040, lan); s = 1 if a.x > 0 else -1; day_lua([a - d * .4, a - d + V((s * .02, 0, -.14)), a - d + V((-s * .06, 0, -.26)), a - d + V((s * .02, 0, -.36))], .034, lan)

# id: (hàm dựng, màu áo riêng, tâm ngang ảnh cả người, tâm cao và khung ảnh mặt)
CAST = {
    'toc-ngan': (toc_ngan, '#8a5a34', .0, 1.88, 1.74), 'mu-luoi-trai': (mu_luoi_trai, '#e03131', .15, 1.82, 1.70), 'bui-toc': (bui_toc, '#f08c00', .16, 1.84, 1.86), 'non-la': (non_la, '#8e3fc0', .02, 1.78, 1.80),
    'toc-dai': (toc_dai, '#d6336c', .12, 1.78, 1.62), 'kinh-can': (kinh_can, '#2f6f8f', .06, 1.77, 1.58), 'khan-dong': (khan_dong, '#1c7ed6', .12, 1.82, 1.66), 'ao-dai': (ao_dai, '#e03131', .08, 1.92, 1.92),
    'mu-bao-hiem': (mu_bao_hiem, '#2f9e44', .0, 1.84, 1.74), 'khan-ran': (khan_ran, '#15aabf', .08, 1.78, 1.66), 'toc-tet': (toc_tet, '#4263eb', .0, 1.80, 1.70), 'ong-dia': (ong_dia, '#2f9e44', .06, 1.72, 1.62),
    'ba-cu': (ba_cu, '#8a4a6b', .10, 1.80, 1.72), 'chi-hang': (chi_hang, '#7fb0f0', .0, 1.94, 1.94), 'tra-sua': (tra_sua, '#38c9a7', .02, 1.86, 1.90), 'dau-bep': (dau_bep, '#ff7f50', .06, 1.94, 1.94),
    'thanh-giong': (thanh_giong, '#d9480f', .12, 1.86, 1.94), 'chu-teu': (chu_teu, '#f0b400', .16, 1.94, 1.90), 'ong-tao': (ong_tao, '#6741d9', .03, 1.92, 2.04), 'mua-lan': (mua_lan, '#e03131', .02, 1.90, 1.98),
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
    assert set(want) <= set(CAST), f'tên lạ trong {want}'; assert len({repr(d) for d in MAT.values()}) == len(MAT), 'có hai người chung một kiểu mắt'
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
