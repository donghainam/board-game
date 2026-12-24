# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# 36 chân dung nhân vật BANG! dựng 3D, ra loanda/hinh/nv-<id>.webp (240×240). Khuôn người, đồ vật mượn của la.py. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P loanda/ve/nhanvat.py                      cả 36
#   blender -b --factory-startup --python-exit-code 1 -P loanda/ve/nhanvat.py -- gapthoi belle     chỉ hai người
# Xuất xong thì tăng PIC_V trong loanda/art.js.
import os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from la import *

# ================= Mắt: mỗi người một kiểu, không ai chung mẫu =================
def M(tren, duoi, **k): U = (-1, -.55, 0, .55, 1); return dict(tren=[*zip(U, tren)], duoi=[*zip(U, (tren[0], *duoi, tren[4]))], **k)  # mí trên 5 điểm, mí dưới 3 điểm giữa; các số khác xem MAT trong nguoi3d.py
SAO = [('sao', -.14, .18, .74), ('tron', .42, -.46, .16)]
MAT |= {f'nv-{k}': v for k, v in {
    # nam
    'gapthoi': M((-.30, .30, .62, .80, .45), (-.85, -1, -.62), w=.120, t=.076, goc=8, R=.064, mau='#4a2a18', vien=.029, hat=[(1.25, .80)], nhin=(.024, 0)),  # tay bạc, liếc ngang
    'moctui': M((0, .72, .95, .70, 0), (-.62, -.80, -.66), w=.112, t=.092, R=.068, mau='#6b4a24', vien=.022, nhin=(.036, .004)),  # liếc túi người khác
    'langvuon': M((-.25, .62, 1, .55, -.30), (-.40, -.42, -.42), w=.116, t=.090, R=.068, tam=.014, mau='#3f6a3a', vien=.024, nep=.50),  # cười hiền
    'thep': M((-.55, -.05, .25, .45, .35), (-.85, -1, -.75), w=.108, t=.076, goc=4, R=.050, mau='#5a6a78', con=.50, vien=.036),  # lạnh như thép
    'laoluyen': M((0, .76, 1, .76, 0), (-.70, -.92, -.70), w=.110, t=.120, R=.086, mau='#4a8ac0', duoi_mau='#9ad0f0', vien=.018, sang=SAO),  # trẻ, hăng
    'lieumang': M((-.20, .45, .80, .85, .35), (-.75, -.95, -.65), w=.114, t=.088, goc=6, R=.054, mau='#2c1a12', vien=.022),  # sau mặt nạ
    'bacsi': M((-.35, .55, 1, .55, -.35), (-.10, .02, -.10), w=.114, t=.098, R=.074, tam=.030, mau='#7a4a1c', vien=.024, vien_duoi=.010),  # cười tít
    'thamtu': M((-.15, .40, .55, .52, .10), (-.60, -.80, -.62), w=.120, t=.080, goc=3, R=.062, mau='#3a7a8a', duoi_mau='#8ac8d0', con=.50, vien=.024, nep=.60),  # soi xét
    'thayboi': M((0, .78, 1, .72, .05), (-.66, -.90, -.66), w=.116, t=.110, R=.080, mau='#2f8a4a', duoi_mau='#9ae08a', vien=.022),  # nháy một mắt
    'khonglo': M((-.10, .70, .92, .70, -.10), (-.60, -.75, -.60), w=.088, t=.076, R=.060, mau='#4a7a3a', vien=.022),  # to xác, mắt nhỏ
    'nhatrac': M((-.35, .10, .45, .85, .60), (-.80, -1, -.55), w=.122, t=.088, goc=4, R=.060, mau='#8a6a2c', vien=.028, nhin=(-.030, -.010)),  # dòm xuống nhặt đồ
    'nhatdo': M((.10, .62, .70, .40, -.35), (-.62, -.95, -.85), w=.110, t=.086, goc=-5, R=.046, mau='#8a98a4', con=.42, vien=.020, tui=True, nep=.60),  # trũng sâu, u ám
    'lankhuat': M((.25, .72, .80, .52, -.15), (-.55, -.90, -.78), w=.116, t=.084, goc=-4, R=.068, mau='#4a5a9a', duoi_mau='#9ab0e8', vien=.022, hat=[(1.20, -.30)]),  # buồn lãng tử
    'taybuon': M((-.35, .02, .12, .15, .05), (-.55, -.75, -.55), w=.124, t=.074, goc=2, R=.056, mau='#4a7a6a', con=.50, vien=.036, nep=1.0),  # nheo dưới nắng
    'tichtru': M((-.10, .62, .95, .80, .20), (-.50, -.62, -.50), w=.110, t=.096, goc=5, R=.072, mau='#5a8a3a', vien=.022, nep=.45),
    'lidon': M((.35, .72, .70, .40, -.30), (-.66, -.95, -.80), w=.110, t=.088, goc=-6, R=.068, mau='#5a3420', vien=.024, tui=True),  # bầm dập
    'lidon-sung': M((-.10, .10, .12, .05, -.20), (-.42, -.55, -.42), w=.106, t=.066, goc=-4, R=.050, mau='#5a3420', vien=.030, nep=1.2),  # mắt kia sưng húp
    'tradua': M((-.60, .05, .50, .92, .75), (-.95, -1, -.50), w=.126, t=.086, goc=10, R=.058, mau='#2c1a12', vien=.037, hat=[(1.20, 1.10)]),  # dữ, xếch cao
    'napgioi': M((0, .55, .72, .55, 0), (-.75, -1, -.75), w=.108, t=.102, R=.078, mau='#8a5a2c', duoi_mau='#c8964a', vien=.026, nep=.35),
    'boibai': M((-.25, .70, 1, .70, -.25), (-.25, -.30, -.25), w=.120, t=.096, R=.074, tam=.022, mau='#3a2014', vien=.028, mi=[(.95, .050, .020)]),  # hớn hở
    'apache': M((-.22, .36, .52, .46, .12), (-.70, -.92, -.66), w=.122, t=.084, goc=7, R=.066, mau='#2a1710', vien=.026),  # điềm tĩnh
    'noface': M((0, .70, 1, .70, 0), (-.70, -1, -.70), w=.100, t=.108, R=.042, mau='#b8902a', con=.45, vien=.016, vien_duoi=.012),  # trừng trừng giữa lớp băng
    'holyday': M((.05, .30, .34, .22, -.20), (-.66, -.95, -.80), w=.114, t=.088, goc=-3, R=.064, mau='#6a7a94', duoi_mau='#a8b8cc', con=.50, vien=.024, tui=True, nep=.85),  # ốm yếu, mệt
    'digger': M((-.35, .42, .72, .42, -.45), (-.45, -.50, -.50), w=.100, t=.076, R=.054, mau='#3a6a9a', vien=.018, nep=.70, tui=True),  # già, móm mém
    'herb': M((-.40, .20, .58, .72, .35), (-.82, -1, -.66), w=.116, t=.086, goc=6, R=.060, mau='#7a5a1c', duoi_mau='#d8b04a', con=.45, vien=.030),  # một mắt, sáng như diều hâu
    'jose': M((-.05, .48, .60, .42, -.20), (-.35, -.48, -.40), w=.122, t=.102, R=.076, tam=.006, mau='#4a2a14', vien=.030, nep=.55),  # lim dim vui
    'pat': M((-.30, .52, .86, .60, -.10), (-.36, -.40, -.34), w=.106, t=.088, goc=3, R=.066, tam=.012, mau='#2f7a4a', duoi_mau='#8ac88a', vien=.020, tui=True),
    'pixie': M((0, .80, 1, .80, 0), (-.80, -1, -.80), w=.094, t=.100, R=.064, mau='#2f6a9a', vien=.016, sang=SAO),  # tròn sau kính
    'joe': M((-.05, .12, .16, .02, -.40), (-.72, -.98, -.85), w=.118, t=.098, R=.066, mau='#6b4a24', vien=.028, nep=.90, tui=True, nhin=(.012, -.020)),  # say lờ đờ
    'datai': M((-.20, .40, .78, .86, .40), (-.72, -.95, -.60), w=.116, t=.088, goc=7, R=.068, mau='#6a4ab0', duoi_mau='#c8a8f0', con=.42, vien=.022, nep=.50),  # bí hiểm
    # nữ
    'haisung': M((-.10, .66, 1, .80, .15), (-.60, -.80, -.55), w=.122, t=.108, goc=6, R=.086, mau='#8a5a24', duoi_mau='#d8a04a', vien=.024, mi=[(.62, .040, .046), (.88, .055, .030)]),
    'langthang': M((0, .72, 1, .66, -.10), (-.62, -.84, -.66), w=.118, t=.118, R=.094, mau='#2f7ac0', duoi_mau='#9adcf8', vien=.020, mi=[(.50, .030, .050), (.78, .048, .040), (.98, .055, .018)]),
    'mathieu': M((-.25, .42, .78, .84, .42), (-.80, -1, -.62), w=.126, t=.092, goc=10, R=.078, mau='#2f8a4a', duoi_mau='#a8e08a', con=.46, vien=.028, hat=[(1.25, .80), (1.50, 1.30)]),
    'belle': M((-.20, .30, .60, .72, .35), (-.82, -1, -.66), w=.132, t=.092, goc=13, R=.078, mau='#5a3aa8', duoi_mau='#b89af0', con=.46, vien=.034, hat=[(1.30, .90), (1.70, 1.60)], phan='#8a5ab0'),
    'elena': M((-.10, .60, .92, .70, .10), (-.70, -.95, -.66), w=.128, t=.102, goc=8, R=.086, mau='#6b3214', duoi_mau='#b8662c', vien=.030, hat=[(1.28, .70)], mi=[(.55, .036, .050), (.80, .052, .038)], phan='#d86a4a'),
    'molly': M((0, .78, 1, .72, 0), (-.70, -.92, -.72), w=.112, t=.124, R=.098, mau='#3a8ac0', duoi_mau='#b0e4f8', vien=.016, mi=[(.45, .020, .042), (.72, .038, .036)], mi_duoi=[(.60, .016, -.026)]),
    'vera': M((-.15, .50, .74, .60, .05), (-.66, -.90, -.66), w=.124, t=.098, goc=4, R=.082, mau='#7a4426', duoi_mau='#c08a54', vien=.028, hat=[(1.30, .30)], nep=.50),
}.items()}
assert len({str((d['tren'], d['duoi'])) for k, d in MAT.items() if k.startswith('nv-')}) == 37, 'hai người chung một kiểu mắt'  # 36 người + con mắt sưng của Bart Cassidy

# ================= Nền, máy quay =================
TROI = {'cam': ('#a8481c', '#e88a3c', '#ffd890'), 'xanh': ('#2f6a8a', '#6aaccc', '#d4eef6'), 'tim': ('#4a2a68', '#8a5aa8', '#dcb8e8'), 'luc': ('#2f5a34', '#74a04c', '#dcecac'), 'do': ('#7a1e1a', '#c84a34', '#f8b088'), 'cat': ('#8a5a24', '#d0a050', '#f8e4b0'), 'xam': ('#3a4654', '#7a8a9c', '#d4dce4')}
def ve(troi, cao=1.74, lens=118):  # nền trời toả sáng sau đầu, đèn, khung ngực trở lên
    a, b, c = TROI[troi]; backdrop(7, 0, 1.95, 4.0, ((0, a), (.45, b), (1, c))); sky('#fff0e0', .50); den_nguoi(1.15); chup((0, -8.2, 1.86), (0, 0, cao), lens, (0, -.5, 1.6), .6)

# ================= Mũ: gốc z = 0 ở vành =================
def long_(c, at, g, k=1, chop=None):  # lông vũ
    truoc = set(scene.objects); phien(cong([(0, 0), (.10, .18), (.11, .55), (0, .86), (-.09, .55), (-.09, .18)], 6), 0, .025, vai(c), .006); limb([(0, -.02, -.05), (0, -.02, .80)], (.014, .006), vai('#8a7a68'))
    if chop: phien([(-.085, .62), (.095, .62), (0, .86)], -.004, .028, vai(chop), .004)
    return doi(moi(truoc), at, (0, g, 0), k)
def cao_boi_mu(m, d, cao=1, sao=0, long=None):
    def f():
        mu_cb(vai(m), vai(d), cao, 1.02)
        if sao: dat(phien(sao5(0, 0, .15), 0, .05, DONG, .01), (0, -.545, .21))
        if long: long_(long, (.44, -.30, .12), 24, .72)
    return f
def rong_vanh(m, vien, hoa=None):  # mũ sombrero, vành rộng hất lên
    def f():
        R = vai(m); wear(lathe('chop', [(.54, -.02, 1), (.52, .14), (.42, .50), (.28, .78), (.12, .90), (0, .92)]), R); wear(lathe('vanh', [(.46, .02, 1), (.78, -.04), (1.04, .02), (1.24, .16), (1.30, .30, 1), (1.25, .31, 1), (1.18, .19), (1.00, .07), (.78, .02), (.46, .07, 1)]), R); torus(1.275, .042, (0, 0, .305), m=vai(vien)); torus(.53, .050, (0, 0, .08), m=vai(vien)); torus(.50, .030, (0, 0, .19), m=vai(hoa or vien))
        [wear(ball(.045, (1.12 * math.cos(a), 1.12 * math.sin(a), .125)), vai(hoa or vien)) for a in [2 * math.pi * k / 26 for k in range(26)]]
    return f
def qua_dua(m, d):  # mũ quả dưa
    def f(): wear(lathe('qd', [(0, .60), (.24, .575), (.44, .46), (.55, .26), (.57, .03, 1), (.74, .0), (.84, .05), (.86, .10, 1), (.82, .10, 1), (.72, .05), (.54, .07, 1)]), vai(m)); torus(.575, .046, (0, 0, .09), m=vai(d))
    return f
def mu_cao(m, d, them=None):  # mũ chóp cao
    def f():
        wear(lathe('mc', [(0, .86, 1), (.60, .88, 1), (.585, .84), (.54, .42), (.55, .03, 1), (.74, -.01), (.86, .05), (.88, .10, 1), (.84, .10, 1), (.73, .04), (.54, .07, 1)]), vai(m)); torus(.555, .062, (0, 0, .12), m=vai(d), k=(1, 1, 1.5))
        if them: them()
    return f
def mu_coi():  # mũ rơm phẳng của người bán nước chanh
    R = go('#f4dc9c', '#dcb868', (9, 9, 2)); wear(lathe('coi', [(0, .36, 1), (.56, .36, 1), (.57, .03, 1), (.93, .0, 1), (.93, .055, 1), (.56, .075, 1)]), R); torus(.575, .062, (0, 0, .15), m=vai('#c8202c'), k=(1, 1, 1.4))
def mu_gau():  # mũ lông gấu mèo, đuôi khoang
    L, D = nham(wood('#a8927a', '#6e5a48', (11, 11, 1.4), .95, 0)), vai('#3e322a'); blob([ball(.62, (0, .02, .10), (1.10, 1.06, .84)), *[ball(.13, (s * .40, -.12, .52), (.9, .6, 1.1)) for s in (-1, 1)]], .02, 4, L); torus(.64, .095, (0, 0, -.02), m=D, k=(1.02, 1, 1))
    [wear(ball(.150 - .009 * i, (.66 + .022 * i, .0 - .05 * i, -.10 - .15 * i), (1, .9, .80)), (L, D)[i % 2]) for i in range(8)]
def mu_tien():  # mũ chóp mềm gắn chuông
    limb([(0, 0, .0), (0, 0, .36), (.14, 0, .72), (.46, 0, .86), (.72, -.05, .62)], (.60, .50, .30, .16, .05), vai('#3f9a5a')); wear(ball(.095, (.76, -.06, .52)), DONG); torus(.60, .085, (0, 0, .02), m=vai('#ffd24a'))

# ================= Râu, vết trên mặt =================
def rau(h, c, dai=0, ria=1):  # râu quai nón, dai: dài thêm xuống ngực
    m = vai(c); P = [(.505, 1.56, .10), (.485, 1.43, .135), (.41, 1.30, .15), (.29, 1.21, .16), (.14, 1.165, .165)]; B = [ball(r, face(h, s * x, z) + V((0, .03, 0)), (1, .75, 1)) for s in (-1, 1) for x, z, r in P] + [ball(.165, face(h, 0, 1.16) + V((0, .03, 0)))]
    if dai: B += [ball(.23 - .022 * k, (x * (1 - .15 * k), -.46 - .02 * k, 1.12 - dai * k / 5), (1.05, .7, 1.1)) for k in range(6) for x in (-.24, -.08, .08, .24)]
    o = blob(B, .018, 12 if dai else 4, m); soi = vai(mix(c, '#3a1a0c', .72))
    if dai: [on_face(o, [(x, 1.13 - abs(x) * .2), (x * .95, 1.02), (x * .78, 1.12 - dai * .55), (x * .55, 1.12 - dai * .85)], .011, soi) for x in (-.30, -.18, -.06, .06, .18, .30)]
    if ria: ria_(h, m, ria)
def cam(h, c, dai=.10): m = vai(c); blob([ball(.075, face(h, 0, 1.235) + V((0, -.01, 0)), (1.1, .6, .9)), ball(.055, face(h, 0, 1.19) + V((0, -.03, -dai * .5)), (1, .7, 1.4)), ball(.035, face(h, 0, 1.19) + V((0, -.03, -dai)), (1, .8, 1.5))], .010, 3, m)  # chòm râu cằm
def son_da(h, f):  # tô thêm lên da: f(x, y, z) trả (màu, độ đậm) hoặc None
    a = h.data.color_attributes['Col'].data
    for v, d in zip(h.data.vertices, a):
        q = f(*(h.matrix_world @ v.co))
        if q: c = lin(rgb(q[0])); d.color = (*(d.color[i] * (1 - q[1]) + c[i] * q[1] for i in range(3)), 1)
def lom_dom(h, c='#6a4a3a', k=.42): son_da(h, lambda x, y, z: (c, k * min(1, max(0, (1.47 - .10 * (1 - min(1, abs(x) / .4)) - z) / .07))) if y < .08 and z > 1.02 and not (abs(x) < .15 and 1.30 < z < 1.42) else None)  # râu lởm chởm
def vet(*ds): return lambda x, y, z: max(((c, k * math.exp(-((x - a) ** 2 + (z - b) ** 2) / r ** 2)) for a, b, r, c, k in ds), key=lambda q: q[1]) if y < 0 else None
def tan_nhang(h): t = paint('#b0683a', .6, 0); [wear(ball(.013, face(h, s * x, z, -.004), (1, .5, 1)), t) for s in (-1, 1) for x, z in ((.30, 1.455), (.365, 1.485), (.43, 1.45), (.335, 1.415), (.40, 1.41))]

# ================= Áo, đồ cầm tay =================
def gile(c, cuc=DONG): ho([(.402, .43, 1), (.408, .52), (.375, .72), (.315, .92), (.255, 1.05, 1)], .85, 26, vai(c), .035); [wear(ball(.024, (.0, -.335 + (z - .55) * .24, z)), cuc) for z in (.58, .72, .86)]
def khan_co(c, cham=1):  # khăn quàng thắt trước ngực
    K = vai(c); torus(.225, .080, (0, -.02, 1.08), m=K); blob([ball(.20, (0, -.28, .98), (1.35, .45, .85)), ball(.09, (0, -.34, .82), (1, .5, 1.3))], .014, 4, K)
    if cham: [wear(ball(.020, (x, -.385 + abs(x) * .22, z)), KEM) for x, z in ((-.17, 1.01), (0, 1.03), (.17, 1.01), (-.08, .92), (.09, .92), (0, .82))]
def no_(c): m = vai(c); [phien(cong([(0, 0), (s * .10, .09), (s * .21, .10), (s * .22, 0), (s * .21, -.10), (s * .10, -.09)][::s], 5), -.36, .08, m, .02) for s in (-1, 1)] and doi([o for o in scene.objects if o.name.startswith('phien')][-2:], (0, 0, 1.02)); wear(ball(.050, (0, -.40, 1.02)), m)
def poncho(a, *soc):  # áo choàng sọc ngang
    p = than([(0, .36, 1), (.74, .36, 1), (.70, .46), (.55, .78), (.34, 1.03), (.21, 1.15, 1), (0, 1.16, 1)], .78, vai(a)); [vong(p, z, .036, vai(soc[i % len(soc)])) for i, z in enumerate((.50, .62, .74, .86, .97))]
def cam_do(A, s=1, co_=(.66, -.50, .86)): tay_ao(s, A, (s * .54, -.16, .82), (s * co_[0], co_[1], co_[2])); return V((s * (co_[0] + .02), co_[1] - .16, co_[2] + .14))
BICH, CO_ = vai('#1c1410'), vai('#c8202a')
def xoe_bai(p, ds, k=.52):
    n = len(ds)
    for i, d in enumerate(ds): g = (i - (n - 1) / 2) * (24 if n < 4 else 19); la_tay(d, CO_ if d[-1] in '♥♦' else BICH, (p.x + .0035 * g, p.y - .03 * i, p.z - .06), g + 2, k)
def sung_tay(p, s=1, f=remington, k=.36): nhom(f, at=(p.x - s * .02, p.y, p.z + .06), rot=(0, -62, 0 if s > 0 else 180), k=k)
def tui_tien(at, k=1):
    truoc = set(scene.objects); B = vai('#d8b070'); blob([ball(.30, (0, 0, .28), (1.1, .9, 1)), ball(.13, (0, 0, .58), (1, 1, 1)), ball(.17, (0, 0, .74), (1.15, .9, .55))], .016, 4, B); torus(.125, .030, (0, 0, .62), m=vai('#8a5a24')); chu('$', (0, -.29, .28), .36, vai('#5a3410'), day=.012); return doi(moi(truoc), at, k=k)
def ong_dom(p):
    truoc = set(scene.objects)
    for a, b, r, m in ((-.62, -.28, .075, DONG), (-.30, .06, .100, DONG), (.02, .52, .135, go('#6a3a24', '#4a2414', (9, 9, 9), .55))): tru((a, 0, 0), (b, 0, 0), r, m, 40); torus(r + .008, .020, (b, 0, 0), (0, 90, 0), DONG)
    wear(ball(.125, (.52, 0, 0), (.25, 1, 1)), paint('#9ad0e8', .05, 1)); doi(moi(truoc), (p.x - .02, p.y, p.z + .08), (0, -34, -26))
def tui(at, c, dau='+', mau='#f6f0e4', w=.62):  # túi đồ nghề có dấu cộng
    truoc = set(scene.objects); wear(box((w, .30, .44), (0, 0, .22), bevel=.05), vai(c)); limb([(-.13, 0, .42), (-.11, 0, .56), (.11, 0, .56), (.13, 0, .42)], (.028,) * 4, MUC)
    if dau: [wear(box(s, (0, -.158, .22), bevel=.006), vai(mau)) for s in ((.24, .02, .085), (.085, .02, .24))]
    return doi(moi(truoc), at)
def co_bon_la(at, k, m=None): truoc = set(scene.objects); X = m or paint('#3f9a45', .5, .2); [doi([tim_(.17, X, (0, 0, .17))], (0, 0, 0), (0, g, 0)) for g in (45, 135, 225, 315)]; limb([(0, 0, 0), (.05, 0, -.20), (.02, 0, -.40)], (.022, .022, .018), X); return doi(moi(truoc), at, k=k)
def hoa_tai(h): [wear(ball(.048, (s * .665, -.10, 1.42)), DONG) for s in (-1, 1)]
def hong_(at, k=1):
    truoc = set(scene.objects); d, l = paint('#c81a2c', .5, .2), paint('#3f8a3c', .5, .2); [wear(ball(.15, (.085 * math.cos(a), -.03, .085 * math.sin(a)), (.85, .5, .85)), d) for a in [2 * math.pi * k / 5 for k in range(5)]]; [torus(r, .020, (0, -.095 - .02 * i, 0), (90, 0, 0), paint('#8a0e1c', .5, .1)) for i, r in enumerate((.115, .070, .030))]; [wear(ball(.13, (s * .20, .03, -.12), (1.2, .3, .6)), l) for s in (-1, 1)]; return doi(moi(truoc), at, k=k)
def khan_tran(c, soc=None):
    torus(.675, .058, (0, .03, 1.955), (4, 0, 0), vai(c), (1.03, .985, 1.25))
    if soc: torus(.728, .014, (0, .03, 1.955), (4, 0, 0), vai(soc), (1.03, .985, 1))

# ================= 36 người =================
NGHIEM, GIAN, NHUONG, HIEN = (1.720, 1.760, 1.745), (1.690, 1.745, 1.790), (1.735, 1.800, 1.755), (1.775, 1.785, 1.725)  # dáng mày: nghiêm, giận, nhướng, hiền
def nv(ten, **k): return cao_boi(f'nv-{ten}', **{'khan': None, 'mieng': 'nhech', **k})
def gapthoi(): h, A = nv('gapthoi', da='#eeb58c', ao='#f0e8dc', mu_=cao_boi_mu('#2a2430', '#c8202c'), toc_='#1c1214', ria='manh', may_=NHUONG, vuong=1.28); gile('#4a3560'); no_('#c8202c'); xoe_bai(cam_do(A), ['A♠', 'J♥']); ve('tim')
def haisung():
    h, A = nv('haisung', da='#eeb084', ao='#a8743a', mu_=cao_boi_mu('#c89a5c', '#6a3a14'), toc_='#5a3018', nu=1, kieu='bim', mieng='cong', may_=(1.775, 1.812, 1.785)); khan_co('#c8202c')
    for s in (-1, 1): sung_tay(cam_do(A, s, (.74, -.50, .74)), s, schofield, .30)
    ve('cam')
def moctui(): h, A = nv('moctui', da='#e6a878', ao='#5a6a7a', mu_=cao_boi_mu('#8a8f98', '#3a3f48'), toc_='#4a2a14', may_=NHUONG, vuong=1.3, mieng=''); rau(h, '#4a2a14'); on_face(h, [(-.075, 1.362), (0, 1.345), (.085, 1.370)], .020, LIP); p = cam_do(A); truoc = set(scene.objects); wear(box((.52, .12, .34), (0, 0, 0), bevel=.05), go('#8a5428', '#5a3418', (4, 4, 4))); wear(box((.54, .14, .15), (0, 0, .11), bevel=.04), vai('#6a3e1c')); wear(ball(.040, (0, -.085, .05)), DONG); doi(moi(truoc), (p.x, p.y, p.z + .10), (0, 12, 0)); ve('cat')
def langvuon(): h, A = nv('langvuon', da='#f0b08a', ao='#5a8a56', mu_=cao_boi_mu('#9a6a3a', '#2f5a2c'), toc_='#5a3418', ria='xe', may_=HIEN, vuong=1.5, jaw=(1.32, .90), mui=.080, hong=.40, mieng=''); tui((.74, -.74, .60), '#f4ecdc', mau='#2f8a4a'); ve('luc')
def thep(): h, A = nv('thep', da='#dea27a', ao='#3a3a42', mu_=None, toc_='#3a2418', kieu='hoi', may_=(1.675, 1.725, 1.775), day=.044, vuong=1.68, jaw=(1.36, .92), mui=.076, mieng='nghiem'); lom_dom(h); s_ = paint('#b04a3c', .5, 0); on_face(h, [(.32, 1.93), (.37, 1.78), (.40, 1.62), (.41, 1.47)], .018, s_); [on_face(h, [(.33, z), (.38, z + .01), (.44, z + .02)], .012, s_) for z in (1.84, 1.52)]; gile('#6a2420'); sung_tay(cam_do(A), 1, remington, .42); ve('do', 1.60, 128)
def langthang(): h, A = nv('langthang', da='#f8ccaa', ao='#4a86c8', mu_=None, toc_='#d8a040', may_mau='#a8742c', nu=1, kieu='dai', mieng='cong', may_=(1.770, 1.812, 1.790)); khan_tran('#c8202c', '#f8e0b0'); long_('#f4f6fa', (.60, -.28, 1.92), 22, .82, '#5a7a9a'); hoa_tai(h); ve('xanh', 1.66, 122)
def laoluyen(): h, A = nv('laoluyen', da='#f6c4a0', ao='#c8703a', mu_=cao_boi_mu('#e0b878', '#8a4a1c'), toc_='#c88a34', may_mau='#9a6424', mieng='toe', may_=NHUONG, vuong=0, day=.026, hong=.45); tan_nhang(h); khan_co('#2b62a8'); sung_tay(cam_do(A), 1, schofield, .36); ve('cat')
def lieumang():
    h, A = nv('lieumang', da='#e4a67c', ao='#34343e', mu_=cao_boi_mu('#24222c', '#8a8a98'), toc_='#1a1214', may_=(1.820, 1.850, 1.830), day=.020, vuong=1.35)
    son_da(h, lambda x, y, z: ('#141218', .97) if y < .05 and abs(z - 1.585 - .10 * x * x) < .150 - .055 * max(0, 1 - abs(x) / .11) else None); tui_tien((.76, -.72, .56), .80); ve('do')
def bacsi(): h, A = nv('bacsi', da='#f6c09a', ao='#fdf8ea', mu_=mu_coi, toc_='#7a4a24', mieng='toe', may_=NHUONG, vuong=1.12, jaw=(1.18, .86), hong=.45); gile('#e8c04a'); no_('#c8202c'); p = cam_do(A); ly_nho((p.x, p.y - .04, p.z - .06), trong_('#ffe35a', 1.1, .5), .17, .44, .36); limb([(p.x + .02, p.y - .04, p.z), (p.x + .14, p.y - .04, p.z + .60)], (.018, .018), vai('#e8483c')); tru((p.x - .12, p.y - .10, p.z + .40), (p.x - .12, p.y - .06, p.z + .40), .115, paint('#ffd23a', .4, .3)); ve('xanh')
def thamtu(): h, A = nv('thamtu', da='#eab288', ao='#a8743a', mu_=cao_boi_mu('#6a7a4a', '#c8963a', long='#ece4d4'), toc_='#c08a3c', may_mau='#94641f', ria='venh', may_=NHUONG, vuong=1.24); khan_co('#8a2a24'); ong_dom(cam_do(A)); ve('luc')
def thayboi():
    h, A = nv('thayboi', da='#f6c4a0', ao='#f0ece0', mu_=mu_cao('#2f7a3f', '#1c3a22', lambda: co_bon_la((0, -.60, .42), .62, paint('#a8e078', .5, .2))), toc_='#b8501c', mieng='toe', may_=(1.780, 1.830, 1.790), vuong=1.1, hong=.45, ben=(-1,)); on_face(h, [(.13, 1.550), (.235, 1.605), (.34, 1.550)], .026, INK); gile('#2f7a3f')
    for x, z, g, n in ((.62, .92, -16, 5), (.94, .84, 18, 6)): d = die(n, vai('#fffdf4'), CO_, MUC); d.matrix_world = Matrix.Translation((x, -.80, z)) @ Matrix.Rotation(math.radians(g), 4, 'Y') @ Matrix.Rotation(math.radians(14), 4, 'Z') @ Matrix.Scale(.30, 4)
    ve('luc', 1.84, 108)
def khonglo(): h, A = nv('khonglo', da='#f0aa84', ao='#8a4a2c', mu_=None, toc_='#b0441a', may_=NGHIEM, day=.044, vuong=1.62, jaw=(1.42, .94), mui=.086, hong=.40, mieng=''); rau(h, '#b0441a', .46, 'xe'); than([(0, .20, 1), (.98, .20, 1), (.96, .50), (.80, .82), (.46, 1.04), (.18, 1.14, 1), (0, 1.15, 1)], .72, A); [limb([(s * .40, -.62, .30), (s * .42, -.60, .70), (s * .40, -.40, .98), (s * .34, 0, 1.12)], (.055,) * 4, vai('#5a3018')) for s in (-1, 1)]; ve('do', 1.52, 108)
def nhatrac(): h, A = nv('nhatrac', da='#e2a478', ao='#6a5a48', mu_=cao_boi_mu('#7a5a3a', '#c8963a'), toc_='#3a2212', bit=1, khan='#c8202c', may_=(1.800, 1.840, 1.820)); tui_tien((.80, -.80, .52), .82); ve('cat')
def nhatdo():
    h, A = nv('nhatdo', da='#dcbca4', ao='#2c2a34', mu_=mu_cao('#2a2832', '#6a6676'), toc_='#dfe0e2', may_mau='#77747a', kieu='dai', may_=NGHIEM, vuong=1.02, jaw=(1.10, .88), mieng='nghiem', hong=0); son_da(h, vet((-.36, 1.40, .13, '#a89a94', .55), (.36, 1.40, .13, '#a89a94', .55))); truoc = set(scene.objects); D = dat_('#9aa4ae', '#76808a', 2); phien([(-.27, 0), (.27, 0), (.27, .42), *[(.27 * math.cos(a), .42 + .23 * math.sin(a)) for a in [math.pi * k / 12 for k in range(1, 12)]], (-.27, .42)], 0, .14, D, .02); chu('RIP', (0, -.075, .38), .22, vai('#2a3038'), day=.006); doi(moi(truoc), (.80, -.78, .52), (0, 5, -8)); ve('xam', 1.84, 108)
def lankhuat(): h, A = nv('lankhuat', da='#f2bc98', ao='#f6f0ea', mu_=None, toc_='#4a2a18', ria='manh', may_=(1.785, 1.800, 1.735), vuong=1.16, jaw=(1.14, .87), mui=.058); gile('#4a5a9a'); no_('#2b62c8'); ve('tim', 1.62, 128)
def mathieu(): h, A = nv('mathieu', da='#f8ccac', ao='#3f8a62', mu_=cao_boi_mu('#3f6a4a', '#e8c04a'), toc_='#b4481c', may_mau='#8a3414', nu=1, kieu='dai', mieng='cong', may_=(1.765, 1.815, 1.800)); hoa_tai(h); ong_dom(cam_do(A)); ve('luc')
def taybuon(): h, A = nv('taybuon', da='#d69a6a', ao='#5a4a3a', mu_=cao_boi_mu('#6a4a2c', '#2a1a10'), toc_='#4a2e1a', may_=(1.690, 1.725, 1.735), day=.038, vuong=1.44, mui=.070, mieng='nghiem'); lom_dom(h, '#5a3a2a', .50); q = face(h, .085, 1.335); tru(q, q + V((.20, -.24, .03)), .026, vai('#8a5a2c'), 20); wear(ball(.030, q + V((.205, -.246, .031))), sang('#ff6a2a', 1.6)); poncho('#5a7a4a', '#c8963a', '#e8dcb8'); ve('cam')
def tichtru(): h, A = nv('tichtru', da='#f4b898', ao='#e8ecf0', mu_=qua_dua('#3a4a42', '#c8963a'), toc_='#a84a1c', mieng='toe', may_=NHUONG, vuong=1.38, hong=.45); m = vai('#a84a1c'); [blob([ball(.085, (s * .575, -.22, 1.62), (.6, 1, 1.3)), ball(.10, (s * .555, -.27, 1.45), (.6, 1, 1.3))], .012, 3, m) for s in (-1, 1)]; gile('#4a6a5a'); xoe_bai(cam_do(A), ['10♣', '8♦', '5♠'], .48); ve('xanh')
def lidon():
    h, A = nv('lidon', da='#e6a87e', ao='#7a4a34', mu_=cao_boi_mu('#8a5a34', '#3a2414'), toc_='#4a2c18', mieng='buon', may_=(1.785, 1.770, 1.700), vuong=1.40, ben=(-1,)); eyes(h, 'nv-lidon-sung', .238, ben=(1,)); son_da(h, vet((.25, 1.565, .155, '#5a2a78', .80), (.40, 1.42, .08, '#a83a3a', .55))); B, C = vai('#f6e8cc'), vai('#d8bc94')
    for x, z, g in ((-.33, 1.405, -22), (.02, 1.90, 14)): p = face(h, x, z); truoc = set(scene.objects); wear(box((.26, .03, .085), (0, 0, 0), bevel=.012), B); wear(box((.09, .04, .087), (0, -.004, 0), bevel=.004), C); doi(moi(truoc), tuple(p), (0, g, math.degrees(math.atan2(x, .62))))
    ve('cat')
def tradua(): h, A = nv('tradua', da='#d8986a', ao='#8a3a24', mu_=rong_vanh('#e0b45c', '#c8202c', '#2f7a4a'), toc_='#1a1010', ria='xe', may_=GIAN, day=.040, vuong=1.46, mieng=''); poncho('#c8402c', '#2f7a4a', '#fbf0d6'); ve('do', 1.72, 104)
def napgioi(): h, A = nv('napgioi', da='#e8aa80', ao='#8a6a4a', mu_=mu_gau, toc_='#5a3820', may_=NHUONG, vuong=1.34, mieng=''); rau(h, '#5a3820'); on_face(h, [(-.080, 1.362), (0, 1.342), (.080, 1.362)], .020, LIP); nhom(thung_go, at=(.80, -.80, .42), k=.40); ve('xanh', 1.70)
def boibai(): h, A = nv('boibai', da='#dc9e70', ao='#f0e4cc', mu_=rong_vanh('#8a2a3a', '#ffd24a'), toc_='#1c1010', mieng='toe', ria='venh', may_=(1.780, 1.835, 1.800), vuong=1.26, hong=.35); cam(h, '#1c1010', .14); gile('#7a2a5a'); xoe_bai(cam_do(A), ['7♦', 'Q♣']); ve('cam', 1.72, 104)
def apache(): h, A = nv('apache', da='#bc7c4e', ao='#b8844a', mu_=None, toc_='#17100f', kieu='dai', may_=NGHIEM, vuong=1.42, jaw=(1.22, .88), mui=.070, mieng='nghiem', hong=.05); khan_tran('#8a1a1a', '#f0d8a0'); long_('#f8f2e4', (.52, -.30, 1.94), 14, .95, '#2a1c18'); [on_face(h, [(s * .30, z), (s * .38, z + .004), (s * .46, z + .02)], .017, vai(c)) for s in (-1, 1) for z, c in ((1.455, '#c8322a'), (1.405, '#f0d8a0'))]; [wear(ball(.040, (x, -.40 + abs(x) * .5, 1.02 + abs(x) * .35)), (DONG, vai('#2f8a9a'))[i % 2]) for i, x in enumerate((-.24, -.16, -.08, 0, .08, .16, .24))]; ve('cam', 1.70, 118)
def belle(): h, A = nv('belle', da='#f8ceb2', ao='#6a1f3a', mu_=cao_boi_mu('#2a1c28', '#d8b04a', sao=1), toc_='#1c1014', nu=1, kieu='dai', mieng='cong', may_=(1.755, 1.815, 1.815)); hoa_tai(h); khan_co('#d8b04a', 0); ve('tim')
def noface():
    h, A = nv('noface', da='#e8d0b8', ao='#4a4a52', mu_=cao_boi_mu('#4a4038', '#1c1814'), toc_='#2a2018', kieu='hoi', may_=(1.76, 1.77, 1.76), day=.004, vuong=1.2, mieng=''); B = [vai(c) for c in ('#f8f0de', '#e8dcc2')]
    [vong(h, z, .046, B[i % 2], .004) for i, z in enumerate((1.12, 1.19, 1.26, 1.33, 1.40, 1.455, 1.715, 1.78, 1.85, 1.92, 1.99))]; limb([(.52, -.30, 1.30), (.66, -.36, 1.16), (.62, -.40, .96), (.72, -.42, .82)], (.045, .045, .04, .03), B[1]); ve('xam')
def holyday(): h, A = nv('holyday', da='#eed8c8', ao='#f0ece4', mu_=qua_dua('#3a3f48', '#8a94a4'), toc_='#4a3020', ria=1, may_=HIEN, vuong=1.10, jaw=(1.12, .88), mieng='', hong=0); son_da(h, vet((-.36, 1.42, .12, '#c0a098', .5), (.36, 1.42, .12, '#c0a098', .5))); gile('#4a5260'); no_('#a81c2c'); tui((.76, -.76, .56), '#3a2a24'); ve('xam')
def elena(): h, A = nv('elena', da='#eab088', ao='#d8262e', mu_=None, toc_='#1a0f10', nu=1, kieu='dai', mieng='cong', may_=(1.765, 1.818, 1.800)); hoa_tai(h); hong_((-.50, -.52, 1.98), 1.05); b = than([(0, .70, 1), (.50, .70, 1), (.47, .84), (.36, .98, 1), (0, .98, 1)], .86, vai('#fff4e4')); vong(b, .73, .040, vai('#fff4e4')); vong(b, .80, .016, vai('#d8262e')); ve('do', 1.62, 126)
def digger():
    h, A = nv('digger', da='#eebc9c', ao='#a8543c', mu_=cao_boi_mu('#a8885a', '#5a3a1c'), toc_='#d8d2c8', may_=HIEN, vuong=1.3, mui=.082, hong=.45, mieng=''); rau(h, '#e4ded4', .34, 'xe'); gile('#5a6a8a'); p = cam_do(A, 1, (.80, -.46, .82)); limb([(p.x - .06, p.y, p.z - .7), (p.x + .06, p.y, p.z + .80)], (.036, .036), OC_CHO); phien([(a + p.x + .08, b + p.z + .74) for a, b in cong([(-.14, 0), (.14, 0), (.17, .26), (.0, .46), (-.17, .26)], 6)], p.y - .02, .035, THEP, .01); ve('cat')
def herb():
    h, A = nv('herb', da='#dca478', ao='#3a342c', mu_=cao_boi_mu('#3a3028', '#a8202c'), toc_='#1c1412', may_=GIAN, day=.036, vuong=1.38, mieng='nghiem', ben=(-1,)); lom_dom(h, '#4a3428', .45); cam(h, '#1c1412', .12); D = vai('#17110f'); patch(h, [(.235 + a, 1.575 + b) for a, b in ((-.15, .10), (0, .14), (.15, .10), (.13, -.06), (0, -.15), (-.13, -.06))], D, .030); on_face(h, [(-.52, 1.90), (-.25, 1.83), (.05, 1.74), (.25, 1.66), (.50, 1.50)], .020, D); p = cam_do(A)
    truoc = set(scene.objects); phien([(-.28, 0), (.28, .02), (.27, .70), (-.27, .69)], 0, .02, vai('#f0dcac'), .004); chu('WANTED', (0, -.015, .60), .17, MUC, font='PLAYBILL.TTF', day=.003); wear(box((.38, .01, .36), (0, -.012, .32), bevel=.002), vai('#c8a468')); phien(oval_dung(0, .33, .07, .09), -.022, .01, MUC, 0); phien([(-.16, .385), (.16, .385), (.08, .41), (.06, .48), (-.06, .48), (-.08, .41)], -.024, .01, MUC, 0); phien([(-.15, .15), (.15, .15), (.10, .24), (-.10, .24)], -.022, .01, MUC, 0); chu('$$$', (0, -.015, .075), .13, vai('#a8281e'), font='PLAYBILL.TTF', day=.003); doi(moi(truoc), (p.x + .02, p.y - .04, p.z - .16), (0, 7, 0), .92); ve('xam')
def jose(): h, A = nv('jose', da='#d6966a', ao='#3a7a8a', mu_=rong_vanh('#5a8a4a', '#ffe08a'), toc_='#1a1010', mieng='toe', ria=1, may_=(1.790, 1.830, 1.780), vuong=1.40, hong=.35); poncho('#3a7ab0', '#fbf0d6', '#ffb43a'); ve('luc', 1.72, 104)
def molly():
    h, A = nv('molly', da='#fad2b8', ao='#5a9ac8', mu_=None, toc_='#d8a444', may_mau='#a8782c', nu=1, kieu='bim', mieng='cong', may_=(1.785, 1.820, 1.785), hong=.75); T = vai('#f8fafc'); o = ball(.80, (0, .16, 1.80), (1.02, .92, 1.02)); bake(o); khoet(o, ball(.70, (0, -.42, 1.66), (1.02, 1.0, 1.16))); wear(o, T)
    [wear(ball(.092, (.735 * math.cos(a), -.17 - .05 * math.sin(a), 1.76 + .80 * math.sin(a)), (1, .75, 1)), T) for a in [math.radians(-28 + 236 * k / 22) for k in range(23)]]; no_('#f8fafc'); ve('xanh', 1.68, 118)
def pat(): h, A = nv('pat', da='#f0bc9c', ao='#e8e0d0', mu_=qua_dua('#4a6a3a', '#d8b04a'), toc_='#ccc6bc', ria='xe', may_=HIEN, vuong=1.44, jaw=(1.30, .90), mui=.078, hong=.50, mieng=''); m = vai('#ccc6bc'); [blob([ball(.090, (s * .580, -.20, 1.62), (.6, 1, 1.3)), ball(.115, (s * .565, -.26, 1.44), (.6, 1, 1.2))], .012, 3, m) for s in (-1, 1)]; gile('#3f6a4a'); p = cam_do(A); co_bon_la((p.x + .02, p.y - .04, p.z + .28), .95); ve('luc')
def pixie(): h, A = nv('pixie', da='#f8c8a4', ao='#4a9a6a', mu_=mu_tien, toc_='#b8501c', mieng='toe', may_=(1.800, 1.838, 1.805), day=.020, vuong=0, jaw=(1.20, .84), mui=.056, hong=.55); tan_nhang(h); [torus(.158, .020, face(h, s * .238, 1.575) + V((0, -.05, 0)), (90, 0, s * 16), DONG) for s in (-1, 1)]; limb([(-.09, -.72, 1.60), (0, -.735, 1.625), (.09, -.72, 1.60)], (.016,) * 3, DONG); ve('tim', 1.76, 114)
def joe(): h, A = nv('joe', da='#f0a884', ao='#a87a4a', mu_=cao_boi_mu('#b07a3c', '#3f7a3a'), toc_='#5a3418', mieng='toe', ria=1, may_=(1.795, 1.800, 1.740), vuong=1.44, mui=.084, hong=.85); lom_dom(h, '#6a4030', .34); son_da(h, vet((0, 1.54, .11, '#d83a28', .70))); p = cam_do(A); truoc = set(scene.objects); chai([(0, 0, 1), (.40, 0, 1), (.42, .06), (.42, 1.02), (.34, 1.24), (.14, 1.44), (.125, 1.86, 1), (.16, 1.88, 1), (.16, 1.96, 1), (0, 1.96, 1)], trong_('#f4fbe8', 1.2), trong_('#e0a23a', 1.08, .4), 1.0); nhan(.56, .76, .60, .432, vai('#fbf0d2')); dat(phien(sao5(0, 0, .20), 0, .02, CO_, .002), (0, -.45, .56)); doi(moi(truoc), (p.x + .02, p.y - .06, p.z - .20), (0, 9, 0), .42); ve('cam')
def vera(): h, A = nv('vera', da='#f4c29c', ao='#2b4a8a', mu_=cao_boi_mu('#2b4a8a', '#ffd24a', sao=1), toc_='#6a3c20', nu=1, kieu='dai', mieng='cong', may_=(1.770, 1.812, 1.790)); hoa_tai(h); khan_co('#f0c03a', 0); [wear(ball(.026, (s * .13, -.31, z)), DONG) for s in (-1, 1) for z in (.60, .72)]; ve('cat')
def datai(): h, A = nv('datai', da='#eec0a2', ao='#f0ece4', mu_=cao_boi_mu('#6a5a8a', '#e8c04a', long='#d84a8a'), toc_='#ccc8c4', may_mau='#a8a4a0', ria='venh', may_=(1.730, 1.800, 1.815), vuong=1.16, mieng=''); cam(h, '#ccc8c4', .18); gile('#5a3a7a'); xoe_bai(cam_do(A), ['K♦', '9♣', '2♥', 'A♠'], .46); ve('tim')
NV = {f.__name__: f for f in (gapthoi, haisung, moctui, langvuon, thep, langthang, laoluyen, lieumang, bacsi, thamtu, thayboi, khonglo, nhatrac, nhatdo, lankhuat, mathieu, taybuon, tichtru, lidon, tradua, napgioi, boibai, apache, belle, noface, holyday, elena, digger, herb, jose, molly, pat, pixie, joe, vera, datai)}
if __name__ == '__main__': xuat(NV, 'nv-', 240, 0)
