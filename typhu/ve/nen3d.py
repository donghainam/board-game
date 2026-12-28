# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Bộ nền bàn cờ dựng 3D, ra typhu/hinh/nen/<tên>.webp. Cần Blender 5.3, Node và Chrome (chỗ khác thì đặt biến môi trường CHROME):
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nen3d.py              cả bộ
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nen3d.py -- tet       một nền
# Xuất xong thì tăng PIC_V trong typhu/main.js.
# Máy quay chụp thẳng góc, nghiêng 35 độ, đúng phép xoay của .board3d trong main.js, nên cảnh, sập và mặt giữa bàn nằm chung một ảnh mà vẫn khớp từng ô.
import os, random, subprocess, sys, tempfile, time
sys.dont_write_bytecode = True
HERE_ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE_, '..', '..', 'shared', 've'))
from ban3d import *

# 1 đơn vị = 10cqw của sân khấu. Gốc ở tâm bàn, z = 0 là mặt trên các ô; ô dày .2 (bóng xếp lớp của .sq) nên mặt sập ở z = -.2.
S35, C35 = math.sin(math.radians(35)), math.cos(math.radians(35))
SAP, DAT, GIUA = -.2, -.6, 2.56  # mặt sập, mặt đất, nửa cạnh khoảng trống giữa bàn (7/9 ô)
def cho(sx, sy, z=DAT): return V(((sx - 50) / 10, (37.86 - sy - 10 * z * C35) / (10 * S35), z))  # điểm hiện ở (sx, sy) cqw trên màn hình máy tính (bàn 100 × 71,4, tâm bàn 37,86)
XOAY = Matrix.Rotation(math.pi / 4, 4, 'Z')  # cạnh bàn chạy chéo
q = random.Random(11)

# ================= Vật liệu =================
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def chat(h1, h2, k=3, rough=.6, san=.2, ngau=0, coat=0, spec=.3):  # loang hai màu theo vị trí, mặt sần; ngau: mỗi mảnh rời (viên gạch, viên ngói) sáng tối khác nhau
    m = nham(paint(h1, rough, coat), spec); t = m.node_tree; N, L = t.nodes.new, t.links.new; b = bsdf(m)
    g, n, n2, r, bu = (N(x) for x in ('ShaderNodeNewGeometry', 'ShaderNodeTexNoise', 'ShaderNodeTexNoise', 'ShaderNodeValToRGB', 'ShaderNodeBump'))
    n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n2.inputs['Scale'].default_value, n2.inputs['Detail'].default_value = k, 6, k * 9, 5
    for e, p, h in zip(r.color_ramp.elements, (.36, .64), (h2, h1)): e.position, e.color = p, (*lin(rgb(h)), 1)
    for x in (n, n2): L(g.outputs['Position'], x.inputs['Vector'])
    L(n.outputs[0], r.inputs[0]); mau = r.outputs[0]
    if ngau:
        mr, hs = N('ShaderNodeMapRange'), N('ShaderNodeHueSaturation'); mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 1 - ngau, 1 + ngau
        L(g.outputs['Random Per Island'], mr.inputs['Value']); L(mr.outputs[0], hs.inputs['Value']); L(mau, hs.inputs['Color']); mau = hs.outputs[0]
    L(mau, b.inputs['Base Color']); bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = san, .02; L(n2.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal']); return m
def dan(h1, h2, khe, dai=.16, rong=.034, rough=.7):  # sợi đan so le: chiếu cói, mẹt tre
    m = nham(paint(h1, rough, 0), .2); t = m.node_tree; N, L = t.nodes.new, t.links.new; co, br, bu = N('ShaderNodeTexCoord'), N('ShaderNodeTexBrick'), N('ShaderNodeBump')
    for k, h in (('Color1', h1), ('Color2', h2), ('Mortar', khe)): br.inputs[k].default_value = (*lin(rgb(h)), 1)
    br.inputs['Scale'].default_value, br.inputs['Brick Width'].default_value, br.inputs['Row Height'].default_value, br.inputs['Mortar Size'].default_value, br.inputs['Mortar Smooth'].default_value = 1, dai, rong, rong * .16, 1
    L(co.outputs['Object'], br.inputs['Vector']); L(br.outputs['Color'], bsdf(m).inputs['Base Color']); bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value, bu.invert = .7, .012, True
    L(br.outputs['Fac'], bu.inputs['Height']); L(bu.outputs[0], bsdf(m).inputs['Normal']); return m

# ================= Đồ nghề dựng =================
def gieo(o, ms):  # rải bản sao theo danh sách ma trận, gộp thành một lưới: hàng nghìn vật rời làm mọi lệnh bpy.ops sau đó chậm hẳn
    bpy.context.view_layer.update(); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); n = len(ms)
    def lay(bo, ten, k, kieu): a = np.empty(len(bo) * k, kieu); bo.foreach_get(ten, a); return a
    co, vi, ls, mi, sm = lay(me.vertices, 'co', 3, 'f4').reshape(-1, 3), lay(me.loops, 'vertex_index', 1, 'i4'), lay(me.polygons, 'loop_start', 1, 'i4'), lay(me.polygons, 'material_index', 1, 'i4'), lay(me.polygons, 'use_smooth', 1, '?')
    if n:
        M = np.array([m @ o.matrix_world for m in ms], 'f4'); C = np.einsum('nij,vj->nvi', M[:, :3, :3], co) + M[:, None, :3, 3]; g = bpy.data.meshes.new('gieo'); buoc = np.arange(n, dtype='i4')[:, None]
        g.vertices.add(C.size // 3); g.vertices.foreach_set('co', C.ravel()); g.loops.add(n * len(vi)); g.loops.foreach_set('vertex_index', (vi[None] + buoc * len(co)).ravel().astype('i4')); g.polygons.add(n * len(ls)); g.polygons.foreach_set('loop_start', (ls[None] + buoc * len(vi)).ravel().astype('i4'))
        g.update(calc_edges=True); g.polygons.foreach_set('material_index', np.tile(mi, n)); g.polygons.foreach_set('use_smooth', np.tile(sm, n)); [g.materials.append(m) for m in o.data.materials]
        scene.collection.objects.link(bpy.data.objects.new('gieo', g))
    bpy.data.objects.remove(o)
def huong(p, n, quay=0, k=1): return Matrix.Translation(p) @ V(n).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(quay, 4, 'Z') @ Matrix.Scale(k, 4)
def cheo(obs, z=0):  # đồ dựng theo cạnh bàn: xoay 45 độ quanh tâm
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = Matrix.Translation((0, 0, z)) @ XOAY @ o.matrix_world
def cum(f, *a, **kw): truoc = set(scene.objects); f(*a, **kw); return moi(truoc)
def manh(v, f, ms, idx):  # lưới nhiều vật liệu, idx: vật liệu của từng mặt
    o = mesh('manh', v, f); [o.data.materials.append(m) for m in ms]
    for p, i in zip(o.data.polygons, idx): p.material_index, p.use_smooth = i, True
    return o
def hoa(r, mau, nhuy, lop=1):  # bông 5 cánh hơi khum
    v, f, idx = [], [], []; vien = [(.10, 0), (.34, .22), (.66, .36), (.94, .24), (.86, 0), (.94, -.24), (.66, -.36), (.34, -.22)]
    for l in range(lop):
        for i in range(5):
            a, k, n = 2 * math.pi * (i + l * .5) / 5, r * (1 - .32 * l), len(v)
            for x, y, z in [(.58, 0, .10)] + [(x, y, .10 + .34 * x * x + .25 * y * y) for x, y in vien]: v.append((k * (x * math.cos(a) - y * math.sin(a)), k * (x * math.sin(a) + y * math.cos(a)), k * z + l * r * .14))
            f += [(n, n + 1 + j, n + 1 + (j + 1) % 8) for j in range(8)]; idx += [0] * 8
    n = len(v); z = r * (.24 + .14 * (lop - 1)); v += [(0, 0, z + r * .10)] + [(r * .19 * math.cos(2 * math.pi * j / 8), r * .19 * math.sin(2 * math.pi * j / 8), z) for j in range(8)]
    f += [(n, n + 1 + j, n + 1 + (j + 1) % 8) for j in range(8)]; idx += [1] * 8; return manh(v, f, (mau, nhuy), idx)
def la_cay(d, w, m): return manh([(0, 0, 0), (d * .4, w, d * .10), (d, 0, -.05 * d), (d * .4, -w, d * .10), (d * .45, 0, 0)], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)], (m,), [0] * 4)
def cay(p, d, dai, r, bac, m, ngon, xoe=.62, nang=.10):  # cành mọc nhánh; ngon gom các điểm trên nhánh nhỏ để gắn hoa lá
    pts = [V(p)]; d = V(d).normalized()
    for _ in range(4): d = (d + V((q.uniform(-.24, .24), q.uniform(-.24, .24), q.uniform(-.12, .16) + nang))).normalized(); pts.append(pts[-1] + d * dai / 4)
    limb(pts, [r * (1 - .09 * i) for i in range(5)], m)
    if bac <= 2: ngon += [(a.lerp(b, t), (b - a).normalized(), bac) for a, b in zip(pts[1:], pts[2:]) for t in (0, .5)]
    if bac:
        for k in range(3):
            a = 2 * math.pi * (k / 3) + q.uniform(-.5, .5); e = d.orthogonal().normalized(); e = Matrix.Rotation(a, 3, d) @ e
            cay(pts[(4, 4, 2)[k]], d + e * q.uniform(xoe * .8, xoe * 1.25), dai * q.uniform(.66, .80), r * .60, bac - 1, m, ngon, xoe, nang)
def tua(p, m, k=1): tru(p, V(p) - V((0, 0, .05 * k)), .022 * k, DONG, 12); tru(V(p) - V((0, 0, .05 * k)), V(p) - V((0, 0, .22 * k)), .026 * k, m, 12)
def den_long(p, r, m, tua_m):  # đèn lồng tròn có gọng, treo từ điểm p
    p = V(p); tru(p, p - V((0, 0, r * .6)), .008, MUC, 8); c = p - V((0, 0, r * 1.45)); wear(ball(r, c, (1, 1, .86)), m); [torus(r * 1.005, r * .018, c, (90, 0, a), DONG, (1, .86, 1)) for a in range(0, 180, 30)]
    for s in (-1, 1): tru(c + V((0, 0, s * r * .80)), c + V((0, 0, s * r * .98)), r * .38, DONG, 24, .006)
    tua(c - V((0, 0, r * .98)), tua_m, r * 4)
def li_xi(at, goc=0, k=1, nghieng=0):  # phong bao đỏ có dấu tròn vàng, nằm trên mặt z của `at`
    def f():
        wear(box((.27, .42, .018), (0, 0, .009), bevel=.008), DO); wear(finish(mesh('nap', [(-.13, .205, .020), (.13, .205, .020), (.13, .17, .020), (0, .06, .026), (-.13, .17, .020)], [(0, 1, 2, 3, 4)]), 0, False), DO_SAM)
        limb([(-.13, .17, .024), (0, .06, .030), (.13, .17, .024)], (.005,) * 3, VANG_); tru((0, -.06, .015), (0, -.06, .024), .072, VANG_, 32); wear(box((.05, .05, .01), (0, -.06, .024), (0, 0, math.pi / 4), 0), DO_SAM); [wear(box((a, b, .01), (x, y, .015), bevel=0), VANG_) for a, b, x, y in ((.235, .006, 0, -.19), (.006, .33, -.117, -.03), (.006, .33, .117, -.03))]
    return doi(cum(f), at, (nghieng, 0, goc), k)
def chau_su(at, r, cao):  # chậu sứ men trắng vẽ lam
    x, y, z = at; o = wear(lathe('chau', [(0, 0, 1), (r * .62, 0, 1), (r * .66, cao * .06), (r * .90, cao * .45), (r * .98, cao * .86), (r * 1.10, cao * .92, 1), (r * 1.10, cao, 1), (r * .92, cao, 1), (r * .90, cao * .86, 1), (0, cao * .86, 1)]), SU); o.location = at
    for h, k in ((.13, .725), (.80, .975)): torus(r * k, .010, (x, y, z + cao * h), m=LAM)
    for p in (0, math.pi): limb([(x + r * (.90 + .05 * math.cos(7 * a + p)) * math.cos(a), y + r * (.90 + .05 * math.cos(7 * a + p)) * math.sin(a), z + cao * (.46 + .20 * math.cos(7 * a + p))) for a in [2 * math.pi * j / 140 for j in range(141)]], [.016] * 141, LAM)
    tru((x, y, z + cao * .84), (x, y, z + cao * .90), r * .89, chat('#5a3c22', '#33200f', 9, .95, .8), 40)
def trong_dong(R, z, y, noi_, nen_, h=.030, n=1500):  # mặt trống đồng Đông Sơn: hoa văn SVG trong nen.js dựng thành chạm nổi
    with tempfile.TemporaryDirectory() as tmp:
        js = "import { writeFileSync } from 'node:fs'; import { trong } from './nen.js'; writeFileSync(process.argv[1], `<!doctype html><style>*{margin:0}svg{display:block;width:2048px}</style><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1000 1000\">${trong(1.06)}</svg>`)"
        html, png = os.path.join(tmp, 't.html'), os.path.join(tmp, 't.png'); subprocess.run(['node', '--input-type=module', '-e', js, html], cwd=HERE_, check=True)
        subprocess.run([os.environ.get('CHROME', 'C:/Program Files/Google/Chrome/Application/chrome.exe'), '--headless=new', '--no-first-run', '--hide-scrollbars', f'--user-data-dir={os.path.join(tmp, "p")}', '--window-size=2048,2048', f'--screenshot={png}', 'file:///' + html.replace(os.sep, '/')], check=True, capture_output=True)
        im = bpy.data.images.load(png); px = np.empty(2048 * 2048 * 4, 'f4'); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    a = 1 - px.reshape(2048, 2048, 4)[..., 0]; assert .1 < a.mean() < .6, 'không chụp được hoa văn trống'
    for _ in range(2): a = sum(np.roll(a, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9  # mép vát mềm
    k = np.linspace(-1, 1, n); X, Y = np.meshgrid(k, k); ix = ((k + 1) / 2 * 2047).astype(int); A = a[np.ix_(ix, ix)]; vao = X * X + Y * Y < 1
    t = A[..., None].clip(0, 1); luoi(X * R, Y * R + y, z + A * h, np.array(lin(rgb(nen_))) * (1 - t) + np.array(lin(rgb(noi_))) * t, mat_mau(.38, .5, kim=.85), vao)
    torus(R, .045, (0, y, z), m=paint(noi_, .3, .2, .9))

# ================= Mặt đất, mặt nước: lưới tính bằng numpy, màu ghi ở đỉnh, kênh alpha = 1 là nước (bóng) =================
def luoi(X, Y, Z, C, m, vao=None):
    h, w = X.shape; v = np.arange(h * w).reshape(h, w); o4 = np.ones((h - 1, w - 1), bool) if vao is None else vao[:-1, :-1] & vao[1:, :-1] & vao[:-1, 1:] & vao[1:, 1:]
    f = np.stack((v[:-1, :-1], v[:-1, 1:], v[1:, 1:], v[1:, :-1]), -1)[o4].astype('i4'); me = bpy.data.meshes.new('luoi'); me.vertices.add(h * w); me.vertices.foreach_set('co', np.stack((X, Y, Z), -1).astype('f4').ravel())
    me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 4, 'i4')); me.update(calc_edges=True)
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', (C if C.shape[-1] == 4 else np.dstack((C, np.zeros((h, w))))).astype('f4').ravel()); me.shade_smooth()
    o = bpy.data.objects.new('luoi', me); scene.collection.objects.link(o); return wear(o, m)
def mat_mau(rough=.85, spec=.3, san=0, k=30, nuoc=.07, kim=0):  # vật liệu lấy màu ở đỉnh
    m = nham(paint('#ffffff', rough, 0, kim), spec); t = m.node_tree; N, L, b = t.nodes.new, t.links.new, bsdf(m); vc, mr = N('ShaderNodeVertexColor'), N('ShaderNodeMapRange'); vc.layer_name = 'Col'
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = rough, nuoc; L(vc.outputs['Alpha'], mr.inputs['Value']); L(mr.outputs[0], b.inputs['Roughness']); L(vc.outputs['Color'], b.inputs['Base Color'])
    if san: g, n, bu = N('ShaderNodeNewGeometry'), N('ShaderNodeTexNoise'), N('ShaderNodeBump'); n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = k, 5; bu.inputs['Strength'].default_value, bu.inputs['Distance'].default_value = san, .02; L(g.outputs['Position'], n.inputs['Vector']); L(n.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
    return m
def nhieu(X, Y, k, bac=4, hat=0):  # nhiễu mượt nhiều lớp, 0..1
    ra, tong = 0, 0
    for o in range(bac):
        G = np.random.RandomState(hat * 31 + o).rand(256, 256); u, v = X * k * 2 ** o + 71.3, Y * k * 2 ** o + 53.7; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); i, j, i1, j1 = i % 256, j % 256, (i + 1) % 256, (j + 1) % 256
        ra = ra + .5 ** o * ((G[i, j] * (1 - a) + G[i1, j] * a) * (1 - b) + (G[i, j1] * (1 - a) + G[i1, j1] * a) * b); tong += .5 ** o
    return ra / tong
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def dai(t, moc): p = [a for a, _ in moc]; c = np.array([lin(rgb(h)) for _, h in moc]); return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)  # màu chuyển theo các mốc
def tron(C, h, k): return C + (np.array(lin(rgb(h))) - C) * np.clip(k, 0, 1)[..., None]
def canh_luoi(nx=1080, ny=1480): return np.meshgrid(np.linspace(-5.4, 5.4, nx), np.linspace(-5.6, 9.6, ny))
def giua_luoi(a, n=620): U, V_ = np.meshgrid(np.linspace(-a, a, n), np.linspace(-a, a, n)); return (U - V_) / math.sqrt(2), (U + V_) / math.sqrt(2)
def xa_ban(X, Y, p=10): return ((np.abs(X + Y) / math.sqrt(2)) ** p + (np.abs(Y - X) / math.sqrt(2)) ** p) ** (1 / p)  # xa tâm bao nhiêu theo cạnh bàn; mép sập ở 3,42
def nuoc_bien(s, X, Y, cat=.02, z0=0):  # s: xa bờ bao nhiêu (âm là trên cát). Trả về độ cao, màu
    n1, n2 = nhieu(X, Y, 2.3, 4, 1), nhieu(X, Y, 6, 3, 2); C = dai(s + .8 * (n1 - .5) * ss(.2, 1.5, s), ((-.35, '#f4dcaa'), (-.10, '#e8ca90'), (-.015, '#b98f58'), (.02, '#c4e4cc'), (.12, '#6fe4d2'), (.38, '#16b8bc'), (.85, '#078cae'), (1.6, '#04649a'), (3, '#034a80')))
    van = (1 - np.abs(2 * nhieu(X + .25 * n1, Y * 1.25, 2.6, 2, 3) - 1)) ** 14 * ss(.05, .3, s) * (1 - ss(.5, 1.3, s)) * .36  # vệt nắng dưới nước
    bot = sum(w * np.exp(-((s - c - r * (n1 - .5)) / d) ** 2) * ss(l, l + .25, n2) for w, c, r, d, l in ((1, .035, .02, .030, .22), (.8, .20, .12, .018, .34), (.5, .42, .2, .016, .44)))
    a = ss(0, .05, s); Z = z0 - .03 - .09 * ss(-.12, .12, s) + a * .085 * (nhieu(X, Y * 1.8, 1.7, 5, 7) - .5) + (1 - a) * cat * (n2 - .5); return Z, np.dstack((tron(C, '#ffffff', (van + bot) * .92), a))

# ================= Cây cỏ, thuyền, người =================
def bui(r, n, m, w=.30, la=.8):  # bụi lá: n lá toả quanh một khối cầu
    l = la_cay(r * la, r * la * w, m); gieo(l, [huong(V(p) * r * .55, V(p) + V((0, 0, .3)), q.uniform(0, 6.3), q.uniform(.7, 1.2)) for p in [V((q.gauss(0, 1), q.gauss(0, 1), q.gauss(.2, .8))).normalized() for _ in range(n)]]); return scene.collection.objects[-1]
def dua(at, cao, nga=(.3, 0), k=1, m_la=None):  # cây dừa
    m_la = m_la or nham(chat('#6aa53a', '#3a7428', 5, .5, .1, .12, .2), .35); at = V(at); ngon = at + V((nga[0] * cao, nga[1] * cao, cao)); limb([at, at + V((nga[0] * cao * .25, nga[1] * cao * .25, cao * .5)), ngon], (.075 * k, .055 * k, .042 * k), go('#a08058', '#6a4e30', (2, 2, 14), .9))
    v, f = [], []
    for j in range(13):  # tàu lá: sống lá cong, lá con hai bên
        t = j / 12; x, z, w = t, .34 * math.sin(t * 2.4) - .62 * t * t, .30 * math.sin(math.pi * min(1, .12 + t * .92)) ** .6
        for s in (-1, 1): n = len(v); v += [(x, 0, z), (x + .05, 0, z), (x + .13, s * w, z - .16 * w * 3)]; f.append((n, n + 1, n + 2))
    tau = manh(v, f, (m_la,), [0] * len(f)); gieo(tau, [Matrix.Translation(ngon) @ Matrix.Rotation(2.399 * i + q.uniform(-.2, .2), 4, 'Z') @ Matrix.Rotation(q.uniform(-.35, .35) - (.35 if i > 9 else 0), 4, 'Y') @ Matrix.Scale(k * q.uniform(.62, .80), 4) for i in range(16)])
    for i in range(5): wear(ball(.052 * k, ngon + V((.07 * k * math.cos(i * 1.3), .07 * k * math.sin(i * 1.3), -.06 * k))), nham(paint('#8a9a3a', .5, .2), .3))
def nguoi_non(at, ao, goc=0, k=1, cui=0, quan_='#2a2622'):  # người đội nón lá; cui: cúi người mấy độ
    def f():
        than = [limb([(s * .045, 0, 0), (s * .045, 0, .16)], (.035, .042), vai(quan_)) for s in (-1, 1)]; t = [wear(lathe('ao', [(0, 0, 1), (.085, 0, 1), (.095, .06), (.085, .18), (.045, .23), (0, .24)], 24), vai(ao)), wear(ball(.055, (0, 0, .285)), vai('#d99c6c')), wear(lathe('non', [(.165, .285, 1), (.158, .288, 1), (.0, .405, 1), (0, .398, 1), (.15, .285, 1)], 40), dan('#f2dfae', '#e6cc90', '#b8975a', .05, .02))]
        t += [limb([(s * .08, 0, .18), (s * .12, -.06, .11), (s * .08, -.13, .06)], (.026, .024, .020), vai(ao)) for s in (-1, 1)]; doi(t, (0, 0, .15), (cui, 0, 0))
    return doi(cum(f), at, (0, 0, goc), k)
def vo(L, B, cao, vong, m, m_trong):  # vỏ thuyền dọc trục x, đáy ở z = 0
    u, p = np.meshgrid(np.linspace(-1, 1, 60), np.linspace(0, math.pi, 28)); b = B * (1 - np.abs(u) ** 2.5) ** .8 + .004; top = cao * (1 + vong * np.abs(u) ** 2.6)
    luoi(L * u, b * np.cos(p), top - (top - .18 * cao * np.abs(u) ** 3 * vong) * np.sin(p) ** .75, np.zeros((*u.shape, 3)), m); n = 40; us = np.linspace(-.97, .97, n); bs = B * (1 - np.abs(us) ** 2.5) ** .8 * .94
    wear(mesh('san', [(L * a, b, cao * (.62 + .9 * vong * abs(a) ** 2.6)) for a, b in zip(us, bs)] + [(L * a, -b, cao * (.62 + .9 * vong * abs(a) ** 2.6)) for a, b in zip(us, bs)], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), m_trong)
    for s in (-1, 1): limb([(L * a, s * (B * (1 - abs(a) ** 2.5) ** .8 + .004), cao * (1 + vong * abs(a) ** 2.6)) for a in np.linspace(-1, 1, 24)], [B * .06] * 24, m_trong)
def thuyen_buom(at, goc=0, k=1):  # thuyền ba buồm nâu
    def f():
        vo(.95, .25, .24, .75, go('#7a4a28', '#4a2814', (.8, 6, 6), .6), go('#b07c48', '#7e5228', (.8, 8, 3), .7)); wear(box((.42, .30, .14), (-.52, 0, .30), bevel=.02), go('#8a5830', '#5c3418', (1, 6, 3), .6)); vai_, nan = vai('#b5562a'), vai('#5e2a12')
        for x0, w, h, z0 in ((.52, .46, .86, .30), (0, .64, 1.18, .28), (-.56, .40, .74, .42)):
            tru((x0, 0, .1), (x0 - .05, 0, z0 + h * 1.02), .020, go('#6a4424', '#3e2410', (5, 5, 1)), 12); g = lambda u, v: (x0 + (u - .34) * w * (1 - .20 * v) - .13 * h * v * (u - .1) + .030 * abs(math.sin(6 * math.pi * v)) * (1 if u > .5 else -1) * abs(2 * u - 1) ** 6, -.03 - .13 * math.sin(math.pi * u) * w, z0 + v * h * (.90 + .16 * u))
            U, V_ = np.meshgrid(np.linspace(0, 1, 16), np.linspace(0, 1, 73)); P = np.array([[g(a, b) for a, b in zip(r1, r2)] for r1, r2 in zip(U, V_)]); luoi(P[..., 0], P[..., 1], P[..., 2], np.zeros((*U.shape, 3)), vai_)
            for i in range(7): limb([V(g(a, i / 6)) + V((0, -.008, 0)) for a in np.linspace(0, 1, 8)], [.010] * 8, nan)
    return doi(cum(f), at, (0, 0, goc), k)
def ghe(at, goc=0, k=1, mau=('#2f6f9e', '#1f4f78'), ao=('#a5312b', '#f1ead8'), mui=False, den=None):  # ghe nhỏ
    def f():
        vo(.72, .17, .14, 1.0, go(*mau, (.8, 6, 6), .6), go('#b88a54', '#86602f', (.8, 8, 3), .7)); [wear(ball(.020, (s * .60, -.095, .20), (1, .5, 1)), paint('#ffffff', .4)) for s in (-1, 1)]
        for i, a in enumerate(ao): nguoi_non(((.40, 0, .10), (-.42, 0, .10))[i], a, (70, -80)[i], .82)
        tru((.40, -.10, .32), (.86, -.42, -.02), .010, vai('#8a6236'), 8)
        if mui: u, p = np.meshgrid(np.linspace(-.24, .24, 14), np.linspace(0, math.pi, 24)); luoi(u, .155 * np.cos(p), .13 + .20 * np.sin(p), np.zeros((*u.shape, 3)), dan('#c8a566', '#a8824a', '#5e4424', .06, .025))
        if den: tru((.62, 0, .18), (.62, 0, .50), .010, vai('#4a3018'), 8); den_long((.62, -.02, .50), .070, den, DO)
    return doi(cum(f), at, (0, 0, goc), k)
def ca(at, goc, m, dom=None, k=1):  # cá nhìn từ trên
    def f():
        limb([(-.10, 0, 0), (-.04, .010, 0), (.04, 0, 0), (.10, -.008, 0), (.15, 0, 0)], (.022, .036, .042, .030, .008), m); gieo(la_cay(.10, .032, m), [Matrix.Translation((-.10, 0, 0)) @ Matrix.Rotation(math.pi + a, 4, 'Z') for a in (-.35, .35)]); gieo(la_cay(.06, .018, m), [Matrix.Translation((.05, s * .03, 0)) @ Matrix.Rotation(s * 2.0, 4, 'Z') for s in (-1, 1)])
        if dom: [wear(ball(r, (x, y, .022), (1.3, 1, .6)), dom) for r, x, y in ((.026, .06, .008), (.022, -.03, -.010))]
    return doi(cum(f), at, (0, 0, goc), k)
def sen(m, nhuy, r=.17, lop=3):  # hoa sen, hoa đăng: cánh nhọn khum nhiều lớp
    v, f, idx = [], [], []
    for l in range(lop):
        for i in range(8):
            a, k, d = 2 * math.pi * (i + .5 * l) / 8, r * (1 - .20 * l), .30 + .32 * l; n = len(v)
            for x, y, z in ((.12, 0, 0), (.42, .20, .10), (.78, .16, .38), (1.0, 0, .66), (.78, -.16, .38), (.42, -.20, .10), (.55, 0, .10)):
                X, Z = x * math.cos(d) - z * math.sin(d) * .55, x * math.sin(d) * .8 + z * .8; v.append((k * (X * math.cos(a) - y * math.sin(a)), k * (X * math.sin(a) + y * math.cos(a)), k * Z))
            f += [(n + 6, n + j, n + (j + 1) % 6) for j in range(6)]; idx += [0] * 6
    n = len(v); v += [(0, 0, r * .42)] + [(r * .24 * math.cos(2 * math.pi * j / 10), r * .24 * math.sin(2 * math.pi * j / 10), r * .24) for j in range(10)]; f += [(n, n + 1 + j, n + 1 + (j + 1) % 10) for j in range(10)]; idx += [1] * 10; return manh(v, f, (m, nhuy), idx)
def la_sen(at, r, m, goc=0): o = phang([(0, 0)] + vong_(0, 0, r, 36, 14, 346), 0, m); o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(goc), 4, 'Z'); return o
def sao_bien(at, r, h, goc=0):
    def f():
        m = chat(h, mix(h, '#000000', .75), 14, .7, .6)
        for i in range(5): a = 2 * math.pi * i / 5; limb([(0, 0, .02), (r * .5 * math.cos(a), r * .5 * math.sin(a), .022), (r * math.cos(a), r * math.sin(a), .006)], (r * .26, r * .20, r * .06), m)
    return doi(cum(f), at, (0, 0, goc))
def mai_ngoi(x0, cot, hang, ye, ze, doc, m, lot):  # mái dốc về phía người xem, lợp ngói mũi hài; (ye, ze) là mép dưới
    dai_, rong_ = hang * .128 + .2, cot * .172; x = x0 + rong_ / 2; wear(box((rong_, dai_, .02), (x, ye + dai_ / 2 * math.cos(doc), ze + dai_ / 2 * math.sin(doc) - .012), (doc, 0, 0), 0), lot)
    ngoi = phien([(-.083, .27), (.083, .27), (.083, .06), (.06, .02), (0, -.01), (-.06, .02), (-.083, .06)], 0, .020, m, .006); xoay = Matrix.Rotation(doc - math.pi / 2, 4, 'X')
    gieo(ngoi, [Matrix.Translation((x0 + i * .172 + (r % 2) * .086, ye + r * .128 * math.cos(doc), ze + r * .128 * math.sin(doc) + .012)) @ xoay @ Matrix.Rotation(math.radians(-5) + q.uniform(-.02, .02), 4, 'X') @ Matrix.Rotation(q.uniform(-.03, .03), 4, 'Y') for i in range(cot) for r in range(hang)])

DO, DO_SAM, VANG_, SU, LAM = paint('#d3201b', .5, .15), paint('#a01212', .5, .15), paint('#f2bf4a', .28, .3, .85), paint('#f6f7fb', .14, .7), paint('#1f4fa8', .25, .5)
SON_DO, GACH_, NHUY = paint('#a81f16', .30, .5), chat('#b8705a', '#8a4e3c', 1.6, .85, .6, .24), paint('#f6c22e', .5, .1)

# ================= Sập gụ dưới bàn (chung cho mọi nền) =================
def sap(go1='#7a3d20', go2='#4a200e', kham='#efe6d2'):
    m, xc, a = go(go1, go2, (.7, 5, 3), .32), paint(kham, .16, .8, .1), 3.42
    wear(box((2 * a, 2 * a, .11), (0, 0, SAP - .055), bevel=.035), m); wear(box((2 * a - .12, 2 * a - .12, .06), (0, 0, SAP - .13), bevel=0), go('#4a200e', '#2a1006', (1, 5, 3), .4))
    day = [(-a + .02, -.35), (a - .02, -.35), (a + .02, DAT + .015), (a - .26, DAT + .015), (a - .30, -.53), (a - .50, -.475), (.62, -.475), (.40, -.50), (.20, -.485), (0, -.53)]; day += [(-x, z) for x, z in day[8:1:-1]]
    t = cum(phien, day, -a + .06, .12, m, .02)
    for i in range(-7, 8):  # dây hoa khảm xà cừ
        x = i * .42; t += [wear(ball(.024, (x + .036 * math.cos(b), -a - .002, -.415 + .036 * math.sin(b)), (1, .25, 1)), xc) for b in [2 * math.pi * j / 5 + .3 for j in range(5)]]
        if i < 7: t += [limb([(x + .08, -a, -.415), (x + .15, -a, -.395), (x + .27, -a, -.435), (x + .34, -a, -.415)], (.007,) * 4, xc)] + [wear(ball(.022, (x + d, -a, z), (1.5, .25, .6)), xc) for d, z in ((.15, -.383), (.27, -.447))]
    t.append(wear(box((2 * a - .05, .012, .014), (0, -a, SAP - .055), bevel=0), xc)); bpy.context.view_layer.update()
    for k in (1, 2, 3):  # ba mặt kia chép từ mặt trước
        for o in t: c = o.copy(); scene.collection.objects.link(c); c.matrix_world = Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ o.matrix_world
def khung_chieu(a, b, m, z):  # dải viền vuông từ nửa cạnh a vào b
    for k in range(4): o = phang([(-a, -a), (a, -a), (b, -b), (-b, -b)], z, m); o.matrix_world = Matrix.Rotation(math.pi / 2 * k, 4, 'Z')

# ================= Tết hoa đào: sân gạch trước hiên nhà cổ =================
def tet():
    # sân gạch Bát Tràng
    g = wear(box((.605, .605, .08), (0, 0, 0), bevel=.012), GACH_); w = .62
    gieo(g, [XOAY @ Matrix.Translation((i * w + .31, j * w + .31, DAT - .04 + q.uniform(-.006, .006))) @ Matrix.Rotation(q.uniform(-.012, .012), 4, 'X') for i in range(-13, 14) for j in range(-13, 14) if abs(i - j) < 14 and -14 < i + j < 14])
    wear(box((30, 30, .1), (0, 0, DAT - .10), bevel=0), chat('#7a6a4a', '#4a4a2a', 6, .95, .8))
    # chiếu cói lót dưới sập
    def chieu():
        a = 3.98; wear(box((2 * a, 2 * a, .03), (0, 0, 0), bevel=.01), dan('#ecd79c', '#dcc27e', '#a8894a'))
        for x0, x1, h in ((a, a - .16, '#b3231d'), (a - .20, a - .25, '#2f7d46'), (a - .28, a - .32, '#e0a42c')): khung_chieu(x0, x1, dan(h, mix(h, '#000000', .85), mix(h, '#000000', .5)), .017)
        t = tru((0, 0, 0), (0, .17, 0), .011, dan('#f0dfae', '#e0c888', '#b09058'), 8); gieo(t, [Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ Matrix.Translation((-a + .06 + i * .115, a, 0)) @ Matrix.Rotation(q.uniform(-.2, .2), 4, 'Z') for k in range(4) for i in range(69)])
    cheo(cum(chieu), DAT + .02); cheo(cum(sap)); hien_nha(); mat_giua(); cay_dao(cho(10, 26.5)); cay_quat(cho(90.5, 27.5)); cay_mai(cho(76.5, 17.6)); banh_chung(cho(12.5, 55.5)); ngu_qua(cho(87.5, 55)); dua_hau(cho(76.5, 65.5)); phao_cuon(cho(25, 65.5))
    # cánh hoa, xác pháo rơi
    for r, h, n in ((.075, '#ff9fbe', 150), (.075, '#ffd23a', 70)):
        c = la_cay(r, r * .4, vai(h)); gieo(c, [huong(cho(q.uniform(1, 99), q.uniform(13, 71)) + V((0, 0, .035)), (q.uniform(-.2, .2), q.uniform(-.2, .2), 1), q.uniform(0, 6.3), q.uniform(.8, 1.2)) for _ in range(n)])
    x = wear(box((.06, .03, .006), (0, 0, 0), bevel=0), vai('#d3201b')); gieo(x, [huong(cho(q.gauss(25, 7), q.gauss(62, 5)) + V((0, 0, .03)), (q.uniform(-.2, .2), q.uniform(-.2, .2), 1), q.uniform(0, 6.3)) for _ in range(150)])
    sky('#cfe0ff', .62); lamp('SUN', (-6, -1.2, 7), (0, 0, 0), 3.6, (1, .90, .74), .05); lamp('AREA', (4, -7, 6), (0, 0, 0), 160, (1, .93, .84), 6)
    for x in (-3.6, 0, 3.6): lamp('AREA', (x, 4.75, .95), (x, 5.4, .1), 9, (1, .80, .54), 1.2)  # ánh đèn hắt vào hiên

def hien_nha():  # hiên nhà gỗ lợp ngói, đèn lồng, câu đối, tràng pháo
    y0, y1, san = 4.62, 5.40, -.30; da = chat('#cfc6b2', '#a59b86', 4, .85, .5, .08); gom_ = go('#8e4a26', '#5e2c12', (6, 6, .8), .45); toi = go('#5a2a14', '#34160a', (6, 6, 1), .5)
    for i in range(9): wear(box((1.36, 1.0, .30), (-5.5 + i * 1.375, y0 + .5, san - .15), bevel=.02), da)
    wear(box((14, .3, 1.2), (0, y1 + .15, san + .6), bevel=0), toi); giay_den = sang('#ffd58a', 1.5)
    canh = [wear(box((.375, .06, 1.24), (0, y1 - .03, san + .64), bevel=.012), gom_), wear(box((.27, .03, .22), (0, y1 - .07, san + .19), bevel=0), toi), wear(box((.19, .02, .14), (0, y1 - .088, san + .19), bevel=0), gom_), wear(box((.28, .02, .80), (0, y1 - .062, san + .76), bevel=0), giay_den)]
    canh += [wear(box((.018, .03, .80), ((k - 2) * .056, y1 - .078, san + .76), bevel=0), gom_) for k in range(5)] + [wear(box((.28, .03, .018), (0, y1 - .08, san + z), bevel=0), gom_) for z in (.37, .56, .75, .94, 1.14)]
    gieo(join(canh), [Matrix.Translation((c + (j - 1.5) * .40, 0, 0)) for c in (-5.43, -3.62, -1.81, 0, 1.81, 3.62, 5.43) for j in range(4)])  # mỗi gian 4 cánh cửa bức bàn
    for k, x in enumerate((-4.52, -2.71, -.905, .905, 2.71, 4.52)):  # cột son, chân đá tảng, câu đối
        o = wear(lathe('tang', [(0, 0, 1), (.21, 0, 1), (.21, .05, 1), (.17, .06), (.185, .13), (.13, .18, 1), (0, .18, 1)], 48), da); o.location = (x, y0 + .42, san); tru((x, y0 + .42, san + .17), (x, y0 + .42, san + 1.5), .115, SON_DO, 48)
        wear(box((.23, .03, .80), (x, y0 + .295, san + .66), bevel=.01), DO); [wear(box((.23, .035, .03), (x, y0 + .294, san + z), bevel=.004), VANG_) for z in (.265, 1.055)]
        for j, c in enumerate(('XUÂN', 'PHÚC', 'LỘC', 'THỌ', 'TÀI', 'AN')[k]): chu(c, (x, y0 + .275, san + .93 - j * .185), .19, VANG_, font='timesbd.ttf', day=.006)
    ye, ze, doc = y0 + .02, 1.10, math.radians(31)  # mép mái
    gieo(wear(box((.05, 1.2, .07), (0, ye + .6, ze + .54 * math.tan(doc) - .10), (doc, 0, 0), .008), toi), [Matrix.Translation((-5.6 + i * .238, 0, 0)) for i in range(48)])
    wear(box((13, .05, .11), (0, ye - .01, ze - .06), (doc, 0, 0), .012), SON_DO); wear(box((13, .055, .022), (0, ye - .035, ze - .045), (doc, 0, 0), 0), VANG_)
    mai_ngoi(-5.8, 68, 16, ye, ze, doc, chat('#a8563c', '#6e3626', 3, .85, .5, .34), toi)
    den_do, den_vang = nham(sang('#e0281c', .9), .4), nham(sang('#f0a01e', 1.0), .4)
    for k, x in enumerate((-3.62, -1.81, 0, 1.81, 3.62)): den_long((x, y0 + .10, ze - .06), .185, den_do if k % 2 else den_vang, DO)
    for x in (-2.35, 2.35):  # tràng pháo treo
        tru((x, y0 + .06, ze - .05), (x, y0 + .06, ze - .95), .010, MUC, 8)
        phao([((x, y0 + .06, ze - .16 - i * .062), (s * .10, -.05, -.075)) for i in range(13) for s in (-1, 1)])

def cay_dao(at):  # đào bích trong chậu sứ, treo lì xì và đèn lồng nhỏ
    chau_su(at, .43, .58); ngon = []; m = go('#6a4630', '#3a2214', (9, 9, 3), .8); goc = at + V((0, 0, .48))
    cay(goc, (.22, .02, 1), .66, .085, 4, m, ngon, 1.0, .06); b = [hoa(.078, vai(h), NHUY, 2) for h in ('#ff8fb4', '#ffb3cb', '#f76c9a')]
    ms = [[], [], []]; nu, la = [], []
    for p, d, bac in ngon:
        for _ in range(2 if bac < 2 else 1):
            n = V((q.uniform(-1, 1), q.uniform(-1.3, .5), q.uniform(-.3, 1.2))).normalized(); ms[q.randrange(3)].append(huong(p + n * q.uniform(.02, .06), n, q.uniform(0, 6.3), q.uniform(.75, 1.15)))
        if q.random() < .35: nu.append(huong(p + d * .03, d, 0, q.uniform(.7, 1.1)))
        if q.random() < .30: la.append(huong(p, V((q.uniform(-1, 1), q.uniform(-1, .4), q.uniform(0, 1))), q.uniform(0, 6.3), q.uniform(.8, 1.2)))
    for o, l in zip(b, ms): gieo(o, l)
    gieo(wear(ball(.028, (0, 0, 0), (1, 1, 1.3)), vai('#e2447c')), nu); gieo(la_cay(.13, .028, vai('#7cae3e')), la); treo(ngon, 7)
def treo(ngon, n, den=2):  # lì xì, đèn lồng nhỏ treo trên cành, chọn cành phía người xem
    xa = sorted((p for p, _, bac in ngon if bac), key=lambda p: p.y)[:len(ngon) // 4]; da = []
    for p in q.sample(xa, len(xa)):
        if len(da) >= n: break
        if any((p - o).length < .34 for o in da): continue
        da.append(p); e = p + V((0, -.06, -.16)); tru(p, e, .006, VANG_, 6)
        if len(da) <= den: den_long(p + V((0, -.06, 0)), .095, nham(sang('#e0281c', .8), .4), VANG_)
        else: li_xi(e + V((0, 0, -.13)), q.uniform(-12, 12), .62, 82)

def cay_quat(at):  # chậu quất sai quả
    chau_su(at, .43, .58); goc = at + V((0, 0, .48)); limb([goc, goc + V((.02, 0, .35)), goc + V((-.02, 0, .9)), goc + V((0, 0, 1.5))], (.06, .05, .035, .02), go('#7a5a3a', '#4a3420', (9, 9, 3), .8))
    def tan(t, k=1): r = .66 * k * math.sin(math.pi * min(1, (t * .86 + .14))) ** .62 * (1 - .38 * t); a = q.uniform(0, 2 * math.pi); n = V((math.cos(a), math.sin(a), .25 + .5 * t)); return goc + V((r * math.cos(a), r * math.sin(a), .20 + t * 1.45)), n
    for h, n in (('#3f7a2e', 620), ('#5b9a3a', 520), ('#2c5a26', 420)):
        ms = []
        for _ in range(n): p, v = tan(q.random(), q.uniform(.55, 1.06)); ms.append(huong(p, v + V((q.uniform(-.6, .6), q.uniform(-.6, .6), q.uniform(-.2, .8))), q.uniform(0, 6.3), q.uniform(.8, 1.25)))
        gieo(la_cay(.17, .045, nham(paint(h, .42, .2), .4)), ms)
    qua = [];
    while len(qua) < 78:
        p, v = tan(q.random(), 1.04)
        if v.y < .5 and all((p - o).length < 9 and (p - o).length > .13 for o in qua): qua.append(p)
    gieo(wear(ball(.074, (0, 0, 0), (1, 1, .94)), chat('#ff9416', '#f57c08', 8, .32, .25, .08, .4, .5)), [Matrix.Translation(p) for p in qua])
    for p in q.sample([p for p in qua if p.y < goc.y - .25], 5): li_xi(p + V((0, -.12, -.12)), q.uniform(-14, 14), .56, 82)
    torus(.40, .030, goc + V((0, 0, .02)), m=DO)
def cay_mai(at):  # mai vàng dáng bonsai trên thềm
    chau_su(at, .30, .34); ngon = []; goc = at + V((0, 0, .28)); cay(goc, (-.30, 0, 1), .62, .060, 3, go('#5a3e2a', '#2e1c10', (9, 9, 3), .8), ngon, 1.0, .05); ms, la = [], []
    for p, d, bac in ngon:
        for _ in range(3): n = V((q.uniform(-1, 1), q.uniform(-1.3, .5), q.uniform(-.2, 1.2))).normalized(); ms.append(huong(p + n * q.uniform(.02, .07), n, q.uniform(0, 6.3), q.uniform(.8, 1.15)))
        if q.random() < .35: la.append(huong(p, V((q.uniform(-1, 1), q.uniform(-1, .4), q.uniform(0, 1))), q.uniform(0, 6.3), q.uniform(.8, 1.2)))
    gieo(hoa(.074, vai('#ffdc2e'), paint('#e07b12', .5, .1)), ms); gieo(la_cay(.12, .030, vai('#8fb83a')), la); treo(ngon, 3, 0)

def met(at, r):  # mẹt tre
    o = wear(lathe('met', [(0, .02, 1), (r * .92, .02), (r, .09, 1), (r * 1.03, .09, 1), (r * .95, 0, 1), (0, 0, 1)]), dan('#e6c88a', '#cfa95e', '#8a6632', .10, .05)); o.location = at; torus(r * 1.01, .026, at + V((0, 0, .085)), m=go('#d8ac62', '#a87a38', (6, 6, 6), .6))
def banh_chung(at):
    met(at, .80); la, lat = chat('#4f8a34', '#2f6224', 5, .55, .35, .10), vai('#efdca2'); la2 = nham(paint('#3f7a30', .5, .2), .4)
    gieo(la_cay(.85, .20, la2), [huong(at + V((0, 0, .06)), (0, 0, 1), math.radians(a), k) for a, k in ((200, 1.1), (250, 1.0), (330, 1.1), (20, .95), (120, 1.0))])
    def banh(x, y, z, goc, giay_=False):
        def f():
            wear(box((.62, .62, .22), (0, 0, .11), bevel=.045), la); [wear(box((.60, .012, .012), (0, s * .10, .222), (0, 0, s * .5), 0), la2) for s in (-1, 1)]
            for d in (-.13, .13): wear(box((.030, .632, .232), (d, 0, .11), bevel=.012), lat); wear(box((.632, .030, .236), (0, d, .11), bevel=.012), lat)
            if giay_: wear(box((.30, .30, .008), (0, 0, .234), (0, 0, math.pi / 4), 0), DO); chu('Tết', (0, 0, .242), .15, VANG_, (0, 0, 0), 'timesbi.ttf', .004)
        doi(cum(f), at + V((x, y, z)), (0, 0, goc))
    banh(-.33, .16, .05, 12); banh(.36, .10, .05, -20); banh(0, .10, .285, 6, True)
def ngu_qua(at):  # mâm ngũ quả trên mâm đồng chân cao
    o = wear(lathe('mam', [(0, 0, 1), (.40, 0, 1), (.36, .06), (.20, .12), (.18, .20), (.50, .26), (.86, .30, 1), (.90, .36, 1), (.84, .36, 1), (.50, .31), (0, .31, 1)]), paint('#d8a23a', .25, .3, .9)); o.location = at; c = at + V((0, 0, .32))
    chuoi = nham(chat('#d2cc3e', '#98b234', 2.5, .45, .1, 0, .2), .4)
    for R, z, n, a0 in ((.84, -.02, 10, 196), (.70, .10, 8, 206)):  # nải chuối ôm vòng phía trước, đầu quả cong lên
        for i in range(n): a = math.radians(a0 + (540 - 2 * a0) * i / (n - 1)); u = V((math.cos(a), math.sin(a), 0)); limb([c + u * R * x + V((0, 0, z + y)) for x, y in ((.30, .03), (.62, 0), (.92, .08), (1.08, .27), (1.09, .46), (1.05, .52))], (.026, .066, .078, .072, .040, .016), chuoi)
    buoi = chat('#d6cf4a', '#b3b838', 3, .5, .5, 0, .1); wear(ball(.34, c + V((0, .06, .42)), (1, 1, 1.06)), buoi); tru(c + V((0, .06, .76)), c + V((0, .06, .84)), .022, vai('#5a7a2a'), 10); gieo(la_cay(.30, .075, nham(paint('#3f7a2e', .4, .2), .4)), [huong(c + V((0, .06, .79)), (.2 * math.cos(a), -.5, 1), a) for a in (.3, 2.4, 4.2)])
    cam_, hong_, tao = chat('#ff9a1c', '#f0800c', 9, .4, .4, .05, .3, .5), nham(paint('#f0521c', .3, .5), .5), chat('#d8241c', '#b01418', 4, .22, .05, .06, .6, .5)
    for m, r, ps in ((cam_, .15, ((-.42, .05, .16), (.44, .02, .16), (-.22, -.16, .30), (.30, .34, .22))), (hong_, .14, ((.22, -.18, .29), (-.44, .30, .18), (.56, .26, .14))), (tao, .15, ((0, -.28, .27), (-.36, .02, .40), (.38, .04, .40)))):
        for p in ps: wear(ball(r, c + V(p), (1, 1, .90)), m); tru(c + V(p) + V((0, 0, r * .82)), c + V(p) + V((.01, 0, r * 1.02)), .010, vai('#4a3a1a'), 8)
    nho = nham(paint('#5a2a6e', .25, .4), .5); gieo(wear(ball(.062, (0, 0, 0)), nho), [Matrix.Translation(c + V((.52 + q.uniform(-.13, .13), -.30 + q.uniform(-.13, .13), .20 - .05 * k / 8 + q.uniform(-.03, .06)))) for k in range(18)])
def dua_hau(at):  # cặp dưa hấu dán giấy đỏ
    truoc = set(scene.objects)
    vo = chat('#5fa544', '#3f8436', 2, .28, .05, 0, .5, .5)
    for x, y, g in ((-.42, .02, -8), (.40, -.10, 10)):
        p = at + V((x, y, .37)); wear(ball(.38, p, (1, 1, .98)), vo)
        for k in range(9): a = 2 * math.pi * k / 9; limb([p + V((.384 * math.sin(t) * math.cos(a + .10 * math.sin(9 * t + k)), .384 * math.sin(t) * math.sin(a + .10 * math.sin(9 * t + k)), .377 * math.cos(t))) for t in np.linspace(.18, 2.7, 26)], [.004] + [.015] * 24 + [.004], paint('#17401a', .3, .4))
        limb([p + V((0, 0, .37)), p + V((.03, -.02, .44)), p + V((.10, -.03, .46))], (.022, .016, .012), vai('#7a8a3a'))
        def dan_(): wear(box((.26, .26, .012), (0, 0, 0), (0, 0, math.pi / 4), .003), DO); chu('Lộc' if x > 0 else 'Phúc', (0, 0, .010), .115, VANG_, (0, 0, 0), 'timesbi.ttf', .004)
        n = V((math.sin(math.radians(g)), -.76, .64)).normalized(); t = cum(dan_); m = Matrix.Translation(p + n * .392) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for o in t: o.matrix_world = m @ o.matrix_world
    doi(moi(truoc), k=1.18, goc=at)
def phao(cho_): o = join([tru((0, 0, 0), (0, 0, .13), .027, DO, 14), tru((0, 0, .13), (0, 0, .143), .0275, VANG_, 14)]); gieo(o, [huong(p, d) for p, d in cho_])  # từng quả pháo: (gốc, hướng)
def phao_cuon(at):  # bánh pháo cuộn tròn trên sân
    ds = []
    for k in range(64): a, r = .42 * k ** .88, .10 + .0144 * k ** .94; ds += [(at + V((r * math.cos(a), r * math.sin(a), .035 + .055 * s)), (math.cos(a + 1.1), math.sin(a + 1.1), .2)) for s in (0, 1)]
    phao(ds)

def mat_giua():  # chiếu hoa viền hồi văn, mặt trống đồng, mứt trà lì xì ở bốn góc
    def f():
        a, z = GIUA + .06, SAP + .004; wear(box((2 * a, 2 * a, .02), (0, 0, z), bevel=0), dan('#f3e4b4', '#e6cf92', '#b89a5a')); do_ = dan('#b8231b', '#a01a14', '#5e0c08')
        khung_chieu(a, a - .33, do_, z + .012); khung_chieu(a - .33, a - .38, dan('#e8ac30', '#d4921c', '#8a5a10'), z + .013); khung_chieu(a - .38, a - .42, dan('#2f7d46', '#276a3a', '#123a1c'), z + .014)
        doan = [((.00, .03), (.00, .19)), ((.00, .19), (.17, .19)), ((.17, .19), (.17, .08)), ((.17, .08), (.07, .08)), ((.07, .08), (.07, .13)), ((.00, .03), (.22, .03))]; n = 22; b = (2 * a - .20) / n; o = []
        for i in range(n):
            for (x0, y0), (x1, y1) in doan: o.append(wear(box((abs(x1 - x0) + .016, abs(y1 - y0) + .016, .010), (-a + .10 + i * b + (x0 + x1) / 2, -a + .06 + (y0 + y1) / 2, z + .014), bevel=0), VANG_))
        gieo(join(o), [Matrix.Rotation(math.pi / 2 * k, 4, 'Z') for k in range(4)])
    cheo(cum(f)); y = .14; trong_dong(2.0, SAP + .035, y, '#f0c25a', '#7a3a14'); tru((0, y, SAP), (0, y, SAP + .035), 2.03, paint('#8a5a20', .4, .2, .8), 128); z = SAP + .02
    li_xi((-.16, 2.62 + y, z), 24, .92); li_xi((.17, 2.60 + y, z + .01), -20, .92); li_xi((0, 2.52 + y, z + .025), 2, .92)  # góc xa
    # góc gần: khay mứt sơn mài tám cạnh, hai chén trà
    c, bat = V((0, -2.66 + y, z)), lambda r: [(r * math.cos(math.pi / 8 + math.pi / 4 * k), r * math.sin(math.pi / 8 + math.pi / 4 * k)) for k in range(8)]
    def khoi8(r, z0, z1, m): v = bat(r); return wear(finish(mesh('khay', [(x, y_, z0) for x, y_ in v] + [(x, y_, z1) for x, y_ in v], [tuple(range(8)), tuple(range(8, 16))] + [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)]), .012, False), m)
    def khay():
        khoi8(.46, 0, .10, SON_DO); khoi8(.465, .085, .105, VANG_); khoi8(.43, .09, .108, paint('#5a0c08', .3, .5)); tru((0, 0, .10), (0, 0, .13), .11, SON_DO, 32, .006); torus(.105, .010, (0, 0, .128), m=VANG_)
        for k, h in enumerate(('#f6f0de', '#ff9a24', '#78ac40', '#e8485a', '#8a5a2e', '#ffd64a')):
            a = math.pi / 3 * k; tru((.11 * math.cos(a + math.pi / 6), .11 * math.sin(a + math.pi / 6), .112), (.40 * math.cos(a + math.pi / 6), .40 * math.sin(a + math.pi / 6), .112), .008, VANG_, 8); mu = nham(paint(h, .4, .3), .4)
            gieo(wear(ball(.030, (0, 0, 0), (1.4, .8, .6)), mu), [Matrix.Translation((r * math.cos(b), r * math.sin(b), .118 + q.uniform(0, .035))) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') for r, b in [(q.uniform(.17, .35), a + q.uniform(-.36, .36)) for _ in range(24)]])
    doi(cum(khay), c)
    for x, y_ in ((-.74, -2.30), (.74, -2.30)): o = wear(lathe('chen', [(0, 0, 1), (.08, 0, 1), (.10, .03), (.17, .10), (.19, .17, 1), (.165, .17, 1), (.13, .10), (0, .06, 1)]), SU); o.location = (x, y_ + y, z); torus(.182, .010, (x, y_ + y, z + .166), m=LAM); tru((x, y_ + y, z + .10), (x, y_ + y, z + .135), .148, nham(paint('#c07a1e', .06, .8), .5), 40)
    for s, h, nh, lop in ((-1, '#ff8fb2', NHUY, 2), (1, '#ffcf1f', paint('#e07b12', .5, .1), 1)):  # góc trái cành đào, góc phải cành mai
        g = V((s * 3.02, y, z)); ng = []; li_xi((s * 2.62, .46 + y - .05, z), s * 50, .85); li_xi((s * 2.66, -.36 + y, z), s * 118, .85)
        for d in ((-s, .75, .06), (-s, -.75, .06), (-s, 0, .08)): cay(g, d, .56 if d[1] else .30, .018, 1, go('#6a4630', '#3a2214', (9, 9, 3), .8), ng, .5, 0)
        ms = [huong(V((p.x, p.y, max(p.z, z) + .05)), (q.uniform(-.5, .5), q.uniform(-.7, .3), 1), q.uniform(0, 6.3), q.uniform(.8, 1.15)) for p, _, _ in ng if q.random() < .42]; gieo(hoa(.072, vai(h), nh, lop), ms)
    for h in ('#ff9fbe', '#ffd23a'): gieo(la_cay(.07, .028, vai(h)), [huong(V((r * math.cos(a), r * math.sin(a) + y, SAP + .07)), (q.uniform(-.2, .2), q.uniform(-.2, .2), 1), q.uniform(0, 6.3)) for r, a in [(q.uniform(1.2, 2.3), q.uniform(0, 6.3)) for _ in range(16)]])

# ================= Biển đảo: bàn trên cồn cát giữa biển, nhìn từ trên cao =================
def nui_da(at, R, H, hat):  # đảo đá vôi: vách dựng đứng có khía dọc, cây bám trên đỉnh và gờ đá
    th, t = np.meshgrid(np.linspace(math.pi / 2, math.pi * 2.5, 260), np.linspace(0, 1, 190)); ria = nhieu(th * R * 3.2, t * .5, 1.6, 4, hat); san = nhieu(th * R * 4, t * H * 5, 1.5, 5, hat + 1)
    r = R * np.maximum(0, 1 - t ** 3.4) ** .55 * (.66 + .52 * ria + .22 * (san - .5)) * (1 - .16 * np.exp(-((t - .05) / .035) ** 2)); z = at[2] + H * t * (.86 + .28 * nhieu(np.cos(th) * 1.5 * (1 - t), np.sin(th) * 1.5 * (1 - t), 1.7, 3, hat + 2))
    X, Y = at[0] + r * np.cos(th), at[1] + r * np.sin(th); C = dai(san * .6 + ria * .4, ((.25, '#5f5a4e'), (.45, '#a39b86'), (.70, '#ded5bd'))); C = tron(C, '#3a3a34', np.exp(-((t - .03) / .03) ** 2) * .8); xanh = ss(.52, .60, nhieu(th * R * 3, t * H * 3, 1.3, 3, hat + 3) + .42 * t - .22); C = tron(C, '#4f7f34', xanh); luoi(X, Y, z, C, mat_mau(.9, .2, .5, 16))
    cho_ = np.argwhere((xanh > .6) & (np.sin(th) < .5)); cho_ = cho_[np.random.RandomState(hat).permutation(len(cho_))[:int(190 * R * H)]]
    for h in ('#4f8a34', '#6fa83e', '#34682a'): l = bui(.105, 26, nham(paint(h, .6, .1), .25)); gieo(l, [Matrix.Translation((X[i, j], Y[i, j], z[i, j])) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.7, 1.35), 4) for i, j in cho_[::3 if h[1] != '6' else 2]])
def san_ho(at, h, k=1, kieu=0):
    def f():
        m = chat(h, mix(h, '#ffffff', .6), 14, .7, .5); ng = []
        if kieu: [wear(ball(r, (x, y, .02), (1, 1, .75)), chat(h, mix(h, '#000000', .6), 26, .8, 1)) for r, x, y in ((.13, 0, 0), (.09, .15, .06), (.07, -.10, .11))]
        else:
            for i in range(7): a = 2 * math.pi * i / 7; cay((0, 0, 0), (math.cos(a), math.sin(a), .9), .13, .024, 1, m, ng, .8, .02)
            gieo(wear(ball(.020, (0, 0, 0)), m), [Matrix.Translation(p) for p, _, _ in ng])
    return doi(cum(f), at, (0, 0, q.uniform(0, 360)), k)
def rua(at, goc, k=1):  # rùa biển
    def f():
        da, mai_ = nham(paint('#8a9a4a', .5, .2), .4), chat('#8a6a34', '#4e3a1a', 9, .35, .5, 0, .4, .5); wear(ball(.20, (0, 0, .03), (1.15, .92, .42)), mai_); torus(.205, .018, (0, 0, .03), m=nham(paint('#c9a860', .5, .2), .3), k=(1.13, .92, .8)); wear(ball(.062, (.29, 0, .03), (1.25, .9, .8)), da)
        for a, d, w in ((52, .30, .062), (-52, .30, .062), (145, .17, .045), (-145, .17, .045)): o = la_cay(d, w, da); o.matrix_world = Matrix.Translation((.15 * math.cos(math.radians(a)), .13 * math.sin(math.radians(a)), .03)) @ Matrix.Rotation(math.radians(a), 4, 'Z')
        [limb([(x, y - .13, .108 - abs(x) * .12), (x, y + .13, .108 - abs(x) * .12)], (.006, .006), vai('#d8bc78')) for x, y in ((-.07, 0), (.07, 0))]
    return doi(cum(f), at, (0, 0, goc), k)
def ca_heo(at, goc, k=1):  # cá heo đang nhảy
    def f():
        m = nham(chat('#7f9fb4', '#4a6a84', 2, .22, .02, 0, .5), .5); limb([(-.46, 0, -.12), (-.30, 0, .14), (-.05, 0, .27), (.20, 0, .20), (.36, 0, .02), (.46, 0, -.08)], (.025, .075, .125, .115, .070, .022), m); gieo(la_cay(.20, .06, m), [huong((-.05, 0, .36), (-1, 0, .5), 0, 1), Matrix.Translation((-.45, 0, -.10)) @ Matrix.Rotation(2.2, 4, 'Z'), Matrix.Translation((-.45, 0, -.10)) @ Matrix.Rotation(-2.2, 4, 'Z'), huong((.16, -.10, .16), (.2, -1, .4), 1.2, 1)])
    return doi(cum(f), at, (0, 0, goc), k)
def bien():
    X, Y = canh_luoi(); bo = xa_ban(X, Y, 7) - 3.98 - .44 * (nhieu(X, Y, .9, 3, 5) - .5); nuoc = DAT - .10
    dao = [(*cho(15.5, 20)[:2], .74, 1.85), (*cho(25.5, 13)[:2], .50, 1.0), (*cho(5.5, 9)[:2], .60, 1.2), (*cho(85, 19)[:2], .70, 1.75), (*cho(95, 24)[:2], .46, .85), (*cho(72, 7)[:2], .52, 1.0), (*cho(48, -2)[:2], .62, 1.1), (*cho(90, 2)[:2], .60, 1.3), (*cho(22, -3)[:2], .5, 1.1)]
    vat = [(*cho(10, 57)[:2], .30), (*cho(89, 56)[:2], .22), (*cho(24, 67)[:2], .12)]
    s = np.minimum.reduce([bo] + [np.hypot(X - x, (Y - y)) - r * .86 for x, y, r, _ in dao] + [np.hypot((X - x) * .55, Y - y) - r + .10 for x, y, r in vat]); Z, C = nuoc_bien(s, X, Y, .03, DAT); luoi(X, Y, Z, C, mat_mau(.9, .5, .25, 60, .10))
    for i, (x, y, r, h) in enumerate(dao): nui_da((x, y, nuoc - .06), r, h, 10 + i * 5)
    cheo(cum(sap, '#c89a62', '#8e6436', '#fff6e4')); thuyen_buom((*vat[0][:2], nuoc - .05), 18, 1.02); ghe((*vat[1][:2], nuoc - .03), -14, 1.15); ca_heo((*vat[2][:2], nuoc + .02), 200, .95); ca_heo((*cho(30.5, 64.5)[:2], nuoc - .02), 205, .78); ghe((*cho(77.5, 67)[:2], nuoc - .03), 24, .9, ('#c8752c', '#8e4a18'), ('#2f5f8a',))
    thuyen_buom((*cho(62, 3)[:2], nuoc - .05), -20, .5); dua(cho(27.5, 27), 1.05, (-.30, .05), .80); dua(cho(24.6, 28.8), .80, (-.42, -.05), .72); dua(cho(74, 27.5), 1.0, (.34, .05), .80)
    for sx, sy, r, h, g in ((17.5, 50.6, .13, '#f0762e', 10), (31, 60.5, .11, '#e8504a', 40), (69, 60.2, .13, '#f0762e', 0), (84.5, 49.4, .10, '#d8486a', 20)): sao_bien(cho(sx, sy) + V((0, 0, -.01)), r, h, g)
    for sx, sy in ((22.5, 54.2), (39, 65.6), (62.5, 64.6), (79, 53.6), (36, 21.6), (66, 23)): p = cho(sx, sy); limb([p + V((r * math.cos(a), r * math.sin(a), .03 + .5 * (.07 - r))) for a, r in [(j * .55, .070 * (1 - j / 20)) for j in range(19)]], [.026 * (1 - j / 22) for j in range(19)], chat('#ffe9d2', '#d8a27c', 16, .4, .2))
    chim = [manh([(0, .05, 0), (0, -.06, 0), (s * .16, .03, .07), (s * .34, -.05, .03), (s * .15, -.05, .06)], [(0, 1, 4, 2), (2, 4, 3)], (vai('#ffffff'),), [0, 0]) for s in (-1, 1)]; ms = [Matrix.Translation(cho(a, b, 1.2)) @ Matrix.Rotation(q.uniform(-.8, .8), 4, 'Z') @ Matrix.Scale(k, 4) for a, b, k in ((36, 6, .8), (40, 9.5, .6), (91, 38, .8), (6, 45, .7), (94, 34, .55))]; [gieo(c, ms) for c in chim]
    # giữa bàn: phá nước cạn trong viền cát, trống đồng gỉ xanh
    a, y = GIUA + .06, .14; X, Y = giua_luoi(a); s = 2.22 + .14 * (nhieu(X, Y, 1.6, 3, 9) - .5) - xa_ban(X, Y - .08, 4); Z, C = nuoc_bien(s, X, Y, .02, SAP + .06); luoi(X, Y, np.maximum(Z, SAP + .004), C, mat_mau(.9, .5, .25, 60, .10)); thung = dan('#e2c488', '#c8a464', '#7a5a2c', .05, .03); cheo(cum(lambda: [limb([(-a * c - a * s_, -a * s_ + a * c, 0), (a * c - a * s_, a * s_ + a * c, 0)], (.045, .045), thung) for c, s_ in ((1, 0), (0, 1), (-1, 0), (0, -1))]), SAP + .03); trong_dong(1.88, SAP + .07, y, '#e8c87a', '#1f6f68'); tru((0, y, SAP), (0, y, SAP + .07), 1.91, paint('#3f7f74', .5, .1, .5), 128); z = SAP + .02
    for x, y_, h, k, kieu in ((-2.36, .30, '#ff6f8f', 1, 0), (-2.52, -.02, '#ffa03a', .8, 0), (-2.28, -.24, '#b06ae0', .8, 1), (2.36, .26, '#ff8a3a', 1, 0), (2.50, -.08, '#e85a9a', .85, 0), (.34, 2.30, '#ff6f8f', .8, 0), (-.36, 2.28, '#b06ae0', .8, 1), (0, 2.46, '#ffa03a', .75, 0), (.42, -2.34, '#ff7a5a', .85, 0), (-.40, -2.36, '#f0b03a', .85, 1)): san_ho((x, y_ + y, z), h, k, kieu)
    rua((-1.62, -1.36 + y, z + .03), 205, .95); rua((1.66, 1.30 + y, z + .03), 25, .85)
    for i, (x, y_, g) in enumerate(((1.55, -1.52, 160), (1.80, -1.32, 150), (1.70, -1.66, 170), (-1.55, 1.50, -20), (-1.78, 1.34, -10), (.10, -2.48, 80))): ca((x, y_ + y, z + .05), g, paint(('#ffb020', '#3a8af0', '#ff6a2a')[i % 3], .3, .5), paint('#ffffff', .4), .9)
    for x, y_, r, h in ((-3.12, .08, .13, '#f0762e'), (3.14, .12, .13, '#e8504a'), (.05, 3.02, .12, '#f0762e'), (.10, -3.02, .13, '#d8486a')): sao_bien((x, y_ + y - .06, SAP + .05), r, h, q.uniform(0, 72))
    sky('#cfe6ff', .52); lamp('SUN', (-6, -1.2, 7), (0, 0, 0), 3.3, (1, .94, .82), .04)

# ================= Phố cổ đêm đèn lồng: bến gỗ trên sông, dãy nhà vàng phía sau =================
LONG_DEN = ('#ff1e0c', '#ff9a0c', '#ff2f98', '#ff5a08', '#35c81e', '#1f8cff')
def nha_pho(x, w, cao, h, y, m_ngoi, go_, kinh):  # nhà phố hai tầng: tường vàng, cửa ván, ban công, hai lớp mái
    z = DAT; tuong = chat(h, mix(h, '#5a3a14', .72), 2.2, .92, .5, 0, 0, .15); wear(box((w - .03, .6, cao), (x, y + .30, z + cao / 2), bevel=.012), tuong)
    wear(box((w * .80, .02, .50), (x, y - .005, z + .27), bevel=0), kinh); [wear(box((.035, .05, .54), (x + w * .80 * (i / 6 - .5), y - .02, z + .27), bevel=.004), go_) for i in range(7)]; wear(box((w * .86, .06, .05), (x, y - .02, z + .54), bevel=.006), go_)
    [wear(box((w * .265, .04, .18), (x + w * .267 * i, y - .025, z + .09), bevel=.006), go_) for i in (-1, 1)]
    mai_ngoi(x - w / 2 + .04, int((w - .08) / .172), 3, y - .30, z + .60, math.radians(27), m_ngoi, go_)
    for s in (-1, 1):  # cửa sổ tầng trên
        cx = x + s * w * .23; wear(box((.24, .02, .32), (cx, y - .005, z + .98), bevel=0), kinh); [wear(box((.020, .03, .32), (cx + d, y - .015, z + .98), bevel=0), go_) for d in (-.12, -.04, .04, .12)]; wear(box((.27, .03, .022), (cx, y - .015, z + .98), bevel=0), go_)
        for t in (-1, 1): wear(box((.12, .02, .33), (cx + t * .185, y - .02, z + .98), (0, 0, t * .35), .004), paint('#2f5a48', .6, .1))
    mai_ngoi(x - w / 2 - .02, int((w + .06) / .172), 10, y - .20, z + cao, math.radians(31), m_ngoi, go_)
    for s in (-1, 1): wear(box((.05, 1.3, .16), (x + s * (w / 2 - .01), y + .36, z + cao + .40), (math.radians(31), 0, 0), .012), tuong)
def hoa_dang(ds):  # hoa đăng thả trên sông: cánh giấy hồng, nến sáng ở giữa
    o = sen(nham(sang('#ff5a90', .42), .3), sang('#ffc34a', 7), .19); gieo(o, [Matrix.Translation(p) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(k, 4) for p, k in ds])
def pho():
    nuoc = -.98; X, Y = canh_luoi(860, 1180); song = nhieu(X * .55, Y * 1.9, 2.0, 5, 3); C = dai(nhieu(X, Y, .5, 3, 4), ((.2, '#0a2444'), (.8, '#17466c'))); luoi(X, Y, nuoc + .060 * (song - .5), np.dstack((C, np.ones(X.shape))), mat_mau(.5, .75, 0, 30, .045))
    da, go_, m_ngoi = chat('#8f8878', '#5c564a', 5, .9, .8, .16), go('#6a3e22', '#3a1e0e', (5, 5, .8), .55), chat('#8a4a34', '#4e2a1e', 3, .9, .6, .35)
    kinh = sang('#ff9a2e', 1.25); y0 = 4.42
    gieo(wear(box((.52, .24, .185), (0, 0, 0), bevel=.022), da), [Matrix.Translation((-5.7 + i * .535 + (r % 2) * .26, y0 + .10, DAT - .10 - r * .195)) for i in range(23) for r in range(3)])
    gieo(wear(box((.40, .29, .06), (0, 0, 0), bevel=.012), chat('#7d7466', '#544c40', 5, .9, .7, .2)), [Matrix.Translation((-5.7 + i * .41 + (r % 2) * .2, y0 + .16 + r * .30, DAT - .03)) for i in range(29) for r in range(4)]); wear(box((12, 3, .5), (0, y0 + 1.6, DAT - .32), bevel=0), da)
    x = -5.75
    for i, (w, cao, h) in enumerate(((1.72, 1.34, '#e0a030'), (1.55, 1.20, '#d98f28'), (1.72, 1.42, '#e8b04a'), (1.72, 1.28, '#d8942c'), (1.55, 1.40, '#e2a436'), (1.72, 1.22, '#dc9a30'), (1.72, 1.36, '#e6ac44'))): nha_pho(x + w / 2, w, cao, h, 5.22, m_ngoi, go_, kinh); x += w
    mai_ngoi(-5.8, 68, 14, 6.45, 1.05, math.radians(31), m_ngoi, go_); wear(box((14, .1, 6), (0, 8.4, 0), bevel=0), vai('#0a1428'))
    den = [nham(sang(h, 1.15), .3) for h in LONG_DEN]; k = 0  # dây đèn lồng giăng ngang phố
    cot = (-5.3, -2.75, 2.75, 5.3); [tru((c, y0 + .22, DAT), (c, y0 + .22, .72), .035, go_, 12) for c in cot]
    for a, b in ((-5.3, -2.75), (-2.75, 2.75), (2.75, 5.3)):
        n = 4 if b - a < 3 else 9; f = lambda t: V((a + (b - a) * t, y0 + .20, .70 - .30 * 4 * t * (1 - t) * (.7 if n < 5 else 1))); limb([f(j / 16) for j in range(17)], [.008] * 17, MUC)
        for j in range(n): den_long(f((j + .5) / n), .105, den[k % 6], DO); k += 1
    x = -5.75
    for i, w in enumerate((1.72, 1.55, 1.72, 1.72, 1.55, 1.72, 1.72)): [den_long((x + w * t, 4.86, .02), .085, den[(i * 2 + j) % 6], DO) for j, t in enumerate((.22, .78))]; x += w
    # bến gỗ: ván ghép, cọc buộc dây thừng, đèn lồng đứng
    def ben():
        a, r_ = 3.98, .235; n = int(2 * a / r_); v = go('#8a5c38', '#4e2e18', (6, .7, 5), .7)
        gieo(wear(box((r_ - .014, 2 * a, .07), (0, 0, 0), bevel=.010), chat('#7e5434', '#4a2c18', 2.4, .75, .6, .26)), [Matrix.Translation((-a + (i + .5) * r_, 0, -.035 + q.uniform(-.005, .005))) for i in range(n)])
        for s in (0, 1, 2, 3): o = wear(box((2 * a, .10, .16), (0, -a + .02, -.13), bevel=.02), v); bpy.context.view_layer.update(); o.matrix_world = Matrix.Rotation(math.pi / 2 * s, 4, 'Z') @ o.matrix_world
        coc = [V((-a + .10, a - i * (2 * a - .2) / 6 - .1, 0)) for i in range(7)] + [V((-a + .1 + i * (2 * a - .2) / 6, -a + .10, 0)) for i in range(1, 7)]
        for p in coc: tru(p + V((0, 0, -.6)), p + V((0, 0, .30)), .055, v, 20, .012); [torus(.060, .014, p + V((0, 0, z)), m=vai('#d8c08a')) for z in (.20, .225)]
        for p, p2 in zip(coc, coc[1:]): limb([p.lerp(p2, t) + V((0, 0, .21 - .13 * 4 * t * (1 - t))) for t in np.linspace(0, 1, 9)], [.018] * 9, dan('#d8c08a', '#b89a5e', '#7a5c30', .04, .02))
        for x, y_ in ((-a + .10, -a + .10), (-a + .10, a - .1), (a - .1, -a + .1)):
            tru((x, y_, 0), (x, y_, .98), .024, MUC, 12); limb([(x, y_, .96), (x + .10, y_ + .10, 1.04), (x + .20, y_ + .20, .96)], (.018,) * 3, MUC); den_long((x + .20, y_ + .20, .97), .15, den[0], VANG_)
    cheo(cum(ben), DAT + .035); cheo(cum(sap, '#7a3a1c', '#421a0a', '#f2dca6'))
    hoa_dang([(V((*cho(a, b, nuoc)[:2], nuoc + .02)), k) for a, b, k in ((4, 55, 1.2), (20, 59.5, 1.0), (12.5, 50.5, .85), (28, 68, 1.25), (6, 68, 1.0), (72, 68.5, 1.2), (82, 61, 1.0), (93, 53, 1.15), (97, 65, 1.0), (88, 69.5, .85), (4, 25, .8), (12, 21.5, .7), (21, 24.5, .8), (15, 30, .9), (30, 20.8, .65), (70, 21, .65), (79, 25, .8), (87, 21.5, .7), (96, 26, .85), (89, 31, .9), (36, 18.6, .55), (64, 18.8, .55))])
    ghe((*cho(12, 61, nuoc)[:2], nuoc - .03), 16, 1.25, ('#6a4a2c', '#3e2816'), ('#7a3a8a',), True, den[0]); ghe((*cho(90, 61.5, nuoc)[:2], nuoc - .03), -20, .95, ('#5a3e26', '#352213'), ('#b0382c', '#e8dcc0'), False, den[1]); ghe((*cho(7, 32, nuoc)[:2], nuoc - .03), 34, .8, ('#5a3e26', '#352213'), ('#2f5a8a',), False, den[2])
    # giữa bàn: hồ sen trong kè đá, trống đồng vàng
    a, y = GIUA + .06, .14; X, Y = giua_luoi(a, 460); luoi(X, Y, SAP + .012 + .016 * (nhieu(X, Y, 2.6, 4, 6) - .5), np.dstack((dai(nhieu(X, Y, .8, 3, 2), ((.2, '#0a2238'), (.8, '#124058'))), np.ones(X.shape))), mat_mau(.5, .7, 0, 30, .05))
    def ke():
        for r_, day, z, n in ((.16, .15, .045, 15), (.40, .13, .020, 14)):
            b = (a - r_ + .12) * 2 / n; gieo(wear(box((b - .012, .22, day), (0, 0, 0), bevel=.018), da), [Matrix.Rotation(math.pi / 2 * s, 4, 'Z') @ Matrix.Translation((-(a - r_ + .12) + (i + .5) * b, -a + r_ - .02, SAP + z)) for s in range(4) for i in range(n)])
    cheo(cum(ke)); trong_dong(1.92, SAP + .05, y, '#f4c85e', '#4a2a10'); tru((0, y, SAP), (0, y, SAP + .05), 1.95, paint('#7a4e1c', .4, .2, .8), 128); z = SAP + .035
    la_ = nham(chat('#3f8a4a', '#22603a', 4, .4, .3, .1, .3), .4)
    for x, y_, r, g in ((-2.44, .26, .19, 0), (-2.70, .02, .16, 90), (-2.40, -.24, .17, 200), (2.44, .26, .19, 180), (2.70, .00, .16, 40), (2.42, -.24, .17, 300), (.30, 2.42, .18, 60), (-.28, 2.46, .16, 150), (.02, 2.66, .14, 10), (.36, -2.40, .18, 250), (-.34, -2.44, .17, 330), (.02, -2.66, .14, 90)): la_sen((x, y_ + y, z), r, la_, g)
    gieo(sen(paint('#ff8fb8', .45, .2), paint('#ffd24a', .5), .17), [Matrix.Translation((x, y_ + y, z + .01)) @ Matrix.Scale(k, 4) for x, y_, k in ((-2.56, .06, 1.1), (2.56, .02, 1.1), (.04, 2.50, 1.0), (-.02, -2.50, 1.05))])
    for x, y_, g in ((-1.62, 1.42, 40), (1.60, 1.46, 150), (-1.60, -1.44, -40), (1.66, -1.40, 200), (1.44, -1.62, 215)): ca((x, y_ + y, z), g, paint('#fff4ea', .3, .5), paint('#f0501c', .3, .5), 1.15)
    hoa_dang([(V((x, y_ + y, z)), .62) for x, y_ in ((-2.12, .74), (2.14, .72), (-2.10, -.78), (2.12, -.76))])
    sky('#34549c', .62); lamp('SUN', (5, 2, 7), (0, 0, 0), .8, (.62, .74, 1), .04); lamp('AREA', (-3.5, -2.5, 6.5), (0, 0, 0), 680, (1, .82, .58), 3); lamp('AREA', (4.5, -4.0, 5.5), (.5, 0, 0), 380, (1, .76, .50), 3)
    for x in (-4.2, -1.4, 1.4, 4.2): lamp('AREA', (x, 4.0, .85), (x, 5.3, .1), 26, (1, .74, .42), 1.0)

# ================= Ruộng bậc thang: bàn trên bờ cỏ giữa sườn đồi =================
def khom(cao, w, n, m):  # khóm lúa: n lá mảnh toả ra
    v, f = [], []
    for i in range(n): a = 2 * math.pi * i / n + q.uniform(-.3, .3); r = cao * q.uniform(.22, .55); h = cao * q.uniform(.75, 1.05); c, s = math.cos(a), math.sin(a); k = len(v); v += [(-s * w, c * w, 0), (s * w, -c * w, 0), (c * r * .6 - s * w, s * r * .6 + c * w, h * .75), (c * r * .6 + s * w, s * r * .6 - c * w, h * .75), (c * r * 1.35, s * r * 1.35, h * .92)]; f += [(k, k + 1, k + 3, k + 2), (k + 2, k + 3, k + 4)]
    return manh(v, f, (m,), [0] * len(f))
def nha_san(at, goc=0, k=1):  # nhà sàn vách nứa, mái gianh
    def f():
        go_, nua, gianh = go('#7a5232', '#4a2e18', (5, 5, 1), .75), dan('#d8b878', '#c09a58', '#6a4a24', .05, .16), chat('#b8955a', '#7e6034', 9, .95, 1)
        [tru((x, y, 0), (x, y, .36), .028, go_, 12) for x in (-.52, -.17, .17, .52) for y in (-.32, .32)]; wear(box((1.24, .86, .04), (0, 0, .37), bevel=.008), go_); wear(box((1.0, .60, .36), (0, .06, .57), bevel=.004), nua); wear(box((.17, .02, .28), (.18, -.245, .54), bevel=.004), vai('#3a2414')); wear(box((.17, .02, .14), (-.20, -.245, .60), bevel=.004), vai('#3a2414'))
        [limb([(x, -.42, .38), (x, -.42, .52)], (.010, .010), go_) for x in np.linspace(-.6, .6, 9)]; limb([(-.6, -.42, .52), (.6, -.42, .52)], (.012, .012), go_); [tru((.46 + s * .07, -.44, .36), (.46 + s * .07, -.70, 0), .012, go_, 8) for s in (-1, 1)]; [tru((.38, -.44 - .26 * t, .36 * (1 - t)), (.54, -.44 - .26 * t, .36 * (1 - t)), .010, go_, 8) for t in (.2, .45, .7, .92)]
        for i in range(6): t = i / 6; a, b, z = .82 - .50 * t, .62 - .56 * t, .66 + .62 * t; h = .15; n = 72; pt = [(x, y) for x, y in ([(-a + 2 * a * j / 24, -b) for j in range(24)] + [(a, -b + 2 * b * j / 12) for j in range(12)] + [(a - 2 * a * j / 24, b) for j in range(24)] + [(-a, b - 2 * b * j / 12) for j in range(12)])]; wear(mesh('mai', [(x, y, z - q.uniform(0, .035)) for x, y in pt] + [(x * (1 - .16 / a), y * (1 - .16 / b), z + h) for x, y in pt], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n, 2 * n))]), gianh)
        tru((-.34, 0, 1.31), (.34, 0, 1.31), .045, gianh, 16); [tru((s * .34, 0, 1.27), (s * .42, 0, 1.42), .014, go_, 8) for s in (-1, 1)]
    return doi(cum(f), at, (0, 0, goc), k)
def trau(at, goc=0, k=1):
    def f():
        da, sung = nham(chat('#5a5048', '#3a322c', 6, .8, .5), .2), nham(paint('#2a2420', .4, .2), .4); blob([ball(.20, (0, 0, .34), (1.55, .80, .86)), ball(.17, (.22, 0, .38), (1.0, .82, .95)), ball(.17, (-.22, 0, .36), (1.0, .85, .95)), ball(.10, (.40, 0, .40), (1.3, .75, .85)), ball(.095, (.53, 0, .36), (1.5, .72, .75))], .018, 4, da)
        [limb([(x, y, .30), (x + .01, y, .15), (x, y, 0)], (.060, .036, .040), da) for x in (-.24, .22) for y in (-.09, .09)]; limb([(-.38, 0, .42), (-.44, .01, .28), (-.42, .02, .14)], (.018, .012, .020), da)
        for s in (-1, 1): limb([(.46, s * .05, .44), (.44, s * .17, .47), (.34, s * .24, .52), (.22, s * .22, .56)], (.026, .024, .017, .005), sung); wear(ball(.045, (.42, s * .11, .40), (.5, 1.3, .7)), da)
    return doi(cum(f), at, (0, 0, goc), k)
def co(at, goc=0, k=1):  # con cò
    def f(): m = vai('#ffffff'); wear(ball(.075, (0, 0, .24), (1.6, .85, .9)), m); limb([(.09, 0, .27), (.17, 0, .33), (.12, 0, .41), (.17, 0, .47)], (.030, .020, .017, .022), m); limb([(.17, 0, .47), (.28, 0, .45)], (.014, .003), vai('#e8a020')); [limb([(s * .02, s * .02, .20), (s * .02, s * .02, 0)], (.008, .008), vai('#2a2420')) for s in (-1, 1)]; gieo(la_cay(.14, .045, m), [Matrix.Translation((-.06, 0, .25)) @ Matrix.Rotation(math.pi, 4, 'Z')])
    return doi(cum(f), at, (0, 0, goc), k)
def vit(at, goc=0, k=1, h='#fff6dc'):
    def f(): m = vai(h); wear(ball(.085, (0, 0, .05), (1.5, .95, .75)), m); wear(ball(.050, (.12, 0, .15)), m); limb([(.08, 0, .06), (.12, 0, .13)], (.045, .036), m); wear(ball(.022, (.175, 0, .145), (1.6, 1, .5)), vai('#f0901c')); gieo(la_cay(.09, .035, m), [Matrix.Translation((-.10, 0, .08)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(-.5, 4, 'Y')])
    return doi(cum(f), at, (0, 0, goc), k)
def cay_tan(at, cao, r, h=('#5f9a3a', '#7fb84a')):  # cây tán tròn
    at = V(at); limb([at, at + V((.03, 0, cao * .5)), at + V((0, 0, cao))], (.07, .05, .035), go('#7a5a3a', '#4a3420', (6, 6, 3), .85))
    for i, c in enumerate(h): l = bui(r * .42, 80, nham(paint(c, .6, .1), .25), .32, .46); gieo(l, [Matrix.Translation(at + V((r * .72 * math.cos(a) * s, r * .72 * math.sin(a) * s, cao + r * .55 * u))) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') for a, s, u in [(q.uniform(0, 6.3), q.uniform(.2, 1), q.uniform(-.5, .9)) for _ in range(17)]])
def ruong():
    bac = .14
    def dat_doi(X, Y):  # độ cao sườn đồi chia bậc; trả về độ cao, số bậc, phần lẻ trong bậc
        H = .20 * (Y + .6) + 1.05 * (nhieu(X, Y, .30, 2, 21) - .5) + .16 * (nhieu(X, Y, 1.0, 2, 22) - .5) + .10 * np.abs(X) * ss(1, 6, Y); H = H * ss(3.7, 6.3, xa_ban(X, Y, 8)); L = H / bac; t = np.floor(L); f = L - t; return bac * t, t, f
    X, Y = canh_luoi(1080, 1480); z0, t, f = dat_doi(X, Y); xa = xa_ban(X, Y, 8) + .22 * (nhieu(X, Y, .8, 3, 8) - .5); gan = 1 - ss(3.98, 4.20, xa); n1, n2 = nhieu(X, Y, 3, 4, 1), nhieu(X, Y, 14, 3, 2)
    loai = np.floor(nhieu(X * .9, t * 1.7, .55, 1, 33) * 7.3 + t * 1.37) % 5  # 0, 3: lúa xanh; 1: lúa chín; 2: ruộng nước; 4: mạ non
    vach, bo = ss(.86, .97, f), (1 - ss(.05, .09, f)); Z = DAT + z0 + bac * vach + .028 * bo; nuoc = np.isin(loai, (2, 4)) & (f > .09) & (f < .86)
    C = np.select([loai[..., None] == 1, nuoc[..., None]], [dai(n1, ((.2, '#b08a24'), (.8, '#d8b43c'))), dai(n1, ((.2, '#4f8296'), (.8, '#8fbccb')))], dai(n1, ((.2, '#3f6a20'), (.8, '#5f8f2c')))); C = tron(C, '#5c4422', vach * (.55 + .5 * n2)); C = tron(C, '#6f9a34', np.maximum(bo, .55 * vach * (n1 > .5)) * (.6 + .5 * n2))
    co_ = dai(n1 * .5 + n2 * .5, ((.25, '#5a8a2c'), (.75, '#86b244'))); C = C + (co_ - C) * gan[..., None]; Z = Z * (1 - gan) + (DAT + .012 * (n2 - .5)) * gan; luoi(X, Y, Z, np.dstack((C, nuoc * (1 - gan))), mat_mau(.95, .35, .5, 40, .06))
    # rải lúa lên từng thửa
    b = .074; gx, gy = np.meshgrid(np.arange(-5.4, 5.4, b), np.arange(-5.5, 9.4, b)); R = np.random.RandomState(4); gx, gy = gx + R.uniform(-.026, .026, gx.shape), gy + R.uniform(-.026, .026, gy.shape); z0, t, f = dat_doi(gx, gy); xa = xa_ban(gx, gy, 8) + .22 * (nhieu(gx, gy, .8, 3, 8) - .5); lo = np.floor(nhieu(gx * .9, t * 1.7, .55, 1, 33) * 7.3 + t * 1.37) % 5
    tot, k = (f > .11) & (f < .84) & (xa > 4.16), np.arange(gx.size).reshape(gx.shape)
    def trong_lua(chon, o): gieo(o, [Matrix.Translation((x, y, DAT + z)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.8, 1.2), 4) for x, y, z in zip(gx[chon], gy[chon], z0[chon])])
    trong_lua(tot & np.isin(lo, (0, 3)) & (k % 2 == 0), khom(.17, .0085, 6, vai('#7fc03c'))); trong_lua(tot & np.isin(lo, (0, 3)) & (k % 2 == 1), khom(.16, .0085, 6, vai('#5a9c2c'))); trong_lua(tot & (lo == 1), khom(.17, .0095, 6, vai('#e8c040'))); trong_lua(tot & (lo == 4) & (k % 3 == 0), khom(.11, .0065, 5, vai('#a4d84c')))
    vien = (xa > 3.55) & (xa < 4.12) & (R.rand(*gx.shape) < .55); gieo(khom(.09, .008, 5, vai('#8cc04a')), [Matrix.Translation((x, y, DAT)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.6, 1.2), 4) for x, y in zip(gx[vien], gy[vien])])
    for h in ('#ffffff', '#ffd83a', '#e86aa8'): gieo(hoa(.036, vai(h), NHUY), [huong((x, y, DAT + .075), (q.uniform(-.3, .3), q.uniform(-.7, 0), 1), q.uniform(0, 6)) for x, y in zip(gx[vien], gy[vien]) if q.random() < .035])
    def dat_len(sx, sy):  # chỗ đứng trên sườn đồi hiện ở (sx, sy)
        z = DAT
        for _ in range(12): p = cho(sx, sy, z); z = z * .5 + .5 * (DAT + float(dat_doi(np.array([[p.x]]), np.array([[p.y]]))[0][0, 0]))
        return V((p.x, p.y, z))
    nha_san(dat_len(13, 20), 14, 1.25); nha_san(dat_len(88, 17.5), -16, 1.2); nha_san(dat_len(33, -.5), 6, .95); cay_tan(dat_len(4, 24), .62, .52); cay_tan(dat_len(23.5, 14), .55, .46); cay_tan(dat_len(76, 12), .60, .48); cay_tan(dat_len(97, 26), .55, .46, ('#6a9a34', '#93bf4c')); cay_tan(dat_len(62, 1), .5, .42); dua(dat_len(20, 24), 1.05, (.10, 0), .62); dua(dat_len(80, 23), 1.0, (-.10, 0), .60)
    trau(dat_len(11, 60), 20, 1.35); nguoi_non(dat_len(17.5, 56), '#2f5f9a', 40, 1.25); trau(dat_len(88, 61), 200, 1.3); nguoi_non(dat_len(81, 65.5), '#a8322a', -30, 1.25, 38); nguoi_non(dat_len(74.5, 68.5), '#5a3a8a', 20, 1.25, 42); nguoi_non(dat_len(94.5, 52.5), '#e8dcc0', 150, 1.2)
    for a, b_, g, k_ in ((22, 65.5, 20, 1.1), (27.5, 68, 160, 1.0), (4, 50.5, 0, 1.0), (96, 45.5, 200, 1.0), (70, 20.5, 180, .85)): co(dat_len(a, b_), g, k_)
    rom = chat('#e6c060', '#c4963a', 26, .95, .7); [doi(cum(lambda: wear(lathe('rom', [(0, 0, 1), (.30, 0, 1), (.33, .14), (.26, .34), (.12, .52), (.02, .62), (0, .62)]), rom)), dat_len(*p), k=k_) for p, k_ in (((27, 21), .95), ((71.5, 15.5), .8))]
    cheo(cum(sap, '#8e5c34', '#54301a', '#f2e4c0'))
    # giữa bàn: thửa ruộng vừa cấy trong bờ cỏ, trống đồng rêu
    a, y = GIUA + .06, .14; X, Y = giua_luoi(a); xa = xa_ban(X, Y, 14); n1, n2 = nhieu(X, Y, 3, 4, 1), nhieu(X, Y, 14, 3, 2); w = 1 - ss(a - .36, a - .30, xa + .08 * (n1 - .5)); C = dai(n1 * .5 + n2 * .5, ((.25, '#5a8a2c'), (.75, '#8ab848'))); C = tron(C, '#6a4c28', np.exp(-((xa - a + .33) / .035) ** 2) * .9); C = C * (1 - w[..., None]) + dai(n1, ((.2, '#86abb8'), (.8, '#bcd6dc'))) * w[..., None]
    luoi(X, Y, SAP + .008 + .062 * (1 - w) + .010 * (n2 - .5) * (1 - w), np.dstack((C, w)), mat_mau(.95, .4, .4, 40, .06)); trong_dong(1.90, SAP + .05, y, '#d8c264', '#33521f'); tru((0, y, SAP), (0, y, SAP + .05), 1.93, paint('#5a6a2c', .5, .1, .5), 128)
    ma, co_v = [], []
    for i in range(-30, 31):
        for j in range(-30, 31):
            u, v_ = i * .165, j * .165; p = V(((u - v_) / math.sqrt(2), (u + v_) / math.sqrt(2), 0)); m_ = max(abs(u), abs(v_))
            if m_ < a - .42 and (p.xy - V((0, y)).xy).length > 2.02: ma.append(Matrix.Translation((p.x + q.uniform(-.015, .015), p.y + q.uniform(-.015, .015), SAP)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.85, 1.15), 4))
    gieo(khom(.15, .0085, 6, vai('#8fd044')), ma)
    for _ in range(520): d, e = q.uniform(-a + .05, a - .05), a - q.uniform(.04, .28); s = q.randrange(4); u, v_ = ((d, e), (d, -e), (e, d), (-e, d))[s]; co_v.append(Matrix.Translation(((u - v_) / math.sqrt(2), (u + v_) / math.sqrt(2), SAP + .06)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.6, 1.1), 4))
    gieo(khom(.075, .008, 5, vai('#92c44c')), co_v); gieo(hoa(.036, vai('#ffffff'), NHUY), [m_ @ Matrix.Translation((.02, 0, .07)) for m_ in co_v[::16]]); gieo(hoa(.036, vai('#ffd83a'), NHUY), [m_ @ Matrix.Translation((.02, 0, .07)) for m_ in co_v[5::16]])
    for i, (x, y_, g) in enumerate(((-2.40, .10, 10), (-2.66, -.06, 5), (-2.42, -.26, 20), (2.40, .20, 170), (2.68, .04, 185))): vit((x, y_ + y, SAP + .01), g, .95, '#fff6dc' if i % 2 == 0 else '#e8b84a')
    non = lambda x, y_: doi(cum(lambda: wear(lathe('non', [(.24, 0, 1), (.23, .006, 1), (0, .16, 1), (0, .15, 1), (.22, 0, 1)], 48), dan('#f4e2b4', '#e8d096', '#b8975a', .05, .02))), (x, y_ + y, SAP + .08), (8, 0, 0)); non(.24, 2.62); non(-.26, 2.60); non(.02, -2.62)
    sky('#cfe4ff', .70); lamp('SUN', (-6, -1.2, 6), (0, 0, 0), 3.7, (1, .90, .72), .05)

BO = {f.__name__: f for f in (bien, pho, ruong, tet)}
if __name__ == '__main__':
    assert set(want) <= set(BO), f'tên lạ: {set(want) - set(BO)}'
    rong = int(os.environ.get('RONG', 1400))  # đủ nét cho điện thoại 3x (rộng khoảng 1200 điểm ảnh) và máy tính; to hơn thì mạng yếu chờ lâu mới hiện. RONG=700 để xem nháp cho nhanh
    for ten in want or BO:  # ruộng nhiều lá nhỏ nên nén mạnh hơn. Khung 100 × 83,3cqw, tâm bàn ở 57% chiều cao: đủ cho màn điện thoại, màn máy tính thì cắt bớt mép trên
        wipe(); t0 = time.time(); BO[ten](); print(f'DUNG {ten} {time.time() - t0:.0f}s', len(scene.objects)); cam.data.shift_y = .0583; chup(f'typhu/hinh/nen/{ten}.webp', rong, round(rong / 1.2), 10, 35, 70 if ten == 'ruong' else 82); print('XONG', ten)
