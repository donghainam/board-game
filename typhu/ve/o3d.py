# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Tranh nhỏ trên 26 ô dựng 3D, ra typhu/hinh/o/<số ô>.webp; ô nào không có ảnh chụp thật khai trong ../anh.js thì xuất cả tranh lớn -to.
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/o3d.py                  cả bộ
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/o3d.py -- ha_noi hue    vài ô; NHAP=1 để xem nháp nhanh
# Xuất xong thì tăng PIC_V trong typhu/main.js.
# Trên bàn mỗi tranh chỉ rộng 25–68px: mỗi ô một biểu tượng to, chụp gần, nền ít chi tiết.
import os, re, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nha3d import *
RA_O, NHAP = os.path.join(HERE_, '..', 'hinh', 'o'), 'NHAP' in os.environ

# ================= Trời và máy ảnh =================
TROI = {  # màu từ chân trời lên đỉnh, màu mây, lượng mây
    'ngay': (((0, '#e4f0f7'), (.30, '#b4d6f0'), (1, '#3f86cf')), '#ffffff', .50),
    'chieu': (((0, '#ffb45e'), (.22, '#ffcf8a'), (.50, '#f3a98c'), (1, '#6f7fb4')), '#ffe6c0', .54),
    'suong': (((0, '#eef3f4'), (.45, '#d3e2ea'), (1, '#8fb6d4')), '#ffffff', .48)}
def troi(w, h, kieu, chan):  # chan: chân trời ở bao nhiêu phần chiều cao ảnh (tính từ dưới)
    X, Y = np.meshgrid(np.linspace(0, 4 / 3, w), np.linspace(0, 1, h)); v = np.clip((Y - chan) / (1 - min(chan, .9)), 0, 1); moc, may_, day = TROI[kieu]; n = nhieu(X * 1.0 + 3, Y * 2.3, 2.6, 6, 5)
    return tron(dai(v, moc), may_, ss(day, day + .20, n) * (.35 + .6 * v))
def chup_o(so, eye, look, lens, kieu='ngay', to=False):
    cam.data.type, cam.data.lens, cam.data.clip_end, cam.data.dof.use_dof, cam.data.shift_y = 'PERSP', lens, 400, False, 0; cam.location = eye; cam.rotation_euler = (V(look) - V(eye)).to_track_quat('-Z', 'Y').to_euler()
    W, H = (960, 720) if not to else (1920, 1440); r = scene.render; r.film_transparent, scene.cycles.use_denoising, scene.cycles.denoising_use_gpu, scene.cycles.samples = True, True, True, 40 if NHAP else 96 if to else 200; r.resolution_x, r.resolution_y = W, H
    f = r.image_settings; f.file_format, f.color_mode = 'PNG', 'RGBA'; scene.view_settings.view_transform, scene.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    with tempfile.TemporaryDirectory() as tmp:
        r.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath); px = np.empty(W * H * 4, 'f4'); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    px = px.reshape(H, W, 4); doc = math.atan2(look[2] - eye[2], math.hypot(look[0] - eye[0], look[1] - eye[1])); T = troi(W, H, kieu, .5 - math.tan(doc) * lens / 36 * 4 / 3); T = np.where(T < .0031308, T * 12.92, 1.055 * np.clip(T, 0, 1) ** (1 / 2.4) - .055)
    p = px[..., :3] * px[..., 3:] + T * (1 - px[..., 3:])
    for duoi, w in ((('-to', 960), ('', 320)) if to else (('', 320),)):
        k = W // w; h = H // k; a = p.reshape(h, k, w, k, 3).mean((1, 3)); xam = a.mean(-1, keepdims=True); a = xam + (a - xam) * 1.12; a = np.clip((a - .5) * 1.06 + .51, 0, 1)
        if not duoi: b = np.pad(a, ((1, 1), (1, 1), (0, 0)), 'edge'); b = sum(np.roll(b, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1))[1:-1, 1:-1] / 9; a = np.clip(a + .7 * (a - b), 0, 1)  # làm nét vì trên bàn còn thu nhỏ tiếp
        img = bpy.data.images.new('ra', w, h); img.pixels.foreach_set(np.dstack((a, np.ones((h, w)))).astype('f4').ravel()); img.file_format, img.filepath_raw = 'WEBP', os.path.join(RA_O, f'{so}{duoi}.webp'); img.save(quality=84)
def nang(kieu='ngay', huong_=(-7, -6, 6.5), manh=4.2):
    if kieu == 'chieu': sky('#f4d8c4', .60); lamp('SUN', (6, 12, 4.5), (0, 0, 0), 2.6, (1, .74, .50), .06); lamp('SUN', (-4, -8, 5), (0, 0, 0), 2.7, (1, .92, .82), .4)
    else: sky('#c6dcff', .80 if kieu == 'ngay' else 1.0); lamp('SUN', huong_, (0, 0, 0), manh, (1, .92, .78), .03)

# ================= Đất, nước, cây dùng chung =================
def dat(f, moc, x=(-9, 9), y=(-5, 12), n=360, san=.5, k=.9): X, Y = np.meshgrid(np.linspace(*x, n), np.linspace(*y, n)); luoi(X, Y, f(X, Y), dai(nhieu(X, Y, k, 5, 8), moc), mat_mau(.95, .1, san, 20))
CO_ = ((.25, '#4a7028'), (.5, '#6b9636'), (.75, '#9ab852')); DAT_NAU = ((.25, '#7e5a38'), (.5, '#a27a4e'), (.75, '#c09a68'))
def nuoc(moc, x=(-12, 12), y=(-6, 16), z=0, song=.05, n=420): X, Y = np.meshgrid(np.linspace(*x, n), np.linspace(*y, n)); luoi(X, Y, z + song * (nhieu(X * .6, Y * 1.9, 1.7, 5, 3) - .5), np.dstack((dai(nhieu(X, Y, .4, 3, 4), moc), np.ones(X.shape))), mat_mau(.5, .6, 0, 30, .06))
def bai_bien(bo=1.5, k=.42, x=(-10, 10), y=(-6, 16), n=560): X, Y = np.meshgrid(np.linspace(*x, n), np.linspace(*y, n)); Z, C = nuoc_bien((Y - bo - .5 * np.sin(X * .5 + .6) - .2 * np.sin(X * 1.3)) * k, X * .5, Y * .5, .05); luoi(X, Y, Z * 1.6, C, mat_mau(.92, .4, .4, 40, .10))
def rung(cho_, r, mau=('#38682a', '#548a34', '#7ca644'), la=120):  # khóm cây rải ở các điểm cho_
    for i, h in enumerate(mau): gieo(bui(r, la, nham(chat(h, mix(h, '#0c1c08', .6), 2.4, .7, .1), .2), .36, .42), [Matrix.Translation(V(p) + V((0, 0, r * .4))) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.75, 1.3), 4) for p in cho_[i::len(mau)]])
def cay_to(at, cao, r, mau=('#3f7030', '#5f963c', '#86b04c')):  # cây tán lớn
    at = V(at); limb([at, at + V((.04, 0, cao * .5)), at + V((0, 0, cao))], (r * .13, r * .10, r * .07), go('#7a5a3a', '#4a3420', (6, 6, 3), .85)); rung([at + V((r * .72 * s * math.cos(a), r * .72 * s * math.sin(a), cao + r * (.55 * u - .2))) for a, s, u in [(q.uniform(0, 6.3), q.uniform(.1, 1), q.uniform(-.4, 1)) for _ in range(26)]], r * .42, mau, 90)
def nui_xa(ds, mau='#7f9cb4', y=11, day=-.2):  # dãy núi mờ phía xa; day: chân núi
    for i, (x, w, h) in enumerate(ds): X, T = np.meshgrid(np.linspace(-w, w, 90), np.linspace(0, 1, 24)); H = h * np.exp(-(X / w * 1.9) ** 2) * (.75 + .5 * nhieu(X + i * 3, X * 0, .7, 4, i)); luoi(x + X, np.full(X.shape, y + i * .5), day + (H - day) * T, np.zeros((*X.shape, 3)), vai(mix(mau, '#dfeaf2', .85 - .14 * (i % 3))))
def nui_voi(at, R, H, hat, k=1): return doi(cum(nui_da, (0, 0, -.1), R / k, H / k, hat), at, k=k)
def co_vn(at, w):  # lá cờ bay: lưới gợn sóng, sao vàng tô ở đỉnh lưới
    h = w * 2 / 3; U, V_ = np.meshgrid(np.linspace(0, 1, 360), np.linspace(0, 1, 240)); X, Z = (U - .5) * 1.5, V_ - .5; a, r = np.arctan2(X, Z), np.hypot(X, Z); k = np.abs((a / (2 * math.pi / 5) + .5) % 1 - .5) * 2 * math.pi / 5; c = .382 * math.sin(math.pi / 5), 1 - .382 * math.cos(math.pi / 5)
    C = np.where((r * (np.cos(k) + np.sin(k) * c[1] / c[0]) < .30)[..., None], np.array(lin(rgb('#ffd21a'))), np.array(lin(rgb('#dc1414')))); luoi(at[0] + U * w * .95, at[1] + w * .085 * np.sin(U * 9 + V_ * 1.6) * U ** .6, at[2] + (V_ - .5) * h - .07 * w * U ** 1.5 + .015 * w * np.sin(U * 7), C, mat_mau(.75, .2))
def cot_co(at, cao, w, r=.03): x, y, z = at; tru(at, (x, y, z + cao), r, paint('#e4e6e8', .3, .3, .6), 14); wear(ball(r * 1.7, (x, y, z + cao)), VANG_); co_vn((x + r, y, z + cao - w * .38), w)
def tuong_da(x0, x1, z0, z1, y, m, b=.42, h=.22, bo_qua=lambda x, z: False, day=.12):  # tường xếp phiến đá so le
    gieo(wear(box((b - .015, day, h - .015), (0, 0, 0), bevel=.018), m), [Matrix.Translation((x0 + (i + .5 * (r % 2)) * b, y + q.uniform(-.015, .015), z0 + (r + .5) * h)) for r in range(int((z1 - z0) / h)) for i in range(int((x1 - x0) / b) + 1) if not bo_qua(x0 + (i + .5 * (r % 2)) * b, z0 + (r + .5) * h)])
def vom(x, z0, r, cao, y, m, day=.05):  # ô cửa vòm: chữ nhật cao `cao`, trên là nửa vòng tròn
    phien([(x - r, z0), (x + r, z0)] + [(x + r * math.cos(a), z0 + cao + r * math.sin(a)) for a in np.linspace(0, math.pi, 20)], y, day, m, 0)
def cay_hoa(at, dai_, r, bac, mau, co_=.09, day=3, than=('#6a4630', '#3a2214'), huong_=(.1, 0, 1), xoe=.95):  # cây nở kín hoa: đào, ban, phượng
    ngon = []; cay(V(at), huong_, dai_, r, bac, go(*than, (9, 9, 3), .8), ngon, xoe, .06); ms = [[] for _ in mau]
    for p, d, b in ngon:
        for _ in range(day): n = V((q.uniform(-1, 1), q.uniform(-1.3, .6), q.uniform(-.3, 1.2))).normalized(); ms[q.randrange(len(mau))].append(huong(p + n * q.uniform(.3, 1.3) * co_, n, q.uniform(0, 6.3), q.uniform(.75, 1.2)))
    for h, m in zip(mau, ms): gieo(hoa(co_, vai(h), NHUY, 2), m)
    return ngon
def lop(g, A, dai_, m, lot, xoay=0, k=1.0):  # lợp ngói mũi hài lên mặt cong g(x, v); A(v): nửa bề ngang tại v, v = 0 ở diềm
    hang, n = max(3, round(dai_ / (.118 * k))), int(A(0) / (.165 * k)) + 1; M = []; Q = Matrix.Rotation(xoay, 4, 'Z')
    for r in range(hang):
        v = r / hang
        for i in range(-n, n + 1):
            x = (i + (r % 2) * .5) * .165 * k
            if abs(x) > A(v) - .02: continue
            p, px, pv = g(x, v), g(x + .01, v), g(x, min(1, v + .02)); du = (px - p).normalized(); dv = pv - p; dv = (dv - du * dv.dot(du)).normalized(); nn = du.cross(dv); dv = (dv + nn * -.10).normalized(); nn = du.cross(dv)
            M.append(Q @ Matrix.Translation(p + nn * .035) @ Matrix((du, -nn, dv)).transposed().to_4x4() @ Matrix.Rotation(q.uniform(-.03, .03), 4, 'Y') @ Matrix.Scale(k * q.uniform(.97, 1.03), 4))
    gieo(phien([(-.080, .20), (.080, .20), (.080, .05), (.055, .015), (0, -.015), (-.055, .015), (-.080, .05)], 0, .022, m, .005), M)
    U, V_ = np.meshgrid(np.linspace(-1, 1, 50), np.linspace(0, 1, 24)); P = np.array([[g(u * A(v), v) for u, v in zip(a, b)] for a, b in zip(U, V_)]); o = luoi(P[..., 0], P[..., 1], P[..., 2], np.zeros((*U.shape, 3)), lot); bpy.context.view_layer.update(); o.matrix_world = Q @ o.matrix_world
def quanh(k, obs):  # xoay cụm đồ vừa dựng quanh trục đứng k phần tư vòng
    bpy.context.view_layer.update()
    for o in obs: o.matrix_world = Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ o.matrix_world

# ================= Cạnh 1: Hà Giang → Ninh Bình =================
def ha_giang():  # cột cờ Lũng Cú trên đỉnh núi
    cao = lambda X, Y: 5 * np.exp(-(np.hypot(X * .8, Y) / 4.4) ** 1.5) - 5.2 + (nhieu(X, Y, .5, 5, 3) - .5) * ss(.9, 2.6, np.hypot(X, Y)); dat(cao, CO_, y=(-6, 6)); c = []
    while len(c) < 520:
        x, y = q.uniform(-7, 7), q.uniform(-5, 2)
        if math.hypot(x, y) > 1.45: c.append((x, y, float(cao(np.array([[x]]), np.array([[y]]))[0, 0])))
    rung(c, .30); bt, bt2, do_, da, dong_ = chat('#d6d1c4', '#aaa496', 3, .85, .4), chat('#b8b2a4', '#8a8477', 3, .85, .4), chat('#a8442f', '#762c20', 5, .7, .5), chat('#c9c1ae', '#9a917e', 5, .9, .6, .12), paint('#a07a40', .45, .2, .7)
    def bat(r0, r1, a, b, m): o = finish(lathe('bat', [(0, a, 1), (r0, a, 1), (r1, b, 1), (0, b, 1)], 8), .01, False); [setattr(p, 'use_smooth', False) for p in o.data.polygons]; o.rotation_euler = (0, 0, math.pi / 8); wear(o, m)
    tru((0, 0, -.9), (0, 0, 0), 1.5, da, 8); [tru((1.42 * math.cos(a), 1.42 * math.sin(a), 0), (1.42 * math.cos(a), 1.42 * math.sin(a), .32), .022, bt, 8) for a in np.linspace(0, 6.283, 33)]; torus(1.42, .024, (0, 0, .32), m=bt)
    for a in ((1.02, .84, 0, .50, bt2), (.84, .80, .50, 1.10, do_), (.88, .88, .47, .54, bt), (.86, .84, 1.08, 1.16, bt), (.66, .50, 1.14, 3.65, bt), (.52, .74, 3.55, 3.78, bt2), (.78, .78, 3.78, 3.90, bt)): bat(*a)
    for i in range(8):
        a = i * math.pi / 4 - math.pi / 2; d = V((math.cos(a), math.sin(a), 0)); c = d * .775 + V((0, 0, .80)); tru(c - d * .05, c + d * .025, .235, dong_, 40, .006); [torus(r, .010, c + d * .028, (90, 0, math.degrees(a) + 90), dong_) for r in (.20, .14, .08)]
        for h in (1.6, 2.15, 2.7, 3.2): wear(box((.07, .03, .32), d * (.66 - .064 * (h - 1.14)) * math.cos(math.pi / 8) + V((0, 0, h)), (0, 0, a + math.pi / 2), 0), vai('#2c2a26'))
    [tru((.72 * math.cos(a), .72 * math.sin(a), 3.9), (.72 * math.cos(a), .72 * math.sin(a), 4.2), .014, THEP, 8) for a in np.linspace(0, 6.283, 25)]; [torus(.72, .016, (0, 0, h), m=THEP) for h in (4.06, 4.2)]
    cot_co((0, 0, 3.9), 2.75, 2.7, .05); nui_xa(((-9, 7, 3.4), (8, 8, 4.2), (0, 9, 2.6)), '#6f92a8', day=-9); nui_xa(((-8, 9, -1.2), (6, 10, -.6), (0, 12, -1.6)), '#5c8a58', 7, -9); nang(); return (1.2, -15, 4.2), (.45, 0, 2.70), 51
def cao_bang():  # thác Bản Giốc: hai tầng, nhiều dải nước
    da = mat_mau(.9, .25, .9, 14); m1 = lambda X: 2.6 + .5 * np.sin(X * .8 + 1) + .5 * (nhieu(X, X * 0, .9, 3, 2) - .5); X, Y = np.meshgrid(np.linspace(-8, 8, 620), np.linspace(-.5, 11, 620)); a = Y - m1(X) + .30 * (nhieu(X, Y, 3, 4, 5) - .5); b = Y - m1(X) - 1.9 - .4 * np.sin(X * 1.1); Z = 1.55 * ss(0, .10, a) + 1.75 * ss(0, .10, b) + .25 * (nhieu(X, Y, 1.2, 4, 7) - .5); n = nhieu(X * 2, Z * 3, 1.6, 4, 9)
    luoi(X, Y, Z - .12, tron(dai(n, ((.3, '#5a5244'), (.7, '#9c907a'))), '#4f7f34', ss(.50, .62, nhieu(X, Y, 1.1, 4, 4))), da); trang = nham(paint('#ffffff', .55, .1), .3); bsdf(trang).inputs['Emission Color'].default_value, bsdf(trang).inputs['Emission Strength'].default_value = (.85, .95, 1, 1), .22
    for t, ds in ((0, ((-3.7, 1.5), (-1.55, 1.5), (.55, 1.7), (2.75, 1.4), (4.9, 1.5))), (1, ((-2.6, 1.9), (.1, 2.4), (2.9, 1.7)))):  # từng dải nước đổ
        for x0, w in ds:
            U, T = np.meshgrid(np.linspace(-.5, .5, 240), np.linspace(0, 1, 90)); x = x0 + U * w * (1 + .10 * T); y0 = m1(x) + (1.9 + .4 * np.sin(x * 1.1) if t else 0) - .10; soi = nhieu(U * w * 7, T * .7 + x0, 2.4, 4, 6 + t); z1, cao_ = (1.45, 1.55) if t == 0 else (3.18, 1.72)
            luoi(x, y0 - .32 * T ** .6 - .20 * soi + .5 * np.abs(U * 2) ** 8, z1 - cao_ * T + .06 * (1 - T), np.zeros((*x.shape, 3)), trang)
    X, Y = np.meshgrid(np.linspace(-9, 9, 420), np.linspace(-7, 3.6, 300)); g = m1(X) - .4 - Y; bot = ss(.45, .62, nhieu(X, Y * 1.6, 1.8, 5, 3) + .55 * np.exp(-np.maximum(g, 0) / .6)); luoi(X, Y, .05 * nhieu(X, Y * 2, 2, 5, 1), np.dstack((tron(dai(nhieu(X, Y, .5, 3, 4), ((.2, '#1f9a94'), (.8, '#43c0b0'))), '#ffffff', bot), np.ones(X.shape))), mat_mau(.5, .5, 0, 30, .10))
    c = [(x, float(m1(np.array([x]))[0]) + y, z) for x, y, z in [(q.uniform(-7, 7), q.uniform(.3, 1.5), 1.5) for _ in range(60)] if all(abs(x - a) > w / 2 + .12 for a, w in ((-3.7, 1.5), (-1.55, 1.5), (.55, 1.7), (2.75, 1.4), (4.9, 1.5)))] + [(q.uniform(-8, 8), q.uniform(5.6, 9), 3.2) for _ in range(150)] + [(s * q.uniform(4.6, 7), q.uniform(3.0, 5.5), 3.1) for s in (-1, 1) for _ in range(22)]
    rung(c, .42); [cay_to((x, y, 3.2), 1.0, .9) for x, y in ((-5.4, 6.2), (-2.2, 7), (1.2, 7.2), (4.8, 6.4))]; nui_voi((-6.5, 11, 2.5), 2.4, 4.2, 6, 2.2); nui_voi((6.8, 12, 2.5), 2.6, 4.6, 9, 2.2); ghe((.9, -1.9, .02), 12, 1.25, ('#8a5a30', '#5c3818'), ('#c0392b', '#1f4f9a')); nang(huong_=(-5, -8, 8)); return (.2, -10.5, 3.0), (.1, 2, 2.25), 47
def lang_son():  # cây đào nở trước dãy núi đá
    dat(lambda X, Y: .25 * nhieu(X, Y, .5, 3, 4) - .15, CO_); cay_hoa((-.1, 0, -.05), 1.28, .16, 4, ('#ff7fab', '#ffa9c6', '#f4608f'), .125, 3, huong_=(.12, 0, 1), xoe=1.0); nui_voi((-3.6, 7.5, 0), 2.0, 3.9, 6, 2); nui_voi((3.6, 8.5, 0), 2.3, 4.6, 14, 2); nui_voi((.4, 10.5, 0), 1.9, 3.4, 22, 2)
    gieo(hoa(.10, vai('#ff9fc0'), NHUY), [Matrix.Translation((q.uniform(-2.4, 2.4), q.uniform(-1.8, 1.2), .10)) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') for _ in range(110)]); nang(); return (.1, -9.6, 1.9), (.15, 0, 1.75), 60
def thuyen_ca(at, goc=0, k=1):  # thuyền đánh cá gỗ: thân xanh viền đỏ, ca bin, cờ
    def f():
        xanh, do_, trang, go_ = go('#2f74b0', '#1c4c7e', (.8, 6, 6), .5), paint('#c8321e', .5, .2), paint('#f4f1e6', .5, .2), go('#a87844', '#6e4822', (1, 6, 3), .7); vo(1.5, .42, .46, .75, xanh, go_); [limb([(1.5 * a, s * (.42 * (1 - abs(a) ** 2.5) ** .8 + .012), .46 * (1 + .75 * abs(a) ** 2.6) - .10) for a in np.linspace(-.99, .99, 24)], [.040] * 24, do_) for s in (-1, 1)]
        [(wear(ball(.075, (1.16, s * .20, .52), (1.2, .35, 1)), trang), wear(ball(.036, (1.18, s * .235, .52), (1, .4, 1)), MUC)) for s in (-1, 1)]; wear(box((.66, .50, .46), (-.50, 0, .60), bevel=.03), trang); wear(box((.80, .62, .06), (-.50, 0, .86), bevel=.02), do_); [wear(box((.15, .52, .18), (-.50 + d, 0, .68), bevel=0), paint('#2a4a60', .1, .8)) for d in (-.20, .02, .22)]
        cot_co((-.50, 0, .88), 1.05, .62, .018); tru((.35, 0, .3), (.35, 0, 1.35), .026, go_, 12); [limb([(.35, 0, 1.32), (.9, 0, .95), (1.42, 0, .80)], (.007,) * 3, MUC), limb([(.35, 0, 1.32), (-.1, 0, 1.1), (-.48, 0, .9)], (.007,) * 3, MUC)]; [wear(ball(.09, (x, y, .42), (1, 1, 1)), nham(paint(h, .5, .3), .3)) for x, y, h in ((.70, .08, '#f08a1e'), (.86, -.06, '#e0541c'), (.62, -.12, '#f0b41e'))]
    return doi(cum(f), at, (0, 0, goc), k)
def phi_lao(at, cao, nga=0):  # cây phi lao: tán thưa, lá kim rủ
    at = V(at); g = lambda t: at + V((nga * cao * t * t, 0, cao * t)); limb([g(t) for t in np.linspace(0, 1, 7)], [.10 * (1.1 - t) for t in np.linspace(0, 1, 7)], go('#7e6a52', '#4e4030', (4, 4, 2), .9))
    for h in ('#4f7f4a', '#6b9a58', '#3b6640'):
        M = []
        for _ in range(620): t = q.uniform(.28, 1); a = q.uniform(0, 6.3); r = .17 * cao * (1.12 - t) ** .7 * q.uniform(.15, 1); d = V((math.cos(a), math.sin(a), 0)); M.append(huong(g(t) + d * r + V((0, 0, .10 * r)), d * .55 + V((q.uniform(-.2, .2), q.uniform(-.2, .2), -.9 if q.random() < .7 else .5)), 0, q.uniform(.7, 1.2)))
        o = la_cay(.30 * cao / 4, .016, vai(h)); o.matrix_world = Matrix.Rotation(-math.pi / 2, 4, 'Y'); gieo(o, M)
def tra_co():  # bãi Trà Cổ: thuyền cá, hàng phi lao
    bai_bien(2.2); thuyen_ca((.75, -.7, .02), 200, 1.35); [phi_lao((x, y, 0), c, n) for x, y, c, n in ((-2.7, .1, 4.4, .05), (-3.9, 1.2, 4.0, -.03), (-1.75, 1.3, 3.7, .06))]; sao_bien((-1.0, -2.1, .06), .20, '#e0602c', 20); nui_xa(((7, 5, 1.0), (3, 4, .6)), '#6f98a8', 14); nang(); return (.0, -9.4, 2.0), (-.25, 0, 1.55), 56
def dien_bien():  # hầm De Castries, lá cờ trên nóc
    dat(lambda X, Y: .25 * nhieu(X, Y, .6, 4, 4) - .2, ((.25, '#8a5e38'), (.5, '#a9784a'), (.72, '#86903e'))); ton, go_, bao = chat('#8d9488', '#5c6058', 4, .55, .3, 0, 0, .4), go('#7a5230', '#46290f', (5, 5, 1), .8), chat('#cdb584', '#9a8052', 6, .95, .7, .16)
    A, Y = np.meshgrid(np.linspace(-.12, math.pi + .12, 90), np.linspace(-1.0, 3.2, 330)); r = 1.34 + .035 * np.sin(Y * 34); luoi(r * np.cos(A), Y, .10 + r * np.sin(A), np.zeros((*A.shape, 3)), ton); luoi((r - .10) * np.cos(A), Y, .10 + (r - .10) * np.sin(A), np.zeros((*A.shape, 3)), vai('#3a3a34')); phien([(-1.25, 0), (1.25, 0)] + [(1.25 * math.cos(a), .1 + 1.25 * math.sin(a)) for a in np.linspace(0, math.pi, 30)], -.55, .06, chat('#6e5a3e', '#463622', 5, .95, .6), 0)
    wear(box((.86, .06, 1.02), (0, -.62, .5), bevel=0), vai('#120d08')); [wear(box((.13, .20, 1.16), (s * .48, -.66, .55), bevel=.02), go_) for s in (-1, 1)]; wear(box((1.22, .22, .15), (0, -.66, 1.10), bevel=.02), go_)
    b = wear(ball(.21, (0, 0, 0), (1.45, .85, .56)), bao); M = []
    for s in (-1, 1): M += [Matrix.Translation((s * (1.50 + .26 * j + .02 * r), -1.05 + .28 * j - .02 * r, .10 + r * .205)) @ Matrix.Rotation(q.uniform(-.2, .2) + s * .3, 4, 'Z') for r in range(5) for j in range(0, 5 - r)] + [Matrix.Translation((s * (1.62 - .012 * r), -1.0 + j * .55 + (r % 2) * .27, .10 + r * .205)) @ Matrix.Rotation(math.pi / 2 + q.uniform(-.12, .12), 4, 'Z') for r in range(4) for j in range(7)]
    M += [Matrix.Translation((1.44 * math.cos(a), -.86, .10 + 1.44 * math.sin(a))) @ Matrix.Rotation(-(a - math.pi / 2), 4, 'Y') for a in np.linspace(.5, math.pi - .5, 9)]; gieo(b, M); cot_co((0, .2, 1.45), 1.75, 1.95, .04)
    cay_hoa((3.0, 1.0, 0), .80, .10, 3, ('#ffffff', '#fbe3ee', '#f3cfe0'), .11, 3, huong_=(-.15, 0, 1)); nui_xa(((-7, 6, 2.4), (6, 7, 2.8), (0, 8, 1.8)), '#6f9088'); nang(); return (-1.0, -9.6, 2.0), (.10, 0, 1.45), 60
def son_la():  # đồi chè Mộc Châu: luống chè uốn theo quả đồi
    X, Y = np.meshgrid(np.linspace(-9, 9, 900), np.linspace(-4, 12, 800)); D = ((-2.6, .4, 3.4, 1.7), (3.0, 1.6, 3.6, 2.1), (-.2, 6.0, 4.4, 2.9), (-7, 6, 4, 2.4), (7.5, 7, 4, 2.6)); H = np.stack([h * np.exp(-((X - x) ** 2 + (Y - y) ** 2) / (r * r) * 1.5) for x, y, r, h in D]); i = H.argmax(0); nen = np.take_along_axis(H, i[None], 0)[0]; R = np.stack([np.hypot(X - x, Y - y) for x, y, *_ in D]); r = np.take_along_axis(R, i[None], 0)[0] + .10 * nhieu(X, Y, .8, 3, 3)
    f = np.abs((r / .40) % 1 - .5) * 2; luong = ss(.22, .50, f); hat = nhieu(X, Y, 9, 3, 6); C = tron(dai(hat * .6 + f * .4, ((.25, '#4c8a24'), (.6, '#86bf38'), (.85, '#b6dc58'))), '#4a3a1e', 1 - luong); luoi(X, Y, nen + luong * (.19 + .10 * hat), C, mat_mau(.9, .2, .9, 30)); z = lambda x, y: max(h * math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r) * 1.5) for a, b, r, h in D)
    [nguoi_non((x, y, z(x, y) + .08), a, g, 2.5, 14) for x, y, a, g in ((-1.75, -1.25, '#c0392b', 30), (1.55, -.65, '#22509a', -30))]; cay_to((3.1, 2.1, 2.05), .75, .80); nui_xa(((-6, 7, 4.2), (6, 8, 4.8), (0, 8, 3.6)), '#7aa08c', 13); nang(huong_=(-8, -2, 5)); return (0, -8.4, 3.6), (.1, 1, 1.25), 46
def ninh_binh():  # Tam Cốc: thuyền trên sông giữa núi đá và lúa chín
    nuoc(((.2, '#2f7a6a'), (.8, '#5aa592')), song=.04); X, Y = np.meshgrid(np.linspace(-9, 9, 420), np.linspace(-6, 11, 420)); d = np.abs(X - .9 * np.sin(Y * .55)) - 1.35 - .05 * Y; Z = .16 * ss(0, .16, d) - .06; luoi(X, Y, Z, tron(dai(nhieu(X, Y, 1.4, 4, 5), ((.25, '#c8981e'), (.7, '#f0ca48'))), '#5c7a2a', 1 - ss(.10, .35, d)), mat_mau(.95, .1, .9, 30)); c = []
    while len(c) < 5200:
        x, y = q.uniform(-7, 7), q.uniform(-4.5, 7)
        if abs(x - .9 * math.sin(y * .55)) - 1.35 - .05 * y > .22: c.append(Matrix.Translation((x, y, .08)) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.8, 1.25), 4))
    gieo(khom(.36, .020, 7, vai('#e8bc3c')), c); [nui_voi((x, y, 0), r, h, s, 1.9) for x, y, r, h, s in ((-3.6, 6.4, 1.9, 4.4, 6), (3.7, 7.0, 2.2, 5.0, 14), (.3, 10.5, 1.8, 3.8, 22), (-7.4, 9, 2.4, 4.6, 30), (7.6, 9.5, 2.2, 4.2, 38))]; ghe((0, -1.7, -.02), 14, 1.95, ('#8a5a30', '#5c3818'), ('#c0392b', '#f1ead8')); nang(); return (.3, -9.6, 2.7), (.05, 1, 1.45), 50

# ================= Cạnh 2: Thanh Hoá → Huế =================
def thanh_hoa():  # cửa Nam thành nhà Hồ: ba vòm cuốn đá phiến
    dat(lambda X, Y: .10 * nhieu(X, Y, .6, 4, 4) - .08, CO_); da = chat('#cbbd9e', '#8f8064', 3, .92, .7, .20); G = ((-2.15, .50, .80), (0, .66, 1.12), (2.15, .50, .80)); toi = vai('#1a140d'); trong = lambda x, z: any(abs(x - a) < r + .10 and z < c + r + .06 and (z < c or math.hypot(x - a, z - c) < r + .16) for a, r, c in G)
    wear(box((8.0, 2.0, 2.75), (0, 1.38, 1.375), bevel=0), toi); tuong_da(-4.0, 3.8, 0, 2.86, .16, da, .56, .286, trong, .22)
    for a, r, c in G:
        n = 11 if r < .6 else 13; [wear(box((r * math.pi / n * 1.12, .30, .30), (a + (r + .14) * math.cos(t), .12, c + (r + .14) * math.sin(t)), (0, math.pi / 2 - t, 0), .015), chat('#e0d4b6', '#ab9c7c', 3, .9, .6)) for t in [math.pi * (i + .5) / n for i in range(n)]]; vom(a, 0, r * .86, c * .97, .36, sang('#a9d0e4', .7)); wear(box((1.7 * r, .10, .30), (a, .32, .15), bevel=0), sang('#7a9a4a', .5))
        [wear(box((.56, .26, h - .015), (a + s * (r + .28), .15, h * (i + .5)), bevel=.018), da) for s in (-1, 1) for h in [c / round(c / .286)] for i in range(round(c / .286))]
    rung([(q.uniform(-4, 4), q.uniform(.5, 1.9), 2.8) for _ in range(70)], .20); [cay_to((x, y, 0), 1.6, 1.3) for x, y in ((-5.2, 3.2), (5.2, 3.4), (-2.4, 5.2), (2.0, 5.6))]; X, Y = np.meshgrid(np.linspace(-.62, .62, 20), np.linspace(-6, .4, 90)); luoi(X * (1 - .05 * Y), Y, .06 + 0 * X, dai(nhieu(X, Y, 2.4, 4, 3), ((.2, '#c9ae84'), (.8, '#e6d2aa'))), mat_mau(.95, .1, .8, 20)); nang(); return (-1.8, -9.4, 1.9), (0, 0, 1.45), 52
def ao_sen(cho_, hoa_, la_=.34):  # lá sen và hoa sen
    for i, h in enumerate(('#3f7a35', '#5c9440', '#7aa84a')): gieo(la_sen((0, 0, 0), la_, nham(chat(h, mix(h, '#10240c', .7), 3, .35, .15), .4)), [Matrix.Translation((x, y, .015 + .006 * i + q.uniform(0, .004))) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Scale(q.uniform(.65, 1.25), 4) for x, y in cho_[i::3]])
    [limb([(x, y, 0), (x + .03, y, h * .5), (x, y, h)], (.018,) * 3, vai('#5a8a3a')) for x, y, h in hoa_]; gieo(sen(nham(paint('#f389b4', .5, .1), .3), NHUY, .30, 3), [Matrix.Translation((x, y, h)) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Rotation(q.uniform(.05, .30), 4, 'X') @ Matrix.Scale(q.uniform(.9, 1.2), 4) for x, y, h in hoa_])
def nghe_an():  # nhà tranh Làng Sen bên ao sen
    go_, phen, tranh = go('#7a5232', '#4a2e18', (5, 5, 1), .75), dan('#d8b878', '#c09a58', '#6a4a24', .10, .30), chat('#d0ab66', '#8e6c38', 9, .95, 1); dat(lambda X, Y: .18 * ss(-.2, .15, Y + .9 + .1 * np.sin(X * 2)) - .12, DAT_NAU, y=(-2, 12)); nuoc(((.2, '#2c5a44'), (.8, '#4a8062')), y=(-7, -.6), song=.03)
    wear(box((4.3, 1.7, .10), (0, 1.0, .12), bevel=.02), chat('#a87e52', '#7e5a36', 4, .9, .5)); wear(box((3.8, 1.2, 1.0), (0, 1.1, .65), bevel=0), phen); [tru((x, .36, .15), (x, .36, 1.2), .055, go_, 16) for x in np.linspace(-1.95, 1.95, 6)]; [wear(box((.60, .04, .72), (x, .48, .55), bevel=0), vai('#2c1c10')) for x in (-.78, 0, .78)]; [wear(box((.05, .05, .74), (x + d, .46, .55), bevel=0), go_) for x in (-.78, 0, .78) for d in (-.31, .31)]; [wear(box((.52, .03, .40), (x, .48, .70), bevel=0), dan('#b98f50', '#8f6a34', '#4a3016', .06, .4)) for x in (-1.56, 1.56)]
    doi(cum(mai_la, 2.55, 1.35, 1.10, 1.25, tranh), (0, 1.0, 0)); [cau((x, y, .05), c, 2.3) for x, y, c in ((-2.85, 1.9, 2.55), (2.95, 2.2, 2.7), (2.35, 3.0, 2.3))]; rung([(q.uniform(-7, 7), q.uniform(3.4, 5.5), .5) for _ in range(90)], .75); c = []
    while len(c) < 60:
        x, y = q.uniform(-4, 4), q.uniform(-4.4, -1.3); c.append((x, y))
    ao_sen(c, ((-1.9, -2.4, .42), (-.7, -3.0, .50), (.75, -2.5, .42), (1.85, -3.0, .52), (.1, -1.8, .34), (2.7, -2.0, .40), (-2.8, -1.8, .36))); nang(); return (.0, -10.2, 2.5), (0, 0, .98), 58
def hue():  # Ngọ Môn: nền đài đá, lầu Ngũ Phụng
    dat(lambda X, Y: 0 * X - .05, ((.3, '#b9a98a'), (.7, '#d8caa8'))); da, vua, son, bo = chat('#b0795c', '#7e5440', 3, .9, .5), chat('#ecdfba', '#cdbb8e', 4, .85, .4), paint('#a3261a', .4, .4), chat('#f3e2b4', '#d8bd7c', 5, .7, .3); vang, xanh, toi, lam = chat('#f2b52c', '#b87d14', 3, .45, .3, 0, .4, .5), chat('#3f9460', '#205a3a', 3, .45, .3, 0, .4, .5), vai('#1e130b'), nham(paint('#2f8a5a', .3, .5), .4)
    khoi_ = lambda w, d, x, y, h=1.65: (wear(box((w, d, h), (x, y, h / 2), bevel=.02), da), wear(box((w + .10, d + .10, .12), (x, y, h), bevel=.02), vua), wear(box((w + .10, d + .10, .14), (x, y, .06), bevel=.02), vua)); khoi_(9.6, 1.9, 0, 1.4); [khoi_(1.55, 2.4, s * 4.1, -.2) for s in (-1, 1)]
    for x, w, h in ((0, .84, 1.22), (-1.15, .58, 1.08), (1.15, .58, 1.08)): wear(box((w + .18, .08, h + .10), (x, .43, h / 2), bevel=.01), vua); wear(box((w, .10, h), (x, .42, h / 2), bevel=0), toi)
    [(vom(s * 2.5, 0, .30, .62, .43, vua, .08), vom(s * 2.5, 0, .22, .62, .41, toi, .10), vom(s * 4.1, 0, .34, .66, -1.41, vua, .08), vom(s * 4.1, 0, .25, .66, -1.43, toi, .10)) for s in (-1, 1)]
    def lan(x0, x1, y): n = max(2, round((x1 - x0) / .40)); [wear(box((.09, .09, .34), (x, y, 1.86), bevel=.01), vua) for x in np.linspace(x0, x1, n + 1)]; wear(box((x1 - x0, .06, .05), ((x0 + x1) / 2, y, 2.0), bevel=0), vua); wear(box((x1 - x0, .03, .20), ((x0 + x1) / 2, y, 1.84), bevel=0), lam)
    lan(-3.3, 3.3, .52); [lan(s * 4.1 - .72, s * 4.1 + .72, -1.34) for s in (-1, 1)]
    def lau(x, y, W, D, m, tang):  # lầu cột son, mái chồng
        z = 1.72; [tru((x + a, y - D + .06, z), (x + a, y - D + .06, z + .80), .060, son, 16) for a in np.linspace(-W + .08, W - .08, max(3, round(W / .30)))]; wear(box((2 * W - .2, 2 * D - .3, .80), (x, y + .05, z + .40), bevel=0), chat('#7a2a1a', '#54180e', 3, .6, .2)); [wear(box((.22, .02, .46), (x + a, y - D + .12, z + .30), bevel=0), sang('#ffb85a', .5)) for a in np.linspace(-W * .62, W * .62, max(2, round(W / .45)))]; z += .74
        for t in range(tang): cuoi = t == tang - 1; doi(cum(mai_dao, W + .26 - .30 * t, D + .24 - .22 * t, 0, .62 if cuoi else .40, .20, .04 if cuoi else .58, m, bo), (x, y, z)); z += .52; cuoi or wear(box((2 * (W - .30 * t) - .5, 2 * (D - .2 * t) - .4, .44), (x, y, z), bevel=0), son)
        r = max(.1, W - D); wear(box((2 * r, .10, .12), (x, y, z + .14), bevel=.02), bo); [limb([(x + s * r, y, z + .16), (x + s * (r + .10), y, z + .30), (x + s * r, y, z + .44)], (.05, .035, .008), bo) for s in (-1, 1)]
    lau(0, 1.2, 1.55, .72, vang, 2); [lau(s * 2.72, 1.25, .98, .62, xanh, 2) for s in (-1, 1)]; [lau(s * 4.1, -.55, .66, .60, xanh, 1) for s in (-1, 1)]
    rung([(q.uniform(-9, 9), q.uniform(4.5, 6.5), 1.0) for _ in range(90)], .9); nang(huong_=(-6, -8, 7)); return (1.6, -11.6, 2.7), (.05, 0, 1.75), 50

def quang_nam():  # phố cổ Hội An, đèn lồng treo trước nhà
    go_, ngoi, kinh = go('#6a3e22', '#3a1e0e', (5, 5, .8), .55), chat('#9a5a40', '#5c382a', 3, .9, .6, .35), sang('#ffb04a', .75); [nha_pho(x, w, c, h, 0, ngoi, go_, kinh) for x, w, c, h in ((-1.72, 1.72, 1.36, '#e6ac3e'), (0, 1.72, 1.44, '#efb94a'), (1.72, 1.72, 1.32, '#e2a234'))]
    wear(box((12, 8, .1), (0, -3.6, DAT - .05), bevel=0), chat('#b0a48e', '#80745f', 4, .9, .6)); den = [nham(sang(h, .95), .3) for h in ('#ff2412', '#ffa018', '#ff3a9a', '#2f8cff', '#3fc82a')]
    f = lambda t: V((-2.5 + 5 * t, -1.0, 1.02 - .16 * 4 * t * (1 - t))); limb([f(j / 16) for j in range(17)], [.010] * 17, MUC); [den_long(f(t), r, den[i], DO) for i, (t, r) in enumerate(((.16, .21), (.33, .24), (.50, .27), (.67, .24), (.84, .21)))]
    giay = nham(paint('#e8388a', .6, .1), .3); gieo(hoa(.045, giay, NHUY), [Matrix.Translation((s * 1.72 / 2 + q.gauss(0, .16), -.34 + q.uniform(-.12, .08), .16 + q.gauss(0, .09))) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Rotation(q.uniform(.4, 1.6), 4, 'X') for s in (-1, 1) for _ in range(120)]); nguoi_non((-.62, -.95, DAT), '#f4f1ea', 10, 1.35); nguoi_non((.72, -1.05, DAT), '#7a2a5a', -20, 1.35)
    nang('ngay', (-5, -8, 6)); return (.35, -7.2, .55), (0, 0, .42), 66
def my_khe():  # biển Đà Nẵng: dù trên cát, cầu Rồng phía sau
    bai_bien(1.2); du((-1.25, -.9, .02), 1.0, 1.75, paint('#e0342a', .6, .1), paint('#fff8ee', .6, .1)); ghe_nam((-.55, -1.1, .02), 28, paint('#2f86d0', .6), 1.5); du((2.5, -.2, .02), .85, 1.5, paint('#1f7fd0', .6, .1), paint('#fff8ee', .6, .1)); ghe_nam((3.1, -.6, .02), -30, paint('#e0342a', .6), 1.3)
    y, be, vang = 7.5, chat('#e4e2da', '#b8b6ae', 3, .8, .2), nham(paint('#ffb81c', .30, .5, .25), .5); wear(box((22, .8, .22), (0, y, 1.25), bevel=.03), be); [wear(box((.42, .7, 1.4), (x, y, .5), bevel=.05), be) for x in np.arange(-9, 9.1, 3)]; g = lambda t: V((-6.9 + 11.0 * t, y - .55, 1.35 + 1.15 * abs(math.sin(t * math.pi * 2.5)) ** 1.0 * (1.1 if t < .8 else 1.3)))
    ts = np.linspace(0, 1, 70); limb([g(t) for t in ts], [.10 + .26 * min(1, t * 3.2) for t in ts], vang); [wear(finish(mesh('vay', [tuple(g(t) + V((-.16, 0, .30))), tuple(g(t) + V((.16, 0, .30))), tuple(g(t) + V((-.12, 0, .66))), tuple(g(t) + V((0, .10, .30)))], [(0, 1, 2), (0, 2, 3), (1, 3, 2)]), 0, False), nham(paint('#f08a1a', .4, .4), .4)) for t in np.linspace(.12, .95, 20)]
    d = g(1); wear(ball(.56, d + V((.30, -.05, .28)), (1.25, .8, .85)), vang); wear(ball(.34, d + V((.98, -.05, .16)), (1.35, .85, .62)), vang); wear(ball(.09, d + V((.45, -.50, .52))), paint('#ffffff', .2, .6)); wear(ball(.045, d + V((.49, -.58, .52))), MUC); do_ = paint('#e0341a', .5, .2)
    [limb([d + V((.10, e, .60)), d + V((-.25, e * 1.6, 1.10)), d + V((-.55, e * 1.8, 1.28))], (.08, .055, .012), nham(paint('#fff0c0', .4, .3), .4)) for e in (-.26, .16)]; [limb([d + V((1.30, -.40, .16)), d + V((1.75, -.45, .42)), d + V((2.0, -.42, .30))], (.030, .024, .008), do_)]; [limb([d + V((-.15, -.40, .1 + .16 * i)), d + V((-.65, -.45, .10 + .24 * i))], (.09, .01), do_) for i in range(4)]
    nui_xa(((-6, 5, 1.7), (6.5, 6, 1.5)), '#6f98a8', 14); nang(); return (.5, -9.0, 1.95), (.3, 0, 1.42), 47
def quang_ngai():  # đảo Lý Sơn: rổ tỏi trên ruộng tỏi, núi lửa Thới Lới
    dat(lambda X, Y: .09 * np.sin(Y * 5.2) ** 2 * ss(-3, -1.5, Y) - .05, ((.25, '#d8c49a'), (.7, '#f0e2c0')), y=(-6, 4.4)); nuoc(((.2, '#1a86b0'), (.8, '#3fb0c8')), y=(4.2, 16), z=-.06); la = [nham(paint(h, .5, .15), .35) for h in ('#4f9a3a', '#78b848')]
    [gieo(khom(.42, .018, 6, m), [Matrix.Translation((x + q.uniform(-.06, .06), y, .04)) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Scale(q.uniform(.8, 1.2), 4) for y in np.arange(-.9, 4.2, .604) for x in np.arange(-6, 6, .19) if (int(x * 40) % 2 == i)]) for i, m in enumerate(la)]
    X, Y = np.meshgrid(np.linspace(-1, 1, 200), np.linspace(-1, 1, 120)); r = np.hypot(X, Y); luoi(2.6 + X * 5.2, 9.5 + Y * 3, 2.35 * (1 - ss(.30, 1, r)) - .5 * ss(.26, .02, r) + .22 * (nhieu(X, Y, 3, 4, 3) - .5) - .1, dai(nhieu(X, Y, 3, 5, 5), ((.3, '#4a6f34'), (.6, '#7a9a48'), (.8, '#a08a5e'))), mat_mau(.95, .1, .9, 8))
    def ro(): wear(lathe('ro', [(0, 0, 1), (.78, 0, 1), (1.0, .34), (1.12, .62, 1), (1.05, .62, 1), (.94, .34), (.72, .06), (0, .06, 1)], 72), dan('#d0a058', '#aa7c3a', '#5c3e18', .22, .07, .65)); torus(1.09, .060, (0, 0, .62), m=go('#b08040', '#7a5424', (6, 6, 6), .6))
    cum(ro); th, t = np.meshgrid(np.linspace(0, 2 * math.pi, 145), np.linspace(0, 1, 70)); mui = np.abs(np.cos(th * 3.5)) ** .55; pr = np.interp(t, (0, .04, .16, .32, .46, .58, .70, 1), (.06, .20, .37, .40, .31, .15, .066, .040)) * (1 - .16 * (1 - mui) * np.interp(t, (0, .1, .5, .65), (.6, 1, 1, 0)))
    v = [(pr[i, j] * math.cos(th[i, j]) + .05 * float(ss(.6, 1, t[i, j])), pr[i, j] * math.sin(th[i, j]), t[i, j] * 1.05 - .26) for i in range(70) for j in range(145)]; o_ = [(i, j) for i in range(69) for j in range(144)]  # gieo() không chép màu ở đỉnh nên vân tím, cuống khô là vật liệu riêng của từng mặt
    cu = manh(v, [(i * 145 + j, i * 145 + j + 1, (i + 1) * 145 + j + 1, (i + 1) * 145 + j) for i, j in o_], (chat('#fffaf2', '#ecdcd8', 6, .45, .12, 0, .1, .35), nham(paint('#c9a0bc', .5, .1), .3), nham(paint('#d2bc92', .8), .15)), [2 if i > 47 else 1 if i < 4 or (j % 10 == 0 and i < 34) else 0 for i, j in o_])
    P = [(0, 0, 1.12, .05, 1.1)] + [(.55 * math.cos(a), .55 * math.sin(a), .86, .55, 1.05) for a in np.arange(.2, 6.2, 1.257)] + [(.90 * math.cos(a), .90 * math.sin(a), .66, .95, .95) for a in np.arange(.5, 6.6, .785)]; gieo(cu, [Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.atan2(y, x), 4, 'Z') @ Matrix.Rotation(k, 4, 'Y') @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Scale(c, 4) for x, y, z, k, c in P] + [Matrix.Translation((x, y, .27)) @ Matrix.Rotation(g, 4, 'Z') @ Matrix.Rotation(k, 4, 'Y') @ Matrix.Scale(1.15, 4) for x, y, g, k in ((-1.62, -.75, 2.6, .25), (1.62, -.85, .4, .30))])
    nang(); return (.1, -7.4, 2.6), (.05, 0, .92), 58

# ================= Cạnh 3: Bình Định → Cần Thơ =================
def thap_cham(at, k=1):  # tháp Chăm gạch: thân có trụ ốp, cửa giả, bốn tầng mái thu nhỏ dần
    def f():
        g1, g2, da = chat('#c2623f', '#8a4226', 4, .92, .9, .10), chat('#a8502f', '#743620', 4, .92, .9, .10), chat('#b0a48c', '#7e745e', 4, .9, .6); wear(box((2.5, 2.5, .28), (0, 0, .14), bevel=.02), da); wear(box((2.2, 2.2, .24), (0, 0, .38), bevel=.02), g2); z, a, h = .5, .92, 1.75
        for t in range(4):
            wear(box((2 * a, 2 * a, h), (0, 0, z + h / 2), bevel=.008), g1)
            for m in range(4):
                o = [wear(box((a * .20, .09, h * .94), (x * a, -a - .03, z + h * .47), bevel=.008), g2) for x in (-.88, -.52, .52, .88)]
                if t: o += [vom_(0, z + h * .06, a * .26, h * .42, -a - .05, g2, .10), vom_(0, z + h * .06, a * .15, h * .38, -a - .09, vai('#1c0f08'), .06)]
                quanh(m, o)
            for i, e in enumerate((.10, .17, .09)): wear(box((2 * (a + e), 2 * (a + e), .075), (0, 0, z + h + .03 + .075 * i), bevel=.008), g2 if i % 2 else g1)
            z += h + .24; b = a * .72
            if t < 3: [(wear(box((.24 * a, .24 * a, .30 * a), (x * a * .90, y * a * .90, z + .14 * a), bevel=.01), g1), wear(lathe('chop', [(.13 * a, 0, 1), (.10 * a, .10 * a), (.04 * a, .20 * a), (0, .30 * a)], 12), g2).__setattr__('location', (x * a * .90, y * a * .90, z + .28 * a))) for x in (-1, 1) for y in (-1, 1)]
            a, h = b, h * (.44 if t == 0 else .76)
        wear(lathe('dinh', [(0, 0, 1), (.36, 0, 1), (.40, .10), (.26, .30), (.12, .46), (0, .66)], 24), da).location = (0, 0, z - .04)
        wear(box((.86, .56, 1.25), (0, -1.10, 1.12), bevel=.01), g2); phien(cong([(-.55, 1.72), (.55, 1.72), (.36, 2.10), (0, 2.62), (-.36, 2.10)], 6), -1.12, .52, g1, .01); vom_(0, .5, .26, .82, -1.40, vai('#160c06'), .08); [wear(box((.13, .10, 1.2), (s * .36, -1.38, 1.08), bevel=.01), da) for s in (-1, 1)]; [wear(box((.9, .22, .13), (0, -1.55 - .2 * i, .40 - .13 * i), bevel=.01), da) for i in range(3)]
    return doi(cum(f), at, k=k)
def vom_(*a): bpy.context.view_layer.update(); truoc = set(scene.objects); vom(*a); return moi(truoc)[0]
def binh_dinh():  # tháp Chăm
    dat(lambda X, Y: .5 * np.exp(-((X - .4) ** 2 + Y ** 2) / 14) + .10 * nhieu(X, Y, .8, 4, 4) - .5, CO_); thap_cham((-.85, 0, -.02), 1.0); thap_cham((2.55, 1.9, -.05), .72); rung([(q.uniform(-7, 7), q.uniform(4.5, 6), .1) for _ in range(60)], .6); rung([(x, y, 0) for x, y in ((-3.3, -.2), (-3.0, -.9), (1.25, -.5), (3.9, .5), (-2.6, .8), (1.6, .3))], .32); nui_xa(((-7, 6, 2.4), (6, 7, 2.0)), '#7a9aa8', 14); nang(huong_=(-7, -7, 6)); return (1.3, -12.6, 2.2), (.35, 0, 2.55), 52
def mui_ne():  # đồi cát đỏ, người gánh hàng rong
    X, Y = np.meshgrid(np.linspace(-10, 10, 900), np.linspace(-6, 15, 900)); song_ = lambda y, c, h: c + h * np.sin(y * .48 + .4) + .10 * y; Z = 0 * X
    for c, h, H, trai, phai in ((.55, 1.25, 2.1, 5.5, 2.0), (6.6, 1.0, 2.5, 5.0, 2.2), (-6.5, .9, 2.4, 4.5, 2.4)): d = X - song_(Y, c, h); Z = np.maximum(Z, H * (.42 + .58 * ss(-5, 7, Y)) * np.where(d < 0, np.exp(-(d / trai * 1.7) ** 2), np.maximum(0, 1 - d / phai) ** 1.15))
    n = nhieu(X, Y, .7, 3, 6); gon = np.sin((X * .9 + Y * .35 + .8 * n) * 26) * .5 + .5; Z = Z + .10 * nhieu(X, Y, .6, 3, 3); luoi(X, Y, Z + .012 * gon, dai(nhieu(X, Y, .5, 3, 8) * .7 + gon * .3, ((.2, '#d06a30'), (.55, '#ec9248'), (.85, '#f8b56c'))), mat_mau(.95, .1, .35, 60)); z = lambda x, y: float(Z[np.abs(Y[:, 0] - y).argmin(), np.abs(X[0] - x).argmin()])
    def ganh(): nguoi_non((0, 0, 0), '#7a2a8a', 60, 2.7, 6); limb([(-1.15, 0, .60), (0, 0, .72), (1.15, 0, .60)], (.026, .032, .026), go('#b08040', '#7a5424', (3, 3, 3), .6)); [(wear(lathe('ro', [(0, 0, 1), (.20, 0, 1), (.30, .16, 1), (.27, .16, 1), (0, .10, 1)], 40), dan('#d0a058', '#aa7c3a', '#5c3e18', .10, .04, .65)).__setattr__('location', (s * 1.12, 0, .06)), [limb([(s * 1.12 + .26 * math.cos(a), .26 * math.sin(a), .20), (s * 1.12, 0, .60)], (.007, .007), MUC) for a in np.arange(0, 6.2, 1.57)], gieo(wear(ball(.085, (0, 0, 0)), nham(paint('#f0641c', .4, .3), .4)), [Matrix.Translation((s * 1.12 + x, y, .24)) for x, y in ((-.10, 0), (.10, .03), (0, -.10), (0, .12))])) for s in (-1, 1)]
    doi(cum(ganh), (-1.05, -1.2, z(-1.05, -1.2)), (0, 0, 14), .92); nang(huong_=(-9, -.5, 4.4), manh=4.8); return (-.2, -9.2, 3.0), (.35, 1, 1.35), 48
def khanh_hoa():  # cáp treo vượt vịnh Nha Trang
    nuoc(((.2, '#0f7fae'), (.8, '#2fb4c8')), song=.06, y=(-6, 24)); X, Y = np.meshgrid(np.linspace(-1, 1, 260), np.linspace(-1, 1, 160)); r = np.hypot(X, Y); luoi(3.3 + X * 6.5, 13 + Y * 4.5, 3.4 * (1 - ss(.0, 1, r)) * (.7 + .6 * nhieu(X, Y, 2.2, 4, 3)) - .12, tron(dai(nhieu(X, Y, 5, 5, 5), ((.3, '#2f6a34'), (.6, '#4f8f40'), (.8, '#7fae50'))), '#f0dca8', ss(.90, .95, r)), mat_mau(.95, .1, .9, 6)); trang = nham(paint('#f8f6f0', .6), .3)
    for i in range(12): x = q.uniform(.6, 5.8); h = q.uniform(.35, .8); wear(box((.42, .35, h), (x, 9.3 + q.uniform(0, .7), .10 + h / 2), bevel=.02), trang); wear(box((.48, .41, .06), (x, 9.3 + .3, .12 + h), bevel=.01), chat('#d8623a', '#a8442a', 5, .8, .3))
    def tru_cap(x, y, H, k=1): [limb([(x + a * .55 * k, y + b * .35 * k, 0), (x + a * .13 * k, y, H)], (.045 * k, .035 * k), trang) for a in (-1, 1) for b in (-1, 1)]; [limb([(x + a * (.55 - .42 * t) * k, y - .35 * k * (1 - t), H * t), (x - a * (.55 - .42 * (t + .13)) * k, y - .35 * k * (1 - t - .13), H * (t + .13))], (.018 * k,) * 2, trang) for t in np.arange(0, .85, .13) for a in (-1, 1)]; wear(box((1.0 * k, .20 * k, .12 * k), (x, y, H), bevel=.02), trang)
    tru_cap(2.3, 5.5, 4.2, 1.1); tru_cap(5.4, 11, 4.9, .9); c1 = lambda t: V((-6 + 8.3 * t, 1.0 + 4.5 * t, 3.55 + .75 * t - .50 * 4 * t * (1 - t) * .5)); [limb([c1(t) + V((0, d, 0)) for t in np.linspace(-.2, 1, 12)], [.022] * 12, MUC) for d in (0, .22)]; limb([(2.3, 5.5, 4.3), (3.9, 8.2, 4.35), (5.4, 11, 5.0)], (.02,) * 3, MUC)
    def cabin(at, h, k):
        def f():
            son, kinh = paint(h, .25, .7), paint('#9fd0e4', .06, .9); wear(box((1.7, 1.25, 1.55), (0, 0, 0), bevel=.26), son); wear(box((1.38, 1.29, .78), (0, 0, .18), bevel=.10), kinh); wear(box((1.74, .92, .78), (0, 0, .18), bevel=.10), kinh); wear(box((.09, 1.32, 1.0), (0, 0, .14), bevel=.02), son); wear(box((1.5, 1.05, .12), (0, 0, .82), bevel=.04), trang); wear(box((1.72, 1.28, .10), (0, 0, -.40), bevel=.03), trang)
            limb([(0, 0, .8), (0, 0, 1.35), (.16, 0, 1.75)], (.055, .055, .05), THEP); wear(box((.60, .16, .16), (.16, 0, 1.80), bevel=.04), THEP_DEN)
        doi(cum(f), at, (0, 0, 24), k)
    p = c1(.60); cabin(p - V((.14, 0, 1.78)), '#e02a20', 1.0); p = c1(.96); cabin(p + V((-.3, 0, -1.10)), '#f0b41e', .62); p = V((4.4, 9.2, 4.6)); cabin(p - V((0, 0, 1.0)), '#2478d0', .55)
    nang(); return (-.6, -8.2, 2.7), (-.05, 1, 2.45), 50
def thong(at, cao):  # thông: dáng tháp nhọn, tầng cành ngang, túm lá kim
    at = V(at); limb([at, at + V((0, 0, cao * .5)), at + V((0, 0, cao))], (.030 * cao, .022 * cao, .005 * cao), go('#9a6a48', '#5a3a26', (4, 4, 2), .9)); M = [[], [], []]
    for t in np.linspace(.24, .99, 15):
        n = max(3, round(13 * (1.05 - t))); lech = q.uniform(0, 6)
        for i in range(n):
            a = lech + 2 * math.pi * i / n
            for s in ((.35, .68, 1) if t < .8 else (.6, 1)): r = .235 * cao * (1.03 - t) * s; M[q.randrange(3)].append(Matrix.Translation(at + V((r * math.cos(a), r * math.sin(a), cao * t - .30 * r))) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Diagonal((*(q.uniform(.8, 1.1) * (1.25 - .7 * t),) * 2, .62 * (1.25 - .6 * t), 1)))
    for h, m in zip(('#3f7a44', '#5a9650', '#7ab05c'), M): gieo(bui(.066 * cao, 60, vai(h), .07, 1.25), m)
def lam_dong():  # rừng thông bên hồ, cẩm tú cầu
    nuoc(((.2, '#4f8a9a'), (.8, '#8fbcc2')), song=.025, y=(-1.6, 9)); dat(lambda X, Y: .55 * ss(.2, 1.4, np.abs(X + .2 * np.sin(Y)) - 1.5 + .14 * Y) + .10 * nhieu(X, Y, .9, 4, 3) - .14, CO_, y=(-5, 9)); dat(lambda X, Y: .30 * ss(-1.0, -1.9, Y) - .12, CO_, y=(-5, -.8)); [thong((x, y, .3), c) for x, y, c in ((-2.5, .7, 4.3), (-3.5, 2.0, 4.6), (-1.95, 2.9, 3.6), (2.5, .9, 4.5), (3.5, 2.2, 4.3), (1.95, 3.4, 3.4), (-4.4, .5, 4.0), (4.5, .7, 4.0))]
    X, Y = np.meshgrid(np.linspace(-14, 14, 200), np.linspace(9, 10, 3)); [luoi(X, Y * 0 + y, (Y - 9) * (h + .9 * nhieu(X, X * 0, .35, 4, i)) - .1, np.zeros((*X.shape, 3)), vai(c)) for i, (y, h, c) in enumerate(((9, 1.0, '#8fb09a'), (11, 1.9, '#aec6c0'), (13, 2.7, '#c8d8da')))]
    for h, c in (('#5a78e0', ((-1.9, -2.1), (.95, -2.3), (2.6, -1.9))), ('#a078e0', ((-1.05, -2.4), (1.8, -2.35), (-3.3, -2.0))), ('#f08ac0', ((-2.7, -2.45), (.05, -2.55), (3.4, -2.4)))):
        for x, y in c: gieo(hoa(.075, vai(mix(h, '#ffffff', q.uniform(.6, .95))), vai('#f6f0d0')), [huong(V((x, y, .52)) + d * .36, d, q.uniform(0, 6), q.uniform(.8, 1.15)) for d in [V((q.gauss(0, 1), q.gauss(-.3, 1), q.gauss(.4, .8))).normalized() for _ in range(105)]]); gieo(la_cay(.40, .14, nham(paint('#3f8a3a', .5, .1), .3)), [huong((x, y, .26), (math.cos(a), math.sin(a), .25), 0, 1) for a in np.arange(0, 6.2, .7)])
    ghe((.15, 1.3, .0), 8, 1.3, ('#a8482a', '#6e2c18'), ('#f1ead8',)); nang('suong', (-6, -5, 7), 3.6); return (0, -9.2, 2.3), (0, 1, 1.72), 52
def thot_not(at, cao, k=1):  # cây thốt nốt: thân thẳng, tán tròn lá quạt
    at = V(at); limb([at, at + V((.03, 0, cao * .5)), at + V((0, 0, cao))], (.15 * k, .105 * k, .10 * k), go('#5e4a3a', '#32261c', (3, 3, 9), .9)); v, f = [(0, 0, 0)], []; n = 17
    for i in range(n): a = (i / (n - 1) - .5) * 4.3; b = 2.15 / (n - 1); j = len(v); v += [(.62 * math.cos(a - b), .62 * math.sin(a - b), .02), (1.0 * math.cos(a), 1.0 * math.sin(a), -.10), (.62 * math.cos(a + b), .62 * math.sin(a + b), .02), (.60 * math.cos(a), .60 * math.sin(a), .10)]; f += [(0, j, j + 3), (0, j + 3, j + 2), (j, j + 1, j + 3), (j + 3, j + 1, j + 2)]
    c = at + V((0, 0, cao + .15 * k))
    for i, h in enumerate(('#3f7434', '#5a9444', '#2c5a2a')): o = manh(v, f, (nham(paint(h, .55, .1), .3),), [0] * len(f)); gieo(o, [Matrix.Translation(c + d * q.uniform(.30, .62) * k) @ d.to_track_quat('X', 'Z').to_matrix().to_4x4() @ Matrix.Rotation(q.uniform(-1.2, 1.2), 4, 'X') @ Matrix.Scale(q.uniform(.55, .75) * k, 4) for d in [V((q.gauss(0, 1), q.gauss(0, 1), q.gauss(.25, .8))).normalized() for _ in range(19)]])
    gieo(wear(ball(.12 * k, (0, 0, 0)), nham(paint('#2a1a1e', .3, .4), .4)), [Matrix.Translation(c + V((.30 * k * math.cos(a), .30 * k * math.sin(a), -.28 * k))) for a in np.arange(0, 6.2, .9)])
def an_giang():  # hàng thốt nốt trên đồng lúa lúc hoàng hôn
    X, Y = np.meshgrid(np.linspace(-10, 10, 500), np.linspace(-6, 14, 500)); o = np.minimum(np.abs((X + .15 * Y) / 3.4 % 1 - .5) * 3.4, np.abs(Y / 2.6 % 1 - .5) * 2.6); bo = 1 - ss(.10, .22, o); ng = (np.floor((X + .15 * Y) / 3.4 + .5) + np.floor(Y / 2.6 + .5)) % 2; luoi(X, Y, .14 * bo + .02 * nhieu(X, Y * 2, 2, 3, 1) - .05, np.dstack((tron(dai(nhieu(X, Y, 1, 4, 2), ((.2, '#6e8f34'), (.8, '#a8b84a'))), '#5a6e2c', bo) * np.where((ng == 0) & (bo < .5), .55, 1)[..., None], ((ng == 0) & (bo < .4)) * 1.0)), mat_mau(.9, .3, .3, 30, .05))
    c = [(q.uniform(-7, 7), q.uniform(-4.5, 8)) for _ in range(9000)]; c = [p for p in c if (math.floor((p[0] + .15 * p[1]) / 3.4 + .5) + math.floor(p[1] / 2.6 + .5)) % 2 == 1]; [gieo(khom(.30, .016, 6, vai(h)), [Matrix.Translation((x, y, 0)) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Scale(q.uniform(.8, 1.2), 4) for x, y in c[i::2]]) for i, h in enumerate(('#86b03c', '#c8c04e'))]
    [thot_not((x, y, 0), c, k) for x, y, c, k in ((-1.9, .4, 3.0, 1.22), (.75, 1.6, 3.5, 1.15), (3.0, .9, 2.8, 1.15), (-4.0, 3.2, 3.2, 1.0), (5.0, 4.0, 3.2, 1.0), (2.2, 5.5, 3.3, .95))]; trau((-.45, -1.7, .05), 24, 1.75); nui_xa(((-6, 7, 1.7), (5, 8, 2.1)), '#a88aa0', 13); nang('chieu'); return (.1, -10.4, 1.9), (.35, 0, 1.92), 55, 'chieu'
def can_tho():  # chợ nổi Cái Răng: ghe chất trái cây, cây bẹo
    nuoc(((.2, '#8a6e44'), (.8, '#b8965e')), song=.07); go_ = go('#b88a54', '#86602f', (.8, 8, 3), .7); dua_, khom_, cam_, la = chat('#3f8a34', '#1f5a24', 9, .4, .1, .12, .3), chat('#e8a02a', '#b86e14', 16, .6, .9), nham(paint('#f08a1e', .45, .3), .4), nham(paint('#5a9a3a', .5, .1), .3)
    def ghe_cho(at, goc, k, mau, hang, ao, beo):
        def f():
            vo(1.7, .58, .50, .70, go(*mau, (.8, 6, 6), .5), go_); do_ = paint('#c8281a', .5, .2); [limb([(1.7 * a, s * (.58 * (1 - abs(a) ** 2.5) ** .8 + .012), .50 * (1 + .70 * abs(a) ** 2.6) - .07) for a in np.linspace(.35, .985, 14)], [.085] * 14, do_) for s in (-1, 1)]; [(wear(ball(.13, (1.18, s * .36, .47), (1.2, .30, 1)), paint('#ffffff', .4)), wear(ball(.065, (1.20, s * .405, .47), (1, .35, 1)), MUC)) for s in (-1, 1)]
            m, r, kz = hang; P = [(x + q.uniform(-.03, .03), y + q.uniform(-.03, .03), .42 + r + r * 1.5 * t) for t in range(4) for x in np.arange(-.62 + .16 * t, .86 - .16 * t, r * 2.05) for y in np.arange(-.34 + .10 * t, .36 - .10 * t, r * 2.05)]; gieo(wear(ball(r, (0, 0, 0), (1, 1, kz)), m), [Matrix.Translation(p) @ Matrix.Rotation(q.uniform(0, 6), 4, 'Z') @ Matrix.Rotation(q.uniform(-.4, .4), 4, 'X') for p in P])
            if m is khom_: gieo(khom(.26, .030, 7, la), [Matrix.Translation(V(p) + V((0, 0, r * kz * .8))) for p in P[len(P) // 3:]])
            nguoi_non((-1.12, 0, .36), ao, 70, 2.3)
            if beo: tru((.98, 0, .4), (1.06, 0, 2.75), .030, go('#c8a860', '#94763a', (3, 3, 1), .6), 12); limb([(1.06, 0, 2.70), (1.55, -.05, 2.58)], (.022, .018), go_); [(limb([(x, -.03, 2.62), (x, -.03, z + .1)], (.006, .006), MUC), wear(ball(.15, (x, -.03, z), (1, 1, kz_)), m_)) for x, z, m_, kz_ in ((1.10, 2.16, khom_, 1.35), (1.36, 2.26, dua_, 1.1), (1.55, 2.18, cam_, .95))]
        doi(cum(f), at, (0, 0, goc), k)
    ghe_cho((-.35, -1.1, -.10), 12, 1.22, ('#a8402a', '#6e2618'), (dua_, .165, .95), '#2a5fae', True); ghe_cho((1.0, 2.0, -.08), 190, 1.10, ('#2f74a8', '#1c4a72'), (khom_, .13, 1.35), '#a02a6a', False); ghe_cho((-3.4, 4.6, -.08), 10, .95, ('#7a5230', '#4a2e18'), (cam_, .13, 1), '#c0392b', True)
    [wear(box((1.5, 1.2, .85), (x, 11, .5), bevel=.02), chat(h, mix(h, '#6a5a40', .7), 3, .9, .3)) for x, h in ((-7, '#c8b48a'), (-5, '#8fb0b8'), (-3, '#d8a878'), (-1, '#c8b48a'), (1, '#9ab88a'), (3, '#d8a878'), (5, '#8fb0b8'), (7, '#c8b48a'))]; [wear(box((1.7, 1.5, .10), (x, 11, 1.0), (.25, 0, 0), .01), chat('#9a6a50', '#6e4a38', 4, .9, .4)) for x in range(-7, 8, 2)]; rung([(q.uniform(-10, 10), q.uniform(12, 13), 1.0) for _ in range(80)], .9); nang(); return (.0, -9.6, 3.0), (.05, 0, .95), 57

# ================= Cạnh 4: Phú Quốc → TP. Hồ Chí Minh =================
def phu_quoc():  # dừa nghiêng, võng, biển hoàng hôn
    bai_bien(2.4); dua_that((-2.05, .3, .02), 3.9, (.20, .05), 1.0); dua_that((2.45, .8, .02), 3.4, (-.17, .04), .92); a, b = V((-1.85, .32, 1.35)), V((2.30, .78, 1.28)); U, V_ = np.meshgrid(np.linspace(0, 1, 200), np.linspace(-1, 1, 50)); T = .16 + .68 * U; bung = np.sin(math.pi * U) ** .55
    luoi(a.x + (b.x - a.x) * T, a.y + (b.y - a.y) * T + V_ * .44 * bung, a.z + (b.z - a.z) * T - .85 * np.sin(math.pi * T) ** 1.1 + .26 * V_ ** 2 * bung, np.array([lin(rgb(h)) for h in ('#f4ead2', '#c8402c', '#f4ead2', '#2b7a86')])[(np.floor((V_ + 1) * 5.99).astype(int)) % 4], mat_mau(.9, .1, .5, 70)); day_ = vai('#e8d8b4'); [limb([p, p.lerp(o, .18) + V((0, e, -.24))], (.012, .009), day_) for p, o in ((a, b), (b, a)) for e in (-.12, 0, .12)]
    mt = sang('#fff2c0', 6); wear(ball(1.05, (.7, 60, 7.5)), mt); nui_xa(((-9, 5, 1.0),), '#8a7a94', 18); sao_bien((-.2, -2.2, .06), .24, '#d8602c', 20); nang('chieu'); return (.1, -8.8, 1.6), (.15, 1, 1.95), 46, 'chieu'
def quang_ninh():  # vịnh Hạ Long: thuyền buồm nâu
    nuoc(((.2, '#1f7f78'), (.8, '#46a898')), song=.06); thuyen_buom((-.1, -.6, -.08), 14, 1.95); [nui_voi((x, y, -.1), r, h, s, 1.9) for x, y, r, h, s in ((-3.9, 4.6, 1.8, 4.2, 6), (4.0, 5.6, 2.0, 4.8, 14), (.9, 9.8, 1.7, 3.2, 22), (-7.6, 8.5, 2.2, 4.4, 30), (8.4, 9, 2.2, 4.0, 38))]; nang(); return (.2, -9.8, 2.2), (.05, 0, 1.45), 56
def hai_phong():  # Nhà hát lớn, hoa phượng đỏ
    dat(lambda X, Y: 0 * X, ((.3, '#b8ac9a'), (.7, '#d2c8b4'))); vang, trang, mai_, kinh = chat('#f2c45a', '#d29c34', 2.4, .9, .4), chat('#fbf6e8', '#dcd2ba', 4, .8, .3), chat('#8a8f96', '#5c6068', 4, .7, .4), paint('#3a5a70', .10, .8); y = 1.0
    wear(box((6.6, 2, 2.5), (0, y + 1, 1.25), bevel=.01), vang); wear(box((3.5, 2.3, 2.75), (0, y + .86, 1.37), bevel=.01), vang); [wear(box((w, 2.5, .10), (0, y + .84, z), bevel=.02), trang) for w, z in ((6.8, .08), (6.75, 1.32), (6.8, 2.52), (3.7, 2.80))]
    [(vom(x, .15, .23, .68, yy, trang, .06), vom(x, .15, .17, .66, yy - .03, kinh, .06), vom(x, 1.45, .23, .62, yy, trang, .06), vom(x, 1.45, .17, .60, yy - .03, kinh, .06)) for x, yy in [(x, y - .30) for x in (-1.05, 0, 1.05)] + [(s * x, y - .01) for s in (-1, 1) for x in (2.15, 2.85)]]; [tru((x, y - .42, .1), (x, y - .42, 2.75), .085, trang, 20) for x in (-1.58, -.53, .53, 1.58)]; [tru((x, y - .10, .1), (x, y - .10, 2.5), .055, trang, 16) for x in (-3.2, -2.5, -1.85, 1.85, 2.5, 3.2)]
    phien([(-1.85, 2.84), (1.85, 2.84), (1.55, 3.12)] + [(1.25 * math.cos(a), 3.10 + .75 * math.sin(a)) for a in np.linspace(.1, math.pi - .1, 20)] + [(-1.55, 3.12)], y - .22, .35, trang, .01); phien([(1.02 * math.cos(a), 3.06 + .60 * math.sin(a)) for a in np.linspace(0, math.pi, 24)], y - .42, .06, vang, 0); tru((0, y - .40, 3.34), (0, y - .50, 3.34), .23, trang, 40); tru((0, y - .49, 3.34), (0, y - .52, 3.34), .18, paint('#fffef6', .4), 40); [limb([(0, y - .53, 3.34), (a, y - .53, 3.34 + b)], (.018, .010), MUC) for a, b in ((.09, .04), (0, .15))]
    [wear(finish(mesh('mai', [(s * a, b, c) for a, b, c in ((1.75, y, 2.56), (3.4, y, 2.56), (3.0, y + .6, 3.15), (1.75, y + .6, 3.15), (1.75, y + 2, 2.56), (3.4, y + 2, 2.56))], [(0, 1, 2, 3), (1, 5, 2), (3, 2, 5, 4)]), 0, False), mai_) for s in (-1, 1)]; [wear(box((3.6 - .4 * i, .24, .10), (0, y - .55 - .22 * i, .20 - .07 * i), bevel=.01), trang) for i in range(3)]
    do_ = ('#f0381c', '#ff5a2a', '#d8240e'); [(cay_hoa((x, yy, 0), .98, .13, 4, do_, .13, 3, ('#7a5e48', '#4a3626'), (h, 0, 1), 1.05)) for x, yy, h in ((-3.15, -1.5, .06), (3.25, -1.3, -.06))]; gieo(hoa(.075, vai('#e83a1c'), NHUY), [Matrix.Translation((q.uniform(-4, 4), q.uniform(-2.6, .2), .03)) for _ in range(90)]); nang(huong_=(-4, -9, 7)); return (.2, -10.6, 2.0), (.05, 0, 1.92), 50
def ha_noi():  # Chùa Một Cột giữa hồ sen
    go_, go2, vua, da, ngoi, lot = go('#8a5a38', '#4e3018', (5, 5, 1.2), .6), go('#9a6440', '#5a3820', (1.2, 5, 5), .6), chat('#f6f2e8', '#cfc8b6', 2.2, .9, .4), chat('#c8c2b4', '#968f80', 2.6, .9, .6), chat('#b8704e', '#7e4630', 4, .85, .5, .30), go('#4a2e1c', '#2a180c', (5, 5, 1), .7); nuoc(((.2, '#2f5a3a'), (.8, '#4f7f52')), y=(-9, 4.6), song=.02)
    wear(box((60, 9, .5), (0, 9.2, .30), bevel=0), chat('#7fa84a', '#567a32', 1.6, .95, .6)); [cay_to((x, y, .4), c, r) for x, y, c, r in ((-5.2, 8.5, 2.6, 2.3), (4.4, 8.2, 2.8, 2.4), (-.6, 11.5, 2.6, 2.4), (8.8, 10, 3, 2.6), (-9.4, 10, 3, 2.6))]; rung([(x, 5.8, .6) for x in np.arange(-8, 9, .6)], .5)
    tru((0, 0, -.5), (0, 0, 2.05), .60, da, 64)
    for i in range(8): d = V((math.cos(i * math.pi / 4 + math.pi / 8), math.sin(i * math.pi / 4 + math.pi / 8), 0)); limb([d * .56 + V((0, 0, .72)), d * .86 + V((0, 0, .92)), d * 1.18 + V((0, 0, 1.36)), d * 1.42 + V((0, 0, 2.02))], (.105, .11, .11, .10), go_); tru(d * .55 + V((0, 0, 1.42)), d * 1.54 + V((0, 0, 1.42)), .075, go2, 14); tru(d * 1.42 + V((0, 0, 1.18)), d * 1.42 + V((0, 0, 2.1)), .085, go_, 16)
    z, S_ = 2.21, 1.62; wear(box((2 * S_, 2 * S_, .13), (0, 0, z - .065), bevel=.015), go2)
    for k in range(4):  # lan can, cột hiên, vách
        quanh(k, [wear(box((2 * S_ + .1, .12, .16), (0, -S_, z - .13), bevel=.01), go_)] + [tru((x, -S_ + .06, z), (x, -S_ + .06, z + .36), .016, go_, 8) for x in np.linspace(-S_ + .06, S_ - .06, 23)] + [wear(box((2 * S_, .06, .05), (0, -S_ + .06, z + h), bevel=.008), go2) for h in (.05, .38)] + [tru((x, -S_ + .10, z), (x, -S_ + .10, z + 1.42), .075, go_, 24) for x in (-S_ + .10, -.55, .55)] + [wear(box((2 * S_ - .1, .07, .14), (0, -S_ + .10, z + 1.28), bevel=.01), go2)] + [wear(box((.96, .05, 1.02), (x, -1.13, z + .54), bevel=.006), go2) for x in (-.66, .66)])
    wear(box((2.2, 2.2, 1.35), (0, 0, z + .67), bevel=0), chat('#4a2a18', '#2a160c', 3, .8, .2)); wear(box((.40, .02, .86), (0, -1.13, z + .50), bevel=0), sang('#f09a3e', .9)); wear(box((1.02, .05, .30), (0, -S_ + .02, z + 1.06), bevel=.012), SON_DO); chu('蓮花臺', (0, -S_ - .012, z + 1.06), .23, VANG_, font='msyh.ttc', day=.006); [den_long((x, -S_ - .02, z + 1.24), .13, nham(sang('#ff4a28', .9), .4), VANG_) for x in (-1.05, 1.05)]
    W, H1, z1, lui, cong_ = 2.30, .66, z + 1.30, 1.02, .62; w1 = W - lui; A = lambda v: W - v * lui; g = lambda x, v: V((x, -A(v), z1 + H1 * v ** 1.25 + cong_ * min(1, abs(x) / A(v)) ** 4.2 * (1 - v) ** 1.7))  # bốn diềm cong vút góc
    for k in range(4):
        lop(g, A, 1.24, ngoi, lot, math.pi / 2 * k); goc = [g(A(v) * .999, v) + V((0, 0, .07)) for v in np.linspace(0, 1, 9)]; h = V((1, -1, 0)).normalized()
        quanh(k, [limb([g(u * W, 0) + V((0, -.01, -.03)) for u in np.linspace(-1, 1, 25)], [.045] * 25, go_), limb(goc, [.075] * 9, vua), limb([goc[1], goc[0], goc[0] + h * .16 + V((0, 0, .14)), goc[0] + h * .16 + V((0, 0, .36)), goc[0] + h * .04 + V((0, 0, .46))], (.075, .080, .065, .045, .012), vua)])
    zt, H2, L = z1 + H1 - .02, 1.12, w1 + .16; g2 = lambda y, v: V((y, -(w1 + .10) * (1 - v), zt + H2 * (.35 * v + .65 * v ** 1.5))); [lop(g2, lambda v: L, 1.70, ngoi, lot, s * math.pi / 2) for s in (1, -1)]
    for s in (-1, 1):  # đầu hồi: vách gỗ, bờ chảy trắng
        vien = [(g2(0, v).y, g2(0, v).z) for v in np.linspace(0, 1, 12)]; phien([(a * .97, b) for a, b in vien + [(-a, b) for a, b in reversed(vien[:-1])]], s * (L - .14), .04, go2, 0); [limb([V((e * a, s * L, b + .05)) for a, b in vien], [.075] * 12, vua) for e in (-1, 1)]; tru((0, s * (L - .05), zt + .40), (0, s * (L - .13), zt + .40), .20, vua, 40, .01); [limb([(e * .12, s * (L - .05), zt + .32), (e * .40, s * (L - .05), zt + .22), (e * .62, s * (L - .05), zt + .30)], (.05, .04, .015), vua) for e in (-1, 1)]
    zn = zt + H2 + .08; wear(box((.17, 2 * L + .1, .24), (0, 0, zn), bevel=.03), vua)
    for s in (-1, 1): limb([(0, s * (.24 + .115 * i), zn + .20 + .11 * math.sin(i * 1.25)) for i in range(10)], [.050, .062, .068, .066, .062, .056, .050, .042, .032, .014], vua); wear(ball(.095, (0, s * .22, zn + .30), (.8, 1.25, .9)), vua); limb([(0, s * L, zn + .08), (0, s * (L + .13), zn + .26), (0, s * (L + .02), zn + .46)], (.09, .06, .012), vua)
    tru((-.04, 0, zn + .34), (.04, 0, zn + .34), .13, VANG_, 40, .01); [phien([(-1.70, 2.45), (-2.15, 2.45), (-5.0, .75), (-5.5, .75), (-5.5, -.3), (-1.70, -.3)], y, .22, vua, .015) for y in (-.86, .86)]; c = []
    while len(c) < 70:
        x, y = q.uniform(-4.4, 4.8), q.uniform(-4.6, 3)
        if math.hypot(x, y) > 1.1 and not (x < -1.4 and abs(y) < 1.2): c.append((x, y))
    ao_sen(c, ((-2.2, -2.6, .42), (-1.1, -3.3, .46), (1.3, -2.8, .42), (2.4, -3.3, .50), (.2, -3.5, .36), (3.0, -1.8, .40)), .30); nang(huong_=(-5, -8, 7), manh=4.8); return (3.0, -11.4, 2.7), (.05, 0, 2.95), 47
def tp_hcm():  # chợ Bến Thành trước dãy nhà cao tầng
    dat(lambda X, Y: 0 * X, ((.3, '#6a6e74'), (.7, '#858a90'))); wear(box((14, 2.2, .10), (0, -.2, .05), bevel=.02), chat('#d8cfba', '#b0a68e', 4, .9, .3)); kem, trang, ngoi, toi, go_ = chat('#f6dfa4', '#dcbc74', 2.6, .9, .4), chat('#fdf8ea', '#ded4bc', 4, .85, .3), chat('#c4583a', '#8e3a26', 4, .85, .5, .25), vai('#2a1c12'), go('#7a4426', '#4a2614', (5, 5, 1), .6); y = .7
    wear(box((8.6, 1.9, 1.05), (0, y + 1.0, .55), bevel=.01), kem); [doi(cum(mai_ngoi, x0 / .5, int(3.35 / (.172 * .5)), 13, 0, 0, math.radians(30), ngoi, go_), (0, y - .22, 1.02), k=.5) for x0 in (-4.4, 1.05)]; [vom(x, .10, .17, .44, y + .03, toi, .05) for s in (-1, 1) for x in (s * 1.6, s * 2.15, s * 2.7, s * 3.25, s * 3.8)]; wear(box((8.7, .08, .07), (0, y - .01, .98), bevel=.01), trang)
    wear(box((2.1, 1.5, 1.75), (0, y + .30, .87), bevel=.015), kem); wear(box((2.3, 1.7, .12), (0, y + .30, 1.75), bevel=.02), trang); vom(0, .10, .44, .72, y - .46, trang, .06); vom(0, .10, .36, .70, y - .49, toi, .06); [vom(s * .78, .10, .15, .60, y - .46, toi, .06) for s in (-1, 1)]
    z = 1.8; wear(box((1.34, 1.2, 1.75), (0, y + .30, z + .87), bevel=.015), kem); [wear(box((.13, .06, 1.7), (s * .60, y - .31, z + .87), bevel=.01), trang) for s in (-1, 1)]; [wear(box((.13, .05, .34), (x, y - .31, z + .28), bevel=0), toi) for x in (-.36, -.12, .12, .36)]
    for m in (0, 1): c = [tru((0, -.60, 0), (0, -.66, 0), .46, trang, 64, .01), torus(.44, .035, (0, -.66, 0), (90, 0, 0), toi), tru((0, -.655, 0), (0, -.672, 0), .40, paint('#fffef6', .4), 64)] + [wear(box((.03, .02, .08), (.33 * math.sin(a), -.675, .33 * math.cos(a)), (0, a, 0), 0), MUC) for a in np.arange(0, 6.2, math.pi / 6)] + [limb([(0, -.69, 0), (dx, -.69, dz)], (.030, .012), MUC) for dx, dz in ((.16, .10), (-.05, .28))]; quanh(m, c); doi(c, (0, y + .30, z + 1.08))
    wear(box((1.5, 1.36, .10), (0, y + .30, z + 1.76), bevel=.02), trang); doi(cum(mai_dao, 1.10, 1.02, 0, .80, .10, .04, ngoi, trang, False), (0, y + .30, z + 1.80)); limb([(0, y + .30, z + 2.55), (0, y + .30, z + 3.1)], (.05, .012), go_)
    def cao_oc(x, yy, w, h, c1, c2):  # nhà cao tầng: ô kính theo tầng
        X, Zc = np.meshgrid(np.linspace(0, 1, 120), np.linspace(0, 1, 260)); o = ((X * w * 5 % 1 < .82) & (Zc * h * 4 % 1 < .74)) * 1.0; ngau = np.random.RandomState(int(abs(x) * 10)).rand(64)[(np.floor(X * w * 5) * 7 + np.floor(Zc * h * 4) * 13).astype(int) % 64]; C = tron(tron(np.zeros((*X.shape, 3)), c2, np.ones(X.shape)), c1, o * (.65 + .35 * ngau)); luoi(x + (X - .5) * w, 0 * X + yy, Zc * h, C, mat_mau(.25, .6)); wear(box((w, w, h), (x, yy + w / 2 + .02, h / 2), bevel=0), nham(paint(c2, .5), .3))
    [cao_oc(*a) for a in ((-6.4, 9, 1.7, 5.0, '#8fb8d0', '#c8d4dc'), (-4.2, 10, 1.6, 6.8, '#6fa4c8', '#a8c0d0'), (-2.5, 11, 1.4, 5.4, '#9ac0d4', '#d0d8dc'), (2.7, 9.5, 1.6, 5.0, '#7fb0d0', '#c0ccd4'), (6.9, 10, 1.8, 6.0, '#8fb8d0', '#c8d4dc'))]
    for i, (w, h0, h1) in enumerate(((1.75, 0, 5.2), (1.45, 5.2, 7.0), (1.10, 7.0, 8.2), (.70, 8.2, 9.0))): truoc = set(scene.objects); cao_oc(4.7, 10, w, h1 - h0, '#5a9cd0', '#9cc0d8'); doi(moi(truoc), (0, 0, h0))
    limb([(4.7, 10.4, 9), (4.7, 10.4, 10.4)], (.10, .02), THEP); rung([(s * x, .2, .15) for s in (-1, 1) for x in (4.6, 5.0, 5.4)], .32); [wear(box((.7, .06, .012), (x, -2.2, .01), bevel=0), paint('#ffffff', .6)) for x in np.arange(-6, 6.1, 1.4)]
    for x, h, g in ((-2.3, '#d8281e', 0), (2.4, '#1f6fd0', 0)): xe_may((x, -1.75, 0), h, g)
    nang(huong_=(-5, -8, 7)); return (.5, -10.6, 2.1), (.05, 0, 2.12), 52
def xe_may(at, h, goc=0, k=1.3):  # xe máy có người lái
    def f():
        son, lop_ = paint(h, .3, .6), paint('#1a1a1c', .7); [(torus(.17, .045, (s * .36, 0, .20), (90, 0, 0), lop_), tru((s * .36, -.03, .20), (s * .36, .03, .20), .08, THEP, 16)) for s in (-1, 1)]; limb([(-.42, 0, .42), (-.12, 0, .40), (.08, 0, .26), (.22, 0, .30), (.32, 0, .60)], (.075, .085, .06, .055, .05), son); wear(box((.42, .15, .06), (-.18, 0, .51), bevel=.025), lop_); limb([(.30, -.17, .66), (.32, 0, .62), (.30, .17, .66)], (.018,) * 3, THEP); wear(ball(.05, (.38, 0, .55)), paint('#fff6d0', .2, .6))
        ao = vai(mix(h, '#ffffff', .55)); limb([(-.12, 0, .54), (-.10, 0, .74), (-.06, 0, .92)], (.10, .12, .09), ao); wear(ball(.115, (-.04, 0, 1.06)), son); wear(ball(.080, (.03, 0, 1.03), (.8, .9, .8)), vai('#d99c6c')); [limb([(-.06, s * .10, .88), (.10, s * .16, .74), (.28, s * .15, .68)], (.042, .036, .03), ao) for s in (-1, 1)]; [limb([(-.10, s * .07, .54), (.12, s * .11, .50), (.10, s * .10, .22)], (.06, .052, .045), vai('#2a3040')) for s in (-1, 1)]
    return doi(cum(f), at, (0, 0, goc), k)

# ================= Cơ hội, Thuế: đồ vật trên mặt bàn, xuất cả hai cỡ =================
def ban_do(m): wear(box((30, 30, .2), (0, 0, -.1), bevel=0), m); sky('#ffeedd', .50); lamp('AREA', (-4, 3.5, 7), (0, 0, 0), 640, (1, .94, .84), 2.4); lamp('AREA', (4.5, -5, 5), (0, 0, 0), 260, (.92, .95, 1), 4)
def xu_co(at, r=.52, rot=(0, 0, 0)):  # đồng tiền cổ lỗ vuông
    def f(): v = VANG(); khoi_x = khoet(tru((0, 0, 0), (0, 0, .09), r, v, 72, .02), wear(box((r * .52, r * .52, .5), (0, 0, 0), bevel=0), v)); torus(r * .90, .030, (0, 0, .09), m=v); [wear(box((r * .62, .045, .05), (0, 0, .085), bevel=.01), v).__setattr__('matrix_world', Matrix.Rotation(math.pi / 2 * k, 4, 'Z') @ Matrix.Translation((0, r * .29, .085))) for k in range(4)]; [chu(c, (r * .60 * math.sin(a), r * .60 * math.cos(a), .095), r * .34, paint('#8a5a10', .4, .2, .6), (0, 0, 0), 'msyh.ttc', .008) for c, a in zip('福祿壽財', (0, math.pi / 2, math.pi, -math.pi / 2))]
    return doi(cum(f), at, rot)
def co_hoi():  # phong lì xì và đồng xu dấu hỏi
    ban_do(chat('#f0c25a', '#d89a30', .8, .55, .25, 0, .2, .4)); do_, sam = nham(chat('#e0281c', '#c01a14', 2, .5, .15), .3), paint('#a81410', .5, .2); v = VANG()
    def bao():
        wear(box((2.3, 3.3, .10), (0, 0, .05), bevel=.04), do_); wear(finish(mesh('nap', [(-1.13, 1.63, .11), (1.13, 1.63, .11), (1.13, 1.25, .11), (0, .45, .15), (-1.13, 1.25, .11)], [(0, 1, 2, 3, 4)]), 0, False), sam); limb([(-1.13, 1.25, .13), (0, .45, .17), (1.13, 1.25, .13)], (.028,) * 3, v)
        [limb([(a * 1.02, b * 1.50, .11), (c * 1.02, d * 1.50, .11)], (.018, .018), v) for a, b, c, d in ((-1, -1, 1, -1), (-1, -1, -1, .72), (1, -1, 1, .72))]; [limb([(s * 1.02, -1.10, .11), (s * .72, -1.10, .11), (s * .72, -1.36, .11), (s * .86, -1.36, .11), (s * .86, -1.24, .11)], (.018,) * 5, v) for s in (-1, 1)]
    doi(cum(bao), (-1.35, .12, .0), (0, 0, 17)); doi(cum(bao), (1.35, .12, .02), (0, 0, -17)); doi(cum(bao), (0, -.05, .16), (0, 0, 0), 1.04); z = .30
    tru((0, -.42, z), (0, -.42, z + .13), .80, v, 128, .03); torus(.72, .045, (0, -.42, z + .13), m=v); gieo(wear(ball(.030, (0, 0, 0)), v), [Matrix.Translation((.62 * math.cos(a), -.42 + .62 * math.sin(a), z + .14)) for a in np.arange(0, 6.28, .2618)]); chu('?', (0, -.42, z + .15), 1.12, nham(paint('#c8160e', .3, .6), .5), (0, 0, 0), 'georgiab.ttf', .05)
    [xu_co(p, r, g) for p, r, g in (((-2.05, -1.62, .02), .52, (0, 0, 10)), ((-1.35, -1.98, .10), .46, (6, 8, 30)), ((2.05, -1.60, .02), .52, (0, 0, -14)), ((1.38, -1.98, .10), .46, (6, -8, 0)))]
    for s in (-1, 1): p = [V((s * a, b, c)) for a, b, c in ((3.2, 2.2, .25), (2.5, 1.85, .42), (1.9, 1.75, .50), (1.25, 1.45, .52))]; limb(p, (.06, .05, .04, .02), go('#5a3e2a', '#2e1c10', (9, 9, 3), .8)); M = [huong(p[i].lerp(p[i + 1], q.random()) + V((q.uniform(-.34, .34), q.uniform(-.34, .34), q.uniform(.02, .16))), (q.uniform(-.5, .5), q.uniform(-.5, .5), 1), q.uniform(0, 6), q.uniform(.8, 1.25)) for i in range(3) for _ in range(13)]; gieo(hoa(.17, vai('#ffd628'), paint('#e07b12', .5, .1), 2), M)
    return (0, -3.6, 7.6), (0, -.18, 0), 50
def thue():  # tờ khai đóng dấu, chồng xu, máy tính
    ban_do(go('#9a5e34', '#5c3218', (.5, 5, 5), .45)); giay_, muc, do_ = nham(paint('#fffdf4', .8, 0), .2), vai('#3a3a42'), nham(paint('#d8201a', .5, .1), .3)
    def to():
        wear(box((3.0, 3.9, .03), (0, 0, .02), bevel=.005), giay_); chu('TỜ KHAI THUẾ', (0, 1.55, .04), .36, vai('#1a1a22'), (0, 0, 0), 'timesbd.ttf', .003); wear(box((1.5, .025, .01), (0, 1.28, .04), bevel=0), muc)
        for i in range(8): y = .98 - .30 * i; wear(box((1.5 + .3 * (i % 3) / 2, .055, .008), (-.45 + .075 * (i % 3), y, .04), bevel=0), vai('#8a8e98')); wear(box((.46, .055, .008), (1.05, y, .04), bevel=0), vai('#4a6aa0'))
    doi(cum(to), (.15, .15, .0), (0, 0, -8))
    def dau(): [limb([(a, b, 0), (c, d, 0)], (.045, .045), do_) for a, b, c, d in ((-1.05, -.45, 1.05, -.45), (1.05, -.45, 1.05, .45), (1.05, .45, -1.05, .45), (-1.05, .45, -1.05, -.45))]; chu('THUẾ', (0, -.02, 0), .74, do_, (0, 0, 0), 'arialbd.ttf', .012)
    doi(cum(dau), (.72, -.45, .06), (0, 0, 14), 1.05); v = VANG()
    def chong(n, r): [(tru((q.uniform(-.03, .03), q.uniform(-.03, .03), .13 * i), (q.uniform(-.03, .03), q.uniform(-.03, .03), .13 * i + .12), r, v, 56, .025)) for i in range(n)]; torus(r * .80, .025, (0, 0, .13 * n), m=v); chu('$', (0, 0, .13 * n), r * 1.15, paint('#8a5a10', .4, .2, .6), (0, 0, 0), 'arialbd.ttf', .02)
    [doi(cum(chong, n, .50), p) for n, p in ((9, (-1.72, .30, 0)), (6, (-2.05, -.85, 0)), (3, (-1.05, -1.25, 0)))]; xu_co((-1.0, -2.0, .02), .42)
    def may_tinh():
        wear(box((1.35, 1.75, .20), (0, 0, .10), bevel=.08), paint('#343a44', .4, .4)); wear(box((1.10, .42, .05), (0, .56, .20), bevel=.02), paint('#c6dcae', .25, .5)); chu('10%', (.22, .55, .23), .34, vai('#1e2a1a'), (0, 0, 0), 'consolab.ttf', .004); [wear(box((.21, .19, .09), (-.42 + .28 * i, .16 - .25 * j, .22), bevel=.03), paint('#f08a1e' if i == 3 else '#f2f0ea', .4, .3)) for i in range(4) for j in range(4)]
    doi(cum(may_tinh), (2.05, -1.35, .02), (0, 0, 12), 1.05); return (0, -4.0, 7.4), (.08, -.18, 0), 60

# ================= Xuất =================
O3D = {1: ha_giang, 2: cao_bang, 3: lang_son, 4: tra_co, 5: dien_bien, 6: son_la, 7: ninh_binh, 9: thanh_hoa, 10: nghe_an, 11: hue, 12: co_hoi, 13: quang_nam, 14: my_khe, 15: quang_ngai,
       17: binh_dinh, 18: mui_ne, 19: khanh_hoa, 21: lam_dong, 22: an_giang, 23: can_tho, 25: phu_quoc, 26: quang_ninh, 27: hai_phong, 29: ha_noi, 30: thue, 31: tp_hcm}
if __name__ == '__main__':
    CO_ANH = {int(m) for m in re.findall(r'^  (\d+):', open(os.path.join(HERE_, '..', 'anh.js'), encoding='utf8').read(), re.M)}; assert CO_ANH
    ten = {f.__name__ for f in O3D.values()}; assert set(want) <= ten, f'tên lạ: {set(want) - ten}'
    for so, f in O3D.items():
        if want and f.__name__ not in want: continue
        wipe(); q.seed(so); t0 = time.time(); chup_o(so, *f(), to=so not in CO_ANH); print('XONG', f.__name__, round(time.time() - t0, 1), flush=True)
