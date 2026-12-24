# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# 59 lá bài BANG! dựng 3D rồi phủ màu nước nhẹ, ra loanda/hinh/<mã lá>.webp (nhân vật nv-* ở nhanvat.py cùng thư mục, dùng lại đồ nghề ở đây). Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P loanda/ve/la.py                  cả 59
#   blender -b --factory-startup --python-exit-code 1 -P loanda/ve/la.py -- ban sung3     chỉ hai lá
# Xuất xong thì tăng PIC_V trong loanda/art.js.
# Bám chủ đề và không khí bản gốc nhưng cảnh tự nghĩ, không chép bố cục tranh gốc. Lá trên tay chỉ rộng 66px: mỗi lá một vật hoặc một người, chụp gần, nền ít chi tiết.
import os, random, sys, tempfile
sys.dont_write_bytecode = True
GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path[:0] = [os.path.join(GAME, '..', *p) for p in (('covua', 've'), ('cangua', 've'), ('shared', 've'))]
from nguoi3d import *
from bia3d import backdrop, lamp, sky, wipe
from quan import horse_head
RA_LA, CO = os.path.join(GAME, 'hinh'), 192

# ================= Đồ nghề =================
def nham(m, spec=.08):  # bớt ánh phản chiếu: vải, da, gỗ mộc khỏi giống nhựa
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value = spec; return m
vai = lambda h: nham(paint(h, .95, 0))
go = lambda a, b, k=(3, 3, .6), rough=.6: nham(wood(a, b, k, rough, .06), .25)
dat_ = lambda a, b, k=1.4: nham(wood(a, b, (k, k, k), .95, 0))
def sang(h, power=3):  # chất tự phát sáng: lửa, cửa sổ đèn
    m = paint(h, .5, 0); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (*lin(rgb(h)), 1), power; return m
def trong_(h, ior=1.2, den=0, spec=.5):  # thuỷ tinh, rượu
    m = paint(h, .04, 0); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Transmission Weight'].default_value, b.inputs['IOR'].default_value = 1, ior
    if den: b.inputs['Transmission Weight'].default_value, b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = .7, (*lin(rgb(h)), 1), den
    return m
THEP, THEP_DEN, KEN, DONG, OC_CHO, GO_DO, SAT = paint('#6f7680', .30, .3, .95), paint('#3c4350', .30, .3, .9), paint('#93a0b4', .34, .3, .9), paint('#d8a441', .26, .3, .95), go('#9a5a2c', '#6a3416', (.5, 5, 5), .4), go('#7a2e1c', '#4a180c', (4, 5, .8), .35), paint('#4a4d52', .5, .1, .8)
MUC, KEM, CHI = vai('#2a1a10'), vai('#fbf0d6'), paint('#8b8f96', .45, .1, .6)

def tru(a, b, r, m, seg=40, bevel=0, tron=True):  # trụ nối 2 điểm; seg=8 là nòng bát giác
    a, b = V(a), V(b); bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=(b - a).length, location=(a + b) / 2, rotation=(b - a).to_track_quat('Z', 'Y').to_euler())
    return wear(finish(bpy.context.object, bevel, tron and seg > 8), m)
def phien(pts, y, day, m, bevel=.02):  # tấm đứng dày `day`, giữa ở y, viền là đa giác (x, z)
    n = len(pts); vs = [(x, y - day / 2, z) for x, z in pts] + [(x, y + day / 2, z) for x, z in pts]
    return wear(finish(mesh('phien', vs, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]), bevel, False), m)
def cong(pts, n=8):  # Catmull-Rom khép kín: viền cong cho phien()
    o, k = [], len(pts)
    for i in range(k):
        p0, p1, p2, p3 = (pts[(i + d) % k] for d in (-1, 0, 1, 2))
        for s in range(n): t = s / n; o.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return o
def khoet(ob, *tools):
    for t in tools: cut(ob, t); bake(ob); bpy.data.objects.remove(t)
    return ob
def chu(s, at, size, m, rot=(90, 0, 0), font='ROCKB.TTF', day=.01):
    cu = bpy.data.curves.new('chu', 'FONT'); cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = s, size, 'CENTER', 'CENTER', day; cu.font = bpy.data.fonts.load('C:/Windows/Fonts/' + font, check_existing=True)
    o = bpy.data.objects.new('chu', cu); scene.collection.objects.link(o); o.location, o.rotation_euler = at, [math.radians(a) for a in rot]; cu.materials.append(m); return o
def moi(truoc):  # các vật vừa dựng thêm kể từ `truoc`
    bpy.context.view_layer.update(); return [o for o in scene.objects if o not in truoc]
def doi(obs, at=(0, 0, 0), rot=(0, 0, 0), k=1, goc=(0, 0, 0)):  # xoay quanh `goc`, phóng, rồi dời
    m = Matrix.Translation(V(at) + V(goc)) @ Matrix.Rotation(math.radians(rot[2]), 4, 'Z') @ Matrix.Rotation(math.radians(rot[1]), 4, 'Y') @ Matrix.Rotation(math.radians(rot[0]), 4, 'X') @ Matrix.Scale(k, 4) @ Matrix.Translation(-V(goc))
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = m @ o.matrix_world
    bpy.context.view_layer.update(); return obs
def nhom(f, *a, at=(0, 0, 0), rot=(0, 0, 0), k=1, **kw): truoc = set(scene.objects); f(*a, **kw); return doi(moi(truoc), at, rot, k)

def chup(eye, look, lens=60, net=None, f=0.47):
    cam.data.type, cam.data.lens, cam.data.clip_end = 'PERSP', lens, 400; cam.location = eye; cam.rotation_euler = (V(look) - V(eye)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, (V(net or look) - V(eye)).length, f
def chup_tren(rong=3):  # nhìn thẳng từ trên xuống
    cam.data.type, cam.data.ortho_scale, cam.data.clip_end, cam.data.dof.use_dof = 'ORTHO', rong, 100, False; cam.location, cam.rotation_euler = (0, 0, 12), (0, 0, 0)

# ----- phông nền -----
def giay():  # tờ giấy cũ trải phẳng
    wear(box((60, 60, .2), (0, 0, -.1), bevel=0), dat_('#fbeed0', '#ecd9ae', .9)); sky('#fff0d8', .80); lamp('AREA', (-3.2, 3.4, 3.8), (0, 0, 0), 330, (1, .91, .76), 1.3); lamp('AREA', (3, -2, 4), (0, 0, 0), 120, (.85, .92, 1), 3)
def quan(den=1):  # quầy rượu, kệ chai mờ phía sau; mặt quầy ở z = 0
    r = random.Random(4)
    for i in range(-6, 11): wear(box((16, .6, .2), (0, i * .62, -.1), bevel=.02), go(mix('#b06e36', '#d09450', r.random()), '#6a3816', (.7, 7, 3)))
    wear(box((12, .3, 7), (0, 6.6, 1.5), bevel=.02), go('#7a4624', '#472411', (5, 1, .6)))
    for z in (.9, 2.7): wear(box((12, .8, .12), (0, 6.0, z), bevel=.02), go('#a5662f', '#5e3214', (.6, 4, 4)))
    for i in range(26):
        x, z = -4 + (i % 13) * .66 + r.uniform(-.06, .06), (.96, 2.76)[i // 13]; o = lathe('chai', [(0, 0, 1), (.2, 0, 1), (.21, .7), (.08, .95), (.075, 1.25, 1), (0, 1.25, 1)], 20); o.location = (x, 5.9, z); wear(o, paint(r.choice(('#9a3a18', '#4f7a34', '#d8922c', '#b87a28', '#3f6a68')), .15, .6))
    sky('#8a6440', .55); lamp('AREA', (-3.0, 1.6, 3.4), (0, 0, .7), 300 * den, (1, .82, .52), 1.2); lamp('AREA', (2.6, -3.8, 2.8), (0, 0, .7), 170 * den, (1, .93, .82), 2.0); lamp('AREA', (0, 3.4, 4.6), (0, 6.2, 1.6), 260, (1, .74, .40), 1.5)
CHIEU = ((0, '#c8542a'), (.42, '#ea8a3e'), (.72, '#f8c068'), (.88, '#ffe6ae'), (1, '#fff8e0'))
TRUA = ((0, '#7fb4c8'), (.45, '#a8cfd4'), (.80, '#e4e6cc'), (1, '#fff4d8'))
DEM = ((0, '#16203a'), (.45, '#2a3c60'), (.80, '#56709a'), (1, '#a8bcd4'))
def nui(x, w, h, m, y=30):  # núi mặt bàn: chân loe, đỉnh bằng
    wear(finish(mesh('nui', *_lang([(x - w * .72, 0), (x - w * .46, h * .55), (x - w * .40, h), (x + w * .36, h * .97), (x + w * .44, h * .5), (x + w * .75, 0)], y, 3)), .1, False), m)
def _lang(pts, y, day): n = len(pts); return [(a, y, b) for a, b in pts] + [(a, y + day, b) for a, b in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
def samac(troi=TRUA, mat=2.0, dat=('#e6b878', '#c98e50'), xa='#c8764a', nang=2.6, cx=0):  # sa mạc: đất, núi mặt bàn mờ xa; mat = độ cao mặt trời
    wear(box((120, 90, .2), (0, 30, -.1), bevel=0), dat_(*dat, .7)); backdrop(42, cx, mat, 24, troi); m = vai(xa)
    for x, w, h in ((-13, 7, 7), (-6.4, 3.4, 4.2), (11, 6, 6), (17, 6, 8.5)): nui(x, w, h, m)
    sky('#fff0dc', .55); lamp('SUN', (-5, -5, 7), (0, 0, 0), nang, (1, .90, .72), .10); lamp('AREA', (4, 3, 3), (0, 0, .8), 90, (1, .78, .5), 1.5)
def da_tang(at, r, m, k=(1, 1, .8)):  # tảng đá sần
    o = ball(r, at, k); bpy.context.view_layer.update(); o.data.transform(Matrix.Diagonal((*k, 1))); o.scale = (1, 1, 1); t = bpy.data.textures.new('da', 'CLOUDS'); t.noise_scale = r * .8
    d = o.modifiers.new('san', 'DISPLACE'); d.texture, d.strength, d.texture_coords = t, r * .55, 'GLOBAL'; bake(o); return wear(o, m)
def xuong_rong(at, k=1):  # cây xương rồng 2 tay
    m = nham(wood('#6a9a4c', '#3f6e34', (6, 6, .3), .8, 0)); truoc = set(scene.objects); limb([(0, 0, 0), (0, 0, 1.0), (0, 0, 1.9)], (.24, .26, .20), m); wear(ball(.20, (0, 0, 1.9)), m)
    for s, z in ((-1, .75), (1, 1.05)): limb([(0, 0, z), (s * .34, 0, z), (s * .52, 0, z + .10), (s * .54, 0, z + .60)], (.14, .15, .15, .13), m); wear(ball(.13, (s * .54, 0, z + .60)), m)
    return doi(moi(truoc), at, k=k)
def banh(at, R, m, vanh, n=12, day=.09):  # bánh xe nan hoa, trục theo y
    at = V(at); torus(R, R * .075, at, (90, 0, 0), vanh); torus(R * .90, R * .06, at, (90, 0, 0), m); tru(at + V((0, -day, 0)), at + V((0, day, 0)), R * .17, m); tru(at + V((0, -day * 1.25, 0)), at + V((0, day * 1.25, 0)), R * .08, vanh)
    for k in range(n): a = 2 * math.pi * k / n; tru(at, at + V((math.cos(a), 0, math.sin(a))) * R * .9, R * .042, m, 10)
def lua(at, r, m1, m2, n=9, seed=1, mat=(90, 0, 0)):  # chớp lửa đầu nòng: sao nhọn hai lớp, quay mặt về máy quay
    q = random.Random(seed)
    for k, (m, d) in enumerate(((m1, 0), (m2, -.03))):
        rr_ = r * (1, .56)[k]; pts = [(rr_ * (q.uniform(.85, 1.1) if t % 2 == 0 else .44) * math.cos(math.pi * t / n), rr_ * (q.uniform(.85, 1.1) if t % 2 == 0 else .44) * math.sin(math.pi * t / n)) for t in range(2 * n)]
        dat(phien(pts, 0, .01, m, 0), V(at) + V((0, d, 0)), mat[0] - 90, mat[1], mat[2])
def khoi_(at, r, n=7, h='#f4ead8', seed=2, keo=(1, 0, .4)):  # khói cuộn
    q = random.Random(seed); return blob([ball(r * q.uniform(.45, .8), V(at) + V(keo) * r * 2.2 * k / n + V((q.uniform(-.3, .3), q.uniform(-.2, .2), q.uniform(-.3, .3))) * r) for k in range(n)], r * .07, 6, vai(h))

# ================= Súng: đúng mẫu thật, nằm trên giấy =================
# Dựng nhìn nghiêng: nòng theo +x, z hướng lên, người xem ở phía -y; bay() tự đặt nằm chéo và phóng vừa khung.
def bay(f, goc=40, lan=0, quay=0, rong=2.72, at=(0, 0), so=None):
    truoc = set(scene.objects); f(); obs = moi(truoc); m = Matrix.Rotation(math.radians(goc), 4, 'Z') @ Matrix.Rotation(math.radians(-90 + lan), 4, 'X') @ Matrix.Rotation(math.radians(-quay), 4, 'Z')
    ps = [m @ o.matrix_world @ V(c) for o in obs for c in o.bound_box]; lo, hi = [V(q(p[i] for p in ps) for i in range(3)) for q in (min, max)]; k = rong / max(hi.x - lo.x, hi.y - lo.y); g = (lo + hi) / 2
    m = Matrix.Translation((at[0] - g.x * k, at[1] - g.y * k, .02 - lo.z * k)) @ Matrix.Scale(k, 4) @ m
    for o in obs: o.matrix_world = m @ o.matrix_world
    giay(); chup_tren()
    if so:  # số tầm bắn trong vòng tròn
        x, y = 1.03, -1.03; tru((x, y, 0), (x, y, .05), .40, KEM, 64); torus(.40, .035, (x, y, .05), m=MUC)
        if so == '∞': limb([(x + .26 * math.sin(t), y + .26 * math.sin(t) * math.cos(t) * 1.05, .07) for t in [2 * math.pi * k / 40 for k in range(41)]], [.042] * 41, MUC)
        else: chu(so, (x, y - .01, .06), .62, MUC, (0, 0, 0))
def o_dan(x0, x1, z, r, m, n=6):  # ổ quay có khía
    o = tru((x0, 0, z), (x1, 0, z), r, m, 96, .015)
    return khoet(o, *[tru((x0 + (x1 - x0) * .42, math.sin(a) * r * 1.12, z + math.cos(a) * r * 1.12), (x1 + .1, math.sin(a) * r * 1.12, z + math.cos(a) * r * 1.12), r * .27, m, 24) for a in [2 * math.pi * k / n + math.pi / n for k in range(n)]])
def bang_co(m, x=.0, r=.03, z=0): limb([(x + .30, 0, z - .02), (x + .29, 0, z - .20), (x + .12, 0, z - .29), (x - .08, 0, z - .26), (x - .18, 0, z - .04)], [r] * 5, m); limb([(x + .10, 0, z), (x + .05, 0, z - .10), (x + .09, 0, z - .19)], (.028, .024, .016), THEP_DEN)
def bua_dap(x, z, m, k=1): phien([(x + a * k, z + b * k) for a, b in cong([(.10, -.06), (.06, .12), (-.08, .28), (-.26, .30), (-.18, .20), (-.10, .08), (-.08, -.06)], 5)], 0, .09, m, .01)
BANG_CONG = [(-.40, .50), (-.22, .20), (-.16, -.02), (-.34, -.30), (-.52, -.62), (-.64, -.93), (-.98, -.86), (-.99, -.70), (-.80, -.36), (-.62, .02), (-.60, .30)]
def bang_tay(m, pts=BANG_CONG, day=.24): phien(cong(pts), 0, day, m, .06); wear(ball(.035, (-.52, -day / 2, -.18), (1, .5, 1)), DONG)
def khung(m, truoc=.72): phien([(-.42, -.02), (truoc, -.02), (truoc, .56), (.52, .56), (.52, .05), (-.15, .05), (-.15, .56), (-.42, .56)], 0, .23, m)
def ngam(x, z, m=THEP_DEN): phien([(x - .06, z), (x + .04, z), (x + .02, z + .09), (x - .02, z + .09)], 0, .03, m, .004)

def schofield():
    tru((.60, 0, .42), (2.15, 0, .42), .092, KEN); phien([(.50, .49), (2.15, .49), (2.15, .55), (.50, .56)], 0, .06, KEN, .008); ngam(2.05, .55); tru((2.149, 0, .42), (2.16, 0, .42), .05, THEP_DEN)
    phien(cong([(.62, .36), (1.10, .35), (1.18, .28), (.98, .22), (.86, .06), (.74, -.10), (.60, -.08)], 6), 0, .17, KEN); tru((.76, -.13, .02), (.76, .13, .02), .07, THEP)
    phien([(-.42, -.04), (.66, -.06), (.66, .10), (-.15, .05), (-.15, .56), (-.42, .56)], 0, .23, KEN); phien([(-.40, .53), (.62, .53), (.62, .62), (-.28, .64), (-.42, .60)], 0, .16, KEN); o_dan(-.13, .50, .30, .245, KEN)
    bang_tay(GO_DO, [(-.40, .50), (-.24, .20), (-.18, -.02), (-.30, -.30), (-.42, -.62), (-.46, -.92), (-.86, -.96), (-.94, -.78), (-.78, -.40), (-.66, .0), (-.62, .30)]); bang_co(KEN); bua_dap(-.42, .56, KEN)
def remington():
    tru((.60, 0, .43), (2.35, 0, .43), .098, THEP, 8, .006); tru((2.349, 0, .43), (2.36, 0, .43), .05, MUC); ngam(2.24, .52); phien([(-.36, .52), (.70, .54), (.70, .62), (-.30, .62), (-.42, .56)], 0, .20, THEP); khung(THEP); o_dan(-.13, .50, .30, .235, THEP)
    phien([(.72, .33), (1.75, .31), (1.80, .25), (1.70, .21), (1.1, .17), (.72, .05)], 0, .07, THEP, .012); bang_tay(OC_CHO); bang_co(DONG); bua_dap(-.42, .54, THEP_DEN)  # cánh nối cần nạp với khung là nét riêng của Remington 1858
def carabine():
    tru((.60, 0, .43), (3.55, 0, .43), .088, THEP, 8, .006); ngam(3.42, .51); phien([(-.36, .52), (.70, .54), (.70, .62), (-.30, .62), (-.42, .56)], 0, .20, THEP); khung(THEP); o_dan(-.13, .50, .30, .25, THEP); tru((.72, 0, .24), (2.0, 0, .27), .042, THEP); phien([(1.95, .22), (2.1, .22), (2.1, .36), (1.95, .36)], 0, .06, THEP, .01)
    phien(cong([(-.40, .54), (-.70, .34), (-1.15, .28), (-2.25, .42), (-2.42, .30), (-2.36, -.50), (-2.18, -.58), (-1.20, -.10), (-.78, -.08), (-.40, -.04)], 6), 0, .25, OC_CHO, .06); phien(cong([(-2.36, .40), (-2.44, .10), (-2.42, -.30), (-2.34, -.54), (-2.44, -.56), (-2.52, -.1), (-2.48, .38)], 5), 0, .27, DONG)
    bang_co(DONG); limb([(.12, 0, -.29), (-.06, 0, -.42), (-.26, 0, -.42)], (.03, .03, .025), DONG); bua_dap(-.42, .54, THEP_DEN)
def winchester():
    tru((.50, 0, .38), (3.35, 0, .38), .078, THEP_DEN, 8, .006); tru((.50, 0, .205), (3.22, 0, .205), .062, THEP_DEN); ngam(3.24, .45); phien([(1.25, .45), (1.42, .45), (1.38, .54), (1.29, .54)], 0, .08, THEP_DEN, .008)
    phien(cong([(.55, .34), (1.80, .32), (1.86, .22), (1.80, .10), (.55, .06)], 4), 0, .22, OC_CHO, .05); [phien([(x, .02 if x < 2 else .12), (x + .07, .02 if x < 2 else .12), (x + .07, .48), (x, .48)], 0, .235 if x < 2 else .16, THEP_DEN, .01) for x in (1.80, 3.0)]
    phien([(-.50, .40), (-.40, .50), (.55, .50), (.55, -.02), (-.30, -.04), (-.56, .06)], 0, .24, DONG, .025); phien(cong([(.10, .20), (.36, .22), (.38, .10), (.12, .08)], 6), -.12, .02, THEP_DEN, .004)
    phien(cong([(-.50, .42), (-.85, .33), (-2.10, .32), (-2.26, .24), (-2.20, -.46), (-2.02, -.52), (-.95, -.02), (-.52, .02)], 6), 0, .24, OC_CHO, .06); phien([(-2.20, .33), (-2.32, .33), (-2.26, -.08), (-2.30, -.54), (-2.14, -.54), (-2.16, -.08)], 0, .26, DONG)
    limb([(.16, 0, -.02), (.12, 0, -.24), (-.10, 0, -.30), (-.34, 0, -.20)], [.034] * 4, THEP_DEN); limb([(-.32, 0, -.18), (-.55, 0, -.40), (-1.05, 0, -.42), (-1.22, 0, -.24), (-.95, 0, -.12), (-.55, 0, -.10), (-.32, 0, -.18)], [.036] * 7, THEP_DEN); limb([(-.04, 0, -.03), (-.09, 0, -.11), (-.04, 0, -.19)], (.028, .024, .016), THEP_DEN); bua_dap(-.36, .44, THEP_DEN, .85)
def volcanic():
    tru((.40, 0, .40), (2.30, 0, .40), .10, THEP_DEN, 8, .006); tru((.40, 0, .20), (2.22, 0, .20), .072, THEP_DEN); phien([(2.14, .10), (2.24, .10), (2.24, .30), (2.14, .30)], 0, .12, THEP_DEN, .01); ngam(2.18, .49)
    phien([(-.42, .50), (.55, .52), (.55, .10), (.42, -.02), (-.10, -.04), (-.40, .10)], 0, .24, DONG, .03); phien(cong([(-.42, .50), (-.26, .20), (-.16, -.02), (-.24, -.28), (-.40, -.50), (-.74, -.66), (-.92, -.48), (-.80, -.22), (-.64, .06), (-.60, .32)]), 0, .24, OC_CHO, .06)
    limb([(.36, 0, -.02), (.34, 0, -.20), (.18, 0, -.28), (.02, 0, -.24)], [.034] * 4, THEP_DEN); torus(.15, .036, (-.08, 0, -.38), (90, 0, 0), THEP_DEN); limb([(.16, 0, -.02), (.12, 0, -.10), (.16, 0, -.18)], (.028, .024, .016), THEP_DEN); bua_dap(-.36, .48, THEP_DEN, .9)
def lemat():
    X = paint('#4a5a78', .28, .4, .9); tru((.60, 0, .50), (2.40, 0, .50), .080, X, 8, .006); ngam(2.28, .57); tru((.60, 0, .27), (1.75, 0, .27), .115, X); tru((1.749, 0, .27), (1.77, 0, .27), .078, MUC); phien([(1.60, .16), (1.74, .16), (1.74, .60), (1.60, .60)], 0, .20, X, .02)
    phien([(-.36, .60), (.70, .62), (.70, .70), (-.30, .70), (-.42, .64)], 0, .18, X); phien([(-.42, -.02), (.72, -.02), (.72, .62), (.54, .62), (.54, .02), (-.15, .02), (-.15, .62), (-.42, .62)], 0, .24, X); o_dan(-.13, .50, .31, .285, X, 9)
    bang_tay(go('#4a3020', '#20120a', (14, 14, 14), .5)); torus(.09, .022, (-.86, 0, -1.02), (90, 0, 0), DONG); bang_co(DONG); limb([(.12, 0, -.29), (.02, 0, -.42), (-.14, 0, -.46)], (.03, .028, .022), DONG); bua_dap(-.42, .60, THEP_DEN)
def hai_nong():
    for y in (-.10, .10): tru((.40, y, .40), (2.75, y, .40), .098, THEP_DEN); tru((2.749, y, .40), (2.76, y, .40), .070, MUC); phien([(a - .26, b + .46) for a, b in cong([(.14, -.10), (.10, .10), (-.02, .24), (-.18, .26), (-.10, .16), (-.04, .04), (-.04, -.10)], 5)], y * 1.5, .06, THEP, .01)
    tru((.40, 0, .47), (2.72, 0, .47), .026, THEP); wear(ball(.03, (2.68, 0, .50)), DONG); phien(cong([(.55, .34), (1.45, .32), (1.56, .24), (1.40, .14), (.55, .12)], 5), 0, .26, OC_CHO, .06); phien(cong([(-.45, .44), (-.30, .52), (.45, .50), (.55, .30), (.45, .10), (-.30, .06), (-.48, .14)], 5), 0, .34, THEP, .05)
    phien(cong([(-.42, .46), (-.75, .30), (-1.10, .24), (-2.10, .30), (-2.28, .20), (-2.20, -.52), (-2.02, -.58), (-1.10, -.16), (-.72, -.08), (-.42, .06)], 6), 0, .27, OC_CHO, .07); limb([(.18, 0, .06), (.14, 0, -.18), (-.10, 0, -.24), (-.36, 0, -.10), (-.46, 0, .04)], [.03] * 5, THEP); [limb([(x, 0, .05), (x - .05, 0, -.04), (x, 0, -.13)], (.026, .022, .015), THEP_DEN) for x in (.02, -.14)]
def derringer():
    for z in (.42, .19): tru((.05, 0, z), (1.35, 0, z), .112, KEN); tru((1.349, 0, z), (1.36, 0, z), .070, MUC)
    phien([(.05, .24), (1.33, .24), (1.33, .38), (.05, .38)], 0, .16, KEN, .01); ngam(1.26, .52); phien(cong([(.10, .54), (.16, .30), (.12, .04), (-.05, -.04), (-.42, -.02), (-.52, .22), (-.42, .48), (-.15, .56)], 6), 0, .26, KEN, .04); tru((.0, -.15, .52), (.0, .15, .52), .07, THEP)
    phien(cong([(-.38, .46), (-.24, .16), (-.18, -.04), (-.28, -.26), (-.46, -.44), (-.78, -.56), (-.92, -.40), (-.82, -.14), (-.62, .10), (-.54, .34)]), 0, .25, GO_DO, .07); wear(ball(.04, (-.52, -.125, -.12), (1, .5, 1)), KEN); limb([(.02, 0, -.02), (.0, 0, -.16), (.05, 0, -.22)], (.05, .04, .022), THEP); bua_dap(-.38, .46, THEP, .85)
def sharps():
    tru((.35, 0, .36), (3.95, 0, .36), .105, THEP_DEN, 8, .006); ngam(3.80, .46); phien(cong([(.35, .32), (1.65, .30), (1.84, .32), (1.80, .18), (1.60, .12), (.35, .04)], 5), 0, .25, OC_CHO, .05); phien([(-.42, .30), (-.20, .48), (.38, .48), (.38, -.12), (-.20, -.14), (-.46, .02)], 0, .26, THEP, .03)
    phien([(a - .02, b + .28) for a, b in cong([(.10, -.14), (.12, .10), (.02, .34), (-.16, .44), (-.24, .36), (-.12, .24), (-.10, .04), (-.08, -.14)], 5)], -.17, .08, THEP, .015); phien(cong([(-.42, .32), (-.75, .24), (-1.15, .20), (-2.25, .28), (-2.42, .18), (-2.34, -.58), (-2.16, -.64), (-1.15, -.18), (-.75, -.16), (-.42, -.04)], 6), 0, .26, OC_CHO, .07)
    limb([(.30, 0, -.12), (.26, 0, -.30), (.02, 0, -.38), (-.26, 0, -.26), (-.60, 0, -.24), (-.95, 0, -.26)], [.034] * 6, THEP); limb([(.02, 0, -.12), (-.03, 0, -.20), (.02, 0, -.28)], (.028, .024, .016), THEP_DEN); phien([(-.86, .24), (-.80, .24), (-.80, .92), (-.86, .92)], 0, .05, THEP, .008); torus(.075, .022, (-.83, 0, .98), (90, 0, 0), THEP)
def pepperbox():
    for k in range(6): a = math.pi / 3 * k; p = V((0, .185 * math.sin(a), .30 + .185 * math.cos(a))); tru(p + V((.10, 0, 0)), p + V((1.45, 0, 0)), .098, THEP); tru(p + V((1.449, 0, 0)), p + V((1.462, 0, 0)), .066, MUC)
    tru((.10, 0, .30), (1.42, 0, .30), .12, THEP_DEN); tru((1.42, 0, .30), (1.50, 0, .30), .05, DONG); torus(.285, .022, (.16, 0, .30), (0, 90, 0), DONG); torus(.285, .018, (1.30, 0, .30), (0, 90, 0), DONG); phien(cong([(.10, .58), (.10, .02), (-.05, -.04), (-.40, .0), (-.50, .24), (-.38, .50), (-.15, .60)], 6), 0, .34, DONG, .06)
    phien([(-.42, .54), (.10, .66), (.14, .62), (.10, .56), (-.38, .44)], 0, .09, THEP_DEN, .012); bang_tay(OC_CHO, [(-.38, .46), (-.22, .16), (-.16, -.04), (-.30, -.30), (-.44, -.58), (-.52, -.80), (-.86, -.78), (-.90, -.62), (-.74, -.28), (-.58, .04), (-.56, .30)], .27); torus(.13, .034, (.04, 0, -.17), (90, 0, 0), THEP)
def springfield():
    tru((.15, 0, .45), (4.0, 0, .45), .066, THEP); ngam(3.90, .51); phien(cong([(-2.15, .28), (-1.0, .26), (-.45, .42), (0, .46), (3.45, .45), (3.55, .40), (3.40, .33), (.60, .16), (.05, .10), (-.45, .0), (-1.05, -.06), (-2.05, -.56), (-2.24, -.48), (-2.30, .16)], 5), 0, .22, OC_CHO, .05)
    [phien([(x, .28), (x + .09, .28), (x + .09, .54), (x, .54)], 0, .25, THEP, .012) for x in (1.55, 2.65)]; phien([(3.38, .30), (3.56, .34), (3.56, .53), (3.38, .53)], 0, .23, THEP, .02); tru((3.4, 0, .33), (3.92, 0, .35), .022, THEP); phien([(.10, .46), (.62, .46), (.60, .58), (.14, .58)], 0, .15, THEP_DEN, .025)
    phien(cong([(-.42, .36), (.30, .42), (.42, .32), (.25, .18), (-.35, .14)], 5), -.115, .03, THEP, .006); phien([(a - .06, b + .34) for a, b in cong([(.08, -.10), (.10, .08), (.0, .28), (-.16, .34), (-.20, .26), (-.10, .16), (-.08, -.10)], 5)], -.15, .06, THEP, .012); limb([(.24, 0, .12), (.18, 0, -.12), (-.06, 0, -.18), (-.34, 0, -.06), (-.46, 0, .0)], [.028] * 5, THEP); phien([(-2.20, .30), (-2.34, .28), (-2.30, -.54), (-2.14, -.58)], 0, .24, THEP, .02)
def phao():  # pháo ngắn nòng: nòng đồng, bánh gỗ
    m = go('#8a9a6a', '#5e6e44', (3, 3, 3)); o = lathe('nong', [(0, -.62, 1), (.07, -.62), (.10, -.52), (.05, -.44), (.20, -.40, 1), (.30, -.34), (.31, .10, 1), (.265, .14, 1), (.24, .75, 1), (.27, .78), (.24, .84, 1), (.215, 1.32), (.27, 1.42), (.27, 1.52, 1), (.15, 1.52, 1), (.14, 1.1, 1), (0, 1.1, 1)]); wear(o, DONG); dat(o, (0, 0, .92), 0, 72, 0); tru((.10, -.42, .94), (.10, .42, .94), .08, DONG)
    for s in (-1, 1): phien([(.36, .86), (.36, .66), (-.10, .58), (-1.75, .02), (-1.95, .04), (-1.90, .18), (-.20, .92)], s * .25, .11, m); banh((.12, s * .52, .64), .64, m, SAT, 12, .12)
    tru((.12, -.62, .64), (.12, .62, .64), .06, SAT); [tru((x, -.27, z), (x, .27, z), .05, SAT) for x, z in ((-1.2, .30), (-.55, .55))]
    for p in ((1.45, -.55, .17), (1.80, -.45, .17), (1.62, -.80, .17), (1.62, -.60, .44)): wear(ball(.17, p), SAT)

def vien_dan(x, y, goc, k=1, r=.075, dai=.30):  # viên đạn nằm trên giấy
    d = V((math.cos(math.radians(goc)), math.sin(math.radians(goc)), 0)); p = V((x, y, r * k)); tru(p, p + d * .04 * k, r * 1.12 * k, DONG); tru(p + d * .04 * k, p + d * dai * k, r * k, DONG, 40, .01); o = ball(r * .93 * k, (0, 0, 0), (1.7, 1, 1)); wear(o, CHI); o.matrix_world = Matrix.Translation(p + d * dai * k) @ Matrix.Rotation(math.radians(goc), 4, 'Z') @ Matrix.Diagonal((1.7, 1, 1, 1))
def sung2(): bay(schofield, 38, so='2')
def sung3(): bay(remington, 38, so='3')
def sung4(): bay(carabine, 43, so='4')
def sung5(): bay(winchester, 43, so='5')
def lienthanh(): bay(volcanic, 38, so='∞')
def lemat_(): bay(lemat, 38, so='1')
def shotgun():
    bay(hai_nong, 43, lan=34, so='1')
    for x, y, g in ((.40, -.86, 62), (.0, -1.12, 48)): d = V((math.cos(math.radians(g)), math.sin(math.radians(g)), 0)); p = V((x, y, .10)); tru(p, p + d * .13, .105, DONG); tru(p + d * .12, p + d * .40, .098, paint('#c8352c', .5, .2), 40, .01)
def sunggiau(): bay(derringer, 34, rong=2.35, at=(.02, .02)); vien_dan(.60, -.92, 28, 1.2); vien_dan(.98, -1.02, 60, 1.2)
def sungbo(): bay(sharps, 43); vien_dan(.45, -.86, 45, 1.5, .075, .42); vien_dan(.86, -.96, 45, 1.5, .075, .42)
def oquay(): bay(pepperbox, 30, lan=16, quay=38, rong=2.45); vien_dan(.72, -1.10, 20, 1.1)
def bantia(): bay(springfield, 43); [vien_dan(.42 + .24 * i, -1.02 + .06 * i, 80, 1.15) for i in range(3)]
def daibac():
    phao(); wear(box((60, 60, .2), (0, 0, -.1), bevel=0), dat_('#fbeed0', '#ecd9ae', .9)); sky('#fff0d8', .85); lamp('AREA', (-3.4, -3.0, 5.0), (0, 0, .6), 520, (1, .91, .76), 1.2); lamp('AREA', (4, -2, 3), (0, 0, .6), 120, (.85, .92, 1), 3); chup((2.9, -6.2, 3.3), (.02, 0, .62), 66, (.2, -.5, .8), 1.83)

# ================= Đồ vật, con vật: chụp gần một vật, nền mờ =================
def vach(a='#a9743f', b='#6b4020', den=1):  # vách ván dọc của quán
    r = random.Random(7)
    for i in range(-8, 9): wear(box((.60, .2, 9), (i * .62 + .1, .9, 1), bevel=.025), go(mix(a, '#c8965a', r.uniform(.4, 1)), b, (5, 5, .5), .7))
    sky('#a88460', .55); lamp('AREA', (-3.0, -3.2, 4.2), (0, 0, .9), 420 * den, (1, .86, .62), 1.1); lamp('AREA', (3.2, -3.2, 1.6), (0, 0, .9), 100 * den, (.9, .92, 1), 2.4)
def nam_dam(at=(0, 0, 0), da='#e8a878', ao='#4a6a94', k=1, lat=1):  # bàn tay nắm báng súng, cổ tay áo; gốc ở giữa báng
    ps = [ball(.27, (-.52, .02, -.26), (1, .85, 1.15))] + [ball(.105, (-.40, -.17, -.02 - .165 * i), (1.9, 1.0, .82)) for i in range(4)] + [ball(.10, (-.56, -.10, .12), (1.7, 1, .8)), ball(.075, (-.05, -.15, -.02), (2.4, .9, .9)), ball(.20, (-.78, .02, -.40), (1.1, .9, 1))]
    o = [tint(blob(ps, .018, 3), da), limb([(-.92, .02, -.48), (-1.35, .02, -.72), (-2.6, .02, -1.40)], (.24, .32, .40), vai(ao)), limb([(-.90, .02, -.47), (-1.03, .02, -.54)], (.27, .28), KEM)]; return doi(o, at, k=k)
def bong_dan(p, q, r=.05):  # viên đạn bay kèm vệt sáng
    p, q = V(p), V(q); d = (q - p).normalized(); limb([p, p.lerp(q, .6), q], (.004, r * .5, r * .8), sang('#ffe2a0', 1.6)); o = ball(r, (0, 0, 0)); o.matrix_world = Matrix.Translation(q) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4() @ Matrix.Diagonal((2.2, 1, 1, 1)); wear(o, DONG)
LUA1, LUA2 = sang('#ff7a14', 1.5), sang('#ffeaa0', 2.6)
def ban():
    truoc = set(scene.objects); remington(); nam_dam(); lua((2.86, -.02, .43), .72, LUA1, LUA2); doi(moi(truoc), (-.80, 0, 1.12), (0, -10, 0), .84); samac(CHIEU, 1.6); chup((.35, -8.4, 1.5), (.28, 0, 1.28), 72, f=0.2)
def fanning():
    truoc = set(scene.objects); schofield(); nam_dam(ao='#8a3a2c'); da = '#e8a878'
    tint(blob([ball(.26, (-.66, -.05, 1.16), (1.25, .9, .55))] + [ball(.085, (-.42 + .02 * i, -.24 + .15 * i, 1.09), (2.6, .9, .75)) for i in range(4)] + [ball(.09, (-.62, -.30, 1.02), (1.6, .9, .8))], .018, 3), da); limb([(-.92, 0, 1.22), (-1.25, 0, 1.42), (-2.4, 0, 2.2)], (.20, .28, .36), vai('#8a3a2c')); limb([(-.88, 0, 1.20), (-1.02, 0, 1.28)], (.235, .245), KEM)
    lua((2.55, -.02, .42), .50, LUA1, LUA2, seed=3); [bong_dan((2.75, -.1, .42 + .10 * s), (3.55, -.1, .42 + .55 * s), .075) for s in (-1, 0, 1)]; doi(moi(truoc), (-.70, 0, .98), k=.74); samac(TRUA); chup((.2, -8.4, 1.4), (.22, 0, 1.25), 76, f=0.2)
def backfire():
    truoc = set(scene.objects); khung(THEP); o_dan(-.13, .50, .30, .24, THEP); phien([(-.36, .52), (.70, .54), (.70, .62), (-.30, .62), (-.42, .56)], 0, .20, THEP); bang_tay(OC_CHO); bang_co(DONG); bua_dap(-.42, .54, THEP_DEN)
    limb([(.60, 0, .43), (1.10, 0, .43), (1.62, 0, .46), (1.86, 0, .92), (1.60, 0, 1.38), (1.05, 0, 1.42), (.62, 0, 1.42)], [.115] * 7, THEP); torus(.115, .035, (.62, 0, 1.42), (0, 90, 0), THEP_DEN)
    lua((.18, -.02, 1.42), .50, LUA1, LUA2, seed=5); bong_dan((.0, -.12, 1.42), (-.82, -.12, 1.42), .085); doi(moi(truoc), (-.40, 0, 1.0), k=.92); samac(TRUA, nang=3); chup((0, -8.0, 1.5), (.02, 0, 1.34), 72, f=0.2)
def aim():
    truoc = set(scene.objects)
    for i, (r, m) in enumerate(((1.06, KEM), (.86, vai('#c8322a')), (.64, KEM), (.43, vai('#c8322a')), (.21, KEM))): tru((0, -.02 * i, 0), (0, -.10 - .02 * i, 0), r, m, 72)
    torus(1.08, .05, (0, -.05, 0), (90, 0, 0), go('#7a4a26', '#4a2812')); tru((0, -.17, 0), (0, -.21, 0), .085, vai('#140a06'), 24); [limb([(.07 * math.cos(a), -.20, .07 * math.sin(a)), (q * math.cos(a + .12), -.19, q * math.sin(a + .12))], (.016, .004), MUC) for a, q in ((.4, .30), (1.7, .24), (2.9, .32), (4.1, .22), (5.3, .30))]
    [tru((x, -.17 if r < .7 else -.12, z), (x, -.19 if r < .7 else -.14, z), .055, vai('#140a06'), 20) for x, z, r in ((.52, .34, .62), (-.38, -.62, .73))]; doi(moi(truoc), (0, 0, 1.15), (0, 0, 14)); vach(); chup((-.5, -6, 1.3), (0, 0, 1.14), 74, f=0.5)
def bangbo():
    kinh, bia, bot = trong_('#ffffff', 1.25), trong_('#f0a020', 1.1, .35), vai('#fff6e0'); n, H = 72, [(0, .56), (.08, .60), (.16, .58), (1.25, .56), (1.40, .58)]
    vs = [((r * (1 - .035 * abs(math.cos(6 * a)) * (.1 < z < 1.3))) * math.cos(a), (r * (1 - .035 * abs(math.cos(6 * a)) * (.1 < z < 1.3))) * math.sin(a), z) for z, r in H for a in [2 * math.pi * k / n for k in range(n)]]
    o = finish(mesh('coc', vs, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(4) for k in range(n)] + [tuple(range(n))])); o.modifiers.new('day', 'SOLIDIFY').thickness = .05; wear(o, kinh); tru((0, 0, .10), (0, 0, 1.22), .50, bia, 64, .02)
    r = random.Random(3); blob([ball(.60, (0, 0, 1.34), (1, 1, .34))] + [ball(r.uniform(.20, .27), (.36 * math.cos(a), .36 * math.sin(a), 1.46 + r.uniform(-.02, .05))) for a in [k * .785 for k in range(8)]] + [ball(.34, (0, 0, 1.52)), ball(.15, (-.50, -.32, 1.20), (.8, .7, 1.9)), ball(.12, (-.14, -.58, 1.22), (.9, .6, 1.7)), ball(.12, (.34, -.50, 1.26), (.9, .6, 1.3))], .022, 9, bot)
    limb([(.52, 0, 1.14), (.88, 0, 1.14), (1.0, 0, .72), (.88, 0, .32), (.52, 0, .30)], [.085] * 5, kinh); quan(); chup((.35, -5.0, 1.75), (.17, 0, .86), 68, (0, -.4, .9), 0.08)
def binhnuoc():
    truoc = set(scene.objects); len_ = nham(wood('#8a94a0', '#6a7684', (9, 9, 9), .95, 0)); wear(ball(.80, (0, 0, .82), (1, .42, 1)), len_); torus(.79, .035, (0, 0, .82), (90, 0, 0), vai('#5a3a22')); tru((0, 0, 1.56), (0, 0, 1.80), .135, SAT); tru((0, 0, 1.78), (0, 0, 1.98), .17, KEN, 24, .02); [limb([(.60 * math.cos(a), -.27, .82 + .60 * math.sin(a)) for a in [2 * math.pi * k / 40 for k in range(41)]], [.022] * 41, vai('#b03a2c'))]
    limb([(-.74, 0, 1.10), (-1.0, .1, 1.70), (-.55, .2, 2.35), (.25, .2, 2.42), (.95, .1, 1.80), (.74, 0, 1.10)], [.055] * 6, vai('#7a4a26')); limb([(.16, 0, 1.90), (.30, -.05, 1.72), (.26, -.10, 1.55)], [.018] * 3, KEN); [torus(.09, .025, (s * .76, 0, 1.12), (90, 0, 0), DONG) for s in (-1, 1)]
    doi(moi(truoc), (0, 0, .42), (-8, 0, 12), .92); da_tang((0, .15, .05), 1.0, dat_('#c89868', '#9a6a40', 2), (1.5, 1, .55)); samac(TRUA); xuong_rong((2.3, 4.5, 0), 1.1); chup((0, -7.4, 1.7), (0, 0, 1.36), 72, f=0.2)
def bua():
    da, truoc = go('#7a2e20', '#5c1e14', (4, 4, 4), .55), set(scene.objects); wear(box((1.36, .06, 1.86), (0, -.20, .95), bevel=.03), da); wear(box((1.36, .06, 1.86), (0, .20, .95), bevel=.03), da); tru((-.66, 0, .03), (-.66, 0, 1.87), .215, da, 32); wear(box((1.28, .34, 1.74), (.0, 0, .95), bevel=.01), go('#fbf0d2', '#e0cca0', (.4, 9, .4)))
    wear(box((.13, .05, .86), (.04, -.235, 1.08), bevel=.012), DONG); wear(box((.54, .05, .13), (.04, -.235, 1.22), bevel=.012), DONG); [phien([(x, z), (x + s * .24, z), (x, z + t * .24)], -.235, .04, DONG, .008) for x, z, s, t in ((.66, .04, -1, 1), (.66, 1.86, -1, -1))]
    tru((.36, -.225, .42), (.36, -.245, .42), .115, vai('#1a0a06'), 24); o = ball(.085, (.36, -.27, .42)); wear(o, CHI); [limb([(.36 + .10 * math.cos(a), -.236, .42 + .10 * math.sin(a)), (.36 + .24 * math.cos(a), -.234, .42 + .24 * math.sin(a))], (.014, .004), vai('#1a0a06')) for a in (.5, 1.8, 2.9, 4.2, 5.4)]
    phien([(-.18, .05), (-.02, .05), (-.02, -.40), (-.10, -.30), (-.18, -.40)], -.10, .02, vai('#c8322a'), .004); doi(moi(truoc), (0, 0, .02), (-6, 0, 20)); quan(); chup((.1, -5.4, 1.7), (.02, 0, .96), 66, (0, -.3, 1), 0.13)
def dao():
    truoc = set(scene.objects); phien([(-.17, .10), (.0, -.32), (.17, .36), (.18, 1.36), (-.18, 1.36), (-.18, .62)], 0, .055, KEN, .02); wear(box((.70, .16, .10), (0, 0, 1.40), bevel=.03), DONG); phien(cong([(-.13, 1.45), (-.17, 1.80), (-.14, 2.20), (0, 2.36), (.15, 2.20), (.17, 1.80), (.13, 1.45)], 6), 0, .22, OC_CHO, .06); [wear(ball(.045, (0, -.115, z), (1, .4, 1)), DONG) for z in (1.65, 1.95)]
    doi(moi(truoc), (.25, 0, .12), (0, -24, 14), .98); [limb([(.33 + .05 * s, -.10, .008), (.33 + s * .55, -.12 - .1 * s, .004)], (.03, .004), MUC) for s in (-1, 1)]; quan(); chup((0, -5.6, 1.7), (-.14, 0, 1.06), 62, (0, -.1, 1), 0.13)
def dam():  # nắm đấm lao thẳng về phía người xem
    truoc, da = set(scene.objects), '#e8a878'; tint(blob([ball(.56, (0, .05, -.04), (1.12, .85, .92)), ball(.40, (.05, .45, -.08), (1.1, 1, 1))], .022, 4), da)
    for i, x in enumerate((-.45, -.15, .15, .45)): k = 1 - .05 * (i in (0, 3)); tint(blob([box((.285, .42, .62 * k), (x, -.38, .06), (.10, 0, -.10 * x), .11), ball(.150, (x, -.44, .30 * k), (.95, 1, .8))], .016, 9), da)
    tint(blob([ball(.19, (.52, -.34, -.26), (1.1, 1, 1.1)), ball(.17, (.34, -.52, -.36), (1.4, .9, .92)), ball(.16, (.10, -.60, -.36), (1.5, .85, .92)), ball(.14, (-.10, -.60, -.33), (1.2, .85, .92))], .016, 8), da)
    limb([(.08, .62, -.12), (.40, 1.6, -.55), (.9, 3.2, -1.3)], (.50, .56, .62), vai('#4a6a94')); limb([(.06, .56, -.10), (.13, .78, -.19)], (.53, .54), KEM); doi(moi(truoc), (0, -.4, 1.22), k=1.18); lua((0, .78, 1.24), 1.62, LUA1, LUA2, 13, 6); vach(); chup((0, -6.4, 1.5), (0, 0, 1.18), 66, f=.5)
def daudoc():
    than_, hoa, bung = nham(wood('#c8a060', '#a67c40', (5, 5, 5), .7, .1), .3), vai('#6a4422'), vai('#efe0b4'); ps, rs = [], []
    for k in range(64): t = k / 63; a = -2.0 + t * 2 * math.pi * 2.45; R = 1.05 - .62 * t; ps.append((R * math.cos(a), R * math.sin(a) * .92, .18 + .74 * t)); rs.append(.185 if t > .06 else .12 + 1.1 * t)
    e = V(ps[-1]); co_ = [e, e + V((-.10, -.30, .28)), V((-.24, -.50, 1.34)), V((-.10, -.42, 1.68)), V((-.16, -.78, 1.92))]; limb([*ps, *co_[1:]], [*rs, .185, .165, .155, .15], than_)
    for i in range(3, 62, 3): p, t = V(ps[i]), V(ps[min(63, i + 1)]) - V(ps[i - 1]); n = V((p.x, p.y, 0)).normalized() * .12 + V((0, 0, .145)); o = ball(.115, (0, 0, 0)); o.matrix_world = Matrix.Translation(p + n) @ (n.to_track_quat('Z', 'X').to_matrix().to_4x4()) @ Matrix.Diagonal((1, 1, .42, 1)); wear(o, hoa)
    d = blob([ball(.25, (-.16, -.86, 1.98), (1.05, 1.05, .62)), ball(.17, (-.17, -1.12, 1.93), (1, 1.1, .62)), *[ball(.10, (-.16 + s * .17, -.80, 2.05)) for s in (-1, 1)]], .014, 4, than_); vang = paint('#ffd23a', .2, .8)
    for s in (-1, 1): wear(ball(.062, (-.16 + s * .185, -.94, 2.07)), vang); wear(ball(.030, (-.16 + s * .205, -.99, 2.075), (.5, 1, 1.5)), MUC); limb([(-.17, -1.28, 1.90), (-.17, -1.46, 1.84), (-.17 + s * .09, -1.60, 1.80)], (.020, .018, .008), vai('#c8202a'))
    limb([ps[0], (-.75, -.98, .25), (-1.10, -.80, .62), (-1.16, -.70, 1.0)], (.12, .10, .09, .08), than_); [wear(ball(.115 - .011 * i, (-1.165 - .01 * i, -.69, 1.08 + .105 * i), (1, 1, .62)), paint('#e0c890', .45, .2)) for i in range(6)]
    samac(TRUA); da_tang((1.9, 2.2, .1), .7, dat_('#c89868', '#9a6a40', 2)); chup((-.3, -7.2, 2.35), (-.08, 0, 1.0), 70, (0, -.9, 1.5), 0.27)
def kinhvien():
    truoc = set(scene.objects); da, thau, kinh = go('#3a2a22', '#241812', (9, 9, 9), .6), DONG, paint('#9ad0e8', .05, 1)
    for s in (-1, 1): x = s * .50; tru((x, .95, 0), (x, .62, 0), .24, thau); tru((x, .64, 0), (x, .15, 0), .27, da); tru((x, .18, 0), (x, -.70, 0), .41, da, 56, .02); torus(.42, .05, (x, -.72, 0), (90, 0, 0), thau); torus(.41, .03, (x, .16, 0), (90, 0, 0), thau); wear(ball(.38, (x, -.66, 0), (1, .22, 1)), kinh); wear(ball(.07, (x - .14, -.78, .15), (1.4, .3, 1)), WHITE)
    wear(box((.60, .16, .16), (0, -.30, .10), bevel=.02), thau); wear(box((.60, .12, .12), (0, .45, .05), bevel=.02), thau); tru((0, -.38, .10), (0, .50, .10), .06, thau); tru((0, .10, .10), (0, .30, .10), .15, SAT); doi(moi(truoc), (0, 0, 1.18), (17, 0, -24), .98)
    da_tang((0, .2, .10), 1.1, dat_('#c89868', '#9a6a40', 2), (1.5, 1, .62)); samac(TRUA); chup((0, -7.0, 1.7), (0, 0, 1.12), 74, (0, -.5, 1.1), 0.23)
def lastcall():
    c = lathe('chuong', [(0, 1.10, 1), (.10, 1.10), (.30, 1.02), (.42, .80), (.47, .45), (.58, .18), (.76, .0, 1), (.70, -.02, 1), (.40, .30), (0, .9, 1)]); wear(c, DONG); c.location = (0, 0, 1.0); torus(.70, .035, (0, 0, 1.06), m=DONG); wear(ball(.12, (0, 0, .94)), SAT); limb([(0, 0, .90), (.05, -.05, .66), (.0, -.05, .42)], (.03, .035, .03), vai('#c8a060')); wear(ball(.07, (0, -.05, .40)), vai('#c8a060')); torus(.10, .035, (0, 0, 2.18), (90, 0, 0), DONG)
    limb([(0, 0, 2.28), (0, .3, 2.46), (0, 1.6, 2.50)], (.06, .07, .09), SAT); q = lathe('ly', [(0, 0, 1), (.17, 0, 1), (.225, .46, 1), (.20, .46, 1), (.15, .08, 1), (0, .08, 1)]); wear(q, trong_('#ffffff', 1.25)); q.location = (.86, -.35, 0); tru((.86, -.35, .08), (.86, -.35, .34), .165, trong_('#d8821a', 1.1, .3)); quan(1.1); chup((0, -6.0, 1.75), (.12, 0, 1.14), 62, (0, -.3, 1.2), 0.12)
def loat():
    truoc = set(scene.objects); g = go('#9a6a3a', '#6a4220', (3, 3, 3))
    for k in range(8): a = math.pi / 4 * k; p = V((0, .20 * math.sin(a), 1.12 + .20 * math.cos(a))); tru(p + V((.15, 0, 0)), p + V((1.72, 0, 0)), .072, THEP); tru(p + V((1.719, 0, 0)), p + V((1.73, 0, 0)), .048, MUC)
    for x in (.18, .95, 1.55): tru((x, 0, 1.12), (x + .07, 0, 1.12), .30, DONG, 48)
    tru((-.72, 0, 1.12), (.20, 0, 1.12), .34, DONG, 56, .04); wear(ball(.34, (-.72, 0, 1.12), (.5, 1, 1)), DONG); limb([(-.86, 0, 1.12), (-1.05, 0, 1.12), (-1.05, -.30, 1.42)], (.05, .05, .05), SAT); tru((-1.05, -.30, 1.42), (-1.32, -.30, 1.42), .065, GO_DO); wear(box((.26, .20, .74), (-.18, 0, 1.76), bevel=.02), THEP)
    for s in (-1, 1): banh((.05, s * .55, .66), .66, g, SAT, 12, .12)
    tru((.05, -.6, .66), (.05, .6, .66), .06, SAT); phien([(.25, .92), (.25, .66), (-1.75, .0), (-1.95, .06), (-.25, .90)], 0, .20, g); samac(TRUA); chup((2.6, -7.0, 1.9), (.22, 0, .98), 64, (.2, -.5, 1), 0.23)
def vanh_mu(R, m, cong_=.42, cup=.10, day=.045, r0=.40, kx=1.10, ky=.95, mu_=1.4):  # vành mũ cao bồi: hai bên cong lên, trước sau cụp xuống
    nx, nr = 96, 10; vs = []
    for j in range(nr + 1):
        for k in range(nx): a = 2 * math.pi * k / nx; r = r0 + (R - r0) * j / nr; x, y = r * kx * math.cos(a), r * ky * math.sin(a); vs.append((x, y, cong_ * max(0, abs(x) - r0 * 1.2) ** mu_ - cup * max(0, abs(y) - r0)))
    o = finish(mesh('vanh', vs, [(j * nx + k, j * nx + (k + 1) % nx, (j + 1) * nx + (k + 1) % nx, (j + 1) * nx + k) for j in range(nr) for k in range(nx)])); o.modifiers.new('day', 'SOLIDIFY').thickness = day; return wear(o, m)
def mu_cb(m, dai, cao=1, R=1.02):  # mũ cao bồi, vành ở z = 0, vừa đầu nhân vật (bán kính .5)
    truoc = set(scene.objects); blob([ball(.52, (0, 0, .12 * cao), (.94, .98, .75 * cao)), ball(.27, (-.17, 0, .44 * cao), (.85, 1.35, .72 * cao)), ball(.27, (.17, 0, .44 * cao), (.85, 1.35, .72 * cao)), ball(.5, (0, 0, .05), (.98, 1.0, .3))], .02, 7, m); vanh_mu(R, m); torus(.50, .048, (0, 0, .09), m=dai, k=(1.0, 1.03, 1.1)); return moi(truoc)
def mu():
    truoc = set(scene.objects); rom = go('#f0c868', '#d8a444', (9, 9, 9)); wear(lathe('chop', [(.52, 0, 1), (.48, .20), (.38, .62), (.26, 1.0), (.12, 1.16), (0, 1.18)]), rom); prof = [(.44, .02, 1), (.80, -.03), (1.15, .04), (1.42, .22), (1.50, .42, 1), (1.45, .43, 1), (1.36, .25), (1.10, .09), (.80, .03), (.44, .07, 1)]; wear(lathe('vanh', prof), rom)
    for r, z, m in ((1.475, .43, '#c8322a'), (.50, .08, '#c8322a'), (.485, .17, '#2f7a4a'), (.465, .26, '#c8322a')): torus(r, .045, (0, 0, z), m=vai(m))
    [limb([(r_ * math.cos(a), r_ * math.sin(a), z_) for k in range(49) for a in [2 * math.pi * k / 48] for r_, z_ in [((1.30, .20) if k % 2 else (1.08, .10))]], [.030] * 49, vai('#2f7a4a'))]; [wear(ball(.07, (1.50 * math.cos(a), 1.50 * math.sin(a), .37)), KEM) for a in [2 * math.pi * k / 20 for k in range(20)]]
    doi(moi(truoc), (0, -.05, 1.62), (24, 7, 0), .88); xuong_rong((0, .1, -.35), 1.12); samac(TRUA); chup((0, -7.6, 1.8), (0, 0, 1.50), 66, f=0.23)
def mucao():
    truoc = set(scene.objects); mu_cb(nham(paint('#f0e4cc', .9, 0), .12), vai('#6a3a1e'), 1.75, 1.06); dat(phien(sao5(0, 0, .13), 0, .05, DONG, .01), (0, -.545, .15)); doi(moi(truoc), (0, 0, .62), (13, 0, -14), 1.12); tru((0, 0, -.2), (0, 0, .62), .36, go('#8a5a30', '#5a3418', (4, 4, .6))); quan(); chup((0, -6, 1.75), (0, 0, 1.08), 66, (0, -.5, 1.1), 0.13)
def ngua():
    dau, bom = horse_head(ear=(.075, -.03, .09, 1.44)); nau, den = nham(paint('#9a5426', .7, 0), .25), vai('#2c1810'); d = join(dau); soften(d, .012, 4); wear(finish(d), nau); b = join(bom); soften(b, .012, 3); wear(finish(b), den); blob([ball(.10, (-.10 + .03 * i, -.02, 1.43 - .10 * i), (1.0, .8, 1.3)) for i in range(3)], .012, 3, den)
    truoc = [d, b, *[o for o in moi(set()) if o.type == 'MESH' and o not in (d, b)]]
    for x, z, r, m in ((-.195, 1.075, .042, INK), (-.415, .80, .024, INK)): ok, p, *_ = d.ray_cast(V((x, -1, z)), V((0, 1, 0))); o = wear(ball(r, p), m); truoc.append(o); truoc += [wear(ball(.013, p + V((-.012, -.036, .016))), WHITE)] if r > .03 else []
    doi(truoc, (0, 0, 0), (0, 0, 14)); samac(CHIEU, 1.4, cx=-1); chup((-.05, -5.2, 1.15), (-.10, 0, 1.03), 150, f=0.2); lamp('AREA', (-2.6, -2.6, 2.4), (0, 0, .9), 70, (1, .9, .78), 1)
def no():
    truoc = set(scene.objects); do_, giay_ = vai('#c8322a'), vai('#f2dfb4')
    for x, y in ((-.36, 0), (0, -.10), (.36, 0), (-.18, .28), (.18, .28)): z = .10 * (abs(x) < .1) + .05 * (y > .1); tru((x, y, 0), (x, y, 1.42 + z), .185, do_, 40, .015); tru((x, y, 1.42 + z), (x, y, 1.45 + z), .15, giay_); limb([(x, y, 1.44 + z), (x * .6, y, 1.66), (.04, .05, 1.84)], (.022, .022, .022), MUC)
    for z in (.36, 1.02): [limb([(.565 * math.cos(a) * 1.0, .10 + .42 * math.sin(a), z + d) for a in [2 * math.pi * k / 36 for k in range(37)]], [.035] * 37, vai('#d8b878')) for d in (-.045, .035)]
    limb([(.04, .05, 1.80), (.10, 0, 2.02), (.32, 0, 2.12), (.42, 0, 2.30)], [.028] * 4, MUC); lua((.46, -.06, 2.40), .36, LUA1, LUA2, 9, 4); [wear(ball(.022, (.46 + q * math.cos(a), -.08, 2.40 + q * math.sin(a))), LUA2) for a, q in ((.3, .46), (1.2, .52), (2.4, .44), (3.6, .48), (5.2, .50))]
    doi(moi(truoc), (-.08, 0, .10), (0, 0, 10), .98); vach(den=.8); wear(box((6, 3, .2), (0, 0, 0), bevel=.02), go('#8a5a30', '#5a3418', (.7, 7, 3))); chup((.1, -6.6, 1.7), (.02, 0, 1.34), 78, f=0.42)
def ongnhom():
    truoc = set(scene.objects); kinh, da = paint('#9ad0e8', .05, 1), go('#6a3a24', '#4a2414', (9, 9, 9), .55)
    for a, b, r, m in ((-1.95, -1.10, .115, DONG), (-1.12, -.15, .155, DONG), (-.18, 1.55, .215, da)): tru((a, 0, 0), (b, 0, 0), r, m, 56); torus(r + .012, .030, (b, 0, 0), (0, 90, 0), DONG); torus(r + .012, .028, (a, 0, 0), (0, 90, 0), DONG)
    tru((1.40, 0, 0), (1.72, 0, 0), .255, DONG, 56); wear(ball(.215, (1.71, 0, 0), (.25, 1, 1)), kinh); tru((-2.08, 0, 0), (-1.94, 0, 0), .15, DONG); doi(moi(truoc), (.05, 0, 1.72), (0, -26, -20), .92)
    g = go('#a8703a', '#6e4420', (4, 4, .6)); [tru((.05, 0, 1.52), (.05 + x, y, 0), .045, g) for x, y in ((-.62, -.35), (.62, -.35), (.05, .75))]; tru((.05, 0, 1.44), (.05, 0, 1.68), .09, DONG); samac(TRUA); chup((0, -7.6, 1.5), (.02, 0, 1.28), 72, f=.2)
def la_tay(s, m, at, goc, k=1):  # lá bài tây dựng đứng
    truoc = set(scene.objects); phien(rr_dung(-.36, 0, .72, 1.06, .07), 0, .018, vai('#fffaf0'), .003); chu(s[0], (-.20, -.014, .88), .26, m, day=.002); chu(s[1], (-.20, -.014, .67), .24, m, font='seguisym.ttf', day=.002); chu(s[1], (.06, -.014, .38), .58, m, font='seguisym.ttf', day=.002); return doi(moi(truoc), at, (0, goc, 0), k)
def rr_dung(x, z, w, h, r, k=6): return [(cx + r * math.cos(math.radians(a0 + 90 * t / k)), cz + r * math.sin(math.radians(a0 + 90 * t / k))) for cx, cz, a0 in ((x + w - r, z + r, -90), (x + w - r, z + h - r, 0), (x + r, z + h - r, 90), (x + r, z + r, 180)) for t in range(k + 1)]
def poker():
    do_, den = vai('#c8202a'), vai('#1c1410')
    for i, (s, m) in enumerate((('8♣', den), ('A♥', do_), ('A♠', den))): la_tay(s, m, (-.42 + .36 * i, .20 - .06 * i, .16 + .05 * (i == 1)), -20 + 20 * i, 1.32)
    for x, y, n, c in ((-.92, -.62, 4, '#c8322a'), (-.36, -.86, 2, '#2f5a9a'), (.82, -.66, 6, '#2f5a9a'), (.28, -.92, 3, '#c8322a')):
        for k in range(n): z = .05 + .095 * k; tru((x, y, z - .042), (x, y, z + .042), .25, vai(c), 40, .01); [wear(box((.06, .09, .088), (x + .24 * math.cos(a), y + .24 * math.sin(a), z), (0, 0, a + math.pi / 2), .004), KEM) for a in [math.pi / 3 * q + .2 * k for q in range(6)]]; tru((x, y, z + .041), (x, y, z + .046), .15, KEM, 32)
    quan(); wear(box((14, 5, .02), (0, .4, .005), bevel=0), vai('#3f7d4e')); chup((0, -5.6, 2.3), (0, 0, .80), 64, (0, -.2, .8), 0.15)
def chai(prof, m, ruou, muc_, nut=OC_CHO):  # chai có rượu bên trong
    wear(lathe('chai', prof), m); wear(lathe('ruou', [(max(0, r - .035), z, *q) for r, z, *q in prof if z < muc_] + [(max(p[0] for p in prof) - .04, muc_, 1), (0, muc_, 1)]), ruou); h = prof[-1][1]; tru((0, 0, h - .08), (0, 0, h + .14), prof[-2][0] * .82, nut)
def nhan(z, w, h, R, m, day=.012):  # nhãn giấy ôm thân chai tròn
    n = 16; a0 = w / 2 / R; vs = [(R * math.sin(a), -R * math.cos(a), z + d) for d in (-h / 2, h / 2) for a in [-a0 + 2 * a0 * k / n for k in range(n + 1)]]; o = finish(mesh('nhan', vs, [(k, k + 1, n + 2 + k, n + 1 + k) for k in range(n)])); o.modifiers.new('day', 'SOLIDIFY').thickness = day; return wear(o, m)
def ly_nho(at, ruou, r=.24, h=.52, day_=.34):
    q = lathe('ly', [(0, 0, 1), (r * .80, 0, 1), (r, h, 1), (r * .90, h, 1), (r * .70, .07, 1), (0, .07, 1)]); wear(q, trong_('#ffffff', 1.25)); q.location = at; o = lathe('r', [(0, .075, 1), (r * .69, .075, 1), (r * .82, day_, 1), (0, day_, 1)]); wear(o, ruou); o.location = at
def ruoumanh():
    truoc = set(scene.objects); chai([(0, 0, 1), (.40, 0, 1), (.42, .06), (.42, 1.02), (.34, 1.24), (.14, 1.44), (.125, 1.86, 1), (.16, 1.88, 1), (.16, 1.96, 1), (0, 1.96, 1)], trong_('#f4fbe8', 1.2), trong_('#ecc85a', 1.08, .30), 1.10); nhan(.56, .76, .66, .432, vai('#fbf0d2')); xr = vai('#3f7a3c')
    limb([(0, -.45, .34), (0, -.45, .78)], (.055, .050), xr); wear(ball(.05, (0, -.45, .78)), xr); [limb([(0, -.45, z), (s * .13, -.445, z), (s * .14, -.445, z + .16)], (.032, .034, .030), xr) for s, z in ((-1, .46), (1, .54))]; doi(moi(truoc), (-.42, 0, 0), k=1.02)
    ly_nho((.52, -.35, 0), trong_('#ecc85a', 1.08, .3)); xanh, ruot = paint('#6aa838', .4, .3), vai('#d8ec9a')
    for x, y, g in ((.98, -.20, 20), (.22, -.80, -30)): truoc = set(scene.objects); tru((0, -.035, 0), (0, .035, 0), .20, xanh, 40); tru((0, -.042, 0), (0, .042, 0), .165, ruot, 40); [limb([(0, -.046, 0), (.15 * math.cos(a), -.046, .15 * math.sin(a))], (.010, .010), KEM) for a in [math.pi / 4 * k for k in range(8)]]; doi(moi(truoc), (x, y, .19), (-14, 0, g))
    quan(); chup((.1, -5.6, 1.7), (.06, 0, .98), 62, (0, -.4, .9), 0.12)
def ruounong():
    truoc = set(scene.objects); H = [(0, .46), (1.12, .46), (1.30, .36), (1.42, .15)]; vs = [(r * s, r * t * .72, z) for z, r in H for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F_ = [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for i in range(3) for k in range(4)] + [(3, 2, 1, 0), (12, 13, 14, 15)]
    wear(finish(mesh('chai', vs, F_), .05, False), trong_('#b8601c', 1.12, .32)); tru((0, 0, 1.38), (0, 0, 1.78), .13, trong_('#b8601c', 1.12, .32)); tru((0, 0, 1.70), (0, 0, 1.95), .155, vai('#2a1a10')); wear(box((.78, .02, .66), (0, -.345, .60), bevel=.004), vai('#fbf0d2')); dat(phien(sao5(0, 0, .17), 0, .02, vai('#b8281e'), .002), (0, -.36, .70)); wear(box((.52, .02, .05), (0, -.352, .42), bevel=.002), MUC); wear(box((.36, .02, .04), (0, -.352, .34), bevel=.002), MUC); doi(moi(truoc), (-.42, 0, 0), (0, 0, 12), 1.05)
    ly_nho((.60, -.36, 0), trong_('#c8701c', 1.1, .35), .34, .66, .36); quan(); chup((.1, -5.6, 1.7), (.10, 0, .96), 62, (0, -.4, .9), 0.12)
def tamthep():
    truoc = set(scene.objects); t = nham(wood('#8a96a2', '#66727e', (3, 3, 3), .45, 0), .6); t.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .7; phien([(-.80, .28), (-.62, .02), (.62, .02), (.80, .28), (.80, 1.72), (.52, 1.98), (.34, 1.72), (-.34, 1.72), (-.52, 1.98), (-.80, 1.72)], 0, .10, t, .035)
    [wear(ball(.065, (x, -.055, z), (1, .6, 1)), KEN) for x in (-.66, .66) for z in (.40, .95, 1.50)]; [limb([(s * .52, -.02, 1.86), (s * .56, .10, 2.3), (s * .40, .3, 3.0)], (.085, .085, .085), vai('#7a4a26')) for s in (-1, 1)]
    for x, z, r in ((-.18, 1.22, .17), (.28, .82, .19), (-.24, .48, .14)): torus(r, .035, (x, -.055, z), (90, 0, 0), t); wear(ball(r * .92, (x, -.03, z), (1, .22, 1)), paint('#3c444e', .4, .1, .6)); wear(ball(r * .50, (x, -.075, z), (1, .5, 1)), DONG)
    doi(moi(truoc), (0, -.1, .18), (0, 0, 16)); vach(); chup((-.4, -6.2, 1.4), (0, 0, 1.18), 70, f=0.5)
def taydai():
    truoc = set(scene.objects); g = go('#7a3a20', '#4a1e0e', (.8, 4, 4), .4); wear(box((2.2, .62, 1.72), (0, .30, .92), bevel=.03), g); wear(box((2.34, .74, .09), (0, .30, 1.82), bevel=.03), g); wear(box((2.2, .52, .16), (0, -.24, .80), bevel=.02), g); [wear(box((.13, .13, .74), (s * 1.0, -.42, .37), bevel=.02), g) for s in (-1, 1)]; [wear(box((.11, .52, .24), (s * 1.05, -.24, .96), bevel=.02), g) for s in (-1, 1)]
    [wear(box((.126, .36, .06), (-.93 + .1325 * k, -.30, .92), bevel=.008), vai('#fffaf0')) for k in range(15)]; [wear(box((.075, .22, .07), (-.864 + .1325 * k, -.22, .965), bevel=.008), MUC) for k in range(14) if k % 7 not in (2, 6)]; wear(box((1.5, .03, .50), (0, -.02, 1.42), bevel=.02), go('#a8602e', '#7a3e1c', (.8, 4, 4)))
    wear(box((.62, .02, .44), (0, -.10, 1.38), (-.18, 0, .0), .004), KEM); [wear(box((.48, .01, .012), (0, -.125, 1.28 + .07 * k), (-.18, 0, 0), 0), MUC) for k in range(4)]; [(tru((s * .82, -.10, 1.30), (s * .82, -.10, 1.52), .035, KEM), lua((s * .82, -.12, 1.60), .09, LUA1, LUA2, 5, 3)) for s in (-1, 1)]
    doi(moi(truoc), (0, 0, 0), (0, 0, 24)); quan(1.1); chup((-.1, -6.6, 2.35), (-.02, 0, .96), 66, (0, -.4, 1), 0.17)
def thung_go(lo=()):
    prof = [(0, 0, 1), (.60, 0, 1), (.70, .30), (.755, .82), (.70, 1.34), (.60, 1.64, 1), (.54, 1.64, 1), (.54, 1.56, 1), (0, 1.56, 1)]; wear(lathe('thung', prof), go('#b8783e', '#8a5226', (2.4, 2.4, .5))); kh = vai('#4a2812')
    for k in range(18): a = 2 * math.pi * k / 18; limb([(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((.602, .02), (.703, .30), (.757, .82), (.703, 1.34), (.602, 1.63))], [.011] * 5, kh)
    for z, r in ((.13, .645), (.42, .728), (1.22, .728), (1.51, .645)): wear(lathe('dai', [(r - .02, z - .055, 1), (r + .022, z - .055, 1), (r + .022, z + .055, 1), (r - .02, z + .055, 1)]), SAT)
    for a, z in lo: a = math.radians(a); p = V((math.cos(a), math.sin(a), 0)) * .752 + V((0, 0, z)); wear(ball(.062, p), vai('#120804')); torus(.066, .016, p + V((math.cos(a), math.sin(a), 0)) * .012, (90, 0, math.degrees(a) + 90), vai('#e8b878'))
def thung(): thung_go(((-108, 1.02), (-72, .72), (-94, .60))); samac(TRUA, nang=3); chup((0, -6.4, 1.75), (0, 0, .84), 74, f=0.23)
def tomahawk():
    truoc = set(scene.objects); limb([(0, 0, -1.45), (.03, 0, -.3), (0, 0, .95)], (.075, .065, .080), go('#c08a4e', '#8a5a2c', (4, 4, .6))); phien(cong([(.10, .88), (.10, .52), (-.34, .44), (-.70, .18), (-.82, .66), (-.74, 1.12), (-.36, .94)], 7), 0, .11, THEP, .035); wear(box((.34, .19, .28), (.05, 0, .70), bevel=.03), THEP); phien([(.18, .82), (.50, .75), (.50, .65), (.18, .58)], 0, .11, THEP, .02)
    do_ = vai('#c8322a'); [torus(.080, .026, (.02, 0, z), m=do_) for z in (.38, .32, .26, -1.0, -1.06, -1.12)]
    for x, g, c in ((.06, -26, '#fbf0d6'), (.12, -52, '#e8c890')): t = set(scene.objects); phien(cong([(0, 0), (.10, -.18), (.09, -.56), (0, -.80), (-.09, -.56), (-.10, -.18)], 6), -.03, .02, vai(c), .004); phien([(-.06, -.64), (.06, -.64), (0, -.80)], -.045, .015, MUC, 0); doi(moi(t), (x, -.09, .30), (0, g, 0))
    doi(moi(truoc), (.36, -.25, 1.34), (0, -16, 0)); tru((-1.15, .15, -.3), (-1.15, .15, 4), .66, go('#94693f', '#5c3e24', (3.2, 3.2, .35), .9), 40); samac(CHIEU, 1.6); chup((0, -7.2, 1.9), (.0, 0, 1.42), 70, f=.2); lamp('AREA', (-1.5, -4, 3.4), (0, 0, 1.4), 170, (1, .92, .8), 1)
def treo():
    truoc = set(scene.objects); r = random.Random(5); vien_ = [(-.80, .06), (-.42, .0), (-.05, .05), (.35, .01), (.80, .05), (.78, .7), (.82, 1.4), (.79, 2.10), (.3, 2.14), (-.3, 2.10), (-.81, 2.13), (-.78, 1.4), (-.82, .7)]; phien(vien_, 0, .02, dat_('#f6e3b4', '#e2c688', 1.5), .004); chu('WANTED', (0, -.02, 1.86), .52, MUC, font='PLAYBILL.TTF', day=.004); chu('$5000', (0, -.02, .26), .46, vai('#a8281e'), font='PLAYBILL.TTF', day=.004)
    wear(box((1.18, .012, 1.02), (0, -.012, 1.04), bevel=.004), vai('#d8b47a')); den = vai('#3a2214'); phien(cong([(-.50, .56), (-.44, .78), (-.18, .88), (.18, .88), (.44, .78), (.50, .56)], 6), -.028, .012, den, 0); phien(oval_dung(0, 1.05, .19, .24), -.030, .012, den, 0); phien(cong([(-.46, 1.18), (-.24, 1.15), (.24, 1.15), (.46, 1.18), (.26, 1.24), (.20, 1.46), (.0, 1.42), (-.20, 1.46), (-.26, 1.24)], 5), -.032, .012, den, 0)
    [tru((x, -.02, z), (x, -.07, z), .045, SAT, 20) for x, z in ((-.70, 2.02), (.70, 2.02), (-.70, .14), (.70, .14))]; doi(moi(truoc), (0, .70, .10), (0, 3, 0), 1.0); vach('#8a5a30', '#54301a'); chup((0, -6.2, 1.3), (0, .7, 1.17), 78, f=1)
def oval_dung(x, z, rx, rz, k=32): return [(x + rx * math.cos(2 * math.pi * t / k), z + rz * math.sin(2 * math.pi * t / k)) for t in range(k)]

# ================= Người: dáng chibi như 12 nhân vật dùng chung, mặc đồ cao bồi =================
MAT |= {  # mỗi người một kiểu mắt (cách khai: xem MAT trong nguoi3d.py), to hơn nhân vật dùng chung một chút vì lá bài nhỏ
    'la-tu': dict(tren=[(-1, .45), (-.55, .95), (0, .85), (.55, .35), (1, -.45)], duoi=[(-1, .45), (-.5, -.65), (0, -1), (.55, -.95), (1, -.45)], w=.116, t=.082, goc=-9, R=.068, mau='#4a2a18', vien=.027, tui=True, nhin=(0, -.010)),  # cụp buồn, có bọng
    'la-cuop': dict(tren=[(-1, -.45), (-.5, .15), (0, .45), (.55, .75), (1, .55)], duoi=[(-1, -.45), (-.5, -.85), (0, -1), (.58, -.60), (1, .55)], w=.126, t=.082, goc=8, R=.064, mau='#3a2014', vien=.036, hat=[(1.25, .90)], nhin=(.028, .002)),  # xếch, liếc sang lá vừa cướp
    'la-cuop-1': dict(tren=[(-1, -.20), (-.6, .25), (0, .38), (.6, .45), (1, .25)], duoi=[(-1, -.20), (-.5, -.85), (0, -1), (.5, -.85), (1, .25)], w=.122, t=.088, goc=5, R=.062, mau='#4a5a68', duoi_mau='#9ab0c0', con=.50, vien=.038),  # mí sụp, mắt xám thép
    'la-cuop-2': dict(tren=[(-1, -.10), (-.6, .30), (0, .55), (.6, .70), (1, .20)], duoi=[(-1, -.10), (-.6, -.70), (0, -1), (.6, -.70), (1, .20)], w=.112, t=.094, R=.046, mau='#4a5a2a', vien=.032, vien_duoi=.012),  # lòng trắng nhiều, con ngươi nhỏ
    'la-nap': dict(**TRON, w=.118, t=.126, R=.072, mau='#5a3420', vien=.019, nhin=(.036, 0)),  # tròn, liếc canh chừng
    'la-ne': dict(**TRON, w=.124, t=.140, R=.050, mau='#3a2014', vien=.019, vien_duoi=.014),  # trợn tròn vì hết hồn
    'la-pha': dict(**LA, w=.128, t=.094, goc=9, R=.080, mau='#2f7a44', duoi_mau='#8fd07a', con=.48, vien=.027, hat=[(1.25, .70), (1.50, 1.20)], mi=[(.66, .045, .042)]),  # xanh lá, tinh nghịch
    'la-cuu': dict(tren=[(-1, -.20), (-.6, .60), (0, 1), (.6, .60), (1, -.20)], duoi=[(-1, -.20), (-.5, -.45), (0, -.50), (.5, -.45), (1, -.20)], w=.118, t=.104, R=.074, tam=.018, mau='#2f6a9a', duoi_mau='#8ac0e0', con=.50, vien=.024, nep=.45),  # xanh dương, cười hiền
    'la-mua': dict(tren=[(-1, -.10), (-.55, .45), (0, .72), (.55, .72), (1, .25)], duoi=[(-1, -.10), (-.45, -.80), (0, -1), (.6, -.65), (1, .25)], w=.130, t=.096, goc=10, R=.078, mau='#7a4426', duoi_mau='#c88a4a', vien=.032, hat=[(1.30, .90), (1.65, 1.60)], phan='#4f9fc0'),  # kẻ đậm, phấn xanh sân khấu
}
def ria_(h, m, kieu=1):  # ria mép: 1 vừa, 'manh' kẻ mảnh, 'xe' rậm xệ hai bên, 'venh' vểnh đuôi
    if kieu == 'manh': return [on_face(h, [(s * .015, 1.462), (s * .10, 1.468), (s * .19, 1.420)], .019, m) for s in (-1, 1)]
    hat = {1: ((.075, 1.450, .085, 1.35, .62), (.20, 1.410, .055, 1.25, .8)), 'xe': ((.075, 1.455, .095, 1.35, .70), (.20, 1.415, .082, 1.2, .85), (.30, 1.345, .065, .9, 1.2), (.335, 1.255, .045, .8, 1.5)), 'venh': ((.075, 1.450, .085, 1.35, .62), (.20, 1.425, .062, 1.4, .7), (.315, 1.445, .042, 1.4, .8), (.385, 1.505, .026, .9, 1.4))}[kieu]
    return blob([ball(r, face(h, s * x, z) + V((0, -.018, 0)), (kx, .6, kz)) for s in (-1, 1) for x, z, r, kx, kz in hat], .010, 3, m)
def toc_dau(m, kieu, mu_):  # tóc; đội mũ thì cắt phần nằm trong mũ
    if kieu == 'hoi': return
    T = [skull_hair(((0, -.60, 1.42), .64, (.93, .80, 1.0)) if kieu != 'ngan' else ((0, -.60, 1.44), .62, (1.0, .80, .92)))]
    if kieu == 'ngan': T += [ball(.17, (-.28, -.46, 2.0), (1.25, .55, .8)), ball(.18, (.02, -.53, 2.05), (1.2, .5, .75)), ball(.16, (.30, -.46, 1.99), (1.2, .55, .8))]
    else: T += [ball(.17, (s * .25, -.47, 1.99), (1.4, .5, .7)) for s in (-1, 1)]
    if kieu == 'xoa': T += [ball(.17, (s * .545, -.12, 1.40), (.62, .80, 2.2)) for s in (-1, 1)] + [ball(.40, (0, .30, 1.26), (1.5, .62, 1.8))]
    if kieu == 'dai': T += [ball(.19, (s * .57, -.10, z), (.62, .85, 1.7)) for s in (-1, 1) for z in (1.42, 1.08)] + [ball(.44, (0, .30, 1.10), (1.5, .62, 2.0))]
    if kieu == 'bim': [blob([ball(.105 - .004 * i, (s * (.56 + .02 * i), -.20 - .035 * i, 1.38 - .135 * i), (1.15, 1, .85)) for i in range(5)] + [ball(.07, (s * .66, -.37, .66), (.9, .9, 1.5))], .012, 2, m) for s in (-1, 1)]
    o = blob(T, .02, 5, m)
    if mu_: khoet(o, box((3, 3, 1), (0, 0, 2.58), bevel=0))
def cao_boi(mat_, da='#e8a878', ao='#5b7fa8', mu_=('#7a4c28', '#e0b040'), toc_='#2c1a10', ria=0, khan='#b8322a', bit=0, mieng='buon', may_=(1.735, 1.780, 1.745), nu=0, vuong=1.36, jaw=None, mui=None, day=None, hong=None, kieu=None, ben=(-1, 1), may_mau=None):  # nét mặt theo bộ hàm của nhân vật dùng chung; mat_: tên trong MAT, may_: độ cao đầu, giữa, đuôi mày; mu_: (màu, đai) hoặc hàm dựng mũ
    m, A = vai(toc_), vai(ao); h = head(da, jaw=jaw or ((1.12, .84) if nu else (1.24, .87)), nose=mui or (.036 if nu else .066), nu=bool(nu), vuong=0 if nu else vuong, hong=hong); eyes(h, mat_, .238, 1.630 if bit else 1.575, ben); [on_face(h, [(s * x, z) for x, z in zip((.13, .235, .34), may_)], day or (.016 if nu else .034), vai(may_mau) if may_mau else m) for s in (-1, 1)]
    if ria: ria_(h, m, ria)
    if bit:  # khăn bịt nửa mặt dưới
        K = vai(khan); o = ball(.640, (0, -.045, 1.46), (1.10, 1.03, .80)); bake(o); khoet(o, box((3, 3, 1), (0, 0, 1.965), bevel=0)); o = blob([o], .02, 2, K); blob([ball(.30, (0, -.38, 1.06), (1.3, .5, 1.0))], .02, 4, K); [wear(ball(.024, face(o, x, z), (1, .4, 1)), KEM) for x, z in ((-.30, 1.37), (-.10, 1.37), (.10, 1.37), (.30, 1.37), (-.20, 1.24), (0, 1.24), (.20, 1.24))]
    elif mieng == 'buon': on_face(h, [(-.10, 1.300), (0, 1.325), (.10, 1.300)], .020, LIP)
    elif mieng == 'nghiem': on_face(h, [(-.10, 1.338), (0, 1.342), (.10, 1.338)], .020, LIP)
    elif mieng == 'toe': smile_open(h, z=1.385, w=.115 if nu else .160, d=.095 if nu else .120)
    elif mieng == 'o': patch(h, [(.085 * math.cos(math.pi * t / 10), 1.325 + .100 * math.sin(math.pi * t / 10)) for t in range(20)], paint('#6b1a18', .5, .2)); patch(h, [(.050 * math.cos(math.pi * t / 7), 1.275 + .030 * math.sin(math.pi * t / 7)) for t in range(14)], paint('#e8756a', .4, .3), .013)
    elif mieng: on_face(h, [(-.095, 1.415), (-.045, 1.375), (.045, 1.375), (.095, 1.415)] if nu else [(-.115, 1.385), (-.05, 1.350), (.05, 1.350), (.115, 1.385)] if mieng == 'cuoi' else [(-.115, 1.385), (-.05, 1.362), (.06, 1.370), (.125, 1.415)], .021, MOI if nu else LIP)
    toc_dau(m, kieu or ('xoa' if nu else 'ngan'), mu_)
    if mu_: doi(nhom(mu_) if callable(mu_) else mu_cb(vai(mu_[0]), vai(mu_[1])), (0, .04, 2.06))
    than(NGAN, .82, A)
    if khan: torus(.20, .06, (0, -.02, 1.10), m=vai(khan))
    return h, A
def tay_ao(s, A, khuyu, co_, cai=(0, -.4, 1), r=.13): sleeve([(s * .20, 0, .99), khuyu, co_], (.13, .12, .13), A); d = (V(co_) - V(khuyu)).normalized(); hand(V(co_) + d * .13, cai, r=r)
def den_nguoi(k=1): lamp('AREA', (-2.8, -3.6, 4.0), (0, 0, 1.6), 260 * k, (1, .88, .68), 1.0); lamp('AREA', (3.0, 1.6, 3.0), (0, 0, 1.8), 170 * k, (1, .82, .58), 1.0); lamp('AREA', (2.4, -4, 1.2), (0, 0, 1.6), 50 * k, (1, .92, .84), 3)
def tu():
    _, A = cao_boi('la-tu', ria=1, may_=(1.800, 1.775, 1.705)); iron = SAT; X = (-.93, -.31, .31, .93); [tru((x, -.86, -.5), (x, -.86, 4), .058, iron) for x in X]; wear(box((4, .12, .14), (0, -.86, .62), bevel=.015), iron)
    for s, x in ((-1, -.93), (1, .93)): sleeve([(s * .20, 0, .99), (s * .62, -.30, .84), (x, -.70, 1.02)], (.13, .12, .13), A); hand((x, -.86, 1.14), (-s * .8, -.6, .5), r=.135)
    wear(box((9, .3, 8), (0, 2.0, 1.6), bevel=.02), dat_('#a89070', '#7a6550', 1.6)); sky('#7a6a5a', .5); den_nguoi(1.4); chup((.2, -7.2, 1.9), (0, 0, 1.66), 88, (0, -.6, 1.7), .5)
def cuop():
    _, A = cao_boi('la-cuop', ao='#4a4038', mu_=('#2a2622', '#8a8a90'), bit=1, khan='#c8322a', may_=(1.745, 1.800, 1.845)); tay_ao(1, A, (.56, -.16, .92), (.78, -.40, 1.22)); la_tay('A♥', vai('#c8202a'), (.86, -.58, 1.28), 14, .70)
    tay_ao(-1, A, (-.55, -.16, .88), (-.68, -.42, .92)); samac(CHIEU, 2.2); den_nguoi(.8); chup((0, -7.4, 1.75), (.10, 0, 1.80), 98, (0, -.5, 1.6), .25)
def bandidos():
    for i, (x, y, g, ao, mu_, khan) in enumerate(((.62, .55, -12, '#6a4a34', ('#5a3a22', '#c8963a'), '#2f5a9a'), (-.52, -.10, 10, '#3f4a4a', ('#2a2622', '#b8322a'), '#c8322a'))):
        truoc = set(scene.objects); _, A = cao_boi(('la-cuop-2', 'la-cuop-1')[i], ao=ao, mu_=mu_, bit=1, khan=khan, may_=(1.745, 1.800, 1.845)); s = 1 if i == 0 else -1; tay_ao(s, A, (s * .54, -.16, .84), (s * .64, -.46, .86)); nhom(remington, at=(s * .62, -.62, .98), rot=(0, -84, 18 * s), k=.30); doi(moi(truoc), (x, y, 0), (0, 0, g))
    samac(CHIEU, 2.2); den_nguoi(.8); chup((0, -8.2, 1.8), (.05, 0, 1.80), 92, (0, -.5, 1.6), .25)
def chonap():
    _, A = cao_boi('la-nap', ao='#7a5a3a', mu_=('#a8783e', '#5a3418'), mieng='nhech', may_=(1.785, 1.830, 1.785)); [hand((s * .74, -.72, 1.30), (0, -.5, .6), r=.15) for s in (-1, 1)]
    r = random.Random(9); da_ = dat_('#9a8c80', '#64584e', 1.6)
    for x, z, q in ((-1.25, .55, .80), (.05, .42, .92), (1.30, .50, .84), (-.62, .10, .7), (.75, .05, .7)): da_tang((x, -.85 - .12 * (z < .3), z), q, da_, (1.1, .62, .98))
    samac(TRUA); den_nguoi(.5); chup((0, -7.6, 1.85), (0, 0, 1.66), 90, (0, -.6, 1.7), .3)
def ne():
    truoc = set(scene.objects); _, A = cao_boi('la-ne', ao='#a8543a', mu_=None, toc_='#5a3018', khan='#e0b040', mieng='o', may_=(1.830, 1.875, 1.820), vuong=1.2); tay_ao(-1, A, (-.54, -.10, .92), (-.72, -.26, 1.26)); tay_ao(1, A, (.54, -.10, .92), (.72, -.26, 1.26)); doi(moi(truoc), (0, 0, -.18), (0, 6, 0))
    doi(mu_cb(vai('#8a5a30'), vai('#3a2414')), (.10, 0, 2.86), (10, 20, 0), .92); wear(ball(.075, (.02, -.50, 3.08), (1, .4, 1)), vai('#160a04')); bong_dan((-1.7, -.50, 2.52), (1.12, -.50, 2.44), .080); samac(TRUA); den_nguoi(.55); chup((0, -8.2, 1.95), (0, 0, 2.08), 86, (0, -.5, 2), .25)
def pha():
    _, A = cao_boi('la-pha', da='#f6c8a4', ao='#2f8a8a', mu_=('#a8683a', '#fbf0d6'), toc_='#b8481c', khan='#e0b040', nu=1, mieng='cong', may_=(1.775, 1.808, 1.780)); tay_ao(1, A, (.56, -.12, .98), (.88, -.24, 1.34)); tay_ao(-1, A, (-.46, -.12, .80), (-.30, -.42, .78)); day = nham(wood('#e8c88a', '#b88a4a', (20, 20, 20), .9, 0))
    limb([(.96, -.30, 1.42), (1.12, -.30, 1.95), (.98, -.32, 2.62)] + [(-.02 + 1.12 * math.cos(a), -.10 - .42 * math.sin(a), 2.92 + .30 * math.sin(a) + .05 * math.cos(a)) for a in [-.35 + 2 * math.pi * k / 30 for k in range(31)]], [.036] * 34, day); limb([(.92, -.36, 1.40), (.80, -.44, .9), (.62, -.40, .3)], (.036,) * 3, day)
    samac(TRUA); den_nguoi(.6); chup((0, -8.6, 1.95), (.05, 0, 2.06), 92, (0, -.5, 1.8), .25)
def vucong():
    do_, kem = vai('#c8283a'), vai('#fff2e0'); _, A = cao_boi('la-mua', da='#f8d0b0', ao='#c8283a', mu_=None, toc_='#3a1c14', khan='#1c1014', nu=1, mieng='toe', may_=(1.775, 1.812, 1.785))
    for x, z, g, c in ((.30, 2.34, 24, '#c8283a'), (.12, 2.42, 4, '#fff2e0'), (.44, 2.22, 46, '#fff2e0')): dat(phien(cong([(0, 0), (.13, .18), (.12, .50), (0, .74), (-.12, .50), (-.13, .18)], 6), 0, .03, vai(c), .006), (x, -.10, z), 0, g)
    for R, y, m in ((1.32, .34, kem), (1.20, .28, do_), (.98, .22, kem), (.86, .16, do_), (.62, .10, kem), (.50, .06, do_)):  # váy xoè, từng tầng bèo nhún
        n = 26; phien(cong([(R * (1 + (.055 if k % 2 else -.03)) * math.cos(a) * 1.14, .56 + R * (1 + (.055 if k % 2 else -.03)) * math.sin(a) * .92) for k in range(n + 1) for a in [-.35 + (math.pi + .70) * k / n]] + [(0, .20)], 3), y, .05, m, .008)
    for s in (-1, 1): tay_ao(s, A, (s * .56, -.10, .92), (s * .92, -.08, 1.08))
    den = vai('#241418'); limb([(-.14, -.10, .50), (-.16, -.12, .05), (-.16, -.12, -.35)], (.15, .13, .10), den); limb([(.14, -.16, .52), (.52, -.52, .42), (.98, -.66, .74)], (.16, .14, .10), den); wear(ball(.12, (1.06, -.68, .84), (.75, .8, 1.5)), do_)
    r = random.Random(3); [limb([(x, 2.2 + .10 * (i % 2), -1), (x, 2.2 + .10 * (i % 2), 5)], (.20, .20), vai(mix('#7a1c2a', '#a82a3a', r.random()))) for i, x in enumerate([-3.4 + .30 * k for k in range(24)])]; sky('#a87a6a', .5); den_nguoi(1.4); chup((0, -8.6, 1.6), (0, 0, 1.42), 74, (0, -.4, 1.5), .4)
def ghost():
    ma, dam_ = sang('#c8e4f0', .55), vai('#16202e'); h = blob([ball(.60, (0, 0, 1.74), (1.06, .96, 1)), ball(.43, (0, -.07, 1.46), (1.2, 1.02, .8)), ball(.46, (0, 0, 1.0), (1.0, .8, 1.2)), ball(.36, (.10, .02, .55), (1.1, .8, 1.1)), ball(.22, (.34, .04, .22), (1.2, .7, 1)), ball(.11, (.62, .05, .06), (1.5, .7, .8)), *[ball(.13, (s * x, -.20 - .1 * abs(x), z)) for s in (-1, 1) for x, z in ((.50, 1.06), (.64, 1.16), (.78, 1.28))]], .022, 6, ma)
    for s in (-1, 1): wear(ball(.105, face(h, s * .23, 1.62), (.95, .4, 1.35)), dam_)
    wear(ball(.095, face(h, 0, 1.34), (.9, .4, 1.4)), dam_); doi(mu_cb(vai('#8aa4b8'), vai('#3a5068')), (0, .04, 2.06), (0, -7, 0)); da_ = dat_('#7a8694', '#56626e', 2); truoc = set(scene.objects); phien([(-.42, 0), (.42, 0), (.42, .82), *[(.42 * math.cos(a), .82 + .36 * math.sin(a)) for a in [math.pi * k / 12 for k in range(1, 12)]], (-.42, .82)], 0, .20, da_, .03); chu('RIP', (0, -.105, .76), .34, dam_, day=.006); doi(moi(truoc), (-1.02, .55, 0), (0, -5, 14), 1.2)
    truoc = set(scene.objects); g = go('#6a5a50', '#42362e'); wear(box((.14, .12, 1.2), (0, 0, .6), bevel=.02), g); wear(box((.70, .12, .14), (0, 0, .86), bevel=.02), g); doi(moi(truoc), (1.25, 1.2, 0), (0, 7, 0), 1.1); wear(box((90, 60, .2), (0, 20, -.1), bevel=0), dat_('#4a5a5e', '#34424a', .8)); backdrop(42, 6, 13, 26, DEM); wear(ball(2.0, (4.6, 38, 12.6), (1, .1, 1)), sang('#f8f0d0', 1.3))
    sky('#5a78a0', .5); lamp('AREA', (3, -3, 4.2), (0, 0, 1.4), 170, (.76, .88, 1), 1.2); lamp('AREA', (-2.6, 2, 3), (0, 0, 1.4), 120, (.7, .85, 1), 1); chup((0, -7.8, 1.6), (0, 0, 1.46), 76, (0, -.5, 1.6), .3)
def tim_(R, m, at):  # trái tim tròn mập
    n, ps = 40, []; ps = [(R * .0625 * 16 * math.sin(t) ** 3, R * .0625 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [2 * math.pi * k / n for k in range(n)]]; o = phien(ps, 0, R * .55, m, 0); bpy.context.view_layer.update(); soften(o, R * .035, 14); finish(o); o.location = at; return o
def saved():
    _, A = cao_boi('la-cuu', da='#f0b890', ao='#4a8a5a', mu_=('#f4ead4', '#b8322a'), toc_='#8a5226', khan='#e0b040', mieng='toe', may_=(1.745, 1.795, 1.755)); [tay_ao(s, A, (s * .56, -.22, .80), (s * .46, -.60, .92), (-s * .4, -.4, .8)) for s in (-1, 1)]; tim_(.37, paint('#c4101c', .3, .5), (0, -.90, .98)); samac(CHIEU, 2.2, nang=1.4); den_nguoi(.55); chup((0, -7.4, 1.75), (0, 0, 1.72), 94, (0, -.7, 1.4), .3)

# ================= Cảnh rộng: bóng đen trên nền hoàng hôn, hoặc nhà phố lên đèn =================
BONG = vai('#1c0f0a')
RUC = ((0, '#a8401c'), (.40, '#e0702a'), (.70, '#f8b050'), (.84, '#ffdc98'), (.90, '#fff4d0'), (1, '#fffbe8'))
def hoang_hon(cx=0, cz=2.2, R=15, dat=('#a8603a', '#7a3f22'), nha=1):
    wear(box((120, 80, .3), (0, 28, -.15), bevel=0), dat_(*dat, .6)); backdrop(34, cx, cz, R, RUC); m = vai('#8a3c1e')
    if nha: [nui(x, w, h, m, 26) for x, w, h in ((-10.5, 6, 4.4), (10.8, 5.4, 5.4), (15.5, 5, 3.4))]
    sky('#e08a4a', .45); lamp('AREA', (0, 14, 5), (0, 0, 1), 1500, (1, .72, .38), 3)
def rong_(cx=0, cz=1.42, lens=74, eye=.95): chup((cx, -8.8, eye), (cx, 0, cz), lens, f=.6)
def dang(hong, co_, dau_, tays, chans, s=1, nghieng=0, mu_=1, m=BONG, at=(0, 0, 0), k=1):  # người bóng đen, toạ độ (x, z); s = hướng mặt
    truoc = set(scene.objects); P = lambda p, y=0: (p[0], y, p[1]); g = ((hong[0] + co_[0]) / 2, (hong[1] + co_[1]) / 2); limb([P(hong), P(g), P(co_)], (.20, .24, .15), m); limb([P(co_), P(dau_)], (.09, .09), m)
    t = set(scene.objects); wear(ball(.17, (0, 0, 0), (.92, .9, 1.12)), m); wear(ball(.055, (s * .16, 0, -.02)), m)
    if mu_: wear(ball(.36, (0, 0, .13), (1.10, 1, .11)), m); wear(ball(.17, (0, 0, .22), (1.0, 1, .95)), m); [wear(ball(.09, (x, 0, .17), (1.2, 1, .4)), m) for x in (-.32, .32)]
    doi(moi(t), P(dau_), (0, nghieng, 0))
    for i, q in enumerate(tays): limb([P(p, -.2 + .4 * i) for p in q], (.095, .08, .065)[:len(q)], m); wear(ball(.080, P(q[-1], -.2 + .4 * i)), m)
    for i, q in enumerate(chans): limb([P(p, -.1 + .2 * i) for p in q], (.16, .11, .080)[:len(q)], m); wear(ball(.095, (q[-1][0] + s * .08, -.1 + .2 * i, q[-1][1] - .04), (1.7, .9, .62)), m)
    return doi(moi(truoc), at, k=k)
DI = {'phi': (((.60, 1.0), (1.08, .92), (1.48, .62)), ((.52, 1.0), (.98, .66), (1.06, .26)), ((-.70, 1.05), (-1.05, .66), (-1.58, .50)), ((-.62, 1.0), (-.70, .52), (-1.16, .20))),
      'dung': (((.58, 1.0), (.62, .55), (.60, .06)), ((.48, 1.0), (.44, .55), (.46, .06)), ((-.72, 1.05), (-.86, .58), (-.74, .06)), ((-.60, 1.0), (-.68, .56), (-.56, .06))),
      'keo': (((.60, 1.0), (.90, .62), (.80, .16)), ((.50, 1.0), (.46, .55), (.30, .06)), ((-.70, 1.05), (-.78, .58), (-1.02, .10)), ((-.60, 1.0), (-.44, .56), (-.40, .06)))}
def con_ngua(kieu, at=(0, 0, 0), s=1, k=1, m=BONG):  # ngựa nhìn nghiêng, đầu về hướng s
    truoc = set(scene.objects); P = lambda x, z, y=0: (s * x, y, z); up = .10 if kieu == 'phi' else 0
    limb([P(-.80, 1.18), P(-.30, 1.12), P(.25, 1.10), P(.66, 1.22)], (.31, .33, .32, .33), m); [wear(ball(r, P(x, z)), m) for x, z, r in ((-.76, 1.18, .33), (.66, 1.22, .34))]; limb([P(.70, 1.32), P(1.0, 1.68 - up), P(1.20, 1.98 - up * 2)], (.29, .19, .14), m); limb([P(1.14, 2.00 - up * 2), P(1.40, 1.84 - up * 2), P(1.62, 1.62 - up * 2)], (.155, .125, .085), m); wear(ball(.088, P(1.62, 1.62 - up * 2)), m)
    [limb([P(1.12, 2.08 - up * 2, y), P(1.13, 2.26 - up * 2, y)], (.055, .012), m) for y in (-.07, .07)]; limb([P(.55, 1.56), P(.80, 1.86 - up), P(1.06, 2.12 - up * 2)], (.07, .13, .07), m); limb([P(-1.02, 1.36), P(-1.34, 1.30 if up else 1.12), P(-1.62, 1.12 if up else .62)], (.08, .13, .03), m)
    for i, q in enumerate(DI[kieu]): limb([P(x, z, (-.14, .14)[i % 2]) for x, z in q], (.17, .090, .058), m); x, z = q[-1]; wear(ball(.075, P(x + .03, z - .02, (-.14, .14)[i % 2]), (1.2, 1, .75)), m)
    return doi(moi(truoc), at, k=k)
def duel():
    for x, s in ((-1.12, 1), (1.12, -1)):
        dang((x, 1.20), (x - s * .02, 1.92), (x + s * .03, 2.22), [((x, 1.84), (x - s * .30, 1.50), (x + s * .10, 1.26)), ((x, 1.84), (x - s * .26, 1.48), (x - s * .14, 1.18))], [((x + s * .05, 1.2), (x + s * .24, .68), (x + s * .24, .09)), ((x - s * .05, 1.2), (x - s * .22, .66), (x - s * .38, .09))], s)
        limb([(x - s * .10, .05, 1.50), (x - s * .34, .1, 1.02), (x - s * .50, .1, .62)], (.24, .22, .10), BONG); limb([(x + s * .10, -.24, 1.17), (x + s * .14, -.24, 1.31)], (.040, .040), BONG); limb([(x + s * .10, -.24, 1.32), (x + s * .52, -.24, 1.35)], (.036, .026), BONG)
    hoang_hon(0, 2.4); rong_(cz=1.38)
def lach():
    dang((-.10, 1.08), (-.72, 1.46), (-1.02, 1.58), [((-.66, 1.42), (-1.02, 1.06), (-1.30, .80)), ((-.62, 1.44), (-.60, 1.02), (-.92, .74))], [((-.06, 1.08), (.46, .92), (.40, .09)), ((-.14, 1.06), (.10, .62), (-.16, .09))], 1, -52)
    [bong_dan((2.3, -.35, z), (x, -.35, z), .070) for z, x in ((2.06, -.55), (1.74, .28), (2.40, .55))]; hoang_hon(.6, 1.9); rong_(-.05, 1.30, 78)
def escape():
    g = go('#a08c7c', '#6e5c50', (.8, 4, 4)); D = (-.15, 1.50, 2.35); wear(box((8, .3, 9), (D[0] - 4, 1.0, 2), bevel=.01), g); wear(box((8, .3, 9), (D[1] + 4, 1.0, 2), bevel=.01), g); wear(box((8, .3, 6), (.68, 1.0, D[2] + 3), bevel=.01), g); wear(box((3, .1, 4), (.68, 1.6, 1.2), bevel=0), sang('#ffc060', 2.4))
    for x, w in ((D[0] - .06, .12), (D[1] + .06, .12)): wear(box((w, .4, D[2] + .1), (x, .95, D[2] / 2), bevel=.01), BONG)
    wear(box((D[1] - D[0] + .24, .4, .14), (.68, .95, D[2] + .05), bevel=.01), BONG); truoc = set(scene.objects); [tru((x, 0, -.36), (x, 0, .36), .035, BONG) for x in (-.24, 0, .24)]; wear(box((.80, .06, .78), (0, .08, 0), bevel=.01), sang('#e8a048', 1)); doi(moi(truoc), (-1.40, .82, 1.75))
    dang((-.02, 1.12), (-.30, 1.74), (-.42, 2.00), [((-.28, 1.66), (-.02, 1.34), (.26, 1.56)), ((-.30, 1.66), (-.66, 1.40), (-.90, 1.66))], [((.0, 1.12), (-.56, .96), (-.62, .42)), ((.02, 1.10), (.32, .66), (.86, .56))], -1, -8, at=(.66, -.3, 0))
    wear(box((40, 30, .2), (0, -2, -.1), bevel=0), dat_('#6a4a3a', '#4a3228', .8)); sky('#3a4668', .55); lamp('AREA', (.75, 1.3, 1.8), (.2, -3, 0), 160, (1, .72, .36), 1.2); lamp('AREA', (-4, -5, 5), (0, 0, 1), 330, (.62, .74, 1), 2); rong_(.05, 1.42, 76, 1.2)
def audai():
    dang((-.55, 1.16), (-.42, 1.86), (-.34, 2.14), [((-.42, 1.78), (-.02, 1.78), (.40, 1.86)), ((-.44, 1.78), (-.86, 1.62), (-.66, 1.30))], [((-.52, 1.16), (-.22, .70), (-.10, .09)), ((-.58, 1.16), (-.88, .68), (-1.18, .09))], 1, 6)
    dang((.98, 1.14), (.74, 1.80), (.74, 2.10), [((.76, 1.72), (1.16, 1.86), (1.42, 2.20)), ((.76, 1.72), (1.10, 1.46), (1.46, 1.62))], [((.96, 1.14), (.92, .60), (.60, .12)), ((1.0, 1.14), (1.36, .72), (1.52, .09))], -1, 26, 0); truoc = set(scene.objects); wear(ball(.36, (0, 0, 0), (1.10, 1, .11)), BONG); wear(ball(.17, (0, 0, .09), (1, 1, .95)), BONG); doi(moi(truoc), (1.12, 0, 2.70), (0, 38, 0)); lua((.52, .10, 1.98), .34, LUA1, LUA2, 8, 2)
    truoc = set(scene.objects); tru((0, 0, 0), (0, 0, .34), .09, BONG); tru((0, 0, .34), (0, 0, .56), .035, BONG); doi(moi(truoc), (-1.35, 0, 2.35), (0, 40, 0)); backdrop(9, 0, 2.0, 5.2, ((0, '#7a3414'), (.35, '#b85c20'), (.70, '#f0a040'), (1, '#ffe2a0'))); wear(box((30, 18, .2), (0, 3, -.1), bevel=0), go('#a86430', '#6a3a18', (.7, 6, 3))); wear(box((9, .3, .10), (0, 6, 3.3), bevel=.01), vai('#7a3a18'))
    r = random.Random(2); [doi([wear(lathe('chai', [(0, 0, 1), (.13, 0, 1), (.14, .42), (.05, .58), (.05, .78, 1), (0, .78, 1)], 20), vai('#7a3a18'))], (x, 6, 3.35)) for x in [-4 + .5 * k for k in range(17)]]; sky('#e0a060', .5); lamp('AREA', (0, 5, 5), (0, 0, 1), 500, (1, .76, .42), 2); rong_(0, 1.40, 74)
def ngutram():
    con_ngua('phi', (.0, 0, .10), 1, .96); dang((-.08, 1.55), (.26, 2.08), (.44, 2.32), [((.24, 2.02), (.46, 1.74), (.80, 1.74)), ((.20, 2.02), (.36, 1.72), (.74, 1.70))], [((-.06, 1.55), (.32, 1.32), (.10, .92)), ((-.10, 1.55), (.26, 1.30), (.04, .92))], 1, 12); limb([(-.36, -.30, 1.50), (-.40, -.34, 1.22)], (.20, .22), vai('#5a2c14')); wear(box((.40, .12, .30), (-.42, -.42, 1.30), bevel=.04), vai('#6a3418'))
    limb([(.16, .05, 2.02), (-.20, .1, 2.10), (-.62, .1, 2.02)], (.06, .10, .03), vai('#a8281c')); khoi_((-1.5, .2, .22), .34, 9, '#e8a868', 4, (-1.1, 0, .25)); khoi_((-.5, .3, .10), .20, 6, '#e8a868', 5, (-1, 0, .1)); hoang_hon(.4, 2.6); rong_(-.02, 1.38, 68)
def phuckich():
    n = 60; P = [(-6 + 12 * k / n, .62 + .36 * math.sin(.55 * (-6 + 12 * k / n) + 1.5) + .03 * math.sin(3.1 * k)) for k in range(n + 1)]; phien([(-6, -2), *P, (6, -2)][::-1], .2, 1.6, vai('#3a1a0e'), 0); do_, trang_ = vai('#b8281c'), vai('#f0d8a8'); H = lambda x: .62 + .36 * math.sin(.55 * x + 1.5)
    for x, k, s, giao in ((-1.32, .60, 1, 1), (.02, .74, 1, 1), (1.42, .60, -1, 1)):
        z = H(x) - .03; con_ngua('dung', (x, -.1 * s, z), s, k); Q = lambda a, b: (x + s * a * k, z + b * k); dang(Q(-.05, 1.50), Q(-.03, 2.12), Q(.0, 2.42), [(Q(-.03, 2.05), Q(.22, 1.78), Q(.42, 1.86)), (Q(-.05, 2.05), Q(-.16, 1.76), Q(.16, 1.62))], [(Q(-.02, 1.5), Q(.26, 1.20), Q(.18, .82)), (Q(-.06, 1.5), Q(.20, 1.20), Q(.12, .82))], s, 0, 0, k=1)
        a, b = Q(.44, .80), Q(.44, 3.05); tru((a[0], -.35, a[1]), (b[0], -.35, b[1]), .022, BONG); phien([(b[0] - .05, b[1]), (b[0] + .05, b[1]), (b[0], b[1] + .22)], -.35, .02, BONG, 0)
        for i in range(4): g = -s * (8 + 24 * i); c = Q(-.04, 2.55); dat(phien(cong([(0, 0), (.05, .14), (.04, .36), (0, .46), (-.04, .36), (-.05, .14)], 4), 0, .02, (BONG, do_)[i % 2], 0), (c[0], -.02 * i, c[1]), 0, g)
    hoang_hon(.1, 3.0, 13); rong_(.03, 1.78, 74, 1.3)
def nguoi_danh_xe(x, z, s=1): dang((x, z), (x + s * .04, z + .56), (x + s * .10, z + .80), [((x + s * .04, z + .50), (x + s * .26, z + .26), (x + s * .54, z + .32)), ((x + s * .04, z + .50), (x + s * .22, z + .24), (x + s * .50, z + .26))], [((x, z), (x + s * .36, z - .02), (x + s * .42, z - .36)), ((x, z), (x + s * .32, z - .02), (x + s * .36, z - .36))], s, 4, k=1)
def tiepte():
    truoc = set(scene.objects); do_ = vai('#4a160e'); o = phien(cong([(-1.0, 1.58), (-1.10, 1.0), (-.86, .58), (-.30, .50), (.30, .50), (.86, .58), (1.10, 1.0), (1.0, 1.58)], 6), 0, .9, do_, .02); khoet(o, box((.36, 3, .40), (-.62, 0, 1.22), bevel=0), box((.36, 3, .40), (.0, 0, 1.22), bevel=0), box((.36, 3, .40), (.62, 0, 1.22), bevel=0)); wear(box((2.25, 1.0, .08), (0, 0, 1.60), bevel=.02), BONG)
    [wear(box((w, .5, h), (x, 0, 1.64 + h / 2), bevel=.03), BONG) for x, w, h in ((-.62, .55, .30), (-.10, .40, .22), (.26, .28, .34))]; wear(box((.66, .8, .10), (1.20, 0, 1.26), bevel=.02), BONG); nguoi_danh_xe(1.18, 1.44); [banh((x, y, R), R, BONG, BONG, 10) for x, R in ((-.80, .50), (.88, .42)) for y in (-.55, .55)]; doi(moi(truoc), (-1.05, 0, 0), k=.92)
    con_ngua('keo', (1.45, -.25, 0), 1, .72); con_ngua('keo', (1.80, .35, 0), 1, .70); [limb([(.18, y, 1.40), (.9, y, 1.08), (1.95, y, 1.22)], (.015,) * 3, BONG) for y in (-.3, .2)]; khoi_((-1.9, .3, .14), .22, 7, '#e8a868', 3, (-1, 0, .12)); hoang_hon(.2, 2.3); rong_(.12, 1.18, 60)
def tieptelon():
    truoc = set(scene.objects); g = go('#8a5226', '#5a3014', (.8, 4, 4)); wear(box((1.90, 1.10, .82), (0, 0, .42), bevel=.03), g); [wear(box((.13, 1.16, .88), (x, 0, .43), bevel=.02), SAT) for x in (-.84, -.02, .80)]; wear(box((1.96, 1.16, .10), (0, 0, .80), bevel=.02), SAT); wear(box((.30, .08, .32), (-.02, -.60, .60), bevel=.03), DONG); wear(ball(.045, (-.02, -.65, .62), (1, .4, 1.4)), MUC)
    nap = set(scene.objects); wear(box((1.90, 1.10, .30), (0, 0, .15), bevel=.05), g); [wear(box((.13, 1.16, .34), (x, 0, .16), bevel=.03), SAT) for x in (-.84, -.02, .80)]; doi(moi(nap), (0, .78, 1.02), (-76, 0, 0)); vang = paint('#ffc62e', .22, .5, .75); r = random.Random(6)
    blob([ball(.40, (x, 0, .72), (1.2, 1.1, .85)) for x in (-.5, 0, .5)], .03, 3, vang)
    for _ in range(120): x, y = r.uniform(-.80, .80), r.uniform(-.46, .42); o = tru((0, 0, -.018), (0, 0, .018), .115, vang, 24, .006); dat(o, (x, y, .98 + .16 * (1 - (x / .9) ** 2) * (1 - (y / .6) ** 2) + r.uniform(-.03, .07)), r.uniform(-38, 38), r.uniform(-38, 38), 0)
    for x, y in ((1.22, -.55), (-1.20, -.62), (.62, -.92), (-.42, -.98), (1.48, -.20)): tru((x, y, 0), (x, y, .04), .13, vang, 24, .006)
    for x, y, z, a in ((-1.42, -.15, .10, 20), (-1.36, -.14, .30, -8)): o = phien([(-.17, -.10), (.17, -.10), (.11, .10), (-.11, .10)], 0, .56, vang, .015); dat(o, (x, y, z), 0, 0, a)
    doi(moi(truoc), (0, 0, 0), (0, 0, 14)); samac(CHIEU, 1.8); lamp('AREA', (-2.4, -4, 3.6), (0, 0, .8), 220, (1, .9, .7), 1); chup((-.1, -6.8, 2.7), (-.02, 0, .82), 68, (0, -.4, .9), .3)
def xetho():
    truoc = set(scene.objects); vai_, g = nham(wood('#fff2d4', '#ecd6a4', (2, .5, .5), .95, 0)), go('#7a4a26', '#4a2a14', (.8, 4, 4)); phien([(-1.20, .72), (1.20, .72), (1.36, 1.14), (-1.36, 1.14)], 0, .95, g, .03); n, m_ = 24, 20; vs = []
    for i in range(n + 1):
        x = -1.62 + 3.24 * i / n; q = abs(x) / 1.62; h = 1.12 + .10 * q * q; r_ = 1 + .035 * math.cos(2 * math.pi * i / 6); vs += [(x + .0 * a, -.56 * r_ * math.cos(a), 1.10 + (h - .06) * r_ * math.sin(a) ** .8) for a in [math.pi * k / m_ for k in range(m_ + 1)]]
    o = finish(mesh('bat', vs, [(i * (m_ + 1) + k, i * (m_ + 1) + k + 1, (i + 1) * (m_ + 1) + k + 1, (i + 1) * (m_ + 1) + k) for i in range(n) for k in range(m_)])); o.modifiers.new('day', 'SOLIDIFY').thickness = .03; wear(o, vai_); [limb([(x, -.575 * math.cos(a), 1.10 + 1.10 * math.sin(a) ** .8) for a in [math.pi * k / 16 for k in range(17)]], [.022] * 17, vai('#c8a870')) for x in (-1.08, 0, 1.08)]
    [banh((x, y, R), R, g, SAT, 12) for x, R in ((-.82, .56), (.86, .46)) for y in (-.56, .56)]; doi(moi(truoc), (-.62, 0, 0), k=.90); nau = vai('#4a2814'); con_ngua('keo', (1.62, -.2, 0), 1, .70, nau); limb([(.6, -.2, .74), (1.5, -.2, .86)], (.03, .03), BONG)
    hoang_hon(.6, 2.4, dat=('#c88a50', '#9a5e30'), nha=0); lamp('AREA', (-3, -5, 4.5), (0, 0, 1), 330, (1, .86, .62), 1.4); rong_(.10, 1.20, 60, 1.2)
def tornado():
    prof = [(.10, 0, 1), (.16, .3), (.24, .8), (.40, 1.4), (.66, 2.0), (1.05, 2.6), (1.7, 3.15), (2.6, 3.6, 1), (2.4, 3.7, 1), (0, 3.7, 1)]; o = lathe('loc', prof, 120); xam = nham(wood('#8a8a92', '#4e4e5a', (.7, .7, 5), .95, 0))
    for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); q = 1 + .07 * math.sin(5 * a + 7 * v.co.z) + .04 * math.sin(9 * a - 11 * v.co.z); v.co.x, v.co.y = v.co.x * q + .22 * math.sin(1.7 * v.co.z), v.co.y * q
    wear(o, xam); [limb([((r_ + .05) * math.cos(a) * 1.0 + .22 * math.sin(1.7 * z), (r_ + .05) * math.sin(a), z + .10 * math.sin(a)) for a in [2 * math.pi * k / 30 + b for k in range(24)]], [.012 + .030 * math.sin(math.pi * k / 23) for k in range(24)], vai('#b8b4b4')) for z, r_, b in ((.55, .20, 0), (1.0, .29, 1), (1.45, .43, 2), (1.95, .66, 3), (2.45, .98, 4), (2.9, 1.42, 5))]
    khoi_((-.1, -.1, .14), .36, 12, '#a8895e', 8, (.6, 0, .12)); khoi_((-.1, -.15, .10), .32, 10, '#a8895e', 9, (-.7, 0, .12)); r = random.Random(4); [doi([wear(box((r.uniform(.14, .34), .05, .07), (0, 0, 0), bevel=.005), BONG)], (r.uniform(-1.3, 1.3), -.6, r.uniform(.5, 2.2)), (0, r.uniform(-80, 80), 0)) for _ in range(11)]
    truoc = set(scene.objects); phien([(-.5, 0), (.5, 0), (.5, .62), (.64, .60), (0, 1.10), (-.64, .60), (-.5, .62)], 0, .6, BONG, .01); wear(box((.20, .66, .24), (.14, 0, .34), bevel=0), sang('#ffc868', 1.6)); doi(moi(truoc), (-1.45, .2, 0), (0, -7, 0), .95)
    truoc = set(scene.objects); [tru((s * .26, 0, 0), (0, 0, 1.55), .030, BONG) for s in (-1, 1)]; [tru((-.18, 0, z), (.18, 0, z), .018, BONG) for z in (.45, .9)]; [doi([phien([(-.045, .08), (.045, .08), (.10, .46), (-.10, .46)], -.06, .02, BONG, 0)], (0, 0, 1.55), (0, 45 * k + 12, 0)) for k in range(8)]; doi(moi(truoc), (1.52, .2, 0), (0, 8, 0), .92)
    wear(box((120, 80, .3), (0, 28, -.15), bevel=0), dat_('#a88a56', '#7a6038', .6)); backdrop(34, 0, 0, 18, ((0, '#4a5058'), (.35, '#6a7274'), (.65, '#a8a68a'), (.85, '#e0cc90'), (1, '#f6e6b0'))); sky('#a8b0b0', .7); lamp('AREA', (-4, -5, 5), (0, 0, 1.4), 380, (1, .93, .78), 2); rong_(0, 1.52, 70)
def mat_tien(a, b, W, H):  # mặt tiền nhà gỗ: ván ngang, hiên trước
    r = random.Random(8); n = int(H / .19)
    for i in range(n): wear(box((W, .3, .18), (0, 0, .095 + i * .19), bevel=.012), go(mix(a, b, r.uniform(.55, 1)), b, (.6, 4, 4), .8))
def cua_so(x, z, w, h, vien_, den): wear(box((w, .06, h), (x, -.16, z), bevel=0), den); [wear(box((w + .12, .10, .07), (x, -.19, z + d), bevel=.01), vien_) for d in (-h / 2, 0, h / 2)]; [wear(box((.07, .10, h), (x + d, -.19, z), bevel=.01), vien_) for d in (-w / 2, 0, w / 2)]
def bang_hieu(s, z, w, h, nen, m, size, y=-.24): wear(box((w, .10, h), (0, y, z), bevel=.02), nen); chu(s, (0, y - .06, z - .01), size, m, font='PLAYBILL.TTF', day=.012)
def pho(): wear(box((90, 60, .2), (0, 10, -.1), bevel=0), dat_('#d8a468', '#b07c44', .8))
def ruou():
    mat_tien('#c08048', '#8a5226', 3.5, 3.3); K, den, do_ = vai('#fbe8c4'), sang('#ffc45a', 1.8), vai('#a8281e'); [cua_so(x, 1.02, .62, .78, K, den) for x in (-1.20, 1.20)]; wear(box((.98, .08, 1.52), (0, -.14, .78), bevel=0), sang('#ffb040', 1.5)); [wear(box((.09, .16, 1.62), (s * .53, -.18, .81), bevel=.01), K) for s in (-1, 1)]; wear(box((1.16, .16, .10), (0, -.18, 1.62), bevel=.01), K)
    for s in (-1, 1): phien([(s * .02, .42), (s * .47, .42), (s * .47, 1.26), (s * .25, 1.08), (s * .02, 1.12)][::s], -.30, .06, go('#8a4a20', '#5a2c10'), .01); [wear(box((.36, .03, .035), (s * .245, -.35, z), bevel=0), vai('#4a240e')) for z in (.55, .68, .81, .94)]
    bang_hieu('SALOON', 2.62, 2.9, .82, do_, vai('#ffe6a8'), .98); wear(box((3.7, .5, .14), (0, -.05, 3.34), bevel=.03), K); wear(box((3.7, 1.0, .10), (0, -.52, 1.98), bevel=.02), go('#8a5226', '#5a3014')); [tru((x, -.95, 0), (x, -.95, 1.95), .055, K) for x in (-1.72, -.66, .66, 1.72)]; wear(box((3.7, 1.1, .14), (0, -.6, .05), bevel=.02), go('#a86e3a', '#6e4420', (.7, 5, 4)))
    pho(); backdrop(30, 0, 1.0, 17, ((0, '#3a4a7a'), (.40, '#7a6a9a'), (.70, '#e09a6a'), (.90, '#ffd898'), (1, '#ffecc0'))); sky('#a090a8', .6); lamp('AREA', (-4, -6, 6), (0, 0, 1.6), 620, (1, .86, .66), 1.6); lamp('AREA', (0, -1.6, 1.6), (0, -4, 0), 60, (1, .7, .3), 1); chup((-1.5, -9.6, 1.6), (0, 0, 1.66), 78, f=1)
def chophien():
    mat_tien('#8aa07a', '#64805a', 3.5, 3.2); K = vai('#fbf0d6'); [cua_so(x, .98, .78, .80, K, paint('#4a5a5a', .2, .6)) for x in (-1.15, 1.15)]; wear(box((.76, .10, 1.50), (0, -.16, .76), bevel=.02), go('#8a4a22', '#5a2c12')); wear(box((.46, .06, .60), (0, -.22, 1.08), bevel=.01), paint('#4a5a5a', .2, .6)); wear(ball(.04, (.28, -.25, .72)), DONG)
    bang_hieu('GENERAL STORE', 2.60, 3.2, .66, K, vai('#7a2a18'), .80); wear(box((3.7, .5, .12), (0, -.05, 3.22), bevel=.03), K); do_ = vai('#c8382c')
    for i in range(12): x = -1.76 + .32 * i; o = finish(mesh('hien', [(x, -.18, 2.10), (x + .32, -.18, 2.10), (x + .32, -1.10, 1.66), (x, -1.10, 1.66), (x + .32, -1.10, 1.48), (x + .16, -1.10, 1.42), (x, -1.10, 1.48)], [(0, 1, 2, 3), (3, 2, 4, 5, 6)]), 0, False); o.modifiers.new('day', 'SOLIDIFY').thickness = .03; wear(o, (do_, K)[i % 2])
    wear(box((3.7, 1.3, .14), (0, -.7, .05), bevel=.02), go('#b88a52', '#7a5630', (.7, 5, 4))); nhom(thung_go, at=(-1.32, -.95, .12), k=.42); nhom(thung_go, at=(-.80, -1.15, .12), k=.36); g = go('#c8965a', '#8e6434', (.8, 4, 4)); wear(box((.56, .5, .46), (1.30, -.95, .35), (0, 0, .1), .02), g); wear(box((.42, .4, .34), (1.26, -.95, .75), (0, 0, -.15), .02), g)
    blob([ball(.24, (.72, -1.12, .36), (1, .9, 1.15)), ball(.10, (.72, -1.12, .66), (1.2, 1, .7))], .02, 4, vai('#e8d4a4')); r = random.Random(1); [wear(ball(.065, (-1.32 + r.uniform(-.18, .18), -.95 + r.uniform(-.18, .18), .84)), paint('#c8281e', .3, .5)) for _ in range(16)]
    pho(); backdrop(42, 0, 0, 24, TRUA); sky('#fff0dc', .6); lamp('SUN', (-4, -6, 7), (0, 0, 0), 2.8, (1, .92, .76), .1); chup((1.5, -9.6, 1.7), (0, 0, 1.60), 78, f=1)

BO_LA = {'sung2': sung2, 'sung3': sung3, 'sung4': sung4, 'sung5': sung5, 'lienthanh': lienthanh, 'lemat': lemat_, 'shotgun': shotgun, 'sunggiau': sunggiau, 'sungbo': sungbo, 'oquay': oquay, 'bantia': bantia, 'daibac': daibac,
      **{f.__name__: f for f in (aim, backfire, ban, bangbo, binhnuoc, bua, dao, dam, daudoc, fanning, kinhvien, lastcall, loat, mu, mucao, ngua, no, ongnhom, poker, ruoumanh, ruounong, tamthep, taydai, thung, tomahawk, treo,
                                     bandidos, chonap, cuop, ghost, ne, pha, saved, tu, vucong,
                                     audai, chophien, duel, escape, lach, ngutram, phuckich, ruou, tiepte, tieptelon, tornado, xetho)}}

# ================= Màu nước, xuất ảnh =================
def cop(a, r):  # Kuwahara: mỗi điểm lấy màu của góc phần tư đều màu nhất, thành vệt cọ mà vẫn giữ cạnh
    def tb(x): c = np.pad(x, ((1, 0), (1, 0), (0, 0))).cumsum(0).cumsum(1); k = r + 1; return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k ** 2
    h, w = a.shape[:2]; p = np.pad(a, ((r, r), (r, r), (0, 0)), 'edge'); m = tb(p); v = (tb(p * p) - m * m).sum(2); o = [(y, x) for y in (0, r) for x in (0, r)]; i = np.argmin([v[y:y + h, x:x + w] for y, x in o], 0)
    return np.choose(i[..., None], [m[y:y + h, x:x + w] for y, x in o])
def nhieu(r, n, w):  # nhiễu mịn n×n phóng lên w×w
    t = np.linspace(0, n - 1, w); f = lambda g: np.stack([np.interp(t, np.arange(n), c) for c in g.T], 1); return f(f(r.random((n, n))).T).T
def mau_nuoc(png, file, co=CO, mep=1):  # mep=0: không loang mép (chân dung nằm trong khung sẵn)
    w = co * 3; src = bpy.data.images.load(png); a = np.empty(w * w * 4, 'f4'); src.pixels.foreach_get(a); bpy.data.images.remove(src); a = cop(cop(a.reshape(w, w, 4)[..., :3].astype('f8'), 4), 2)
    g = a.mean(2); net_ = np.clip(np.hypot(*np.gradient(g)) * 5, 0, 1)[..., None]; r = np.random.default_rng(1); giay_ = np.array([.975, .93, .82])
    a = np.clip(a, 0, 1) ** .84 * (.35 + .65 * giay_) * (1 - .45 * net_) * (.965 + .07 * nhieu(r, 190, w)[..., None])  # ngả giấy, viền mực, sớ giấy
    y, x = np.mgrid[0:w, 0:w]; k = np.clip((np.minimum(np.minimum(x, y), w - 1 - np.maximum(x, y)) - 12 * nhieu(r, 14, w)) / 7, 0, 1)[..., None]; a = a * k + giay_ * (1 - k) if mep else a  # mép loang vào giấy
    a = np.concatenate((a.reshape(co, 3, co, 3, 3).mean((1, 3)), np.ones((co, co, 1))), 2); img = bpy.data.images.new('ra', co, co); img.pixels.foreach_set(a.clip(0, 1).astype('f4').ravel()); img.file_format, img.filepath_raw = 'WEBP', file; img.save(quality=86)

def xuat(bo, truoc='', co=CO, mep=1):  # bo: {tên: hàm dựng cảnh}
    assert set(want) <= set(bo), f'tên lạ: {set(want) - set(bo)}'
    scene.render.film_transparent, scene.cycles.samples = False, 64; scene.render.resolution_x = scene.render.resolution_y = co * 3
    f = scene.render.image_settings; f.file_format, f.color_mode = 'PNG', 'RGB'; scene.view_settings.view_transform, scene.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    for ten in want or bo:
        wipe(); bo[ten]()
        with tempfile.TemporaryDirectory() as tmp:
            scene.render.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True); mau_nuoc(scene.render.filepath, os.path.join(RA_LA, f'{truoc}{ten}.webp'), co, mep)
        print('XONG', ten)
if __name__ == '__main__': xuat(BO_LA)
