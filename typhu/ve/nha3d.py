# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Nhà riêng của từng nhân vật, 5 cấp × 6 màu người chơi × 2 hướng cổng (đuôi -p: quay sang phải), ra typhu/hinh/nha/<nhân vật>-<cấp>-<màu>[-p].webp. Cần Blender 5.3 và Node; mượn đồ nghề của dung3d.py, nen3d.py:
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nha3d.py                       mọi nhân vật
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nha3d.py -- ba-cu chu-teu/3     cả bộ của Bà cụ, cấp 3 của Chú Tễu
# Đặt biến môi trường MAU=0 để chỉ xuất một màu, HUONG=-p để chỉ xuất hướng cổng sang phải, NHAP=1 để xuất nhanh khi xem nháp. Xuất xong thì tăng PIC_V trong typhu/main.js.
import os, random, re, sys
sys.dont_write_bytecode = True
HERE_ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE_)
from dung3d import *

# Khung ảnh như nhà cũ: 104×154, tâm ô ở (52, 122), ô rộng 100. Ở đây ô là hình vuông cạnh 2 quanh gốc toạ độ, mặt tiền quay về -Y (trên màn hình là mặt trái), +X là mặt phải.
CAO_CAP = [0, *(h / (DON_VI * C35) for h in (46, 64, 80, 95, 112))]  # đỉnh nhà từng cấp, khớp ROOF trong main.js: ai xây cấp nào cũng cao như nhau
MAU_CHU = [m.group(0) for m in re.finditer(r'#[0-9a-f]{6}', open(os.path.join(HERE_, '..', '..', 'shared', 'avatars.js'), encoding='utf8').read().split('AVATAR_COLORS = [')[1].split(']')[0])][:6]

# ================= Vật liệu mang màu người chơi =================
CHU = []  # (chỗ ghi màu, cách pha từ màu chủ)
def to_mau(h):
    for o, pha in CHU: setattr(o, 'color' if hasattr(o, 'color') else 'default_value', (*lin(rgb(pha(h))), 1))
def son_chu(pha=lambda h: h, rough=.40, coat=.4): m = paint('#ffffff', rough, coat); CHU.append((bsdf(m).inputs['Base Color'], pha)); return m
def ngoi_chu():  # ngói men màu chủ, mỗi viên đậm nhạt khác nhau
    m = chat('#ffffff', '#888888', 3, .62, .35, .24, .05, .3); a, b = next(n for n in m.node_tree.nodes if n.type == 'VALTORGB').color_ramp.elements; CHU.extend(((a, lambda h: mix(h, '#1a0c06', .66)), (b, lambda h: mix(h, '#ffffff', .94)))); return m
def xuat_mau(ten):  # chụp cảnh đang dựng theo từng màu người chơi; ten(màu) là tên file. Mỗi màu hai hướng: cổng quay sang trái, và đuôi -p cổng quay sang phải cho cạnh 2, 4 của bàn
    obs = [o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT')]; doi(obs, rot=(0, 0, -45)); lat = Matrix.Scale(-1, 4, (1, 0, 0))
    sky('#dfe8ff', .52); lamp('SUN', (-6, -2.2, 8), (0, 0, 0), 2.5, (1, .94, .84), .06); lamp('AREA', (4, -6, 3), (0, 0, 1), 150, (.90, .94, 1), 4); scene.render.use_persistent_data = scene.cycles.denoising_use_gpu = True  # sáu màu dùng chung một cảnh, chỉ thay màu
    for huong_ in ('', '-p'):
        if huong_:  # soi gương cả cảnh qua trục dọc màn hình chứ không lật ảnh: nắng vẫn từ bên trái, riêng chữ lật lại cho đọc được
            for o in obs: o.matrix_world = lat @ o.matrix_world @ (lat if o.type == 'FONT' else Matrix())
            lamp('AREA', (6, -5, 3), (0, 0, 1), 190, (1, .95, .86), 3)  # mặt tiền lúc này khuất nắng, thêm đèn phụ
        if os.environ.get('HUONG', huong_) != huong_: continue
        for c in [int(os.environ['MAU'])] if 'MAU' in os.environ else range(6): to_mau(MAU_CHU[c]); luu(ten(c) + huong_, 260, 385, 104 / DON_VI, (0, 0, 45 / (DON_VI * C35)), 35, 0, 84, 34, *((1, 32) if 'NHAP' in os.environ else (2, 48)))

# ================= Đồ nghề nhà cửa =================
def nen_vuong(a, z0, z1, m, bevel=.012, at=(0, 0)): return wear(box((2 * a, 2 * a, z1 - z0), (*at, (z0 + z1) / 2), bevel=bevel), m)
def mai_doc(x0, x1, ye, ze, doc, dai_, m, lot, k=.42): return doi(cum(mai_ngoi, x0 / k, int((x1 - x0) / (.172 * k)), max(2, round(dai_ / (.128 * k))), ye / k, ze / k, doc, m, lot), k=k)
def mai_hai(w, d, z, cao, m, lot, vien, tuong, y=0):  # mái hai dốc, nóc chạy theo X; w, d: nửa dài, nửa rộng kể cả phần chìa
    doc, dai_ = math.atan2(cao, d), math.hypot(cao, d); mai_doc(-w, w, y - d, z, doc, dai_ - .02, m, lot); wear(box((2 * w, dai_, .03), (0, y + d / 2, z + cao / 2), (-doc, 0, 0), 0), lot)
    for s in (-1, 1): x = s * (w - .10); wear(finish(mesh('hoi', [(x + e, y + a, b) for e in (-.02, .02) for a, b in ((-d + .06, z), (d - .06, z), (0, z + cao - .05))], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]), 0, False), tuong)
    for s in (-1, 1):
        for e in (-1, 1): wear(box((.045, dai_ + .04, .055), (s * w, y + e * d / 2, z + cao / 2 + .02), (-e * doc, 0, 0), .010), vien)
    wear(box((2 * w + .04, .075, .09), (0, y, z + cao + .02), bevel=.02), vien); [limb([(s * (w - .12), y, z + cao + .05), (s * (w + .02), y, z + cao + .08), (s * (w + .06), y, z + cao + .20)], (.045, .04, .012), vien) for s in (-1, 1)]
def mai_dao(W, D, z, H, cong_, con, m, bo, mui=True):  # mái bốn dốc, góc vểnh `cong_`; con: phần cạnh ngắn còn lại ở đỉnh (0 là tới nóc, .5 là cụt nửa chừng để chồng tầng)
    for i in range(4):
        A, B = (W, D) if i % 2 == 0 else (D, W); lui = (1 - con) * min(W, D); q_ = Matrix.Rotation(math.pi / 2 * i, 4, 'Z'); g = lambda x, v: V((x, -(B - v * lui), z + H * v ** 1.35 + cong_ * (abs(x) / max(1e-4, A - v * lui)) ** 3.4 * (1 - v) ** 1.6)); t = []
        U, V_ = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(0, 1, 14)); P = np.array([[g(u * (A - v * lui), v) for u, v in zip(a, b)] for a, b in zip(U, V_)]); t.append(luoi(P[..., 0], P[..., 1], P[..., 2], np.zeros((*U.shape, 3)), m)); n = max(5, round(A * 15))
        for x in np.linspace(-A * .95, A * .95, n):
            ve_ = min(1, (A - abs(x)) / lui); t.append(limb([g(x, v) + V((0, 0, .012)) for v in np.linspace(0, max(.05, ve_ * .985), 6)], [.026] * 6, m))
        t.append(limb([g(u * A, 0) + V((0, 0, -.012)) for u in np.linspace(-1, 1, 21)], [.026] * 21, bo)); goc = [g((A - v * lui) * .9999, v) + V((0, 0, .02)) for v in np.linspace(0, 1, 8)]; t.append(limb(goc, [.036] * 8, bo)); h = V((1, -1, 0)).normalized(); mui and t.append(limb([goc[0], goc[0] + h * .07 + V((0, 0, .05)), goc[0] + h * .08 + V((0, 0, .15))], (.036, .028, .008), bo)); bpy.context.view_layer.update()
        for o in t: o.matrix_world = q_ @ o.matrix_world
def bien_doc(chu_, x, y, z, cao, m, nen='#ffffff', rong_=.25):  # biển dọc gắn mặt tiền
    wear(box((rong_, .07, cao), (x, y, z), bevel=.02), m); b = cao / (len(chu_) + .3); vien = paint(nen, .3, .3); [wear(box((rong_ + .03, .05, .025), (x, y, z + s * cao / 2), bevel=.006), VANG_) for s in (-1, 1)]
    for i, c in enumerate(chu_): chu(c, (x, y - .045, z + cao / 2 - b * (i + .65)), b * .98, vien, font='arialbd.ttf', day=.012)
def cau(at, cao, k=1):  # cây cau: thân thẳng có đốt, tán gọn, tàu lá to bản để cỡ nhỏ vẫn thấy
    at = V(at); ngon = at + V((0, 0, cao)); tru(at, ngon, .020 * k, go('#b0a48a', '#7e7058', (3, 3, 30), .9), 12); tru(ngon - V((0, 0, .02)), ngon + V((0, 0, .11 * k)), .026 * k, vai('#7fae4a'), 12)
    for h, n, z in (('#4f9a35', 7, .10), ('#6db646', 6, .12)): gieo(la_cay(.36 * k, .060 * k, nham(paint(h, .45, .2), .35)), [Matrix.Translation(ngon + V((0, 0, z * k))) @ Matrix.Rotation(2 * math.pi * (i + (n == 6) * .5) / n + q.uniform(-.15, .15), 4, 'Z') @ Matrix.Rotation(q.uniform(-.25, .30), 4, 'Y') for i in range(n)])
def chum(at, k=1, h='#7a4a2c'): o = wear(lathe('chum', [(0, 0, 1), (.075, 0, 1), (.125, .09), (.12, .17), (.08, .22, 1), (.092, .235, 1), (.07, .235, 1), (.06, .20, 1), (0, .20, 1)], 40), nham(paint(h, .35, .4), .4)); o.location, o.scale = at, (k,) * 3; tru(V(at) + V((0, 0, .200 * k)), V(at) + V((0, 0, .206 * k)), .062 * k, paint('#3f7f96', .05, .8), 24)
def cua_go(x, y, z, w, h, go_, kinh, n=4):  # một gian cửa bức bàn
    wear(box((w, .03, h), (x, y, z + h / 2), bevel=0), kinh); [wear(box((w / n - .012, .04, h * .44), (x + (i - (n - 1) / 2) * w / n, y - .015, z + h * .22), bevel=.006), go_) for i in range(n)]; [wear(box((.020, .045, h), (x + (i - n / 2) * w / n, y - .015, z + h / 2), bevel=.003), go_) for i in range(n + 1)]; wear(box((w + .02, .05, .03), (x, y - .015, z + h - .015), bevel=.004), go_)

# ================= Bà cụ: nhà ba gian Bắc Bộ, hàng cau, giàn trầu, chum nước =================
def ba_cu(cap):
    ngoi, tuong, go_, lot, vien, da = ngoi_chu(), chat('#f0dfb6', '#d6bd88', 2.4, .92, .5, 0, 0, .15), go('#8a4e28', '#5a2c14', (6, 6, .8), .5), go('#5a2e16', '#34180a', (5, 5, 1), .6), chat('#efe6d2', '#c9bda2', 5, .8, .4), chat('#b9b1a0', '#8d8576', 5, .9, .6, .12); kinh = sang('#ffc065', .85)
    nen_vuong(.97, 0, .05, da); o = nen_vuong(.93, .05, .075, dan('#c06a4a', '#a8543a', '#6e3626', .17, .085, .85)); z = .075
    tang = (1, 1, 2, 3, 4)[cap - 1]; w, d = ((.60, .34), (.70, .40), (.66, .42), (.66, .43), (.66, .44))[cap - 1]; ht = ((.62,), (.80,), (.76, .66), (.74, .62, .58), (.70, .60, .56, .52))[cap - 1]; nen_ = (.06, .11, .13, .15, .16)[cap - 1]; y = .24 if cap < 3 else .20
    wear(box((2 * w + .20, 2 * d + .34, nen_), (0, y - .06, z + nen_ / 2), bevel=.015), da); [wear(box((.42, .10, nen_ * (.66 - .33 * i)), (0, y - d - .26 - .09 * i, z + nen_ * (.33 - .165 * i)), bevel=.008), da) for i in range(2)]; z += nen_
    for t in range(tang):  # mỗi tầng: tường hồi trát vôi, mặt tiền gỗ ba gian, hiên cột
        W, D, h = w - .07 * t, d - .035 * t, ht[t]; wear(box((2 * W, 2 * D, h), (0, y, z + h / 2), bevel=.008), tuong); b = 2 * W / 3; [cua_go((i - 1) * b, y - D - .01, z + .02, b - .07, h * .78, go_, kinh) for i in range(3)]; wear(box((2 * W + .02, .05, h * .16), (0, y - D - .015, z + h * .90), bevel=.004), go_)
        torus(.085, .016, (W + .01, y, z + h * .60), (0, 90, 0), go_); o = wear(box((.02, .14, .14), (W, y, z + h * .60), bevel=0), kinh); hien = .13 if t == 0 else .09
        for i in range(4): x = (i - 1.5) * b; tru((x, y - D - hien, z), (x, y - D - hien, z + h * .97), .030 if t == 0 else .022, go_, 20); t == 0 and tru((x, y - D - hien, z), (x, y - D - hien, z + .05), .048, vien, 20)
        if t: wear(box((2 * W + .06, .03, .03), (0, y - D - hien, z + .20), bevel=.004), go_); [tru((x, y - D - hien, z), (x, y - D - hien, z + .20), .009, go_, 8) for x in np.linspace(-W, W, 17)]
        z += h
        if t < tang - 1:  # mái hiên ngăn tầng
            W2, D2 = W + .13, D + .21; mai_doc(-W2, W2, y - D2, z - .07, math.radians(26), .28, ngoi, lot); wear(box((2 * W2, .05, .05), (0, y - D2 - .005, z - .085), bevel=.01), vien); truoc = set(scene.objects); mai_doc(-D - .12, D + .12, -W2, z - .07, math.radians(26), .24, ngoi, lot); wear(box((2 * D + .24, .05, .05), (0, -W2 - .005, z - .085), bevel=.01), vien); doi(moi(truoc), (0, y, 0), (0, 0, 90)); z += .06
    W, D = w - .07 * (tang - 1), d - .035 * (tang - 1); dinh = CAO_CAP[cap] - (.16 if cap < 5 else .52); mai_hai(W + .15, D + .20, z - .05, dinh - z + .05, ngoi, lot, vien, tuong, y - .02)
    # sân: chum nước, giàn trầu, cau
    chum((-.62, -.66, .075), 1.05); cap > 1 and chum((-.40, -.76, .075), .85, '#8e5a34'); cau((-.84, .50, .07), (1.45, 1.9, 2.2, 2.5, 2.7)[cap - 1]); cap > 1 and cau((-.86, .82, .07), (0, 2.1, 2.45, 2.8, 3.1)[cap - 1]); cap > 2 and cau((.86, .86, .07), (0, 0, 1.9, 2.2, 2.5)[cap - 1])
    if cap > 1:
        gx, gy = .66, -.70; [tru((gx + a * .20, gy + b * .15, .07), (gx + a * .20, gy + b * .15, .44), .014, go_, 10) for a in (-1, 1) for b in (-1, 1)]
        for h in ('#4f9a35', '#6fb84a'): gieo(la_cay(.115, .050, nham(paint(h, .45, .2), .35)), [huong(V((gx + q.uniform(-.25, .25), gy + q.uniform(-.19, .19), .45 + q.uniform(-.03, .06))), (q.uniform(-.8, .8), q.uniform(-.9, .3), 1), q.uniform(0, 6.3)) for _ in range(46)] + [huong(V((gx + a * .21 + q.uniform(-.04, .04), gy - .16, q.uniform(.10, .44))), (q.uniform(-.5, .5), -1, .3), q.uniform(0, 6.3)) for a in (-1, 1) for _ in range(9)])
    if cap > 2: [den_long((x, y - d - .16, .075 + nen_ + ht[0] * .97), .070, nham(sang('#e8301c', .8), .4), VANG_) for x in (-2 * w / 3, 2 * w / 3)]
    if cap == 5:  # lầu nhỏ trên nóc, biển khách sạn
        z = dinh; wear(box((.36, .30, .24), (0, y - .02, z + .06), bevel=.008), go_); [wear(box((.09, .32, .13), (x, y - .02, z + .08), bevel=0), kinh) for x in (-.09, .09)]; mai_hai(.30, .26, z + .16, .26, ngoi, lot, vien, tuong, y - .02); bien_doc('HOTEL', w + .02, y - d - .30, 1.42, 1.25, son_chu())

# ================= Chú Tễu: thuỷ đình múa rối nước =================
def roi_teu(at, k=1):  # chú Tễu trên sào
    def f(): do_ = nham(paint('#c8452c', .22, .8), .5); wear(ball(.085, (0, 0, .34)), do_); wear(ball(.034, (0, 0, .435)), MUC); wear(lathe('ao', [(0, .10, 1), (.10, .10, 1), (.105, .16), (.07, .27), (0, .28)], 24), VANG_); [limb([(s * .07, 0, .24), (s * .15, -.02, .28), (s * .17, -.02, .36)], (.022, .020, .022), do_) for s in (-1, 1)]; [wear(ball(.014, (s * .032, -.078, .355)), MUC) for s in (-1, 1)]
    return doi(cum(f), at, k=k)
def roi_rong(at, goc=0, k=1):  # rồng rối uốn trên mặt nước, miệng phun nước
    def f():
        v, do_ = nham(paint('#f0b42a', .20, .8), .5), nham(paint('#d3301c', .3, .6), .4); pts = [(-.46 + .092 * i, .05 * math.sin(i * 1.3), .02 + .115 * max(0, math.sin(i * 1.05 + .5))) for i in range(9)]; limb(pts, [.018, .034, .044, .050, .052, .052, .050, .046, .042], v); [wear(ball(.024, (x, y, z + .05), (.6, .5, 1.3)), do_) for x, y, z in pts[1:]]
        wear(ball(.075, (.36, 0, .19), (1.25, .9, .85)), v); wear(ball(.045, (.45, 0, .175), (1.3, .9, .6)), do_); [limb([(.33, s * .04, .24), (.27, s * .07, .33), (.20, s * .07, .36)], (.014, .010, .004), do_) for s in (-1, 1)]; [wear(ball(.018, (.40, s * .052, .225)), MUC) for s in (-1, 1)]; limb([(.34, 0, .16), (.33, 0, .06), (.29, 0, -.02)], (.046, .046, .044), v)
    return doi(cum(f), at, (0, 0, goc), k)
def co_hoi(at, cao, k=1):  # cờ hội vuông năm màu
    x, y, z = at; tru(at, (x, y, z + cao), .014, go('#b07a42', '#6e4420', (4, 4, .8), .4), 12); wear(ball(.030, (x, y, z + cao)), VANG_)
    for i, (a, m) in enumerate(((.17, son_chu()), (.128, vai('#ffd23a')), (.088, vai('#ffffff')), (.050, vai('#d8201a')))): wear(box((2 * a * k, .012 + .006 * i, 2 * a * k), (x + .185 * k, y, z + cao - .20 * k), bevel=0), m)
def chu_teu(cap):
    ngoi, son, da, bo, lot = ngoi_chu(), SON_DO, chat('#cfc6b2', '#a1988a', 5, .85, .5, .10), chat('#f3ead4', '#d2c6aa', 6, .7, .3), go('#5a2e16', '#34180a', (5, 5, 1), .6); kinh = sang('#ffc065', .8); nuoc = chat('#2fa596', '#1b7f7c', 2.2, .07, .22, 0, .3, .6)
    nen_vuong(.97, 0, .05, da); nen_vuong(.90, .05, .062, nuoc, 0)
    for k in range(4): q_ = Matrix.Rotation(math.pi / 2 * k, 4, 'Z'); o = wear(box((1.94, .10, .10), (0, 0, 0), bevel=.014), da); o.matrix_world = q_ @ Matrix.Translation((0, -.92, .08))
    tang = (1, 1, 2, 3, 4)[cap - 1]; a, Wm = (.42, .52, .52, .54, .54)[cap - 1], (.70, .84, .86, .88, .88)[cap - 1]; nen_ = (.12, .16, .18, .20, .22)[cap - 1]; h = (.66, .86, .74, .70, .66)[cap - 1]; cx, cy = .06, .14
    def dinh_():
        z = .06; nen_vuong(a + .14, z, z + nen_, da, .02); [wear(box((.34, .09, nen_ * (.75 - .3 * i)), (0, -a - .18 - .08 * i, z + nen_ * (.375 - .15 * i)), bevel=.008), da) for i in range(2)]; z += nen_
        [tru((x, y, z), (x, y, z + h), .046, son, 28) for x in (-a, a) for y in (-a, a)]; [tru((s * a * .36, -a, z), (s * a * .36, -a, z + h), .030, son, 20) for s in (-1, 1)]; [tru((a, s * a * .36, z), (a, s * a * .36, z + h), .030, son, 20) for s in (-1, 1)]
        wear(box((2 * a - .10, 2 * a - .10, h * .92), (0, 0, z + h * .46), bevel=0), chat('#7e1a12', '#5a100a', 3, .6, .2)); manh_ = dan('#f0c05a', '#d8a03a', '#8a5a18', .30, .035, .6)  # buồng trò sau mành trúc
        for q2 in (0, 90): t = [wear(box((2 * a * .95, .02, h * .50), (0, -a + .02, z + h * .27), bevel=0), manh_), wear(box((2 * a, .05, .05), (0, -a, z + h * .54), bevel=.008), VANG_), wear(box((2 * a + .06, .07, .10), (0, -a, z + h - .06), bevel=.012), son), wear(box((2 * a * .9, .02, h * .24), (0, -a + .035, z + h * .72), bevel=0), kinh)]; doi(t, rot=(0, 0, q2))
        z += h; dinh = CAO_CAP[cap] - (.14, .18, .20, .22, .24)[cap - 1]; buoc = (dinh - z + .02) / (tang + .55 * (tang == 1)) if tang > 1 else 0; W = Wm
        for t in range(tang):
            cuoi = t == tang - 1; H = dinh - z + .06 if cuoi else buoc * .52; mai_dao(W, W, z - .06, H, .15 - .015 * t, .06 if cuoi else .62, ngoi, bo); z2 = z - .06 + H
            if not cuoi: c = W * .60; cd = buoc * .56; nen_vuong(c, z2 - .06, z2 + cd, son, .008); [doi([wear(box((c * .42, .02, cd * .46), (s * c * .52, -c - .004, z2 + cd * .46), bevel=0), kinh) for s in (-1, 1)] + [wear(box((2 * c + .04, .03, .035), (0, -c - .004, z2 + cd - .03), bevel=.004), VANG_)], rot=(0, 0, g)) for g in (0, 90)]; z = z2 + cd; W = c + .30 - .02 * t
        o = wear(lathe('chop', [(0, 0, 1), (.075, 0, 1), (.05, .05), (.085, .11), (.03, .17), (.02, .26), (0, .30)], 32), VANG_); o.location = (0, 0, dinh - .10)
        if cap > 2: [den_long((s * a * .68, -a - .06, .06 + nen_ + h - .04), .066, nham(sang('#ffb42a', .9), .4), VANG_) for s in (-1, 1)]; den_long((a + .06, -a * .68, .06 + nen_ + h - .04), .066, nham(sang('#ffb42a', .9), .4), VANG_)
    doi(cum(dinh_), (cx, cy, 0))
    # con rối trên mặt nước
    if cap == 1: ca((-.45, -.70, .10), 20, nham(paint('#f0641c', .25, .7), .5), VANG_, 1.5)
    else: roi_teu((-.60, -.70, .04), (0, 1.05, 1.0, 1.0, 1.0)[cap - 1])
    if cap > 2: roi_rong((.38, -.76, .07), 0, .92)
    if cap > 3: roi_rong((-.78, .22, .07), -90, .80)
    if 1 < cap < 5: co_hoi((-.88, -.88, .12), (0, 1.05, 1.2, 1.35)[cap - 1], 1)
    if cap > 3: co_hoi((.80, .88, .12), 1.7, 1); co_hoi((-.88, .80, .12), 1.6, 1)
    if cap == 5: [tru((-.86 + s * .09, -.80, .1), (-.86 + s * .09, -.80, .34), .018, VANG_, 12) for s in (-1, 1)]; bien_doc('HOTEL', -.86, -.80, .98, 1.30, son_chu())

# ================= Trà sữa: quán hình ly trà sữa trân châu =================
def ly(at, R, H, cua=0, hang=0, tai=True, nap=.42):  # ly trà sữa: thân kem loang đường đen, trân châu, nắp, ống hút; hang: số hàng cửa sổ tròn
    x0, y0, z0 = at; r = lambda t: R * (.76 + .24 * t); th, t = np.meshgrid(np.linspace(0, 2 * math.pi, 161), np.linspace(0, 1, 90)); n = nhieu(np.cos(th) * 1.4, np.sin(th) * 1.4, 1.6, 3, 5); chay = ss(-.10, .06, t - .62 - .46 * (n - .5) * 2)
    C = dai(t, ((0, '#8f5328'), (.30, '#c98d56'), (.75, '#e6bd8c'), (1, '#f3d9b4'))); C = tron(C, '#4a2110', chay * .85 * (1 - ss(.94, 1, t) * .3)); luoi(x0 + r(t) * np.cos(th), y0 + r(t) * np.sin(th), z0 + H * t, C, bong_)
    tran = nham(paint('#2a130c', .10, .9), .6); gieo(wear(ball(.062 * (R / .55) ** .5, (0, 0, 0)), tran), [Matrix.Translation((x0 + r(.05 + .085 * j) * .985 * math.cos(a), y0 + r(.05 + .085 * j) * .985 * math.sin(a), z0 + H * (.05 + .085 * j) + q.uniform(-.01, .01))) for j in range(2) for a in [2 * math.pi * (i + .5 * j) / round(R * 36) for i in range(round(R * 36))]])
    ow, ow2 = son_chu(), son_chu(lambda h: mix(h, '#ffffff', .45)); z = z0 + H; torus(R * 1.01, R * .075, (x0, y0, z), m=ow); kem_ = nham(paint('#f6e2c8', .35, .5), .4); [torus(R * a, R * .20 * b, (x0, y0, z + R * nap * c), m=kem_) for a, b, c in ((.78, 1.0, .25), (.56, .95, .72), (.33, .85, 1.12))]; wear(ball(R * .80, (x0, y0, z), (1, 1, .22)), kem_); wear(lathe('chop', [(R * .30, 0, 1), (R * .16, R * .20), (0, R * .34)], 40), kem_).location = (x0, y0, z + R * nap * 1.15); gieo(wear(box((R * .10, R * .035, R * .03), (0, 0, 0), bevel=0), ow), [Matrix.Translation((x0 + R * a * math.cos(b), y0 + R * a * math.sin(b), z + R * nap * (1.35 - 1.05 * a) + R * .16)) @ Matrix.Rotation(q.uniform(0, 3), 4, 'Z') @ Matrix.Rotation(q.uniform(-.6, .6), 4, 'Y') for a, b in [(q.uniform(.25, .88), q.uniform(0, 6.3)) for _ in range(26)]])
    if tai:  # tai mèo như tai nghe của nhân vật
        for s in (-1, 1): d = V((s, s, 0)).normalized(); p = V((x0, y0, z)) + d * R * .70; o = wear(finish(mesh('tai', [(-R * .30, -.05, 0), (R * .30, -.05, 0), (0, -.02, R * .62), (-R * .30, .05, 0), (R * .30, .05, 0), (0, .02, R * .62)], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]), .03, True), ow); o.matrix_world = Matrix.Translation(p + V((0, 0, R * nap * .75))) @ Matrix.Rotation(math.pi / 4, 4, 'Z') @ Matrix.Rotation(s * .25, 4, 'Y'); o = wear(finish(mesh('long', [(-R * .16, -.062, .05), (R * .16, -.062, .05), (0, -.034, R * .44)], [(0, 1, 2)]), 0, False), ow2); o.matrix_world = Matrix.Translation(p + V((0, 0, R * nap * .75))) @ Matrix.Rotation(math.pi / 4, 4, 'Z') @ Matrix.Rotation(s * .25, 4, 'Y')
    khung_, kinh = nham(paint('#f7e6cf', .3, .4), .4), sang('#ffab3a', .62)
    for j in range(hang):  # cửa sổ tròn quanh mặt người xem nhìn thấy
        t_ = .42 + (.80 - .42) * (j + .5) / hang if cua else .30 + .55 * (j + .5) / hang; rr_ = min(.105, H * .38 / hang * .42) * (R / .55) ** .5
        for g in (-105, -68, -22, 15): a = math.radians(g); d = V((math.cos(a), math.sin(a), 0)); p = V((x0, y0, z0 + H * t_)) + d * r(t_); m = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); o = tru((0, 0, -.03), (0, 0, .018), rr_, kinh, 36); o.matrix_world = Matrix.Translation(p) @ m @ Matrix.Translation((0, 0, -.006)); o = torus(rr_ * 1.05, rr_ * .20, (0, 0, 0), m=khung_); o.matrix_world = Matrix.Translation(p + d * .012) @ m
    return z + R * nap * 1.5, ow
def ong_hut(at, cao, r, ow, nga=(.16, .06)):
    a, b = V(at), V(at) + V((nga[0] * cao, nga[1] * cao, cao)); tru(a, b, r, paint('#ffffff', .25, .6), 28, .004); n = max(3, round(cao / (r * 2.6))); [tru(a.lerp(b, (i + .15) / n), a.lerp(b, (i + .62) / n), r * 1.035, ow, 28) for i in range(n)]
def mai_soc(x0, x1, y, z, dai_, ow, n=8, doc=32):  # mái hiên vải sọc màu chủ
    trang = nham(paint('#ffffff', .7), .15); b = (x1 - x0) / n; c, s = math.cos(math.radians(doc)), math.sin(math.radians(doc))
    for i in range(n): m = ow if i % 2 == 0 else trang; wear(box((b, dai_, .022), (x0 + (i + .5) * b, y - dai_ / 2 * c, z - dai_ / 2 * s), (math.radians(doc), 0, 0), 0), m); tru((x0 + (i + .5) * b, y - dai_ * c, z - dai_ * s - .012), (x0 + (i + .5) * b, y - dai_ * c - .016, z - dai_ * s - .012), b / 2, m, 20)
def tra_sua(cap):
    global bong_
    bong_ = mat_mau(.16, .5); bsdf(bong_).inputs['Coat Weight'].default_value = .6; hong, kem, tim, gach = nham(paint('#f79abb', .5, .2), .3), nham(paint('#f4e2c8', .5, .2), .3), nham(paint('#8a5a44', .5, .2), .3), chat('#c9a3cf', '#a981b4', 4, .7, .3); kinh = sang('#ffb048', .70); den_ = [nham(sang(h, 1.3), .3) for h in ('#ff5fa8', '#5fd8ff')]
    nen_vuong(.97, 0, .05, chat('#a894ad', '#7e6c86', 5, .8, .4)); nen_vuong(.93, .05, .070, gach); ow0 = son_chu(); [wear(box((1.86, .07, .006), (0, y, .073), bevel=0), nham(paint('#ffffff', .6), .2)) for y in (-.80, -.62)]; z = .07; dinh = CAO_CAP[cap]
    def quay(w, d, h, y, z, chu_=None):  # khối quán có quầy bán, mái hiên
        wear(box((2 * w, 2 * d, h), (0, y, z + h / 2), bevel=.03), hong); wear(box((2 * w + .05, 2 * d + .05, .05), (0, y, z + h), bevel=.02), kem); wear(box((2 * w * .84, .03, h * .46), (0, y - d - .005, z + h * .56), bevel=0), kinh); wear(box((2 * w * .92, .13, .045), (0, y - d - .05, z + h * .33), bevel=.012), kem); wear(box((.03, 2 * d * .66, h * .46), (w + .005, y, z + h * .56), bevel=0), kinh)
        [wear(box((.03, .05, h * .46), (x, y - d - .012, z + h * .56), bevel=0), kem) for x in np.linspace(-w * .84, w * .84, 4)]; [wear(box((.05, .03, h * .46), (w + .012, y + e * d * .66, z + h * .56), bevel=0), kem) for e in (-1, 0, 1)]; mai_soc(-w - .04, w + .04, y - d, z + h * .97, .19, ow0, 9); t = cum(mai_soc, -d - .02, d + .02, -w, z + h * .97, .15, ow0, 7); doi(t, (0, y, 0), (0, 0, 90))
        [wear(ball(.05, (x, y - d - .07, z + h * .33 + .06), (.8, .8, 1.2)), m) for x, m in ((-w * .5, tim), (-w * .28, kem), (w * .42, tim))]
    if cap == 1: quay(.50, .34, .56, .12, z); top, ow = ly((0, .12, z + .58), .26, .44, tai=False); ong_hut((.04, .14, top - .10), dinh - top + .10, .040, ow)
    else:
        P = {2: (0, .60, 1.12, 1), 3: (0, .64, 1.52, 2), 4: (.56, .56, 1.50, 3), 5: (1.16, .55, 1.52, 3)}[cap]; de, R, H, hang = P; cx, cy = (.04, .12) if cap < 4 else (.10, .16)
        if de: [quay(.72 - .04 * i, .60 - .04 * i, de / (cap - 3), .12, z + i * de / (cap - 3)) for i in range(cap - 3)]
        top, ow = ly((cx, cy, z + de + (.03 if de else 0)), R, H, not de, hang, nap=.34); ong_hut((cx - .06, cy + .10, top - .12), dinh + .02 - top + .12, .055, ow, (.22, .10))
        if not de:  # cửa ra vào và mái hiên cong ôm thân ly
            a = math.radians(-90); w = .19; wear(box((2 * w + .07, .10, .56), (cx, cy - R * .80, z + .28), bevel=.03), kem); wear(box((2 * w - .02, .11, .46), (cx, cy - R * .80 - .012, z + .25), bevel=.01), kinh); wear(box((.02, .12, .46), (cx, cy - R * .80 - .014, z + .25), bevel=0), kem); mai_soc(cx - w - .09, cx + w + .09, cy - R * .80 - .03, z + .68, .22, ow0, 6)
            wear(box((.05, .20, .26), (cx + R * .86, cy - .02, z + .34), bevel=0), kem)
        if cap == 3:  # ban công vòng quanh thân ly, biển neon trên miệng ly
            zb, rb = z + H * .50, R * .88; torus(rb + .10, .040, (cx, cy, zb), m=kem); tru((cx, cy, zb - .03), (cx, cy, zb + .02), rb + .12, kem, 64); torus(rb + .125, .016, (cx, cy, zb + .16), m=ow); [tru((cx + (rb + .125) * math.cos(b), cy + (rb + .125) * math.sin(b), zb), (cx + (rb + .125) * math.cos(b), cy + (rb + .125) * math.sin(b), zb + .16), .010, kem, 8) for b in [2 * math.pi * i / 30 for i in range(30)]]; torus(R * 1.0, .020, (cx, cy, z + H * .90), m=den_[0])
            quay_mat(lambda: (wear(box((.92, .06, .25), (0, 0, 0), bevel=.03), ow), [wear(box((a, .07, b), (c, -.01, d_), bevel=.006), den_[1]) for a, b, c, d_ in ((.92, .022, 0, .125), (.92, .022, 0, -.125), (.022, .25, -.46, 0), (.022, .25, .46, 0))], chu('TRÀ SỮA', (0, -.042, 0), .20, paint('#ffffff', .3), font='arialbd.ttf', day=.012)), at=(cx + R * 1.06 * math.sin(math.pi / 4), cy - R * 1.06 * math.cos(math.pi / 4), z + H * .80))
        if cap == 4: top2, ow2 = ly((-.60, -.62, z), .20, .50, tai=False); ong_hut((-.60, -.60, top2 - .06), .34, .028, ow2)
        if cap > 3: [torus(R * (.76 + .24 * t) * 1.015, .018, (cx, cy, z + de + .03 + H * t), m=den_[i % 2]) for i, t in enumerate((.235, .93))]
        if cap == 5: bien_doc('HOTEL', .72 + .06, .12 - .60 - .16, 1.42, 1.35, son_chu())
    # bàn ghế, cây trước quán
    if cap > 1:
        x, y = (.70, -.72) if cap != 4 else (.68, -.76); tru((x, y, .07), (x, y, .26), .018, kem, 12); tru((x, y, .26), (x, y, .285), .13, kem, 32, .006); [tru((x + a, y + b, .07), (x + a, y + b, .18), .055, ow0, 20, .006) for a, b in ((-.20, -.04), (.17, .10))]; o = wear(lathe('du', [(.30, .60, 1), (.15, .70), (0, .76, 1), (0, .74, 1), (.29, .59, 1)], 8), ow0); o.location = (x, y, .0); tru((x, y, .28), (x, y, .74), .012, kem, 10)
    for x, y in ((-.82, -.40), (-.82, .84), (.84, .80))[:cap]: tru((x, y, .07), (x, y, .17), .070, kem, 24, .01); l = bui(.15, 46, nham(paint('#5fae5a', .55, .1), .25), .4, .7); l.location = (x, y, .27)

# ================= Đồ nghề cho nhiều kiểu nhà =================
def xay(h1, h2, khe, dai=.12, rong_=.052, rough=.85):  # tường gạch, vách nứa: như dan() nhưng hàng chạy ngang trên mặt đứng
    m = dan(h1, h2, khe, dai, rong_, rough); t = m.node_tree; br = next(n for n in t.nodes if n.type == 'TEX_BRICK'); co_ = next(n for n in t.nodes if n.type == 'TEX_COORD'); a, b, c = (t.nodes.new(k) for k in ('ShaderNodeSeparateXYZ', 'ShaderNodeMath', 'ShaderNodeCombineXYZ')); L = t.links.new
    L(co_.outputs['Object'], a.inputs[0]); L(a.outputs[0], b.inputs[0]); L(a.outputs[1], b.inputs[1]); L(b.outputs[0], c.inputs[0]); L(a.outputs[2], c.inputs[1]); L(c.outputs[0], br.inputs['Vector']); return m
def san(m, vien): nen_vuong(.97, 0, .05, vien); nen_vuong(.93, .05, .075, m); return .075
def phai(f, *a, **kw): return doi(cum(f, *a, **kw), rot=(0, 0, 90))  # dựng như mặt tiền rồi xoay sang mặt phải; nhà phải đặt tâm ở gốc toạ độ
def quay_mat(f, *a, at=(0, 0, 0), **kw): return doi(cum(f, *a, **kw), at, (0, 0, 45))  # vật phẳng quay thẳng về người xem
def cua_so(x, y, z, w, h, khung_, kinh, chop=None, do_=2):
    wear(box((w, .02, h), (x, y - .004, z), bevel=0), kinh); [wear(box((a, .035, b), (x + c, y - .012, z + d), bevel=.004), khung_) for a, b, c, d in ((w + .04, .028, 0, h / 2), (w + .06, .034, 0, -h / 2), (.028, h, -w / 2, 0), (.028, h, w / 2, 0))]; [wear(box((.016, .03, h), (x + w * (i / do_ - .5), y - .010, z), bevel=0), khung_) for i in range(1, do_)]; wear(box((w, .03, .016), (x, y - .010, z + h * .12), bevel=0), khung_)
    if chop: [wear(box((w * .48, .022, h * 1.02), (x + s * w * .80, y - .018, z), (0, 0, s * .20), .004), chop) for s in (-1, 1)]
def lan_can(x0, x1, y, z, cao, m, n=9): wear(box((x1 - x0, .026, .026), ((x0 + x1) / 2, y, z + cao), bevel=.004), m); [tru((x, y, z), (x, y, z + cao), .009, m, 8) for x in np.linspace(x0, x1, n)]
def vien_mai(W, D, z, m, cao=.06): [wear(box((2 * W if i % 2 == 0 else 2 * D, .022, cao), (0, 0, 0), bevel=.004), m).__setattr__('matrix_world', Matrix.Rotation(math.pi / 2 * i, 4, 'Z') @ Matrix.Translation((0, -(D if i % 2 == 0 else W), z))) for i in range(4)]
def mai_rom(W, D, z, H, m, con=.06, lop=7):  # mái rạ, mái lá: nhiều lớp chồng, mép dưới lởm chởm
    c = (1 - con) * min(W, D); n1, n2 = 26, 18
    for i in range(lop):
        t = i / lop; a, b = W - c * t, D - c * t; a2, b2 = max(.02, a - c / lop * 1.5), max(.02, b - c / lop * 1.5); vong__ = lambda a, b: [(-a + 2 * a * j / n1, -b) for j in range(n1)] + [(a, -b + 2 * b * j / n2) for j in range(n2)] + [(a - 2 * a * j / n1, b) for j in range(n1)] + [(-a, b - 2 * b * j / n2) for j in range(n2)]
        p, p2 = vong__(a, b), vong__(a2, b2); n = len(p); wear(mesh('rom', [(x, y, z + H * t - q.uniform(0, .035)) for x, y in p] + [(x, y, z + H * t + H / lop * 1.5 + .02) for x, y in p2], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n, 2 * n))]), m)
    r = max(W, D) - c; tru((-r, 0, z + H) if W >= D else (0, -r, z + H), (r + .001, 0, z + H) if W >= D else (0, r + .001, z + H), .042, m, 14)
def chong(w, d, z, ht, dinh, than, mai, thu=.06, chia=.20, vanh=.20):  # chồng tầng: than vẽ thân từng tầng, mai vẽ mái (cuối cùng thì vươn tới `dinh`)
    for t, h in enumerate(ht):
        W, D = w - thu * t, d - thu * t; than(t, W, D, z, h); z += h
        if t == len(ht) - 1: mai(W + chia, D + chia, z - .05, dinh - z + .05, .04, True)
        else: W2, D2 = W + chia * .8, D + chia * .8; mai(W2, D2, z - .05, vanh, 1 - (chia * .8 + thu - .012) / min(W2, D2), False); z += vanh * .60
    return z
def co_do(at, cao, k=1, goc=0):  # cờ đỏ sao vàng
    def f():
        tru((0, 0, 0), (0, 0, cao), .014, paint('#e8e4da', .3, .4), 12); wear(ball(.024, (0, 0, cao)), VANG_); U, V_ = np.meshgrid(np.linspace(0, 1, 24), np.linspace(0, 1, 10)); w, h = .42 * k, .28 * k; luoi(.012 + U * w, -.035 * np.sin(U * 6) * U, cao - .03 - V_ * h, np.zeros((*U.shape, 3)), nham(paint('#d81e1e', .6, .1), .2))
        o = khoi(sao5_(h * .30, h * .12), -.006, .006, vai('#ffd92a'), 0); o.matrix_world = Matrix.Translation((.012 + w * .5, -.035 * math.sin(3) * .5 - .012, cao - .03 - h / 2)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    return doi(cum(f), at, (0, 0, goc))
def bien_ngang(s, x, y, z, w, h, m, chu_m, font='arialbd.ttf', co=.78): wear(box((w, .05, h), (x, y, z), bevel=.014), m); chu(s, (x, y - .036, z), h * co, chu_m, font=font, day=.010)
def khoi_bep(at, n=4, k=1):  # khói cuộn
    m = nham(paint('#f2efe9', .9, 0), .1); [wear(ball(.06 * k * (1 + .38 * i), V(at) + V((.05 * k * i * (1 + .4 * i), 0, .11 * k * i))), m) for i in range(n)]
def chau_cay(x, y, z=.075, r=.12, h='#5fae5a', chau_='#c9774a'): tru((x, y, z), (x, y, z + .09), .062, nham(paint(chau_, .6, .1), .3), 20, .008); l = bui(r, 40, nham(paint(h, .55, .1), .25), .4, .7); l.location = (x, y, z + .16)
def mai_soc_2(w, d, y, z, dai_, ow, n=8): mai_soc(-w, w, y - d, z, dai_, ow, n)

# ================= Tóc ngắn: nhà tranh vách đất, cây rơm, con trâu, cánh diều =================
def toc_ngan(cap):
    dat__, rom, go_, ow = chat('#cfa46c', '#a67c4a', 3, .95, .7, 0, 0, .1), chat('#ecc768', '#bd9038', 18, .95, .8, 0, 0, .1), go('#8a5e36', '#5a3a1e', (5, 5, 1), .8), son_chu(rough=.8, coat=0); toi, kinh = vai('#3a2414'), sang('#ffb84e', .7)
    z = san(chat('#b98d5a', '#96703f', 3, .95, .7, 0, 0, .1), chat('#7f9a48', '#5f7a34', 6, .95, .8)); w, d = ((.50, .36), (.58, .42), (.58, .42), (.60, .44), (.60, .44))[cap - 1]; ht = ((.50,), (.62,), (.62, .52), (.58, .48, .44), (.58, .46, .44, .42))[cap - 1]
    def than(t, W, D, z, h):
        wear(box((2 * W, 2 * D, h), (0, 0, z + h / 2), bevel=.02), dat__); [tru((x, y, z), (x, y, z + h), .028, go_, 12) for x, y in ((-W, -D), (W, -D), (W, D))]; wear(box((.22, .03, h * .74), (0, -D - .004, z + h * .37), bevel=0), toi); wear(box((.13, .02, h * .62), (-.05, -D - .022, z + h * .40), bevel=0), ow)
        for x in (-W * .62, W * .62): cua_so(x, -D, z + h * .50, .15, h * .30, go_, kinh, None, 3)
        phai(cua_so, 0, -W, z + h * .50, .17, h * .30, go_, kinh, ow, 3)
        if t: lan_can(-W, W, -D - .09, z, .15, go_, 11); wear(box((2 * W + .04, .12, .025), (0, -D - .05, z), bevel=.004), go_)
    def mai(W, D, z, H, con, cuoi): mai_rom(W, D, z, H, rom, con, 7 if cuoi else 3); vien_mai(W - .012, D - .012, z - .035, ow, .055)
    doi(cum(lambda: chong(w, d, z, ht, CAO_CAP[cap] - .10, than, mai)), (.06, .20, 0))
    k = (.8, .95, 1, 1.05, 1.1)[cap - 1]; o = wear(lathe('dong_rom', [(0, 0, 1), (.19, 0, 1), (.205, .10), (.17, .26), (.08, .40), (.02, .47), (0, .47)], 40), rom); o.location, o.scale = (-.68, -.62, z), (k,) * 3; tru((-.68, -.62, z), (-.68, -.62, z + .60 * k), .014, go_, 10)
    if cap > 1: trau((.46, -.70, z), 200, .58 + .03 * cap)
    def dieu(): wear(finish(mesh('dieu', [(0, 0, .22), (.20, 0, .02), (0, 0, -.26), (-.20, 0, .02), (0, -.035, .02)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]), 0, False), ow); limb([(0, 0, -.26), (.05, 0, -.38), (-.03, 0, -.50), (.04, 0, -.64)], (.016, .014, .012, .006), vai('#ffe08a')); [wear(ball(.026, (x, 0, z_), (1.7, .5, .7)), ow) for x, z_ in ((.05, -.38), (-.03, -.50))]
    zd = min(CAO_CAP[cap] - .12, 3.2); quay_mat(dieu, at=(-.82, .06, zd)); limb([(-.82, .06, zd - .1), (-.78, -.2, zd * .5), (-.55, -.80, z)], (.004,) * 3, vai('#f4ead0')); cap == 5 and bien_doc('HOTEL', w + .10, .20 - d - .22, 1.40, 1.25, son_chu())

# ================= Mũ lưỡi trai: nhà ống treo cờ, khách sạn là sân vận động =================
def mu_luoi_trai(cap):
    tuong, trang, xam, ow, kinh = chat('#f1ede3', '#d9d2c2', 2, .85, .3, 0, 0, .2), paint('#ffffff', .4, .3), chat('#b9b6ae', '#96938a', 5, .85, .4), son_chu(), sang('#ffcf80', .75); xanh = nham(paint('#8fc3d8', .08, .8), .6); z = san(chat('#c6bfb0', '#a69e8d', 4, .85, .5), chat('#8b8982', '#6c6a64', 5, .9, .5)); dinh = CAO_CAP[cap]
    if cap < 5:
        w, d, hs = .42, .56, (.74, .74, .70, .66)[cap - 1]
        def nha():
            for t in range(cap):
                zt = z + t * hs; wear(box((2 * w, 2 * d, hs), (0, 0, zt + hs / 2), bevel=.006), tuong); wear(box((2 * w + .05, 2 * d + .05, .05), (0, 0, zt + hs), bevel=.008), trang)
                if t == 0: wear(box((2 * w * .84, .02, hs * .66), (0, -d - .004, zt + hs * .36), bevel=0), kinh); [wear(box((.022, .04, hs * .66), (x, -d - .012, zt + hs * .36), bevel=0), xam) for x in np.linspace(-w * .84, w * .84, 5)]; wear(box((2 * w + .06, .20, .06), (0, -d - .09, zt + hs * .80), bevel=.01), ow)
                else: cua_so(0, -d, zt + hs * .50, w * 1.2, hs * .60, trang, kinh, None, 4); wear(box((2 * w + .02, .20, .05), (0, -d - .09, zt + .03), bevel=.01), trang); wear(box((2 * w, .030, .20), (0, -d - .185, zt + .15), bevel=.01), ow); [chau_cay(x, -d - .11, zt + .05, .07, '#5fae5a', '#ffffff') for x in (-w * .75, w * .75)]
                for y in (-d * .5, d * .35): phai(cua_so, y, -w, zt + hs * .52, .17, hs * .36, trang, kinh)
            zt = z + cap * hs; wear(box((2 * w * .72, 2 * d * .46, .32), (0, d * .42, zt + .17), bevel=.006), tuong); wear(box((2 * w * .84, 2 * d * .60, .045), (0, d * .40, zt + .35), (-.10, 0, 0), .008), ow); lan_can(-w, w, -d, zt, .17, xam, 9); phai(lan_can, -d, d, -w, zt, .17, xam, 9); [tru((.18 + i * .15, -.02, zt + .06), (.18 + i * .15, -.02, zt + .24), .062, nham(paint('#cfd6da', .2, .6, .7), .6), 24, .01) for i in range(2)]
        doi(cum(nha), (.02, .16, 0)); zt = z + cap * hs; co_do((-.20, -.16, zt), dinh - zt, 1.25, 25)
        for t in range(1, cap): co_do((.02 - w - .02, .16 - d - .18, z + t * hs + .1), .42, .85, 30)
        if cap > 3: wear(box((.40, .012, .80), (.02 + w * .1, .16 - d - .215, z + 2 * hs + .10), bevel=0), nham(paint('#d81e1e', .6, .1), .2)); o = khoi(sao5_(.14, .056), -.006, .006, vai('#ffd92a'), 0); o.matrix_world = Matrix.Translation((.02 + w * .1, .16 - d - .228, z + 2 * hs + .10)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        chau_cay(-.76, -.40); chau_cay(.78, .20); tru((-.62, -.74, z), (-.62, -.74, z + .11), .11, ow, 32, .01)
    else:  # sân vận động trên đỉnh toà tháp tròn
        c = .02; H = 1.92; o = wear(lathe('thap', [(0, 0, 1), (.80, 0, 1), (.80, .06, 1), (.70, .10, 1), (.68, H, 1), (0, H, 1)], 96), tuong); o.location = (c, c, z)
        for t in range(4):
            zt = z + .20 + t * .43; torus(.705, .022, (c, c, zt - .06), m=ow); gieo(wear(box((.03, .125, .27), (.695, 0, zt + .14), bevel=.004), kinh), [Matrix.Translation((c, c, 0)) @ Matrix.Rotation(2 * math.pi * i / 22, 4, 'Z') for i in range(22)])
        o = wear(lathe('vanh', [(.68, 0, 1), (.93, .56), (.95, .72, 1), (.90, .72, 1), (.90, .60, 1), (.40, .16, 1), (0, .16, 1)], 120), trang); o.location = (c, c, z + H)
        for i in range(6): r0 = .43 + i * .078; torus(r0 + .03, .036, (c, c, z + H + .205 + i * .068), m=ow if i % 2 == 0 else trang)
        tru((c, c, z + H + .15), (c, c, z + H + .18), .41, chat('#4fae3e', '#3f9632', 7, .9, .3), 64); torus(.12, .008, (c, c, z + H + .185), m=trang); wear(box((.75, .012, .01), (c, c, z + H + .184), (0, 0, .78), 0), trang)
        for g in (20, 110, 200, 290): a = math.radians(g); p = V((c + .92 * math.cos(a), c + .92 * math.sin(a), z + H + .6)); tru(p, (p.x, p.y, dinh - .30), .022, xam, 12); quay_mat(lambda: [wear(box((.30, .05, .20), (0, 0, 0), (.35, 0, 0), .01), xam), *[wear(ball(.036, (x, -.03, y_)), sang('#fff6cf', 2)) for x in (-.09, 0, .09) for y_ in (-.045, .045)]], at=(p.x, p.y, dinh - .30))
        [co_do((c + .92 * math.cos(math.radians(g)), c + .92 * math.sin(math.radians(g)), z + H + .70), .46, .95, 40) for g in (-110, -65, -20, 65, 155)]; bien_doc('HOTEL', -.10, -.78, 1.05, 1.35, son_chu())

# ================= Búi hai bên: nhà phố Hàng Mã treo đầy đèn ông sao =================
def den_sao(at, r, m, vien_=None, sau=0):  # đèn ông sao: sao giấy kính trong vòng tròn
    def f(): o = khoi(sao5_(r, r * .42), -r * .16, r * .16, m, r * .05); o.matrix_world = Matrix.Rotation(math.pi / 2, 4, 'X'); torus(r * 1.08, r * .075, (0, 0, 0), (90, 0, 0), vien_ or VANG_); wear(ball(r * .20, (0, -r * .16, 0), (1, .5, 1)), VANG_)
    return quay_mat(f, at=at) if not sau else doi(cum(f), at)
def bui_toc(cap):
    ngoi, tuong, go_, lot, vien, ow = ngoi_chu(), chat('#eeb548', '#cf9230', 2.4, .92, .5, 0, 0, .15), go('#7a4426', '#4c2612', (6, 6, .8), .5), go('#5a2e16', '#34180a', (5, 5, 1), .6), chat('#f3e6c8', '#d4c29a', 5, .8, .4), son_chu(); kinh = sang('#ffb84c', .9); sao_ = [nham(sang('#ff3a1e', .75), .4), nham(sang('#ffc21e', .85), .4), nham(sang('#ff5fa0', .7), .4)]; ow2 = son_chu(rough=.3, coat=.8)
    z = san(chat('#bdb3a2', '#968c7b', 5, .9, .6, .1), chat('#8d8576', '#6d6659', 5, .9, .5)); n = (1, 2, 2, 3, 4)[cap - 1]; w, d = (.56, .62, .66, .64, .64)[cap - 1], (.40, .42, .46, .46, .46)[cap - 1]; ht = ((.70,), (.66, .54), (.74, .64), (.70, .58, .54), (.66, .54, .50, .48))[cap - 1]; dinh = CAO_CAP[cap]; sao_noc = (.0, .17, .20, .22, .24)[cap - 1]
    def nha():
        zt = z
        for t in range(n):
            h = ht[t]; wear(box((2 * w, 2 * d, h), (0, 0, zt + h / 2), bevel=.006), tuong)
            if t == 0: wear(box((2 * w * .90, .02, h * .72), (0, -d - .004, zt + h * .38), bevel=0), kinh); [wear(box((.035, .06, h * .80), (x, -d - .012, zt + h * .40), bevel=.004), go_) for x in np.linspace(-w * .92, w * .92, 4)]; wear(box((2 * w * .92, .06, .05), (0, -d - .012, zt + h * .78), bevel=.004), go_); [wear(box((w * .50, .16, .11), (x, -d - .06, zt + .06), bevel=.01), go_) for x in (-w * .60, w * .60)]
            else: [cua_so(x, -d, zt + h * .50, .17, h * .50, vien, kinh, ow) for x in (-w * .52, w * .52)]; cua_so(0, -d, zt + h * .44, .16, h * .66, vien, kinh, None); lan_can(-w, w, -d - .10, zt, .16, go_, 13); wear(box((2 * w + .04, .13, .03), (0, -d - .05, zt), bevel=.004), go_)
            [phai(cua_so, y, -w, zt + h * .54, .16, h * .40, vien, kinh) for y in (-d * .4, d * .4)]; zt += h
            if t < n - 1: mai_doc(-w - .06, w + .06, -d - .26, zt - .06, math.radians(26), .28, ngoi, lot); wear(box((2 * w + .12, .05, .05), (0, -d - .265, zt - .075), bevel=.01), vien); zt += .02
            for i, x in enumerate(np.linspace(-w * .92, w * .92, 5)): zs = zt - (.24 if t < n - 1 else .20); yy = -d - (.25 if t < n - 1 else .16); tru((x, yy, zs), (x, yy, zs + .16), .004, MUC, 6); den_sao((x, yy, zs), .088, (ow2, sao_[1], ow2, sao_[0], ow2)[i], sau=1)
        mai_hai(w + .10, d + .18, zt - .05, dinh - 2.2 * sao_noc - zt + .02, ngoi, lot, vien, tuong)
        if sao_noc: den_sao((0, 0, dinh - sao_noc * .98), sao_noc, sao_[1], ow2)
    doi(cum(nha), (.04, .18, 0)); zc = (.9, 1.15, 1.35, 1.5, 1.6)[cap - 1]; tru((-.80, -.72, z), (-.80, -.72, zc), .020, go_, 12); den_sao((-.80, -.72, zc), .17, sao_[0], ow2); cap > 1 and [tru((.80, -.72, z), (.80, -.72, zc * .72), .018, go_, 12), den_sao((.80, -.72, zc * .72), .14, sao_[1], ow2)]
    if cap > 2: limb([(-.80, -.72, zc - .2), (0, -.80, zc * .52), (.80, -.72, zc * .60)], (.006,) * 3, MUC); [den_sao((x, -.77, zc * .52 + .02 + abs(x) ** 2 * .3 - .08), .075, sao_[i % 3], ow2) for i, x in enumerate((-.45, -.15, .15, .45))]
    cap == 5 and bien_doc('HOTEL', w + .08, .18 - d - .34, 1.55, 1.30, son_chu())

# ================= Áo dài: biệt thự Đông Dương tường vàng cửa chớp xanh =================
def ao_dai(cap):
    ngoi, tuong, trang, xanh, ow, kinh, lot = ngoi_chu(), chat('#f2c558', '#dba53a', 2, .9, .35, 0, 0, .15), chat('#fbf5e6', '#e6dcc4', 4, .7, .3), nham(paint('#2f7a55', .5, .2), .3), son_chu(), sang('#ffcf86', .7), go('#5a2e16', '#34180a', (5, 5, 1), .6)
    z = san(chat('#d9cdb4', '#b9ab8e', 4, .85, .4), chat('#8fae58', '#6d8c3e', 6, .95, .7)); w, d = ((.52, .38), (.58, .42), (.58, .44), (.60, .46), (.62, .48))[cap - 1]; ht = ((.62,), (.80,), (.72, .62), (.66, .58, .54), (.66, .56, .52, .48))[cap - 1]; dinh = CAO_CAP[cap]; thap = cap > 2; cx, cy = .0, .18
    def nha():
        zt = z; wear(box((2 * w + .12, 2 * d + .12, .09), (0, 0, zt + .045), bevel=.01), trang); [wear(box((.36 - .0 * i, .10, .09 - .03 * i), (0, -d - .10 - .09 * i, zt + .045 - .015 * i), bevel=.006), trang) for i in range(3)]; zt += .09
        for t, h in enumerate(ht):
            wear(box((2 * w, 2 * d, h), (0, 0, zt + h / 2), bevel=.006), tuong); wear(box((2 * w + .07, 2 * d + .07, .05), (0, 0, zt + h - .02), bevel=.012), trang); [wear(box((.07, .07, h), (x, y, zt + h / 2), bevel=.006), trang) for x, y in ((-w, -d), (w, -d), (w, d))]
            if t == 0: wear(box((.22, .03, h * .70), (0, -d - .004, zt + h * .35), bevel=0), kinh); o = tru((0, -d + .01, zt + h * .70), (0, -d - .019, zt + h * .70), .11, kinh, 32); o = torus(.125, .022, (0, -d - .02, zt + h * .70), (90, 0, 0), trang); [wear(box((.035, .05, h * .70), (s * .125, -d - .015, zt + h * .35), bevel=.004), trang) for s in (-1, 1)]
            else: cua_so(0, -d, zt + h * .46, .20, h * .62, trang, kinh, xanh); wear(box((.52, .15, .035), (0, -d - .075, zt + .03), bevel=.006), trang); lan_can(-.25, .25, -d - .14, zt + .04, .15, MUC, 9)
            [cua_so(s * w * .62, -d, zt + h * .50, .16, h * .48, trang, kinh, xanh) for s in (-1, 1) if not (thap and s > 0)]; [phai(cua_so, y, -w, zt + h * .50, .16, h * .48, trang, kinh, xanh) for y in ((d * .38,) if thap else (-d * .45, d * .45))]; zt += h
        H = dinh - zt - (.10 if cap < 5 else .34); mai_dao(w + .10, d + .10, zt - .02, H, 0, .22, ngoi, trang, False); a_, b_ = w + .10 - .78 * (d + .10), .22 * (d + .10); wear(box((2 * a_ + .04, 2 * b_ + .04, .04), (0, 0, zt - .02 + H), bevel=.008), trang); lan_can(-a_, a_, -b_, zt + H - .01, .07, MUC, 7)
        for x in ((0,) if cap < 3 else (-.24, .16)):  # cửa sổ mái
            y0 = -d * .72; zz = zt + H * .20; wear(box((.17, .26, .20), (x, y0, zz + .08), bevel=.004), trang); wear(box((.10, .02, .12), (x, y0 - .135, zz + .08), bevel=0), kinh); [wear(box((.13, .30, .02), (x + s * .052, y0 - .01, zz + .215), (0, s * .62, 0), 0), ow) for s in (-1, 1)]
        if thap:  # tháp tròn ở góc
            r = .22; zc = zt + (.02 if cap < 4 else .16); tru((w - .04, -d + .04, z), (w - .04, -d + .04, zc), r, tuong, 48); [torus(r * 1.03, .022, (w - .04, -d + .04, zz), m=trang) for zz in (z + .10, *[z + .09 + sum(ht[:i + 1]) - .02 for i in range(len(ht))], zc)]
            for i, h in enumerate(ht):
                for g in (-100, -45, 10): a = math.radians(g); zz = z + .09 + sum(ht[:i]) + h * .52; o = wear(box((.02, .085, h * .46), (r, 0, 0), bevel=.004), kinh); o.matrix_world = Matrix.Translation((w - .04, -d + .04, zz)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r - .004, 0, 0))
            o = wear(lathe('non', [(r * 1.28, 0, 1), (r * .80, .20), (r * .34, .42), (0, .60, 1)], 48), ow); o.location = (w - .04, -d + .04, zc); wear(ball(.035, (w - .04, -d + .04, zc + .61)), VANG_)
        if cap == 5: zz = dinh - .40; tru((0, 0, zz - .10), (0, 0, zz + .10), .15, trang, 32); wear(ball(.17, (0, 0, zz + .10), (1, 1, .85)), ow); tru((0, 0, zz + .22), (0, 0, dinh + .06), .012, VANG_, 10)
    doi(cum(nha), (cx, cy, 0)); hong = [nham(paint(h, .6, .1), .25) for h in ('#ff8fb4', '#ffb8d0')]; tru((-.80, -.30, z), (-.78, -.30, z + .42), .026, go('#6a4630', '#3a2214', (9, 9, 3), .8), 12)
    for i, m in enumerate(hong): l = bui(.24, 90, m, .55, .42); l.location = (-.79 + .05 * i, -.30 - .03 * i, z + .56 + .06 * i)
    if cap > 1: [wear(box((.09, .09, .26), (x, -.86, z + .13), bevel=.01), trang) for x in (-.84, -.26, .26, .84)]; [lan_can(a, b, -.86, z, .20, MUC, 8) for a, b in ((-.80, -.30), (.30, .80))]
    [chau_cay(x, -.60, z, .10, '#5fae5a', '#e8e0cc') for x in ((-.42, .42) if cap > 1 else (.55,))]; cap == 5 and bien_doc('HOTEL', cx - w + .12, cy - d - .05, 1.55, 1.30, son_chu())

# ================= Mũ bảo hiểm: khu tập thể, tầng trệt là quán phở =================
def mu_bao_hiem(cap):
    tuong, be_, xam, ow, trang, kinh = chat('#e9c982', '#c79f58', 1.8, .92, .5, 0, 0, .1), chat('#d8d0bf', '#aea591', 3, .9, .5), nham(paint('#8d959a', .5, .2), .4), son_chu(), paint('#ffffff', .25, .7), sang('#ffc36a', .75); long = [ow, nham(paint('#4f86a6', .6, .1), .3), nham(paint('#5f9a72', .6, .1), .3), nham(paint('#d9d2c2', .6, .1), .3)]
    z = san(chat('#a9a496', '#87826f', 4, .9, .5), chat('#7b786f', '#5e5b54', 5, .9, .5)); w, d = .68 if cap > 1 else .60, .40; hs = (.72, .60, .56, .54, .53)[cap - 1]; dinh = CAO_CAP[cap]
    def nha():
        for t in range(cap):
            zt = z + t * hs; wear(box((2 * w, 2 * d, hs), (0, 0, zt + hs / 2), bevel=.004), tuong); wear(box((2 * w + .05, 2 * d + .05, .04), (0, 0, zt + hs - .01), bevel=.006), be_)
            if t == 0: wear(box((2 * w * .92, .02, hs * .66), (0, -d - .004, zt + hs * .36), bevel=0), kinh); [wear(box((.04, .05, hs * .74), (x, -d - .01, zt + hs * .37), bevel=.004), be_) for x in np.linspace(-w * .94, w * .94, 4)]; wear(box((w * .8, .16, .20), (-w * .42, -d - .07, zt + .10), bevel=.012), trang); [tru((-w * .42 + s * .12, -d - .07, zt + .20), (-w * .42 + s * .12, -d - .07, zt + .31), .068, xam, 24, .008) for s in (-1, 1)]; mai_soc(-w - .03, w + .03, -d, zt + hs * .93, .27, ow, 10)
            else:
                for i in range(3):  # ban công chuồng cọp, mỗi nhà cơi nới một kiểu
                    x = (i - 1) * w * .64; sau_, m = q.uniform(.10, .20), long[(t * 2 + i * 3) % 4]; bw = w * .56; wear(box((bw, sau_, hs * .30), (x, -d - sau_ / 2, zt + hs * .18), bevel=.006), m if (i + t) % 2 else be_); wear(box((bw - .03, .02, hs * .44), (x, -d - .008, zt + hs * .54), bevel=0), kinh); [tru((x + bw * (j / 5 - .5), -d - sau_, zt + hs * .30), (x + bw * (j / 5 - .5), -d - sau_, zt + hs * .82), .007, xam, 6) for j in range(6)]; wear(box((bw + .03, sau_ + .05, .022), (x, -d - sau_ / 2, zt + hs * .84), (.10, 0, 0), 0), m)
                    if (i + t) % 3 == 0: [wear(box((.055, .012, .10), (x - .10 + j * .075, -d - sau_ - .014, zt + hs * .42), bevel=0), vai(h)) for j, h in enumerate(('#e85a5a', '#ffffff', '#5a9ae8', '#ffd24a'))]
            for i, y in enumerate((-d * .5, d * .5)): phai(cua_so, y, -w, zt + hs * .54, .17, hs * .40, be_, kinh); (i + t) % 2 and phai(lambda y=y, zt=zt: wear(box((.14, .10, .10), (y, -w - .05, zt + hs * .22), bevel=.01), be_))
        zt = z + cap * hs; k = .92; tru((.0, .0, zt), (.0, .0, zt + .06), .20, be_, 32)  # bát phở khổng lồ trên nóc
        o = wear(lathe('bat', [(0, 0, 1), (.17, 0, 1), (.18, .05, 1), (.30, .16), (.39, .32, 1), (.36, .32, 1), (.28, .18), (0, .14, 1)], 72), trang); o.location = (0, 0, zt + .04); torus(.383, .020, (0, 0, zt + .355), m=ow); torus(.29, .014, (0, 0, zt + .18), m=ow); tru((0, 0, zt + .20), (0, 0, zt + .315), .345, nham(paint('#c98a3c', .10, .8), .5), 48)
        gieo(limb([(-.16, 0, 0), (-.05, .03, .02), (.06, -.03, .02), (.16, .01, 0)], (.016,) * 4, vai('#fff6e2')), [Matrix.Translation((q.uniform(-.13, .13), q.uniform(-.13, .13), zt + .325 + q.uniform(0, .02))) @ Matrix.Rotation(q.uniform(0, 3.1), 4, 'Z') for _ in range(16)]); [wear(ball(.062, (x, y, zt + .335), (1.2, .9, .35)), vai('#a4553a')) for x, y in ((-.14, -.12), (.02, -.20), (.15, -.10))]; gieo(la_cay(.075, .03, vai('#5fb83a')), [huong(V((q.uniform(-.2, .2), q.uniform(-.22, .1), zt + .35)), (q.uniform(-.4, .4), q.uniform(-.4, .4), 1), q.uniform(0, 6)) for _ in range(14)])
        for s in (0, 1): tru((-.10 + s * .07, .12, zt + .30), (.12 + s * .10, .30, dinh), .016, go('#a8572c', '#6e3214', (4, 4, .8), .4), 12)
        cap > 1 and [tru((x, d * .55, zt), (x, d * .55, zt + .26), .085, nham(paint('#cfd6da', .2, .6, .7), .6), 24, .01) for x in (-w * .78, w * .78)]
        bien_ngang('PHỞ', w * .48, -d - .285, z + hs * .80, .42, .20, ow, trang)
    doi(cum(nha), (.0, .20, 0))
    def xe_may(): [torus(.075, .020, (x, 0, .085), (90, 0, 0), MUC) for x in (-.15, .15)]; limb([(-.17, 0, .13), (-.05, 0, .13), (.05, 0, .10), (.12, 0, .22), (.14, 0, .27)], (.040, .048, .036, .034, .022), ow); limb([(-.19, 0, .20), (-.02, 0, .19)], (.030, .034), MUC); limb([(.13, -.075, .29), (.13, .075, .29)], (.010, .010), MUC)
    doi(cum(xe_may), (.52, -.74, z), (0, 0, 25), 1.15); [tru((x, y, z), (x, y, z + .10), .055, m, 20, .008) for x, y, m in ((-.60, -.70, long[0]), (-.36, -.80, long[1]), (-.78, -.52, long[0]))]; tru((-.56, -.52, z), (-.56, -.52, z + .17), .10, trang, 28, .006) if cap > 1 else None; cap == 5 and bien_doc('HOTEL', w + .02, .20 - d - .27, 1.62, 1.30, son_chu())

# ================= Đầu bếp: lò bánh mì, ổ bánh mì khổng lồ =================
def banh_mi(at, L, k=1, goc=0):
    def f():
        vo_ = nham(chat('#e8a24a', '#b8691e', 5, .5, .4, 0, .3), .35); limb([(-L, 0, 0), (-L * .7, 0, .01), (0, 0, .02), (L * .7, 0, .01), (L, 0, 0)], (.05 * k, .14 * k, .165 * k, .14 * k, .05 * k), vo_); [limb([(x - .06 * k, -.10 * k, .115 * k), (x, -.02 * k, .180 * k), (x + .06 * k, .06 * k, .160 * k)], (.012 * k, .026 * k, .012 * k), vai('#ffe2a8')) for x in np.linspace(-L * .62, L * .62, 5)]
    return doi(cum(f), at, (0, 0, goc))
def dau_bep(cap):
    gach, kem, trang, ow, kinh, go_ = xay('#d07a4c', '#b8603a', '#7a4028', .11, .048), chat('#fbeed2', '#e6d2a8', 3, .8, .3), nham(paint('#ffffff', .6, .2), .3), son_chu(), sang('#ffb648', .95), go('#8a5430', '#5a3218', (5, 5, 1), .5); z = san(chat('#dcc9a4', '#bda67c', 4, .85, .4), chat('#a08a6a', '#7e6a4c', 5, .9, .5)); dinh = CAO_CAP[cap]
    w, d = ((.50, .36), (.60, .42), (.60, .44), (.62, .46), (.62, .46))[cap - 1]; ht = ((.62,), (.78,), (.72, .60), (.66, .54, .50), (.64, .52, .48, .46))[cap - 1]; mu = cap > 3
    def nha():
        zt = z
        for t, h in enumerate(ht):
            wear(box((2 * w, 2 * d, h), (0, 0, zt + h / 2), bevel=.008), gach if t == 0 else kem); wear(box((2 * w + .06, 2 * d + .06, .05), (0, 0, zt + h - .01), bevel=.012), trang)
            if t == 0: wear(box((2 * w * .88, .02, h * .52), (0, -d - .004, zt + h * .50), bevel=0), kinh); [wear(box((.03, .04, h * .52), (x, -d - .012, zt + h * .50), bevel=0), trang) for x in np.linspace(-w * .88, w * .88, 5)]; wear(box((2 * w * .92, .13, .05), (0, -d - .05, zt + h * .23), bevel=.01), go_); [banh_mi((x, -d - .08, zt + h * .23 + .05), .085, .30, 90) for x in np.linspace(-w * .72, w * .72, 6)]; mai_soc(-w - .04, w + .04, -d, zt + h * .94, .25, ow, 10); doi(cum(mai_soc, -d - .03, d + .03, -w, zt + h * .94, .20, ow, 7), rot=(0, 0, 90)); phai(lambda zt=zt, h=h: wear(box((2 * d * .70, .02, h * .46), (0, -w - .004, zt + h * .50), bevel=0), kinh))
            else: [cua_so(x, -d, zt + h * .50, .17, h * .52, trang, kinh, ow) for x in (-w * .58, 0, w * .58)]; [phai(cua_so, y, -w, zt + h * .50, .17, h * .52, trang, kinh, ow) for y in (-d * .46, d * .46)]
            zt += h
        ox = -w * .55; zk = dinh - (.30 if cap < 4 else .62); tru((ox, d * .55, zt - .05), (ox, d * .55, zk), .105, gach, 28); torus(.108, .030, (ox, d * .55, zk), m=trang); khoi_bep((ox, d * .55, zk + .06), 4 if cap < 4 else 3, .85)
        if not mu: [tru((x, -.02, zt), (x, -.02, zt + .14), .022, go_, 10) for x in (-.26, .26)]; banh_mi((.05, -.04, zt + .28), w * .98, (1.05, 1.15, 1.2)[cap - 1], -18)
        else:  # mũ đầu bếp trên nóc, ổ bánh mì gác ngang
            r = .34; tru((.10, .04, zt), (.10, .04, zt + (dinh - zt) * .52), r, trang, 48); torus(r * 1.02, .034, (.10, .04, zt + .07), m=ow); zz = zt + (dinh - zt) * .62; [wear(ball(.20, (.10 + .24 * math.cos(a), .04 + .24 * math.sin(a), zz)), trang) for a in [2 * math.pi * i / 7 for i in range(7)]]; wear(ball(.29, (.10, .04, zz + .05), (1, 1, .88)), trang); banh_mi((-.12, -d - .16, zt - .02), w * .80, .92, 0)
    doi(cum(nha), (.02, .18, 0))
    if cap > 1:  # lò gạch vòm trước sân
        o = wear(ball(.21, (-.70, -.66, z + .06), (1, 1, .95)), gach); tru((-.62, -.70, z + .10), (-.54, -.745, z + .10), .085, MUC, 24); tru((-.60, -.71, z + .09), (-.525, -.753, z + .09), .062, sang('#ff7a1e', 2.4), 24); torus(.088, .020, (-.535, -.748, z + .10), (90, 0, 60), trang)
    x, y = .66, -.72; wear(box((.34, .18, .15), (x, y, z + .075), (0, 0, .3), .012), go_); [banh_mi((x - .10 + i * .07, y + (i % 2) * .03, z + .17 + .02 * (i % 2)), .10, .42, 100) for i in range(4)]; cap > 2 and chau_cay(-.82, .10); cap == 5 and bien_doc('HOTEL', w + .10, .18 - d - .24, 1.55, 1.25, son_chu())

# ================= Nón lá: nhà thuỷ tạ mái nón giữa đầm sen =================
def ao(da, nuoc):  # ô đất là mặt ao có bờ kè
    nen_vuong(.97, 0, .05, da); nen_vuong(.90, .05, .066, nuoc, 0)
    for k in range(4): o = wear(box((1.94, .09, .09), (0, 0, 0), bevel=.014), da); o.matrix_world = Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ Matrix.Translation((0, -.925, .075))
    return .068
def dam_sen(cho_, z, k=1):  # lá sen, hoa sen hồng
    la = [nham(paint(h, .45, .2), .4) for h in ('#4f9a50', '#3b8246')]; [la_sen((x, y, z + .004 + .004 * (i % 3)), r * k, la[i % 2], q.uniform(0, 360)) for i, (x, y, r) in enumerate(cho_)]
    gieo(sen(nham(paint('#ff7fae', .5, .2), .35), paint('#ffd24a', .5), .135), [Matrix.Translation((x + .03, y, z + .035)) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Scale(k * (r / .13), 4) for x, y, r in cho_[::2]])
def non_la(cap):
    la_non, go_, ow, be_ = dan('#f6e4b6', '#ead29a', '#b8965a', .07, .024), go('#8a5a34', '#5a3820', (5, 5, 1), .6), son_chu(rough=.6, coat=.1), chat('#cfc6b2', '#a1988a', 5, .85, .5, .10); kinh = sang('#ffc062', .8)
    z0 = ao(be_, chat('#3f9f92', '#26777a', 2.2, .07, .22, 0, .3, .6)); R = (.48, .56, .56, .58, .58)[cap - 1]; ht = ((.50,), (.62,), (.60, .46), (.56, .46, .42), (.54, .44, .42, .40))[cap - 1]; dinh = CAO_CAP[cap]; cx, cy = .08, .14
    def non_(r, z, H): wear(lathe('non', [(r, 0, 1), (r * .97, .012, 1), (r * .50, H * .50), (.012, H, 1), (0, H - .02, 1), (r * .92, -.004, 1)], 72), la_non).location = (0, 0, z); [torus(r * (1 - t) * .985 + .006, .013 if i else .024, (0, 0, z + H * t + .006), m=ow if i in (0, 2) else go_) for i, t in enumerate((.012, .24, .46, .70))]
    def nha():
        z = z0 + .20; tru((0, 0, z - .05), (0, 0, z), R + .16, go_, 48, .008); [tru((x, y, z0 - .02), (x, y, z - .03), .030, go_, 12) for x, y in [((R + .08) * math.cos(a), (R + .08) * math.sin(a)) for a in [2 * math.pi * i / 10 for i in range(10)]]]; [wear(box((.24, .15, .03), (0, -R - .22 - .15 * i, z - .03 - .02 * i), bevel=.006), go_) for i in range(2)]
        for t, h in enumerate(ht):
            r = R - .07 * t; tru((0, 0, z), (0, 0, z + h), r * .74, nham(paint('#f3e3c0', .85), .15), 40); gieo(wear(box((.02, .15, h * .60), (r * .74, 0, z + h * .42), bevel=0), kinh), [Matrix.Rotation(math.radians(g), 4, 'Z') for g in range(-135, 60, 45)]); gieo(wear(box((.03, .020, h * .62), (r * .75, 0, z + h * .42), bevel=0), go_), [Matrix.Rotation(math.radians(g + e), 4, 'Z') for g in range(-135, 60, 45) for e in (-10, 0, 10)])
            for i in range(10): a = 2 * math.pi * i / 10; p = V((r * math.cos(a), r * math.sin(a), z)); tru(p, p + V((0, 0, h)), .022, go_, 12)
            torus(r, .014, (0, 0, z + .17), m=go_); torus(r, .010, (0, 0, z + .09), m=go_); [limb([(r * math.cos(b), r * math.sin(b), z + h * .96) for b in (a, a + .16, a + .31)], (.05, .035, .05), ow) for a in [2 * math.pi * i / 10 for i in range(10)]]; z += h
            if t < len(ht) - 1: non_(r + .22, z - .05, .30); z += .14
        non_(R - .07 * (len(ht) - 1) + .27, z - .05, dinh - z + .02); r = R - .07 * (len(ht) - 1) + .24
        quay_mat(lambda: [limb([(s * r, 0, z - .04), (s * r * .96, -.02, z - .20), (s * r * 1.04, -.02, z - .36), (s * r * .94, -.02, z - .50)], (.012, .030, .026, .034), ow) for s in (-1, 1)])  # quai nón bằng lụa
    doi(cum(nha), (cx, cy, 0)); dam_sen([(-.66, -.62, .15), (-.40, -.78, .12), (-.80, -.32, .13), (.72, -.66, .15), (.50, -.80, .11), (.82, -.36, .12), (-.80, .30, .13), (-.62, -.30, .10), (.80, .72, .12), (-.72, .74, .13)], z0)
    cap > 1 and ghe((-.10, -.74, z0 - .02), 8, .36, ('#8a5a34', '#5a3820'), ('#7a4aa8',)); cap > 2 and co((.60, -.42, z0), 200, .55); cap == 5 and bien_doc('HOTEL', -.80, -.74, .95, 1.28, son_chu())

# ================= Tóc dài kẹp nơ: đình làng Kinh Bắc, sàn cao, đầu đao vươn xa =================
def rong_noc(w, z, m, k=1):  # hai rồng chầu mặt trời trên bờ nóc
    for s in (-1, 1): limb([(s * w, 0, z), (s * w * .80, 0, z + .10 * k), (s * w * .62, 0, z + .03 * k), (s * w * .44, 0, z + .11 * k), (s * w * .28, 0, z + .06 * k), (s * w * .20, 0, z + .14 * k)], [.014 * k, .030 * k, .034 * k, .036 * k, .034 * k, .030 * k], m); wear(ball(.048 * k, (s * w * .19, 0, z + .165 * k), (1.2, .8, .9)), m); [limb([(s * w * (.21 + .02 * e), e * .02, z + .19 * k), (s * w * .27, e * .03, z + .27 * k)], (.012 * k, .004 * k), m) for e in (-1, 1)]
    tru((0, -.018, z + .13 * k), (0, .018, z + .13 * k), .066 * k, paint('#ffcf3a', .25, .5, .4), 28); [limb([(.066 * k * math.cos(a), 0, z + .13 * k + .066 * k * math.sin(a)), (.115 * k * math.cos(a), 0, z + .13 * k + .115 * k * math.sin(a))], (.016 * k, .003 * k), m) for a in [math.pi * i / 4 for i in range(8)]]
def toc_dai(cap):
    ngoi, go_, bo, da, vang, ow, lot = ngoi_chu(), go('#7e4424', '#4c2612', (6, 6, .8), .5), chat('#f1e6cc', '#cdbf9d', 5, .75, .4), chat('#c2b9a6', '#958c7c', 5, .9, .6, .12), VANG(), son_chu(), None; kinh = sang('#ffb952', .85); z = san(dan('#c4704e', '#ab5a3e', '#6e3626', .17, .085, .85), da)
    w, d = ((.54, .34), (.62, .38), (.62, .40), (.62, .42), (.62, .42))[cap - 1]; ht = ((.42,), (.54,), (.56, .30), (.56, .34, .30), (.54, .38, .34, .30))[cap - 1]; san_ = (.16, .20, .22, .24, .24)[cap - 1]; dinh = CAO_CAP[cap] - .22
    def than(t, W, D, zt, h):
        wear(box((2 * W - .06, 2 * D - .06, h), (0, 0, zt + h / 2), bevel=.004), go_)
        if t == 0:
            for i in range(3): cua_go((i - 1) * W * .64, -D + .02, zt + .02, W * .56, h * .84, go_, kinh, 4)
            for x in np.linspace(-W, W, 5): tru((x, -D - .07, zt), (x, -D - .07, zt + h), .034, go_, 20); tru((x, -D - .07, zt), (x, -D - .07, zt + .05), .050, bo, 20)
            lan_can(-W, -.16, -D - .10, zt, .15, go_, 6); lan_can(.16, W, -D - .10, zt, .15, go_, 6); phai(lambda: [tru((y, -W - .03, zt), (y, -W - .03, zt + h), .030, go_, 16) for y in np.linspace(-D, D, 4)]); phai(lambda: [wear(box((D * .50, .02, h * .52), (y, -W + .022, zt + h * .50), bevel=0), kinh) for y in (-D * .5, D * .5)]); phai(lan_can, -D, D, -W - .05, zt, .15, go_, 8)
        else: wear(box((2 * W * .92, .02, h * .44), (0, -D + .024, zt + h * .50), bevel=0), kinh); [wear(box((.024, .03, h), (x, -D + .018, zt + h / 2), bevel=0), go_) for x in np.linspace(-W * .92, W * .92, 9)]; phai(lambda: wear(box((2 * D * .86, .02, h * .44), (0, -W + .024, zt + h * .50), bevel=0), kinh))
    def mai(W, D, zt, H, con, cuoi): mai_dao(W + .08, D + .08, zt, H, .34 if cuoi else .26, con if cuoi else 1 - (1 - con) * min(W, D) / (min(W, D) + .08) - .08 / (min(W, D) + .08), ngoi, bo)
    def nha():
        zt = z; wear(box((2 * w + .30, 2 * d + .34, .07), (0, 0, zt + .035), bevel=.012), da); [tru((x, y, zt + .05), (x, y, zt + san_), .036, da, 16) for x in np.linspace(-w - .04, w + .04, 5) for y in (-d - .08, 0, d + .04)]; wear(box((2 * w + .22, 2 * d + .26, .05), (0, 0, zt + san_), bevel=.008), go_); [wear(box((.30, .09, (san_) * (.8 - .27 * i)), (0, -d - .19 - .085 * i, zt + san_ * (.4 - .135 * i)), bevel=.006), da) for i in range(3)]
        chong(w, d, zt + san_ + .025, ht, dinh, than, mai, .08, .24, .24); W, D = w - .08 * (len(ht) - 1) + .32, d - .08 * (len(ht) - 1) + .32; r = W - .96 * D; tru((-r, 0, dinh), (r, 0, dinh), .046, bo, 16); rong_noc(max(r, .16) + .05, dinh + .02, vang, .95)
    doi(cum(nha), (.02, .16, 0))
    def quai_thao(): tru((0, .012, 0), (0, -.012, 0), .165, dan('#f2dfae', '#e4c98c', '#b08c50', .05, .02), 48); torus(.165, .014, (0, 0, 0), (90, 0, 0), ow); torus(.085, .008, (0, -.012, 0), (90, 0, 0), ow); [limb([(s * .13, -.01, -.10), (s * .15, -.02, -.24), (s * .12, -.02, -.36)], (.010, .018, .024), ow) for s in (-1, 1)]
    zq = (.62, .66, .70, .74, .78)[cap - 1]; [(tru((x, y, z), (x, y, zq - .10), .014, go_, 10), quay_mat(quai_thao, at=(x, y, zq))) for x, y in ((-.78, -.70), (.76, -.76))[:1 if cap < 2 else 2]]; cap > 2 and [chau_cay(x, -.62, z, .11, '#4f9a45', '#a8b4bc') for x in (-.44, .44)]; cap == 5 and bien_doc('HOTEL', w + .20, .16 - d - .34, 1.35, 1.20, son_chu())

# ================= Kính cận: nhà học kiểu Khuê Văn Các =================
def kinh_can(cap):
    ngoi, son, bo, da, gach, vang, ow, kinh = ngoi_chu(), SON_DO, chat('#f1e6cc', '#cdbf9d', 5, .75, .4), chat('#c9c0ad', '#9b9282', 5, .88, .5, .1), chat('#e2cfa8', '#bfa87c', 3, .9, .5), VANG(), son_chu(), sang('#ffcf5a', 1.1); z = san(dan('#b9755a', '#a26048', '#6a3a2a', .16, .08, .85), da); dinh = CAO_CAP[cap] - .14; a = (.42, .46, .48, .48, .48)[cap - 1]; tru_ = (.42, .54, .60, .54, .54)[cap - 1]; gac = ((.46,), (.58,), (.54, .46), (.54, .47, .42), (.52, .47, .43, .39))[cap - 1]; nen_ = (.08, .12, .18, .20, .20)[cap - 1]
    def cua_tron(c, zc, r):  # cửa tròn có tia như sao Khuê
        tru((0, -c + .01, zc), (0, -c - .012, zc), r, kinh, 48); torus(r * 1.04, r * .12, (0, -c - .012, zc), (90, 0, 0), vang); [tru((r * .30 * math.cos(b), -c - .018, zc + r * .30 * math.sin(b)), (r * 1.0 * math.cos(b), -c - .018, zc + r * math.sin(b)), r * .055, son, 8) for b in [math.pi * i / 6 for i in range(12)]]; torus(r * .30, r * .07, (0, -c - .018, zc), (90, 0, 0), son)
    def nha():
        zt = z; nen_vuong(a + .22, zt, zt + nen_, da, .014); [wear(box((.36, .09, nen_ * (.75 - .3 * i)), (0, -a - .26 - .085 * i, zt + nen_ * (.375 - .15 * i)), bevel=.006), da) for i in range(2)]; zt += nen_
        for x in (-a + .02, a - .02):
            for y in (-a + .02, a - .02): wear(box((.15, .15, tru_), (x, y, zt + tru_ / 2), bevel=.012), gach); wear(box((.19, .19, .05), (x, y, zt + .03), bevel=.008), da); wear(box((.18, .18, .04), (x, y, zt + tru_ - .03), bevel=.008), da)
        wear(box((.075, .012, tru_ * .62), (-a + .02, -a - .062, zt + tru_ * .50), bevel=0), ow); wear(box((.075, .012, tru_ * .62), (a - .02, -a - .062, zt + tru_ * .50), bevel=0), ow); phai(lambda: [wear(box((.075, .012, tru_ * .62), (s * (a - .02), -a - .062, zt + tru_ * .50), bevel=0), ow) for s in (-1, 1)]); wear(box((2 * a + .14, 2 * a + .14, .06), (0, 0, zt + tru_), bevel=.008), son); zt += tru_ + .03
        for t, h in enumerate(gac):
            c = a - .04 - .04 * t; wear(box((2 * c, 2 * c, h), (0, 0, zt + h / 2), bevel=.006), son); [wear(box((.045, .045, h), (x, y, zt + h / 2), bevel=.004), vang) for x, y in ((-c, -c), (c, -c), (c, c))]; cua_tron(c, zt + h * .47, h * .37); phai(cua_tron, c, zt + h * .47, h * .37); lan_can(-c - .07, c + .07, -c - .08, zt - .02, .10, vang, 9); phai(lan_can, -c - .07, c + .07, -c - .08, zt - .02, .10, vang, 9); zt += h; W = c + .16
            if t < len(gac) - 1 or cap > 1: mai_dao(W, W, zt - .04, .16, .10, 1 - (.19 if t < len(gac) - 1 else .28) / W, ngoi, bo); zt += .12
            if t == len(gac) - 1 and cap > 1: c2 = W - .29; wear(box((2 * c2, 2 * c2, .16), (0, 0, zt + .06), bevel=.004), son); wear(box((2 * c2 + .02, 2 * c2 + .02, .03), (0, 0, zt + .08), bevel=0), vang); zt += .14; W = c2 + .18
        mai_dao(W, W, zt - .05, dinh - zt + .05, .14, .10, ngoi, bo); wear(ball(.062, (0, 0, dinh + .05)), vang); wear(ball(.036, (0, 0, dinh + .13)), vang)
    doi(cum(nha), (.10, .16, 0))
    def bia(): m = chat('#9aa39c', '#6f7972', 6, .85, .6); wear(ball(.10, (0, 0, .045), (1.25, .95, .60)), m); wear(ball(.036, (0, -.125, .06)), m); wear(box((.13, .035, .26), (0, 0, .21), bevel=.012), m); tru((0, -.018, .33), (0, .018, .33), .065, m, 24)  # bia tiến sĩ trên lưng rùa
    [doi(cum(bia), (x, y, z), k=1.05) for x, y in ((-.72, -.34), (-.72, -.04), (-.72, .26), (-.72, .56))[:(0, 2, 3, 4, 4)[cap - 1]]]
    zb = (.80, .92, 1.0, 1.1, 1.1)[cap - 1]; x, y = -.66, -.74; wear(lathe('nghien', [(0, 0, 1), (.12, 0, 1), (.13, .07, 1), (.10, .07, 1), (.08, .04), (0, .04, 1)], 40), nham(paint('#2a2a30', .3, .5), .5)).location = (x, y, z); limb([(x, y, z + .03), (x, y, z + .10), (x, y, z + .17), (x, y, z + .22)], (.004, .036, .042, .034), MUC); tru((x, y, z + .21), (x, y, z + zb), .030, ow, 20); [tru((x, y, zz), (x, y, zz + .03), .034, vang, 20) for zz in (z + .21, z + zb)]  # bút lông dựng trên nghiên
    cap == 5 and bien_doc('HOTEL', .74, -.62, .98, 1.25, son_chu()); cap > 2 and chau_cay(.44, -.76, z, .11, '#4f9a45', '#a8b4bc')

# ================= Áo dài khăn đóng: nhà rường, cung điện Huế =================
def long_(at, cao, ow, k=1):  # lọng
    x, y, z = at; tru(at, (x, y, z + cao), .012, VANG_, 10); o = wear(lathe('long', [(.17 * k, 0, 1), (.165 * k, .02), (.09 * k, .085 * k), (0, .11 * k, 1)], 40), ow); o.location = (x, y, z + cao - .06); torus(.17 * k, .010, (x, y, z + cao - .06), m=VANG_); gieo(wear(box((.012, .010, .045), (.168 * k, 0, 0), bevel=0), VANG_), [Matrix.Translation((x, y, z + cao - .085)) @ Matrix.Rotation(2 * math.pi * i / 18, 4, 'Z') for i in range(18)])
def khan_dong(cap):
    ngoi, son, bo, da, vang, ow, kinh, go_ = ngoi_chu(), paint('#a3211a', .32, .5), chat('#f3e2b4', '#d8bd7c', 5, .7, .3), chat('#cfc6b4', '#a0978a', 5, .88, .5, .1), VANG(), son_chu(), sang('#ffbf58', .8), go('#7a3a20', '#48200e', (6, 6, .8), .45); lam = paint('#2a6fb8', .35, .4); z = san(dan('#c08066', '#a86a52', '#70402f', .17, .085, .85), da); w, d = ((.56, .34), (.62, .38), (.62, .40), (.62, .42), (.62, .42))[cap - 1]; ht = ((.56,), (.66, .34), (.66, .56, .30), (.64, .56, .50, .30), (.64, .56, .52, .48, .30))[cap - 1]; nen_ = (.10, .14, .18, .20, .20)[cap - 1]; dinh = CAO_CAP[cap] - .20
    def than(t, W, D, zt, h):
        wear(box((2 * W - .05, 2 * D - .05, h), (0, 0, zt + h / 2), bevel=.004), son); wear(box((2 * W, 2 * D, h * .20), (0, 0, zt + h * .86), bevel=.004), lam if t % 2 else vang); [wear(box((.06, .02, h * .12), (x, -D - .008, zt + h * .86), bevel=0), vang if t % 2 else son) for x in np.linspace(-W * .86, W * .86, 7)]; [phai(lambda y=y: wear(box((.06, .02, h * .12), (y, -W - .008, zt + h * .86), bevel=0), vang if t % 2 else son)) for y in np.linspace(-D * .7, D * .7, 4)]
        if h > .33:
            for i in range(5): cua_go((i - 2) * W * .385, -D + .02, zt, W * .34, h * .74, go_, kinh, 2)
            [tru((x, -D - .05, zt), (x, -D - .05, zt + h * .80), .026, son, 18) for x in np.linspace(-W, W, 6)]; phai(lambda: [tru((y, -W - .04, zt), (y, -W - .04, zt + h * .80), .026, son, 18) for y in np.linspace(-D, D, 4)]); phai(lambda: [wear(box((D * .46, .02, h * .44), (y, -W + .02, zt + h * .46), bevel=0), kinh) for y in (-D * .5, D * .5)])
            if t: lan_can(-W - .04, W + .04, -D - .09, zt, .12, vang, 13); phai(lan_can, -D - .04, D + .04, -W - .08, zt, .12, vang, 9)
    def mai(W, D, zt, H, con, cuoi): mai_dao(W, D, zt, H, .075, con, ngoi, bo)
    def nha():
        wear(box((2 * w + .44, 2 * d + .40, nen_ * .5), (0, 0, z + nen_ * .25), bevel=.010), da); wear(box((2 * w + .24, 2 * d + .24, nen_), (0, 0, z + nen_ / 2), bevel=.010), da); [wear(box((.32, .08, nen_ * (.8 - .27 * i)), (0, -d - .16 - .075 * i, z + nen_ * (.4 - .135 * i)), bevel=.005), bo) for i in range(3)]
        chong(w, d, z + nen_, ht, dinh, than, mai, .045, .15, .17); W, D = w - .045 * (len(ht) - 1) + .15, d - .045 * (len(ht) - 1) + .15; r = W - .96 * D; tru((-r, 0, dinh), (r, 0, dinh), .038, bo, 14); rong_noc(max(r, .14) + .06, dinh + .015, vang, .85)
    doi(cum(nha), (.04, .22, 0))
    # hồ sen bán nguyệt và bình phong trước nhà
    if cap > 1: wear(box((.92, .30, .05), (-.02, -.78, z + .02), bevel=.02), da); wear(box((.84, .22, .02), (-.02, -.78, z + .042), bevel=0), chat('#3f9f92', '#26777a', 2.2, .07, .22, 0, .3, .6)); dam_sen([(-.30, -.80, .085), (-.05, -.75, .075), (.22, -.80, .085)], z + .054, .85)
    def binh_phong(): wear(finish(khoi([(-.21, 0), (.21, 0), (.21, .17), (.15, .17), (.13, .23), (.06, .23), (0, .28), (-.06, .23), (-.13, .23), (-.15, .17), (-.21, .17)], -.025, .025, bo, .008), 0, False), bo).matrix_world = Matrix.Rotation(math.pi / 2, 4, 'X'); tru((0, -.024, .125), (0, -.036, .125), .070, ow, 32); torus(.072, .009, (0, -.034, .125), (90, 0, 0), vang)
    doi(cum(binh_phong), (-.66, -.50, z), (0, 0, 10), 1.05); [long_((x, y, z), c, ow) for x, y, c in ((.62, -.52, .56), (-.84, -.84, .62), (.84, -.84, .62))[:(1, 2, 3, 3, 3)[cap - 1]]]; cap == 5 and bien_doc('HOTEL', w + .12, .22 - d - .24, 1.45, 1.22, son_chu())

# ================= Khăn rằn: nhà lá ven kênh Nam Bộ =================
def khan_o():  # vải khăn rằn ô vuông màu chủ
    m = nham(paint('#ffffff', .9, 0), .1); t = m.node_tree; ck, co_ = t.nodes.new('ShaderNodeTexChecker'), t.nodes.new('ShaderNodeTexCoord'); ck.inputs['Scale'].default_value = 17; ck.inputs['Color2'].default_value = (*lin(rgb('#fbf6ea')), 1); CHU.append((ck.inputs['Color1'], lambda h: h)); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.013, .017, .011); t.links.new(co_.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], ck.inputs[0]); t.links.new(ck.outputs[0], bsdf(m).inputs['Base Color']); return m
def mai_la_hai(W, D, z, H, m, tuong, lop=7):  # mái lá hai dốc, đầu hồi lộ vách
    n = 40
    for s in (-1, 1):
        for i in range(lop): t, t2 = i / lop, min(1, (i + 1.5) / lop); xs = np.linspace(-W, W, n); wear(mesh('la', [(x, s * D * (1 - t), z + H * t - q.uniform(0, .035)) for x in xs] + [(x, s * D * (1 - t2), z + H * t2 + .022) for x in xs], [(j, j + 1, n + j + 1, n + j) for j in range(n - 1)]), m)
    for x in (-W + .13, W - .13): wear(mesh('hoi', [(x, -D + .10, z), (x, D - .10, z), (x, 0, z + H - .06)], [(0, 1, 2)]), tuong)
    tru((-W - .01, 0, z + H), (W + .01, 0, z + H), .045, m, 14); [tru((s * (W - .02), e * D * 1.02, z - .02), (s * (W - .02), -e * D * .10, z + H * 1.10), .016, go('#8a6540', '#57402a', (5, 5, 1), .8), 8) for s in (-1, 1) for e in (-1, 1)]
def khan_ran(cap):
    la, go_, vach, kr, ow, tre = chat('#b9a05e', '#7f6a38', 15, .95, .9, 0, 0, .1), go('#8a6540', '#57402a', (5, 5, 1), .8), xay('#d8bc7e', '#c0a062', '#7a6034', .05, .16), khan_o(), son_chu(rough=.8, coat=0), go('#b8b45a', '#8a8a3c', (3, 3, 14), .6); kinh, toi = sang('#ffb84e', .75), vai('#3a2414'); nen_vuong(.97, 0, .05, chat('#7f7a4a', '#5d5a34', 5, .95, .7)); nen_vuong(.94, .05, .062, chat('#7f9a6a', '#4f7a5e', 1.8, .08, .2, 0, .3, .6), 0); o = wear(box((.62, 1.88, .09), (.63, 0, .085), bevel=.03), chat('#86a850', '#66863a', 6, .95, .8)); z = .068
    w, d = ((.48, .36), (.56, .42), (.56, .42), (.58, .44), (.58, .44))[cap - 1]; ht = ((.50,), (.52, .42), (.52, .46, .40), (.52, .46, .44, .40), (.52, .46, .44, .42, .40))[cap - 1]; san_ = .24
    def than(t, W, D, zt, h):
        wear(box((2 * W, 2 * D, h), (0, 0, zt + h / 2), bevel=.006), vach); [tru((x, y, zt), (x, y, zt + h), .026, go_, 12) for x, y in ((-W, -D), (W, -D), (W, D), (-W * .3, -D), (W * .3, -D))]; wear(box((W * .52, .03, h * .78), (0, -D - .006, zt + h * .39), bevel=0), toi if t else kinh); wear(box((W * .24, .02, h * .74), (-W * .14, -D - .024, zt + h * .41), bevel=0), kr)
        for x in (-W * .66, W * .66): cua_so(x, -D, zt + h * .52, .16, h * .34, go_, kinh, None, 3)
        phai(cua_so, 0, -W, zt + h * .52, .20, h * .34, go_, kinh, None, 4)
        if t: wear(box((2 * W + .04, .13, .025), (0, -D - .055, zt), bevel=.004), go_); lan_can(-W, W, -D - .10, zt, .15, tre, 9)
    def mai(W, D, zt, H, con, cuoi): mai_la_hai(W, D, zt, H, la, vach) if cuoi else mai_rom(W, D, zt, H, la, con, 3); vien_mai(W - .012, D - .012, zt - .045, kr, .10)
    def nha():
        zt = z + san_; [tru((x, y, z - .02), (x, y, zt), .026, go_, 10) for x in np.linspace(-w - .06, w + .06, 4) for y in (-d - .26, -d * .2, d)]; wear(box((2 * w + .20, 2 * d + .38, .035), (0, -.12, zt - .01), bevel=.004), go_); lan_can(-w - .08, -.12, -d - .29, zt, .14, tre, 5); [chum((x, -d - .16, zt), .72, h) for x, h in ((w * .72, '#7a4a2c'), (w * .98, '#8e5a34'))]; [wear(box((.20, .05, .025), (0, -d - .33 - .05 * i, zt - .05 - .06 * i), bevel=.004), go_) for i in range(4)]; chong(w, d, zt, ht, CAO_CAP[cap] - .10, than, mai, .045)
    doi(cum(nha), (.10, .24, 0)); cau((.88, .10, .12), (1.0, 1.45, 1.75, 2.0, 2.2)[cap - 1], .95); cap > 1 and cau((-.82, .84, .07), (0, 1.8, 2.2, 2.6, 2.9)[cap - 1], 1.0); cap > 2 and cau((.86, .82, .12), (0, 0, 2.1, 2.5, 2.8)[cap - 1], .95)
    ghe((-.50, -.72, z - .02), 14, .40, ('#8a5a34', '#5a3820'), ('#2f8f9a',) if cap > 1 else ()); gieo(la_cay(.36, .030, nham(paint('#5f9a3a', .5, .1), .3)), [Matrix.Translation((x, y, z)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(-q.uniform(.9, 1.35), 4, 'Y') for x, y in ((-.84, -.30), (-.82, .16), (-.84, .46)) for _ in range(9)])
    if cap > 1: limb([(-.08, -.88, .30), (.20, -.86, .34), (.52, -.84, .20)], (.022,) * 3, tre); [tru((x + s * .07, -.86 + s * .02, z), (x - s * .07, -.86 - s * .02, .52), .012, tre, 8) for x in (.0, .30) for s in (-1, 1)]; limb([(-.08, -.86, .50), (.22, -.84, .54), (.54, -.82, .40)], (.010,) * 3, tre)  # cầu khỉ
    tru((-.84, -.86, z), (-.84, -.86, .95), .014, go_, 10); wear(box((.26, .012, .19), (-.70, -.86, .84), bevel=0), kr); cap == 5 and bien_doc('HOTEL', w + .14, .24 - d - .34, 1.55, 1.22, son_chu())

# ================= Tóc tết: nhà sàn gỗ vùng cao, viền thổ cẩm =================
def sa_moc(at, cao):  # cây sa mộc thon nhọn
    x, y, z = at; tru(at, (x, y, z + cao), .022, go('#6a4a30', '#42301e', (4, 4, 3), .9), 10); gieo(la_cay(.20, .05, nham(paint('#3f7f45', .6, .1), .25)), [Matrix.Translation((x, y, z + cao * (.22 + .80 * t))) @ Matrix.Rotation(2.4 * i, 4, 'Z') @ Matrix.Rotation(.35, 4, 'Y') @ Matrix.Scale(1.15 - .95 * t, 4) for i, t in enumerate(np.linspace(0, 1, 70))])
def toc_tet(cap):
    tranh, go_, van, da, ow, kinh, toi = chat('#9c7c4c', '#6a5230', 14, .95, .9, 0, 0, .1), go('#8e5c34', '#5a3618', (5, 5, 1), .7), go('#b07a48', '#7e5228', (12, 1, 1), .7), chat('#a9a596', '#7a766a', 5, .92, .8, .16), son_chu(rough=.8, coat=0), sang('#ffb54a', .8), vai('#33200f'); mau_ = [vai(h) for h in ('#ffd23a', '#ffffff', '#e0342c')]; z = san(chat('#7fa64a', '#5f8436', 6, .95, .8), da)
    w, d = ((.48, .36), (.56, .42), (.58, .42), (.60, .44), (.60, .44))[cap - 1]; ht = ((.50,), (.52, .40), (.52, .44, .38), (.52, .44, .42, .38), (.52, .44, .42, .40, .38))[cap - 1]; san_ = (.30, .36, .38, .40, .40)[cap - 1]
    def tho_cam(W, D, zt, cao):  # dải thổ cẩm chạy quanh: nền màu chủ, hình thoi vàng trắng đỏ
        vien_mai(W, D, zt, ow, cao); b = cao * .95
        for i, m in enumerate(mau_): o = wear(box((b * .60, .012, b * .60), (0, 0, 0), (0, math.pi / 4, 0), 0), m); n1, n2 = int(2 * W / b / 1.05), int(2 * D / b / 1.05); gieo(o, [Matrix.Translation((-W + (j + .5) * 2 * W / n1, -D - .012, zt)) for j in range(i, n1, 3)] + [Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Translation((-D + (j + .5) * 2 * D / n2, -W - .012, zt)) for j in range(i, n2, 3)])
    def than(t, W, D, zt, h):
        wear(box((2 * W, 2 * D, h), (0, 0, zt + h / 2), bevel=.004), van); [tru((x, y, zt), (x, y, zt + h), .030, go_, 12) for x, y in ((-W, -D), (W, -D), (W, D), (-W * .34, -D), (W * .34, -D))]; wear(box((W * .50, .03, h * .76), (0, -D - .006, zt + h * .38), bevel=0), kinh if t == 0 else toi); [cua_so(x, -D, zt + h * .54, .17, h * .40, go_, kinh, None, 3) for x in (-W * .67, W * .67)]; [phai(cua_so, y, -W, zt + h * .54, .17, h * .40, go_, kinh, None, 3) for y in (-D * .45, D * .45)]
        tho_cam(W + .014, D + .014, zt + .070, .115)
        if t: wear(box((2 * W + .06, .14, .025), (0, -D - .06, zt), bevel=.004), go_); lan_can(-W, W, -D - .11, zt, .15, go_, 11)
    def mai(W, D, zt, H, con, cuoi): mai_rom(W, D, zt, H, tranh, con, 7 if cuoi else 3); tho_cam(W - .008, D - .008, zt - .045, .100)
    def nha():
        zt = z + san_; [tru((x, y, z), (x, y, zt), .034, go_, 12) for x in np.linspace(-w - .05, w + .05, 4) for y in (-d - .24, -d * .1, d)]; wear(box((2 * w + .22, 2 * d + .36, .045), (0, -.10, zt - .015), bevel=.004), go_); lan_can(-w - .08, w * .30, -d - .26, zt, .15, go_, 9); phai(lan_can, -d - .26, d, -w - .10, zt, .15, go_, 8); xt = w * .66
        [tru((xt + s * .10, -d - .26, zt), (xt + s * .10, -d - .56, z), .018, go_, 10) for s in (-1, 1)]; [wear(box((.22, .06, .020), (xt, -d - .26 - .30 * t_, zt - san_ * t_), bevel=.003), go_) for t_ in (.14, .32, .50, .68, .86)]; ngo = nham(paint('#f5b81e', .5, .2), .4); gieo(wear(ball(.030, (0, 0, 0), (.8, .8, 1.7)), ngo), [Matrix.Translation((x, -d - .20 + q.uniform(-.02, .02), zt + ht[0] * .80 - .05 * j)) for x in np.linspace(-w * .95, -w * .20, 6) for j in range(3)]); chong(w, d, zt, ht, CAO_CAP[cap] - .06, than, mai, .05)
    doi(cum(nha), (.06, .22, 0))
    [wear(ball(q.uniform(.07, .10), (x, y, z + .03), (1.2, 1, .8)), da) for x, y in ((-.86, -.86), (-.70, -.88), (-.52, -.86), (-.86, -.68), (-.86, -.50))]; tru((-.72, -.42, z), (-.68, -.42, z + .46), .028, go('#5a4636', '#34261c', (9, 9, 3), .9), 12)
    for i, h in enumerate(('#ffffff', '#ffc4d8')): l = bui(.24, 90, nham(paint(h, .6, .1), .25), .55, .40); l.location = (-.68 + .05 * i, -.42 - .03 * i, z + .60 + .05 * i)
    if cap > 1: gui = dan('#c89a5a', '#a87a3c', '#6a4a22', .05, .03); o = wear(lathe('gui', [(0, 0, 1), (.06, 0, 1), (.10, .17, 1), (.085, .17, 1), (0, .12, 1)], 32), gui); o.location = (.30, -.80, z); torus(.098, .012, (.30, -.80, z + .16), m=ow)
    cap > 2 and sa_moc((.82, .84, z), .7 + .18 * cap); cap == 5 and bien_doc('HOTEL', -w - .04, .22 - d - .36, 1.55, 1.22, son_chu())

# ================= Ông Địa: miếu Thần Tài, thỏi vàng trên nóc =================
def thoi_vang(at, k=1, goc=0):  # thỏi vàng hình thuyền
    v = nham(paint('#ffc62e', .18, .7, .55), .5)
    def f(): u, p = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(0, math.pi, 22)); b = .15 * (1 - np.abs(u) ** 3) ** .7 + .012; top = .13 + .13 * np.abs(u) ** 2.4; luoi(.30 * u, b * np.cos(p), top - top * np.sin(p) ** .7, np.zeros((*u.shape, 3)), v); wear(mesh('mat', [(.30 * a, s * (.15 * (1 - abs(a) ** 3) ** .7 + .010), .125 + .13 * abs(a) ** 2.4) for s in (-1, 1) for a in np.linspace(-1, 1, 30)], [(i, i + 1, 31 + i, 30 + i) for i in range(29)]), v); wear(ball(.115, (0, 0, .13), (1.1, 1, .85)), v)
    return doi(cum(f), at, (0, 0, goc), k)
def chong_xu(x, y, z, n, r=.085): v = nham(paint('#f7bd34', .22, .6, .6), .5); [wear(lathe('xu', [(0, 0, 1), (r, 0, 1), (r, .026, 1), (r * .82, .026, 1), (r * .80, .020, 1), (0, .020, 1)], 32), v).__setattr__('location', (x + q.uniform(-.008, .008), y + q.uniform(-.008, .008), z + i * .027)) for i in range(n)]
def ong_dia(cap):
    ngoi, son, vang, da, ow, kinh, bo = ngoi_chu(), paint('#c4201a', .26, .6), VANG(), chat('#e6d6b4', '#bda77c', 5, .7, .3), son_chu(), sang('#ffc23a', 1.0), nham(paint('#f7c548', .25, .6, .5), .5); z = san(chat('#c8463a', '#a2322a', 3, .5, .2, 0, .2), da); w, d = ((.46, .36), (.52, .40), (.56, .42), (.58, .44), (.58, .44))[cap - 1]; ht = ((.54,), (.52, .32), (.54,), (.54, .44), (.54, .44, .42))[cap - 1]; dinh = CAO_CAP[cap] - (.26 if cap < 3 else .32)
    def than(t, W, D, zt, h):
        wear(box((2 * W, 2 * D, h), (0, 0, zt + h / 2), bevel=.006), son); [wear(box((2 * W + .02, 2 * D + .02, .035), (0, 0, zt + e), bevel=.004), vang) for e in (.03, h - .07)]
        if h > .35:
            o = tru((0, -D + .01, zt + h * .56), (0, -D - .014, zt + h * .56), h * .24, kinh, 36); wear(box((h * .48, .024, h * .50), (0, -D - .003, zt + h * .31), bevel=0), kinh); torus(h * .25, .016, (0, -D - .012, zt + h * .56), (90, 0, 0), vang); [wear(box((.105, .02, h * .62), (s * W * .72, -D - .010, zt + h * .46), bevel=.004), vang) for s in (-1, 1)]; [wear(box((.080, .024, h * .56), (s * W * .72, -D - .012, zt + h * .46), bevel=.004), ow) for s in (-1, 1)]; [chu(c, (s * W * .72, -D - .028, zt + h * (.62 - .17 * j)), h * .20, vang, font='timesbd.ttf', day=.006) for s, chu2 in ((-1, 'TÀI'), (1, 'LỘC')) for j, c in enumerate(chu2)]
            phai(lambda: [tru((0, -W + .01, zt + h * .50), (0, -W - .014, zt + h * .50), h * .22, kinh, 36), torus(h * .23, .016, (0, -W - .012, zt + h * .50), (90, 0, 0), vang)])
        [tru((x, y, zt), (x, y, zt + h), .034, vang if t else son, 18) for x, y in ((-W - .02, -D - .02), (W + .02, -D - .02), (W + .02, D))]
    def mai(W, D, zt, H, con, cuoi): mai_dao(W, D, zt, H, .13, .42 if cuoi else con, ngoi, bo)
    def nha():
        wear(box((2 * w + .30, 2 * d + .30, .10), (0, 0, z + .05), bevel=.010), da); [wear(box((.34, .08, .10 - .035 * i), (0, -d - .19 - .075 * i, z + .05 - .0175 * i), bevel=.005), da) for i in range(2)]
        if cap < 3: chong(w, d, z + .10, ht, dinh, than, mai, .05, .17, .20); W, D = w - .05 * (len(ht) - 1) + .17, d - .05 * (len(ht) - 1) + .17
        else:  # miếu ở dưới, chồng xu vàng khổng lồ ở giữa, miếu nhỏ trên cùng
            zt = z + .10; v = nham(paint('#f9bf34', .20, .6, .6), .5); R = .36
            for t, h in enumerate(ht): W, D = w - .05 * t, d - .05 * t; than(t, W, D, zt, h); zt += h; mai_dao(W + .14, D + .14, zt - .05, .20, .13, 1 - .20 / (D + .14), ngoi, bo); zt += .12
            wear(box((2 * W - .06, 2 * D - .06, .05), (0, 0, zt - .01), bevel=.01), vang); z2 = dinh - .62; n = max(4, round((z2 - zt) / .092)); b_ = (z2 - zt) / n; [(tru((dx, dy, zt + i * b_), (dx, dy, zt + (i + .90) * b_), R, v, 56, .014), torus(R * .97, .010, (dx, dy, zt + (i + .93) * b_), m=vang)) for i in range(n) for dx, dy in [(q.uniform(-.022, .022), q.uniform(-.022, .022))]]; [torus(R + .022, .030, (0, 0, zt + (z2 - zt) * e), m=ow) for e in (.30, .70)]
            W = D = .33; than(9, .30, .28, z2, .36); W, D = .46, .44; mai_dao(W, D, z2 + .31, dinh - z2 - .31, .12, .42, ngoi, bo)
        c = .58 * min(W, D); wear(box((2 * (W - c) + .03, 2 * (D - c) + .03, .05), (0, 0, dinh), bevel=.01), vang); quay_mat(thoi_vang, (0, 0, 0), (.95, 1.05, 1.2, 1.25, 1.25)[cap - 1], at=(0, 0, dinh + .02))
    doi(cum(nha), (.04, .18, 0)); thoi_vang((-.62, -.66, z), .95, 25); chong_xu(-.84, -.40, z, (3, 5, 7, 9, 11)[cap - 1]); cap > 1 and chong_xu(-.80, -.12, z, (0, 3, 5, 6, 8)[cap - 1]); cap > 1 and thoi_vang((.60, -.72, z), .72, 60); cap > 2 and (chong_xu(.84, -.52, z, 6), chong_xu(.40, -.84, z, 4))
    quat = lambda: (tru((0, .008, 0), (0, -.008, 0), .13, dan('#f0dca8', '#dcc080', '#a8864a', .05, .02), 40), torus(.13, .010, (0, 0, 0), (90, 0, 0), ow), tru((0, 0, -.12), (0, 0, -.34), .012, VANG_, 8)); cap > 2 and quay_mat(quat, at=(-.86, .30, z + .36)); [den_long((s * (w + .10) + .04, .18 - d - .20, z + .10 + ht[0] - .02), .066, nham(sang('#ffb42a', .9), .4), VANG_) for s in (-1, 1)]; cap == 5 and bien_doc('HOTEL', w + .14, .18 - d - .24, 1.40, 1.22, son_chu())

# ================= Chị Hằng: cung trăng trên mây =================
def may(at, k=1, n=7): m = nham(paint('#f4f1ff', .8, .1), .2); [wear(ball(q.uniform(.12, .20) * k, V(at) + V((q.uniform(-.26, .26) * k, q.uniform(-.20, .20) * k, q.uniform(-.02, .07) * k)), (1.25, 1.1, .72)), m) for _ in range(n)]
def tho(at, k=1, goc=0):  # thỏ ngọc
    def f(): m = nham(paint('#ffffff', .7, .2), .3); wear(ball(.10, (0, 0, .09), (1, 1.15, .95)), m); wear(ball(.075, (0, -.08, .20)), m); [limb([(s * .03, -.07, .25), (s * .045, -.05, .34), (s * .05, -.04, .41)], (.020, .026, .012), m) for s in (-1, 1)]; [wear(ball(.012, (s * .034, -.145, .215)), vai('#e2447c')) for s in (-1, 1)]; wear(ball(.035, (0, .12, .08)), m)
    return doi(cum(f), at, (0, 0, goc), k)
def chi_hang(cap):
    ngoi, tuong, tim, vang, ow, kinh, bo, go_ = ngoi_chu(), chat('#f3ecff', '#d2c4f0', 3, .6, .2, 0, .3), nham(paint('#8f7ad0', .35, .5), .4), VANG(), son_chu(rough=.55, coat=.2), sang('#ffe08a', 1.1), nham(paint('#fff0c0', .4, .4, .2), .4), go('#7a5a4a', '#4a342c', (5, 5, 1), .7); trang_ = nham(chat('#ffe070', '#f4c03c', 4, .5, .3, 0, .3), .4); b = bsdf(trang_); b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*lin(rgb('#ffcf4a')), 1), .42
    nen_vuong(.90, .02, .07, nham(paint('#c9bdf0', .7, .1), .2), .03); [may((.80 * math.cos(a) * 1.05, .80 * math.sin(a) * 1.05, .06), .80, 5) for a in [2 * math.pi * (i + .5) / 11 for i in range(11)]]; may((-.62, -.62, .10), .9); z = .10; dinh = CAO_CAP[cap]; w, d = ((.36, .30), (.42, .34), (.44, .36), (.46, .38), (.46, .38))[cap - 1]; ht = ((.38,), (.44, .28), (.46, .38, .24), (.46, .40, .36, .22), (.46, .40, .38, .36, .22))[cap - 1]
    R = (.56, .66, .74, .80, .84)[cap - 1]; zc = dinh - R + .02  # vầng trăng khuyết sau cung điện
    def khuyet():
        n = 60; g1, g2 = np.linspace(math.radians(52), math.radians(308), n), np.linspace(math.radians(79.5), math.radians(280.5), n); ng, tr = [(R * math.cos(a), R * math.sin(a)) for a in g1], [(R * .36 + R * .80 * math.cos(a), R * .80 * math.sin(a)) for a in g2]
        o = wear(finish(mesh('trang', [(x, y, z_) for y in (-.07, .07) for l in (ng, tr) for x, z_ in l], [f_ for i in range(n - 1) for f_ in ((i, i + 1, n + i + 1, n + i), (2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1), (i, 2 * n + i, 2 * n + i + 1, i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i))]), 0, False), trang_); o.matrix_world = Matrix.Rotation(math.radians(-28), 4, 'Y')
        [wear(ball(R * r_, (R * x, -.055, R * y_), (1, .35, 1)), nham(paint('#e8b43a', .6, .1), .3)) for r_, x, y_ in ((.075, -.84, .30), (.05, -.90, -.02), (.06, -.72, -.44))]
    quay_mat(khuyet, at=(.02, .56, zc)); may((.10, .50, max(.16, zc - R)), 1.0, 8)
    def than(t, W, D, zt, h):
        wear(box((2 * W, 2 * D, h), (0, 0, zt + h / 2), bevel=.006), tuong); [tru((x, y, zt), (x, y, zt + h), .030, tim, 18) for x, y in ((-W, -D), (W, -D), (W, D), (-W * .34, -D), (W * .34, -D))]
        if h > .3: tru((0, -D + .01, zt + h * .54), (0, -D - .012, zt + h * .54), W * .27, kinh, 40); wear(box((W * .54, .022, h * .50), (0, -D - .001, zt + h * .28), bevel=0), kinh); torus(W * .28, .014, (0, -D - .012, zt + h * .54), (90, 0, 0), vang); [cua_so(x, -D, zt + h * .52, W * .34, h * .46, vang, kinh, None, 2) for x in (-W * .67, W * .67)]; phai(cua_so, 0, -W, zt + h * .52, D * .8, h * .46, vang, kinh, None, 4)
        if t: lan_can(-W, W, -D - .07, zt - .01, .10, vang, 9)
    def mai(W, D, zt, H, con, cuoi): mai_dao(W, D, zt, H, .13, con, ngoi, bo)
    H_ = z + .06 + sum(ht) + .11 * (len(ht) - 1); doi(cum(lambda: (wear(box((2 * w + .24, 2 * d + .24, .06), (0, 0, z + .03), bevel=.012), bo), chong(w, d, z + .06, ht, min(dinh - .16, H_ + .46), than, mai, .045, .16, .19), wear(ball(.045, (0, 0, min(dinh - .16, H_ + .46) + .03)), vang))), (.06, .06, 0))
    tho((-.40, -.74, .13), (1.0, 1.05, 1.1, 1.15, 1.15)[cap - 1], -20); cap > 2 and tho((.62, -.66, .12), .85, 40); k = (.62, .72, .80, .86, .90)[cap - 1]  # cây đa
    limb([(-.74, -.10, .08), (-.72, -.08, .30 * k + .1), (-.76, -.06, .62 * k + .1)], (.055, .042, .030), go_); [(l := bui(.24 * k, 90, nham(paint(h, .55, .1), .25), .5, .42)).__setattr__('location', (-.75 + x, -.07 + y, .72 * k + .14 + zz)) for h, x, y, zz in (('#6fb88a', 0, 0, 0), ('#8fd0a0', -.08, -.08, .10), ('#5aa07a', .10, .05, .04))]
    p = [(-.92, -.62, .30), (-.60, -.86, .42), (-.18, -.80, .26), (.22, -.92, .36), (.56, -.76, .52), (.86, -.60, .40), (.92, -.20, .62)]; U = np.linspace(0, 1, 70); pts = np.array(curve([(a + 2, b) for a, b, _ in p], 12)); pz = np.interp(np.linspace(0, len(p) - 1, len(pts)), range(len(p)), [c for *_, c in p]); w2 = .050  # dải lụa màu chủ bay quanh
    X = np.stack([pts[:, 0] - 2] * 2); Y = np.stack([pts[:, 1]] * 2); Z_ = np.stack([pz - w2, pz + w2]) + (.02 * (cap - 1)); luoi(X, Y, Z_, np.zeros((*X.shape, 3)), ow); [wear(finish(khoi(sao5_(r, r * .42), -.012, .012, kinh, 0), 0, False), kinh).__setattr__('matrix_world', Matrix.Translation(at) @ Matrix.Rotation(math.pi / 4, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')) for r, at in ((.06, (-.86, .30, zc + .3)), (.045, (.80, -.10, zc * .8)), (.05, (.86, .30, zc + .1)))]
    cap == 5 and bien_doc('HOTEL', w + .14, .06 - d - .18, 1.35, 1.20, son_chu())

# ================= Thánh Gióng: thành đá có vọng lâu, luỹ tre, ngựa sắt =================
def tre(x, y, z, cao, n=5):  # bụi tre đằng ngà
    m, l1 = go('#d8c84a', '#a8a030', (3, 3, 16), .5), nham(paint('#7fbf3f', .5, .1), .3); ds = []
    for i in range(n): a, r = 2 * math.pi * i / n, .06; c = cao * q.uniform(.80, 1.05); nx, ny = .16 * math.cos(a), .16 * math.sin(a); p = [V((x + r * math.cos(a), y + r * math.sin(a), z)), V((x + r * math.cos(a) + nx * .3, y + r * math.sin(a) + ny * .3, z + c * .6)), V((x + r * math.cos(a) + nx, y + r * math.sin(a) + ny, z + c))]; limb(p, (.017, .014, .006), m); ds += [huong(p[1].lerp(p[2], t) if t > 0 else p[0].lerp(p[1], 1 + t), (q.uniform(-1, 1), q.uniform(-1, 1), .5), q.uniform(0, 6.3), q.uniform(.8, 1.3)) for t in (-.4, -.2, .1, .25, .4, .55, .7, .85, 1) for _ in range(3)]
    gieo(la_cay(.13, .022, l1), ds)
def ngua_sat(at, k=1, goc=0):
    def f():
        m, do_ = nham(paint('#5c646e', .35, .3, .7), .5), paint('#c8281e', .4, .4); blob([ball(.13, (0, 0, .30), (1.5, .85, .9)), ball(.09, (.17, 0, .40), (.9, .75, 1.4)), ball(.075, (.23, 0, .53), (1.5, .75, .85)), ball(.10, (-.13, 0, .31), (1, .85, 1))], .013, 4, m); [limb([(x, y, .26), (x + e, y, .14), (x + e * .4, y, .01)], (.042, .026, .030), m) for x, y, e in ((-.14, -.06, -.03), (-.14, .06, .02), (.13, -.06, .05), (.13, .06, -.01))]; limb([(-.21, 0, .36), (-.31, 0, .34), (-.33, 0, .20)], (.022, .034, .012), do_); [wear(ball(.030, (.17 - .035 * i, 0, .60 - .055 * i), (.8, .6, 1.2)), do_) for i in range(5)]; [limb([(.21, s * .03, .58), (.205, s * .035, .64)], (.016, .004), m) for s in (-1, 1)]; [wear(ball(.036 * (1 + .3 * i), (.36 + .07 * i, 0, .51 + .02 * i), (1.3, .9, .9)), sang(h, 2)) for i, h in enumerate(('#ff8a1e', '#ffb42a', '#ffd86a'))]; wear(box((.16, .19, .02), (-.01, 0, .405), bevel=.008), do_)
    return doi(cum(f), at, (0, 0, goc), k)
def thanh_giong(cap):
    ngoi, da, da2, son, bo, ow, kinh, vang = ngoi_chu(), xay('#c2bdaf', '#a39d8e', '#5f5a4e', .17, .080, .9), chat('#c4beae', '#948d7d', 5, .9, .6), SON_DO, chat('#f1e6cc', '#cdbf9d', 5, .75, .4), son_chu(rough=.7, coat=.1), sang('#ffb54a', .85), VANG(); z = san(chat('#94a85a', '#6f8440', 6, .95, .8), chat('#8d8778', '#686254', 5, .9, .6)); dinh = CAO_CAP[cap] - .12; bac = (((.52, .55),), ((.60, .92),), ((.64, .86), (.47, .62)), ((.66, .92), (.52, .72), (.39, .50)), ((.66, 1.0), (.54, .80), (.42, .62)))[cap - 1]; lau = ((.34,), (.46,), (.42,), (.40,), (.40, .34))[cap - 1]
    def tuong_thanh(b, h, zt):  # khối thành thót lên, đỉnh có lỗ châu mai
        b2 = b * .92; o = wear(mesh('thanh', [(x * b, y * b, zt) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(x * b2, y * b2, zt + h) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), da); wear(box((2 * b2 + .07, 2 * b2 + .07, .05), (0, 0, zt + h), bevel=.008), da2); n = round(b2 * 9)
        gieo(wear(box((b2 / n * 1.05, .06, .11), (0, 0, 0), bevel=.006), da2), [Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ Matrix.Translation((-b2 + (i + .5) * 2 * b2 / n, -b2, zt + h + .07)) for k in range(4) for i in range(n)])
    def vom(b, zt, r, m): wear(box((2 * r, .05, r * 1.5), (0, -b, zt + r * .75), bevel=0), m); tru((0, -b + .025, zt + r * 1.5), (0, -b - .025, zt + r * 1.5), r, m, 36)
    def nha():
        zt, a = z, bac[0][0]; vom(a * .985, z, .17, da2); vom(a * .985 + .008, z, .135, vai('#3a2414')); [wear(box((.018, .012, .40), (x, -a - .025, z + .20), bevel=0), VANG_) for x in (-.045, .045)]
        for i, (a, h1) in enumerate(bac):  # mỗi bậc thành: cờ phướn màu chủ, lỗ châu mai sáng đèn
            tuong_thanh(a, h1, zt); m_ = lambda: ([wear(box((.13, .012, h1 * .58), (s * a * .62, -a * .955 - .012, zt + h1 * .56), bevel=0), ow) for s in (-1, 1)], [wear(box((.15, .02, .025), (s * a * .62, -a * .955 - .014, zt + h1 * .86), bevel=0), VANG_) for s in (-1, 1)], [wear(box((.045, .02, .15), (x, -a * .955 - .006, zt + h1 * .66), bevel=0), kinh) for x in ((-a * .22, a * .22) if i else ())])
            m_(); phai(m_); zt += h1 + .02
        for t, h in enumerate(lau):  # vọng lâu
            c = a * (.62 if cap < 3 else .74) - .035 * t; wear(box((2 * c - .06, 2 * c - .06, h), (0, 0, zt + h / 2), bevel=.004), chat('#7e1a12', '#5a100a', 3, .6, .2)); [tru((x, y, zt), (x, y, zt + h), .030, son, 18) for x in (-c, -c * .33, c * .33, c) for y in (-c, c)]; [tru((c, y, zt), (c, y, zt + h), .030, son, 18) for y in (-c * .33, c * .33)]; [doi([wear(box((c * 1.7, .02, h * .46), (0, -c + .018, zt + h * .52), bevel=0), kinh)], rot=(0, 0, g)) for g in (0, 90)]; lan_can(-c, c, -c - .02, zt, .13, vang, 9); phai(lan_can, -c, c, -c - .02, zt, .13, vang, 9); zt += h; W = c + .17
            if t < len(lau) - 1: mai_dao(W, W, zt - .05, .18, .11, 1 - .20 / W, ngoi, bo); zt += .11
        mai_dao(W, W, zt - .05, dinh - zt + .05, .13, .05, ngoi, bo); tru((0, 0, dinh - .04), (0, 0, dinh + .10), .014, vang, 10); wear(ball(.036, (0, 0, dinh + .10)), vang)
    doi(cum(nha), (.10, .16, 0)); ct = (.75, 1.0, 1.15, 1.3, 1.4)[cap - 1]; tre(-.80, .52, z, ct * 1.15); tre(-.82, -.10, z, ct * .85, 4); cap > 1 and tre(.80, .84, z, ct * 1.1, 4)
    if cap > 1: wear(box((.44, .24, .07), (-.46, -.72, z + .035), (0, 0, .10), .01), da2); ngua_sat((-.46, -.72, z + .07), (0, .82, .88, .94, .98)[cap - 1], 8)
    zc = (.95, 1.25, 1.45, 1.65, 1.75)[cap - 1]; co_hoi((.72, -.80, z), zc, .95); cap == 5 and bien_doc('HOTEL', -.84, -.52, .95, 1.22, son_chu())

# ================= Ông Táo: gian bếp cổ, cá chép hoá rồng =================
def ca_chep(at, k=1, goc=0):  # cá chép cong mình
    def f():
        m, do_ = nham(chat('#ff7a1e', '#e8481a', 9, .25, .2, 0, .6), .5), nham(paint('#ffc23a', .3, .5), .4); limb([(-.30, 0, .02), (-.18, 0, -.06), (0, 0, -.05), (.17, 0, .06), (.28, 0, .20)], (.030, .085, .125, .115, .060), m); [gieo(la_cay(.22, .055, do_), [Matrix.Translation((-.30, 0, .03)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'X') for a in (-.75, -.10, .45)])]; gieo(la_cay(.17, .05, do_), [Matrix.Translation((-.03, 0, .06)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(-.9, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'X'), Matrix.Translation((.10, -.09, .0)) @ Matrix.Rotation(math.radians(230), 4, 'Z'), Matrix.Translation((.10, .09, .0)) @ Matrix.Rotation(math.radians(130), 4, 'Z')]); [wear(ball(.024, (.235, s * .062, .185)), paint('#ffffff', .2)) for s in (-1, 1)]; [wear(ball(.014, (.245, s * .080, .188)), MUC) for s in (-1, 1)]; [limb([(.31, s * .02, .21), (.38, s * .06, .16), (.40, s * .08, .08)], (.010, .008, .004), do_) for s in (-1, 1)]
    return doi(cum(f), at, (0, 0, goc), k)
def mai_tron(r, z, H, m, bo):  # mái ngói tròn
    f = lambda v: (r * (1 - v), H * v ** 1.3); wear(lathe('mai_tron', [(*f(v), 1) for v in np.linspace(0, .98, 9)], 72), m).location = (0, 0, z); n = round(r * 52); [limb([(f(v)[0] * math.cos(a), f(v)[0] * math.sin(a), z + f(v)[1] + .012) for v in np.linspace(0, .97, 6)], [.026, .025, .022, .018, .013, .008], m) for a in [2 * math.pi * i / n for i in range(n)]]; torus(r, .026, (0, 0, z - .010), m=bo)
def ong_tao(cap):
    ngoi, gach, bo, ow, vang, kinh, go_ = ngoi_chu(), xay('#d26a40', '#b45230', '#64281a', .13, .056), chat('#f1e6cc', '#cdbf9d', 5, .75, .4), son_chu(), VANG(), sang('#ffb03a', .9), go('#7e4a28', '#4c2a14', (5, 5, 1), .6); toi, lua_ = vai('#2a120a'), [sang('#ff5a14', 3), sang('#ffb42a', 3.5)]; z = san(chat('#b88a64', '#946a48', 4, .9, .5), chat('#8d7a66', '#685848', 5, .9, .6)); r0 = (.44, .52, .56, .59, .61)[cap - 1]; ca_ = cap > 2; dinh = CAO_CAP[cap] - (.36 if ca_ else .30); Hm = (.42, .52, .46, .46, .46)[cap - 1]; H = dinh - z - Hm; r = lambda t: r0 * (1 - .30 * max(0, t) ** 1.9)
    def lo(k):  # cửa lò vòm rực lửa
        for m, e, dy in ((bo, 1.26, 0), (toi, 1, .02)): tru((0, .05, z + k), (0, -.05 - dy, z + k), k * e, m, 40); wear(box((2 * k * e, .10 + dy, k), (0, -dy / 2, z + k / 2), bevel=0), m)
        for i, (m, e) in enumerate(((lua_[0], 1), (lua_[1], .6))): phien(cong([(k * e * a, z + .01 + k * e * b) for a, b in ((-.75, 0), (-.80, .55), (-.50, .95), (-.42, .60), (-.18, 1.10), (0, 1.62), (.20, 1.05), (.36, .70), (.55, 1.15), (.80, .50), (.75, 0))], 4), -.080 - .012 * i, .012, m, 0)
        [(wear(box((.13, .03, H * .40 + .06), (s * k * 1.85, .055, z + .36 + H * .10), bevel=.004), ow), [chu(c, (s * k * 1.85, .034, z + .44 + H * .10 - .15 * j + .06), .13, vang, font='timesbd.ttf', day=.006) for j, c in enumerate(cc)]) for s, cc in ((-1, 'TÁO'), (1, 'BẾP'))]
    def nha():
        wear(lathe('lo', [(r(t), H * t, 1 if t in (0, 1) else 0)[:3 if t in (0, 1) else 2] for t in np.linspace(0, 1, 9)], 96), gach).location = (0, 0, z); torus(r0 * 1.02, .035, (0, 0, z + .03), m=bo); quay_mat(lo, .20 + .015 * cap, at=((r0 - .015) * math.sin(math.pi / 4), -(r0 - .015) * math.cos(math.pi / 4), 0)); tang = cap - 1
        for i in range(tang):  # mỗi tầng một đai màu chủ và vòng cửa sổ vòm
            t = (.62 + (H - .62) * (i + .5) / tang) / H if H > .62 else .8; hc = min(.22, (H - .62) / tang * .52); torus(r(t - .22 / H) * 1.012, .024, (0, 0, z + H * t - .22), m=ow)
            for g in range(-125, 60, 32): a_ = math.radians(g); M = Matrix.Translation((0, 0, z + H * t)) @ Matrix.Rotation(a_ + math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -r(t), 0)); t_ = cum(lambda: (wear(box((.13, .05, hc), (0, 0, 0), bevel=0), bo), tru((0, .025, hc / 2), (0, -.025, hc / 2), .065, bo, 20), wear(box((.085, .06, hc), (0, 0, 0), bevel=0), kinh), tru((0, .03, hc / 2), (0, -.030, hc / 2), .0425, kinh, 20))); [setattr(o, 'matrix_world', M @ o.matrix_world) for o in t_]
        mai_tron(r(1) + .15, z + H - .04, Hm, ngoi, bo)
        if ca_: quay_mat(lambda: (may((0, 0, -.05), .62, 6), ca_chep((0, 0, .13), 1.0, 0)), at=(0, 0, dinh + .02))
        else: tru((0, 0, dinh - .16), (0, 0, dinh + .06), .085, gach, 24); torus(.088, .022, (0, 0, dinh + .06), m=bo); khoi_bep((0, 0, dinh + .10), 3, .9)
    doi(cum(nha), (.10, .14, 0)); den = nham(paint('#2c2422', .45, .3), .4)
    def noi(): [wear(box((.09, .09, .13), (.12 * math.cos(a), .12 * math.sin(a), .065), (0, 0, a), .03), gach) for a in [2 * math.pi * i / 3 + .5 for i in range(3)]]; wear(ball(.05, (0, 0, .03), (1.4, 1.4, .8)), lua_[0]); wear(ball(.03, (0, 0, .06), (1.4, 1.4, 1)), lua_[1]); wear(lathe('noi', [(0, .12, 1), (.09, .12, 1), (.155, .20), (.15, .29), (.115, .33, 1), (.135, .35, 1), (.135, .365, 1), (0, .365, 1)], 40), den); wear(ball(.12, (0, 0, .36), (1, 1, .30)), den); wear(ball(.024, (0, 0, .405)), den)  # ba ông đầu rau và nồi đất
    doi(cum(noi), (-.60, -.66, z), k=(1.0, 1.1, 1.15, 1.2, 1.2)[cap - 1]); [tru((x, y, z + e), (x + .24, y + .06, z + e), .026, go_, 10) for x, y, e in ((.40, -.80, .026), (.42, -.74, .026), (.41, -.77, .07))]
    if cap < 3: tru((.80, .02, z), (.80, .02, z + .10), .15, nham(paint('#8a9aa4', .4, .4), .4), 32, .01); tru((.80, .02, z + .09), (.80, .02, z + .105), .13, paint('#4fb0c0', .06, .8), 32); ca_chep((.80, .02, z + .17), .48, 30)
    else: chum((.82, .02, z), 1.0); chum((.86, .26, z), .8, '#8e5a34')
    cap == 5 and bien_doc('HOTEL', -.84, -.30, 1.05, 1.22, son_chu())

# ================= Múa lân: hội quán, cột mai hoa thung =================
def dau_lan(at, k=1):  # đầu lân
    def f(): ow, trang, vang, do_ = son_chu(), nham(paint('#ffffff', .6, .2), .3), nham(paint('#ffc42e', .4, .4), .4), paint('#d8241c', .4, .4); wear(ball(.20, (0, 0, .20), (1.1, .95, .92)), ow); [wear(ball(.062, (s * .085, -.155, .27)), trang) for s in (-1, 1)]; [wear(ball(.034, (s * .085, -.205, .275)), MUC) for s in (-1, 1)]; torus(.135, .030, (0, -.115, .11), (70, 0, 0), trang, (1.15, .60, 1)); wear(ball(.10, (0, -.14, .10), (1.2, .5, .5)), do_); [wear(ball(.036, (.21 * math.cos(a), -.03, .20 + .205 * math.sin(a))), trang if i % 2 else vang) for i, a in enumerate(np.linspace(-.35, math.pi + .35, 13))]; limb([(0, -.06, .37), (0, -.05, .45), (0, -.09, .50)], (.034, .022, .006), vang); wear(ball(.045, (0, -.17, .345)), vang); [wear(ball(.05, (s * .17, -.05, .35), (.5, .8, 1.2)), ow) for s in (-1, 1)]
    return quay_mat(f, at=at) if k == 1 else quay_mat(lambda: doi(cum(f), k=k), at=at)
def mua_lan(cap):
    ngoi, hong, son, bo, vang, da, ow, kinh, go_ = ngoi_chu(), chat('#f28a76', '#d96a58', 2.2, .85, .4), paint('#c4201a', .28, .6), chat('#f3e2b4', '#d8bd7c', 5, .7, .3), VANG(), chat('#cfc6b4', '#a0978a', 5, .88, .5, .1), son_chu(), sang('#ffc04a', .95), go('#7a3a20', '#48200e', (6, 6, .8), .45); z = san(chat('#c9bda6', '#a4977e', 4, .88, .5), da); w, d = ((.56, .34), (.60, .38), (.62, .40), (.62, .42), (.62, .42))[cap - 1]; ht = ((.62,), (.66, .50), (.66, .54, .50), (.64, .52, .50, .46), (.64, .52, .50, .48, .46))[cap - 1]; dinh = CAO_CAP[cap] - .24
    def than(t, W, D, zt, h):
        wear(box((2 * W, 2 * D, h), (0, 0, zt + h / 2), bevel=.006), hong); wear(box((2 * W + .03, 2 * D + .03, .05), (0, 0, zt + h - .08), bevel=.004), vang)
        if t == 0:
            for x, r in ((0, .15), (-W * .66, .10), (W * .66, .10)): wear(box((2.5 * r, .03, h * .52), (x, -D - .004, zt + h * .26), bevel=0), bo); tru((x, -D + .01, zt + h * .50), (x, -D - .019, zt + h * .50), 1.25 * r, bo, 36); wear(box((2 * r, .04, h * .50), (x, -D - .006, zt + h * .25), bevel=0), kinh); tru((x, -D + .01, zt + h * .50), (x, -D - .026, zt + h * .50), r, kinh, 36)  # cổng tam quan
            [tru((x, -D - .10, zt), (x, -D - .10, zt + h), .036, son, 20) for x in (-W, -W * .34, W * .34, W)]; bien_ngang('HỘI QUÁN', 0, -D - .13, zt + h * .84, .52, .13, ow, VANG_, 'timesbd.ttf', .72); phai(lambda: (tru((0, -W + .01, zt + h * .52), (0, -W - .012, zt + h * .52), .14, kinh, 40), torus(.15, .022, (0, -W - .012, zt + h * .52), (90, 0, 0), bo)))
        elif h > .4: [cua_so(x, -D, zt + h * .48, .17, h * .50, vang, kinh, ow) for x in (-W * .60, 0, W * .60)]; [tru((x, -D - .06, zt), (x, -D - .06, zt + h), .024, son, 16) for x in (-W, -W * .32, W * .32, W)]; lan_can(-W, W, -D - .09, zt, .13, vang, 11); phai(cua_so, 0, -W, zt + h * .48, .20, h * .46, vang, kinh, None, 4)
    def mai(W, D, zt, H, con, cuoi):  # tầng trệt có mái cổng, các tầng giữa chỉ có gờ, trên cùng một mái lớn
        if cuoi or zt < z + 1: mai_dao(W + (.05 if cuoi else 0), D + (.05 if cuoi else 0), zt, H, .20, con, ngoi, bo)
        else: c = .152; wear(box((2 * (W - c), 2 * (D - c), H * .9), (0, 0, zt + H * .40), bevel=.004), hong); [wear(box((2 * (W - c) + e, 2 * (D - c) + e, .04), (0, 0, zt + f), bevel=.010), m) for e, f, m in ((.10, .05, bo), (.05, .10, ow))]
    def nha():
        wear(box((2 * w + .26, 2 * d + .30, .08), (0, -.02, z + .04), bevel=.010), da); chong(w, d, z + .08, ht, dinh, than, mai, .015, .19, .20); W, D = w - .015 * (len(ht) - 1) + .24, d - .015 * (len(ht) - 1) + .24; r = max(W - .96 * D, .16); tru((-r, 0, dinh), (r, 0, dinh), .040, bo, 14); rong_noc(r + .16, dinh + .02, nham(paint('#3fae6a', .25, .7), .5), 1.15)
    doi(cum(nha), (.06, .22, 0)); cot = ((-.72, -.52, .30), (-.50, -.72, .42), (-.24, -.84, .30), (-.84, -.26, .46), (.02, -.86, .22))[:(2, 3, 4, 5, 5)[cap - 1]]
    for x, y, c in cot: tru((x, y, z), (x, y, z + c), .030, son, 16); tru((x, y, z + c), (x, y, z + c + .025), .085, vang, 32, .006); torus(.031, .008, (x, y, z + c * .5), m=VANG_)
    x, y, c = cot[1]; dau_lan((x, y, z + c + .02), (.95, 1.0, 1.05, 1.1, 1.1)[cap - 1]); x, y = .66, -.74; tru((x, y, z + .06), (x, y, z + .26), .14, son, 40, .02); [torus(.142, .012, (x, y, z + e), m=vang) for e in (.09, .23)]; tru((x, y, z + .258), (x, y, z + .272), .125, nham(paint('#f6e6c4', .7), .2), 40); [tru((x - .10 + .1 * s, y - .12, z + .29), (x + .10 + .04 * s, y + .05, z + .30), .011, go_, 8) for s in (0, 1)]
    [den_long((s * (w + .12) + .06, .22 - d - .16, z + .08 + ht[0] - .02), .078, nham(sang('#ff3a1e', .9), .4), VANG_) for s in (-1, 1)]; cap == 5 and bien_doc('HOTEL', w + .20, .22 - d - .24, 1.50, 1.22, son_chu())

NHA3D = {f.__name__.replace('_', '-'): f for f in (toc_ngan, mu_luoi_trai, bui_toc, non_la, toc_dai, kinh_can, khan_dong, ao_dai, mu_bao_hiem, khan_ran, toc_tet, ong_dia, ba_cu, chi_hang, tra_sua, dau_bep, thanh_giong, chu_teu, ong_tao, mua_lan)}
if __name__ == '__main__':
    assert {w.split('/')[0] for w in want} <= set(NHA3D), f'tên lạ: {want}'
    for ten, f in NHA3D.items():
        for cap in range(1, 6):
            if want and ten not in want and f'{ten}/{cap}' not in want: continue
            wipe(); CHU.clear(); q.seed(cap * 7 + len(ten)); f(cap)
            xuat_mau(lambda c: f'../nha/{ten}-{cap}-{c}')
            print('XONG', ten, cap, flush=True)
