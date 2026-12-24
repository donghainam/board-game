# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Ba mặt bàn dựng 3D. Đồ nghề và đồ cao bồi mượn của loanda/ve/la.py. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/ban3d.py              cả ba
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/ban3d.py -- bai       một bàn: bai (đánh bài, ra shared/bia), bang (BANG!), vua (Cờ vua)
# Xuất xong thì tăng ?v= của ảnh: bai trong shared/cards.css, bang trong loanda/index.html, vua trong covua/board.js.
import os, sys
sys.dont_write_bytecode = True
GOC_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path.insert(0, os.path.join(GOC_, 'loanda', 've'))
from la import *
rnd = random.Random(5)

def chup(file, w, h, rong, nghieng=90, quality=84):  # chụp thẳng góc, khung rộng `rong` đơn vị, tâm ở gốc toạ độ; nghieng: góc nhìn so với mặt sàn
    d = V((0, -math.cos(math.radians(nghieng)), math.sin(math.radians(nghieng)))); cam.data.type, cam.data.ortho_scale, cam.data.clip_end, cam.data.dof.use_dof = 'ORTHO', rong * max(w, h) / w, 200, False
    cam.location = d * 40; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); scene.render.film_transparent, scene.cycles.samples = False, 160; scene.render.resolution_x, scene.render.resolution_y = w, h
    f = scene.render.image_settings; f.file_format, f.color_mode, f.quality = 'WEBP', 'RGB', quality; scene.view_settings.view_transform, scene.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    scene.render.filepath = os.path.join(GOC_, *file.split('/')); bpy.ops.render.render(write_still=True)

# ================= Bàn tròn: 1 đơn vị = 100 điểm ảnh của khung 1000×1020 (.rt-stage) =================
# Bàn tròn thật nhìn nghiêng 70 độ thì hiện thành bầu dục 0,94: vành trùng vòng ghế của seatPos() trong shared/roundtable.js, bốn góc sàn chừa cho đồ bày.
NGHIENG, CAO = 70, 1.1
SIN_ = math.sin(math.radians(NGHIENG))
def goc(px, py): return (px - 500) / 100, (510 - py) / 100 / SIN_  # điểm trên sàn hiện đúng ở điểm ảnh (px, py)
def phang(pts, z, m): return wear(mesh('phang', [(x, y, z) for x, y in pts], [tuple(range(len(pts)))]), m)
def vong_(x, y, r, k=48, a0=0, a1=360): return [(x + r * math.cos(math.radians(a0 + (a1 - a0) * t / k)), y + r * math.sin(math.radians(a0 + (a1 - a0) * t / k))) for t in range(k + (a1 - a0 < 360))]
def rai(obs, cho):  # rải nhiều bản sao dùng chung lưới
    o = join(obs) if len(obs) > 1 else obs[0]
    for x, y in cho: c = o.copy(); scene.collection.objects.link(c); c.matrix_world = Matrix.Translation((x, y, 0)) @ o.matrix_world
    bpy.data.objects.remove(o)
def ni(h, h2): return nham(wood(h, h2, (14, 14, 14), 1, 0), .05)
def ban_tron(vanh, nep, mat_ni):  # vành bán kính 4,32, lòng nỉ 3,80 ở z = 0; dựng thêm đồ trên mặt rồi gọi ke_ban()
    truoc = set(scene.objects); wear(lathe('vanh', [(3.78, -.10, 1), (3.80, .02), (3.88, .14), (4.05, .19), (4.22, .15), (4.32, .02), (4.31, -.16), (4.22, -.26, 1), (3.78, -.26, 1)], 160), vanh)
    torus(3.80, .055, (0, 0, .03), m=nep); phang(vong_(0, 0, 3.80, 128), 0, mat_ni); wear(lathe('chan', [(0, -CAO, 1), (1.4, -CAO, 1), (1.4, -.2, 1), (0, -.2, 1)]), vanh); return truoc
def ke_ban(truoc): doi(moi(truoc), (0, -CAO / math.tan(math.radians(NGHIENG)), CAO))  # nhấc lên độ cao bàn, dời xuôi theo hướng nhìn để tâm vẫn ở giữa ảnh
def den(am): sky('#fff0dc', .42); lamp('AREA', (-6, 6, 9), (0, 0, 0), 1500, am, 2.6); lamp('AREA', (7, -5, 8), (0, 0, 0), 420, (.86, .92, 1), 5)

def bai():  # bàn trà hội bạn: gạch bông tối cho tên người chơi nổi, vành gỗ khảm xà cừ, nỉ dập hoa văn trống đồng
    gach = lambda h: nham(paint(h, .62, .05), .25); do_, kem, ngoc, vang = (gach(h) for h in ('#6e3222', '#94805a', '#1f4c50', '#8a6a34'))
    for i, nen in enumerate((gach('#182a2f'), gach('#262e36'))):
        t = [wear(box((.975, .975, .10), (0, 0, -.05), bevel=.012), nen)]
        for a, b, g in ((1, 1, 180), (-1, 1, 270), (-1, -1, 0), (1, -1, 90)):
            t += [phang([(a * .487, b * .487), *vong_(a * .487, b * .487, r, 14, g, g + 90)], z, m) for r, m, z in ((.40, do_, .002), (.30, kem, .004), (.19, ngoc, .006))]; t.append(phang([(0, 0), (a * .05, b * .14), (a * .20, b * .20), (a * .14, b * .05)], .003, vang))
        rai(t, [(x - 4.5, y - 5.5) for x in range(10) for y in range(12) if (x + y) % 2 == i])
    wear(box((14, 16, .1), (0, 0, -.12), bevel=0), vai('#101a1c')); noi, xa_cu = ni('#41906b', '#37805e'), paint('#e4f2ea', .15, .9, .15); truoc = ban_tron(go('#8a4a22', '#6a3416', (1.1, 1.1, 5), .34), DONG, ni('#256a4b', '#1e583e'))
    for k in range(48): a = 2 * math.pi * k / 48; o = phien([(-.075, 0), (0, -.12), (.075, 0), (0, .12)], 0, .03, xa_cu, .004); o.matrix_world = Matrix.Translation((4.055 * math.cos(a), 4.055 * math.sin(a), .185)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    [torus(r, w, (0, 0, 0), m=noi) for r, w in ((.78, .018), (.92, .012), (1.34, .012), (1.46, .018), (2.02, .012), (2.62, .018), (2.76, .012), (3.10, .012), (3.22, .020), (3.46, .012))]
    phang([((.27 if k % 2 else .70) * math.sin(math.pi * k / 14), (.27 if k % 2 else .70) * math.cos(math.pi * k / 14)) for k in range(28)], .012, noi); [torus(.075, .012, (1.13 * math.cos(a), 1.13 * math.sin(a), 0), m=noi) for a in [2 * math.pi * k / 30 for k in range(30)]]
    [phang([(r * math.cos(a + s), r * math.sin(a + s)) for r, s in ((2.80, 0), (3.07, .018), (2.80, .036))], .010, noi) for a in [2 * math.pi * k / 90 for k in range(90)]]; chim = [(-.36, .02), (-.18, -.05), (-.05, -.03), (.06, -.17), (.09, -.03), (.22, -.10), (.48, -.07), (.25, -.01), (0, .08), (-.14, .17), (-.13, .06)]
    for k in range(14): a = 2 * math.pi * k / 14; dat(phang(chim, .010, noi), (2.32 * math.cos(a), 2.32 * math.sin(a), 0), 0, 0, math.degrees(a) + 90)
    ke_ban(truoc); su, lam = paint('#f8f6ef', .18, .6), paint('#2456a8', .25, .5)
    # ấm trà, chén, đĩa hạt dưa
    gom, (x, y) = nham(paint('#b0583a', .5, .25), .4), goc(118, 122); t = set(scene.objects); wear(lathe('am', [(0, 0, 1), (.42, 0, 1), (.60, .16), (.66, .38), (.52, .64), (.30, .74, 1), (.32, .78), (.18, .86), (0, .88)]), gom); wear(ball(.09, (0, 0, .94)), gom); torus(.31, .020, (0, 0, .75), m=nham(paint('#7a3420', .5, .2), .4)); limb([(.55, 0, .30), (.86, 0, .42), (1.04, 0, .74)], (.15, .10, .065), gom); limb([(-.52, 0, .58), (-.90, 0, .66), (-.96, 0, .32), (-.58, 0, .20)], (.055,) * 4, gom); doi(moi(t), (x, y, 0), (0, 0, -32), 1.05)
    for px, py in ((238, 60), (52, 250)): x, y = goc(px, py); o = wear(lathe('chen', [(0, 0, 1), (.17, 0, 1), (.20, .05), (.35, .22), (.41, .36, 1), (.34, .36, 1), (.27, .20), (0, .12, 1)]), su); o.location = (x, y, 0); torus(.375, .018, (x, y, .358), m=lam); phang(vong_(x, y, .305), .27, nham(paint('#a85a16', .5, 0), .1))
    x, y = goc(884, 118); o = wear(lathe('dia', [(0, .02, 1), (.50, .02, 1), (.80, .16, 1), (.82, .19, 1), (.78, .19, 1), (.50, .07), (0, .06, 1)]), su); o.location = (x, y, 0); torus(.75, .018, (x, y, .175), m=lam); [wear(ball(.035, (x + .665 * math.cos(a), y + .665 * math.sin(a), .140), (1, 1, .3)), lam) for a in [2 * math.pi * k / 26 for k in range(26)]]; hat = [nham(paint(h, .4, .2), .4) for h in ('#5a1418', '#7a1c1e', '#2a1210')]
    for _ in range(210): r, a = .52 * rnd.random() ** .5, rnd.uniform(0, 6.283); dat(wear(ball(.062, (0, 0, 0)), rnd.choice(hat)), (x + r * math.cos(a), y + r * math.sin(a), .12 + .14 * (1 - r / .52) + rnd.uniform(0, .05)), rnd.uniform(-30, 30), rnd.uniform(-30, 30), rnd.uniform(0, 360)).matrix_world @= Matrix.Diagonal((1.35, .72, .34, 1))
    # quạt nan đan, bộ bài úp
    x, y = goc(112, 902); t, nan, vien = set(scene.objects), [go(a, b, (9, 1.2, 4), .75) for a, b in (('#f0d69a', '#d8b468'), ('#d8b064', '#b88c40'))], go('#a83a2a', '#7a2418'); n = 13; q = 1.36 / n
    for i in range(n):
        for j in range(n):
            u, v = (i - n // 2) * q, (j - n // 2) * q
            if (u / .70) ** 2 + (v / .78) ** 2 < .92: c = (i + j) % 2; o = wear(box((q * .96, q * .80, .035) if c else (q * .80, q * .96, .035), (u, v, .06), bevel=.012), nan[c])
    torus(.70, .045, (0, 0, .06), m=vien, k=(1.0, 1.11, 1)); limb([(0, -.72, .07), (0, -1.10, .07), (0, -1.50, .07)], (.055, .060, .070), go('#a8703a', '#6e4420')); doi(moi(t), (x, y, 0), (0, 0, 128), .98)
    x, y = goc(872, 910); lung, mep = paint('#a8242a', .4, .3), vai('#fbf4e4')
    for i, g in enumerate((-24, -4, 18)): t = set(scene.objects); wear(box((.66, .96, .02), (0, 0, 0), bevel=.008), mep); wear(box((.56, .86, .022), (0, 0, .001), bevel=.006), lung); [torus(r, .010, (0, 0, .012), m=DONG) for r in (.20, .15)]; phang(sao5(0, 0, .11, .45), .014, DONG); doi(moi(t), (x + .18 * i, y - .03 * i, .03 + .03 * i), (0, 0, -g))
    den((1, .90, .74)); chup('shared/bia/ban.webp', 1000, 1020, 10, NGHIENG)
def bang():  # bàn poker quán rượu: nỉ xanh (ANam chọn), hạ tối cho mũi tên cam trong shared/cards.css nổi từ 3:1
    for i in range(12):
        x = -5.6 + i * 1.02; wear(box((.99, 14, .1), (x, 0, -.05), bevel=.014), go(mix('#8a5630', '#b0763f', rnd.random()), '#4e2c14', (4, .55, 4), .7)); [tru((x + s * .36, y, -.01), (x + s * .36, y, .006), .035, SAT, 14) for s in (-1, 1) for y in (-3.7 + (i % 3) * 1.1, 2.6 + (i % 2) * 1.2)]
    wear(box((14, 16, .1), (0, 0, -.14), bevel=0), vai('#1c0f08')); N = ni('#3f8470', '#357462'); truoc = ban_tron(nham(wood('#6e3a22', '#4c2414', (5, 5, 5), .5, .15), .35), go('#8a4e24', '#54290f', (3, 3, 3), .4), ni('#22594a', '#1a483c'))
    [wear(ball(.055, (4.25 * math.cos(a), 4.25 * math.sin(a), .118), (1, 1, .6)), DONG) for a in [2 * math.pi * k / 56 for k in range(56)]]
    for p in (0, math.pi): limb([((3.30 + .030 * math.cos(36 * a + p)) * math.cos(a), (3.30 + .030 * math.cos(36 * a + p)) * math.sin(a), .004 + .012 * math.sin(36 * a + p)) for a in [2 * math.pi * k / 360 for k in range(361)]], [.034] * 361, N)  # dây thừng xoắn
    torus(1.42, .030, (0, 0, 0), m=N); torus(1.24, .014, (0, 0, 0), m=N); phang(sao5(0, 0, 1.12, .46), .010, N); [wear(ball(.12, (1.13 * math.sin(a), 1.13 * math.cos(a), 0), (1, 1, .16)), N) for a in [2 * math.pi * k / 5 for k in range(5)]]
    for k in range(8): a = 45 * k + 22.5; t = set(scene.objects); limb([((.27 if abs(q - math.pi / 2) > 1.4 else .30) * math.cos(q), .34 * math.sin(q), 0) for q in [math.radians(-50 + 280 * j / 16) for j in range(17)]], [.055] * 17, N); doi(moi(t), (2.36 * math.cos(math.radians(a)), 2.36 * math.sin(math.radians(a)), 0), (0, 0, a + 90))
    ke_ban(truoc)
    # chai whisky, ly, phỉnh, súng, đạn, mũ
    x, y = goc(118, 116); t = set(scene.objects); chai([(0, 0, 1), (.30, 0, 1), (.32, .05), (.32, .86), (.26, 1.04), (.115, 1.18), (.105, 1.52, 1), (.135, 1.53, 1), (.135, 1.60, 1), (0, 1.60, 1)], trong_('#f4e8d0', 1.2), trong_('#c0701c', 1.08, .4), .95); nhan(.46, .60, .50, .332, vai('#fbf0d2')); doi(moi(t), (x - .55, y + .35, .33), (-90, 0, -128)); x, y = goc(262, 54); ly_nho((x, y, 0), trong_('#c8701c', 1.1, .35), .26, .44, .28); x, y = goc(884, 118)
    for dx, dy, n, c in ((-.30, .26, 5, '#c8322a'), (.30, .30, 7, '#2f5a9a'), (0, -.22, 4, '#fbf0d6'), (.52, -.24, 3, '#2a2622')):
        for k in range(n): z = .05 + .09 * k; tru((x + dx, y + dy, z - .042), (x + dx, y + dy, z + .042), .27, vai(c), 40, .01); [wear(box((.06, .10, .088), (x + dx + .255 * math.cos(a), y + dy + .255 * math.sin(a), z), (0, 0, a + math.pi / 2), .004), vai('#c8322a') if c == '#fbf0d6' else KEM) for a in [math.pi / 3 * j + .2 * k for j in range(6)]]
        tru((x + dx, y + dy, .09 * n), (x + dx, y + dy, .09 * n + .01), .16, KEM, 32)
    x, y = goc(118, 908); doi(doi(nhom(remington), rot=(-90, 0, 0)), (x - .42, y - .28, .14), (0, 0, 42), .62); [vien_dan(*goc(px, py), g, 1.0, .06, .24) for px, py, g in ((232, 960, 20), (268, 984, 70), (40, 800, -30))]; x, y = goc(884, 900); doi(mu_cb(vai('#8a5a30'), vai('#3a2414')), (x, y, .10), (0, 0, -34), .80)
    den((1, .84, .60)); chup('loanda/hinh/mat-ban.webp', 1000, 1020, 10, NGHIENG)  # không đặt là ban.webp: đó là hình lá Bang!

# ================= Bàn cờ vua: 1 đơn vị = 100 của viewBox 436 trong covua/board.js (ô 50, khung 18) =================
def vua():
    s, b, H = .5, 2.02, 2.18; sang_m, toi_m = [[go(a, c, (.9, 7, 1), .45) for a, c in l] for l in ((('#efdcb4', '#dcc290'), ('#f3e2be', '#e2ca9c'), ('#ead4a8', '#d4b880')), (('#8e6444', '#704a2e'), ('#865c3c', '#684228'), ('#966c4a', '#785034')))]
    for m in (*sang_m, *toi_m): next(n for n in m.node_tree.nodes if n.type == 'MAPPING').inputs['Location'].default_value = (rnd.uniform(0, 9), rnd.uniform(0, 9), 0)
    for r in range(8):
        for c in range(8): o = box((s - .010, s - .010, .10), (0, 0, 0), bevel=.010); o.data.transform(Matrix.Translation((c * s, r * s, 0))); wear(o, rnd.choice(sang_m if (r + c) % 2 else toi_m)); o.location = (-1.75, -1.75, -.05)  # ô góc dưới bên trái là ô tối, xoay 180 độ vẫn đúng
    khung_m = go('#6e4022', '#3e2110', (.8, 5, 2), .35)
    for k in range(4):
        q = Matrix.Rotation(math.pi / 2 * k, 4, 'Z'); o = wear(finish(mesh('khung', [(-H, -H, 0), (H, -H, 0), (b, -b, 0), (-b, -b, 0), (-H, -H, .13), (H, -H, .13), (b, -b, .13), (-b, -b, .13)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), .035, False), khung_m); o.matrix_world = Matrix.Translation((0, 0, -.06)) @ q
        wear(box((4.05, .022, .06), (0, 0, 0), bevel=.006), DONG).matrix_world = q @ Matrix.Translation((0, -2.012, 0))
    wear(box((9, 9, .1), (0, 0, -.2), bevel=0), vai('#2a160a')); sky('#fff4e4', .55); lamp('AREA', (-3, 3, 5), (0, 0, 0), 330, (1, .95, .86), 1.8); lamp('AREA', (3, -2.5, 4), (0, 0, 0), 90, (.88, .94, 1), 3); chup('covua/hinh/ban.webp', 872, 872, 4.36, quality=88)

BAN = {f.__name__: f for f in (bai, bang, vua)}
if __name__ == '__main__':
    assert set(want) <= set(BAN), f'tên lạ: {set(want) - set(BAN)}'
    for ten in want or BAN: wipe(); BAN[ten](); print('XONG', ten)
