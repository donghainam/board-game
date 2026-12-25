# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Hiệu ứng trên bàn dựng 3D, ra typhu/hinh/dung/<tên>.webp. Cần Blender 5.3 và Node; mượn đồ nghề của nen3d.py:
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/dung3d.py                 xuất hết
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/dung3d.py -- phaohoa      một hình
# Xuất xong thì tăng PIC_V trong typhu/main.js.
import os, random, sys, tempfile
sys.dont_write_bytecode = True
HERE_ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE_)
from nen3d import *
RA_DUNG = os.path.join(HERE_, '..', 'hinh', 'dung')

# ================= Pháo hoa ô Lễ hội: 48 khung hình xếp 8 cột × 6 hàng, chạy vòng 2,4 giây (khớp .fw trong main.js) =================
COT, HANG, CHU_KY = 8, 6, 2.4
RONG, CAO, PX_ = 20, 22, 10  # cỡ một khung theo cqw (= .fw), điểm ảnh mỗi cqw
def phaohoa():
    q, N = random.Random(3), COT * HANG; vs, fs, mau = [], [], []
    def tia(o, pts, r, c, sang):  # một vệt sáng: ống nhọn dần, đầu sáng đuôi tắt; pts từ đầu về đuôi
        n = len(vs); m = len(pts)
        for i, (x, z) in enumerate(pts):
            k = 1 - i / m; b = sang * k ** 1.7
            for j in range(4): a = math.pi / 2 * j; vs.append((o[0] + x + r * k * math.cos(a), 0, o[1] + z + r * k * math.sin(a))); mau.append((*(min(6, b * u) for u in c), 1))
        x, z = pts[0]
        for i in range(m - 1): fs.extend((n + 4 * i + j, n + 4 * i + (j + 1) % 4, n + 4 * i + 4 + (j + 1) % 4, n + 4 * i + 4 + j) for j in range(4))
        fs.append((n, n + 1, n + 2, n + 3))
    # Mỗi quả: lúc phóng, chỗ nở (x, z), bán kính, số tia, độ rủ, độ dài đuôi, màu lúc nở → màu lúc tàn
    QUA = [(0.0, (-3.4, 12.6), 6.1, 96, 2.0, .60, ('#ffd34a', '#ff8a1e')), (0.8, (3.6, 14.8), 5.9, 90, 1.1, .40, ('#ff5a8c', '#e0208a')), (1.6, (.4, 9.6), 6.1, 96, 1.1, .40, ('#4fd0ff', '#2f7bff'))]
    LEN, SONG = .52, 1.62  # giây bay lên, giây toả sáng
    huong = []
    for *_, n, _, _, _ in QUA:  # tia toả đều trên mặt cầu, lệch nhẹ cho tự nhiên
        huong.append([])
        for i in range(n): y = 1 - 2 * (i + .5) / n; a = i * 2.39996 + q.uniform(-.12, .12); s = math.sqrt(1 - y * y); huong[-1].append((s * math.cos(a), y, q.uniform(.88, 1.06), q.random()))
    for khung in range(N):
        o = ((khung % COT + .5) * RONG, -(khung // COT + 1) * CAO)  # chân khung, giữa
        for (t0, (cx, cz), R, _, ru, duoi, (h1, h2)), ds in zip(QUA, huong):
            t = (khung * CHU_KY / N - t0) % CHU_KY; c1, c2 = (np.array(lin(rgb(h))) for h in (h1, h2))
            if t < LEN:  # quả pháo bay lên, chậm dần
                bay = lambda u: (cx * .35 + cx * .65 * u, .4 + (cz - .4) * (1 - (1 - u) ** 2)); u = t / LEN
                tia(o, [bay(max(0, u - .035 * i)) for i in range(9)], .24, (1, .72, .30), 3.4)
                for _ in range(7): b = bay(max(0, u - q.uniform(.05, .35))); x, z = b[0] + q.uniform(-.25, .25), max(.2, b[1] - q.uniform(0, .5)); tia(o, [(x, z), (x, z - .12)], .055, (1, .6, .2), 2)
                continue
            u = t - LEN
            if u > SONG: continue
            cho = lambda x, y, k, w: (cx + x * k * R * (1 - math.exp(-3.4 * max(0, w))), cz + y * k * R * (1 - math.exp(-3.4 * max(0, w))) - ru * max(0, w) ** 2 * .62)
            if u < .16: k = 1.3 * (1 - u / .16); n = len(vs); vs.extend((o[0] + cx + k * math.cos(a), -.1, o[1] + cz + k * math.sin(a)) for a in [2 * math.pi * j / 24 for j in range(24)]); mau.extend([(5, 4.8, 4.2, 1)] * 24); fs.append(tuple(range(n, n + 24)))  # chớp lúc nở
            tat = (1 - u / SONG) ** .8; c = c1 + (c2 - c1) * min(1, u / SONG * 1.3); c = c + (np.array((1, .96, .88)) - c) * max(0, 1 - u / .22) * .8
            for x, y, k, pha in ds:
                nhay = 1 if u < .8 else .35 + .9 * (math.sin(u * 46 + pha * 40) > -.1)  # gần tàn thì lấp lánh
                tia(o, [cho(x, y, k, u - duoi * i / 6) for i in range(7)], .185 * (.55 + .45 * tat), c, 4.6 * tat ** .7 * nhay)
            if u > .55:  # tàn lửa lách tách
                for _ in range(16): x, y, k, _ = q.choice(ds); a, b = cho(x, y, k * q.uniform(.8, 1.02), u); a += q.uniform(-.3, .3); tia(o, [(a, b), (a, b - .16)], .12, (1, .93, .72), 4 * tat)
    ob = mesh_mau('tia', vs, fs, mau); m = bpy.data.materials.new('sang'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); vc, em, out = (t.nodes.new(k) for k in ('ShaderNodeVertexColor', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial')); vc.layer_name = 'Col'
    t.links.new(vc.outputs[0], em.inputs[0]); t.links.new(em.outputs[0], out.inputs[0]); wear(ob, m)
    W, H = COT * RONG, HANG * CAO; cam.data.type, cam.data.ortho_scale, cam.data.clip_end, cam.data.dof.use_dof = 'ORTHO', max(W, H), 100, False; cam.location, cam.rotation_euler = (W / 2, -20, -H / 2), (math.pi / 2, 0, 0)
    scene.render.film_transparent, scene.cycles.samples, scene.cycles.use_denoising = True, 96, False; scene.render.resolution_x, scene.render.resolution_y = W * PX_, H * PX_; scene.view_settings.view_transform = 'Standard'
    f = scene.render.image_settings; f.file_format, f.color_mode = 'PNG', 'RGBA'
    with tempfile.TemporaryDirectory() as tmp:
        scene.render.filepath = os.path.join(tmp, 'p.png'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(scene.render.filepath); px = np.empty(W * H * PX_ * PX_ * 4, 'f4'); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    px = px.reshape(H * PX_, W * PX_, 4); o = (px[..., :3] * px[..., 3:]).reshape(HANG, CAO * PX_, COT, RONG * PX_, 3)
    def nhoe(a, s):  # quầng sáng quanh tia, tính riêng từng khung để không lem sang khung bên
        k = np.exp(-np.arange(-3 * s, 3 * s + 1) ** 2 / (2 * s * s)); k /= k.sum()
        for truc in (1, 3): a = sum(w * np.roll(a, d, truc) for d, w in zip(range(-3 * s, 3 * s + 1), k))
        return a
    mep = lambda n: np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 8)  # tắt dần sát mép khung
    e = (o + .85 * nhoe(o, 2) + .75 * nhoe(o, 7)) * mep(CAO * PX_)[None, :, None, None, None] * mep(RONG * PX_)[None, None, None, :, None]
    e = e.reshape(H * PX_, W * PX_, 3); a = np.round(e.max(2).clip(0, 1) * 12) / 12; ra = np.dstack((e / np.maximum(e.max(2), 1e-4)[..., None], a)); ra[a == 0] = 0  # độ trong chỉ 12 mức: file nhỏ đi một nửa, mắt không nhận ra
    img = bpy.data.images.new('ra', W * PX_, H * PX_, alpha=True); img.pixels.foreach_set(ra.astype('f4').ravel()); img.file_format, img.filepath_raw = 'WEBP', os.path.join(RA_DUNG, 'phaohoa.webp'); img.save(quality=55)
def mesh_mau(ten, vs, fs, mau):
    me = bpy.data.meshes.new(ten); me.from_pydata(vs, [], fs); c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.array(mau, 'f4').ravel()); o = bpy.data.objects.new(ten, me); scene.collection.objects.link(o); return o

# ================= Đồ nghề cho hình có nền trong =================
def khoi(pts, z0, z1, m, bevel=.01):  # khối dày, viền là đa giác (x, y)
    n = len(pts); return wear(finish(mesh('khoi', [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]), bevel, False), m)
def luu(ten, w, h, rong, tam=(0, 0, 0), nghieng=0, bong=None, q_=88, mo=6, K_=3, hat=128):  # mo: bóng mờ dần trong mấy điểm ảnh sát mép; K_, hat: vẽ to gấp mấy lần rồi thu nhỏ, số hạt; chụp nền trong khung w×h, bề ngang `rong` đơn vị; nghieng: độ nhìn từ trên xuống (90 là thẳng từ trên); bong: độ cao sàn hứng bóng
    a = math.radians(nghieng); d = V((0, -math.cos(a), math.sin(a))); cam.data.type, cam.data.ortho_scale, cam.data.clip_end, cam.data.dof.use_dof = 'ORTHO', rong * max(w, h) / w, 100, False; cam.location = V(tam) + d * 20; cam.rotation_euler = (math.radians(90 - nghieng), 0, 0)
    # lọc MESH: đèn trong Blender cũng bật sẵn is_shadow_catcher
    if bong is not None and not any(o.type == 'MESH' and o.is_shadow_catcher for o in scene.objects): bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, bong)); bpy.context.object.is_shadow_catcher = True
    scene.render.film_transparent, scene.cycles.samples, scene.cycles.use_denoising = True, hat, True; scene.render.resolution_x, scene.render.resolution_y = w * K_, h * K_; scene.view_settings.view_transform, scene.view_settings.look = 'Standard', 'None'  # hình nhỏ: giữ màu tươi, không nén sáng như cảnh nền
    f = scene.render.image_settings; f.file_format, f.color_mode = 'PNG', 'RGBA'
    with tempfile.TemporaryDirectory() as tmp:
        scene.render.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(scene.render.filepath); px = np.empty(w * h * K_ * K_ * 4, 'f4'); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    px = px.reshape(h * K_, w * K_, 4); px[..., :3] *= px[..., 3:]; p = px.reshape(h, K_, w, K_, 4).mean((1, 3)); mep = np.minimum(1, np.minimum(np.arange(w), np.arange(w)[::-1]) / mo)[None, :] * np.minimum(1, np.minimum(np.arange(h), np.arange(h)[::-1]) / mo)[:, None]
    if bong is not None:  # chỉ giữ bóng quanh chân, tắt dần về phía sau và sát mép ảnh
        chan = h / 2 + (bong - tam[2]) * math.cos(a) * w / rong; sau = 1 - ss(chan, chan + .16 * h, np.arange(h))[:, None]; p[..., 3] = np.maximum(0, p[..., 3] - .05) / .95; p = np.where(p[..., 3:] < .80, p * (mep * sau)[..., None], p)
    p[..., :3] /= np.maximum(p[..., 3:], 1e-4); img = bpy.data.images.new('ra', w, h, alpha=True); img.pixels.foreach_set(p.clip(0, 1).astype('f4').ravel()); img.file_format, img.filepath_raw = 'WEBP', os.path.join(RA_DUNG, f'{ten}.webp'); img.save(quality=q_)
def den_dung(manh=1): sky('#dfe8ff', .50); lamp('AREA', (-4 * manh, -4 * manh, 6 * manh), (0, 0, 0), 420 * manh ** 2, (1, .95, .86), 2.2 * manh); lamp('AREA', (4 * manh, -5 * manh, 3 * manh), (0, 0, .5), 90 * manh ** 2, (.88, .93, 1), 4)  # manh: phóng cả giàn đèn theo cỡ vật
def men(h): return paint(h, .20, .8)
def VANG(): return paint('#f4bc45', .22, .4, .92)

# ================= Đồ bãi biển, dùng cả ở tranh ô (o3d.py) và khu nghỉ (nghi3d.py) =================
DON_VI = 50 / math.sqrt(2)  # khung nhà rộng 104, ô rộng 100: một đơn vị dựng bằng bấy nhiêu; ô là hình vuông cạnh 2 quanh gốc toạ độ, xoay -45 độ lúc chụp
def du(at, r, h, m1, m2):  # dù che nắng 8 múi hai màu, viền rủ lượn sóng
    x, y, z = at; tru((x, y, z), (x, y, z + h + .36 * r), .030 * r + .008, go('#d8b078', '#a87c48', (4, 4, 1), .5), 14); wear(ball(.055 * r + .008, (x, y, z + h + .37 * r)), VANG_)
    for k in range(8):
        A, T = np.meshgrid(np.linspace(0, 1, 13), np.linspace(.02, 1.14, 20)); th = (k + A) * math.pi / 4 + .2; t = np.minimum(T, 1); rr_ = r * t * (1 - .05 * np.sin(math.pi * A) * t); luoi(x + rr_ * np.cos(th), y + rr_ * np.sin(th), z + h + .34 * r * (1 - t ** 1.7) - np.maximum(0, T - 1) * r * (.75 + .5 * np.sin(math.pi * A)), np.zeros((*A.shape, 3)), (m1, m2)[k % 2])
def ghe_nam(at, goc, m, k=1):  # ghế nằm gỗ, nệm trắng, khăn màu
    def f():
        g, trang = go('#c08a54', '#8a5a30', (5, 1, 5), .6), nham(paint('#fffaf0', .8), .2); [wear(box((.035, .035, .15), (a * .15, b, .075), bevel=.004), g) for a in (-1, 1) for b in (-.36, .10)]; [wear(box((.035, .80, .035), (a * .165, -.08, .16), bevel=.006), g) for a in (-1, 1)]; wear(box((.31, .56, .055), (0, -.18, .19), bevel=.02), trang); wear(box((.315, .26, .060), (0, -.30, .192), bevel=.02), m)
        doi([wear(box((.31, .42, .055), (0, .21, .02), bevel=.02), trang), wear(box((.36, .44, .025), (0, .21, -.02), bevel=.006), g), wear(box((.24, .12, .05), (0, .34, .06), bevel=.02), m)], (0, .08, .17), (38, 0, 0))
    return doi(cum(f), at, (0, 0, goc), k)
def dua_that(at, cao, nga, k=1, so=17, m1='#6a9c3a', m2='#2f5c22'):  # cây dừa cận cảnh: thân có đốt, tàu lá từng lá chét
    at = V(at); d = V((nga[0], nga[1], 0)); pts = [at + d * cao * t ** 1.7 + V((0, 0, cao * t)) for t in np.linspace(0, 1, 14)]; than = go('#a89272', '#6e5a40', (2, 2, 9), .9); limb(pts, [(.20 if i == 0 else .15 if i == 1 else .115 - .0035 * i) * k for i in range(14)], than)
    gieo(torus(.118, .012, (0, 0, 0), m=than), [huong(at + d * cao * t ** 1.7 + V((0, 0, cao * t)), d * 1.7 * t ** .7 + V((0, 0, 1)), 0, k * (1.0 - .28 * t)) for t in np.linspace(.03, .98, int(cao * 7.5))]); ngon = pts[-1]; la = nham(chat(m1, m2, 3, .42, .1, .16), .45)
    for kieu in range(3):
        v, f = [], []; L = 2.05 * k; n = 46; p = V((0, 0, 0)); a = (1.05, .62, .10)[kieu]; P = []
        for i in range(n + 1): P.append((p.copy(), a)); p += V((math.cos(a), 0, math.sin(a))) * L / n; a -= (2.1, 1.75, 1.35)[kieu] / n * (.5 + i / n)
        for i, (c, a) in enumerate(P[4:], 4):
            T, N_ = V((math.cos(a), 0, math.sin(a))), V((-math.sin(a), 0, math.cos(a))); l = L * .36 * math.sin(math.pi * min(1, .16 + .82 * i / n)) ** .75
            for s in (-1, 1): D = (T * .62 + V((0, s, 0)) * .80 + N_ * .16).normalized(); w = T * .021 * k; j = len(v); r = q.uniform(.85, 1.08) * l; v += [c - w, c + w, c + D * r * .5 + w * 1.1 + V((0, 0, -.05 * r)), c + D * r * .5 - w * 1.1 + V((0, 0, -.05 * r)), c + D * r + V((0, 0, -.30 * r))]; f += [(j, j + 1, j + 2, j + 3), (j + 3, j + 2, j + 4)]
        tau = manh(v, f, (la,), [0] * len(f)); song = limb([c for c, _ in P[::6]], [.026 * k * (1 - .1 * i) for i in range(len(P[::6]))], nham(paint('#9aa04a', .6), .2)); M = [Matrix.Translation(ngon) @ Matrix.Rotation(2.399 * (3 * i + kieu) + q.uniform(-.15, .15), 4, 'Z') @ Matrix.Rotation(q.uniform(-.12, .12), 4, 'X') @ Matrix.Scale(q.uniform(.9, 1.1), 4) for i in range(so // 3 + 1)]; gieo(tau, M); gieo(song, M)
    for i in range(7): wear(ball(.12 * k, ngon + V((.16 * k * math.cos(i * .95), .16 * k * math.sin(i * .95), -.13 * k - .05 * (i % 2))), (1, 1, 1.18)), nham(paint(('#8a9a3a', '#a8842c')[i % 2], .45, .2), .35))
def mai_la(a, b, z, H, m, noc=.45, lop_=7, xu=.06):  # mái tranh bốn dốc, xếp lớp so le; xu: mép lá so le bao nhiêu
    for i in range(lop_):
        t = i / lop_; A, B, h = a + (noc * a - a) * t, b * (1 - t) + .05, H / lop_ * 1.35; n = 96; pt = [(-A + 2 * A * j / 32, -B) for j in range(32)] + [(A, -B + 2 * B * j / 16) for j in range(16)] + [(A - 2 * A * j / 32, B) for j in range(32)] + [(-A, B - 2 * B * j / 16) for j in range(16)]; k = H / lop_ * (a - noc * a) / H * 1.35, H / lop_ * b / H * 1.35
        wear(mesh('la', [(x, y, z + H * t - q.uniform(0, xu)) for x, y in pt] + [(x * max(.02, 1 - k[0] / A), y * max(.02, 1 - k[1] / B), z + H * t + h) for x, y in pt], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]), m)
    tru((-noc * a - .06, 0, z + H + .02), (noc * a + .06, 0, z + H + .02), .085, m, 20)

# ================= Hình đứng ở ô góc và bãi biển chưa có chủ =================
def luu_iso(ten, w, h, rong, ngang, cao): doi([o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT')], rot=(0, 0, -45)); sky('#dfe8ff', .52); lamp('SUN', (-6, -2.2, 8), (0, 0, 0), 2.5, (1, .94, .84), .06); lamp('AREA', (4, -6, 3), (0, 0, 1), 150, (.90, .94, 1), 4); luu(ten, w, h, rong / DON_VI, (ngang / DON_VI, 0, cao / (DON_VI * C35)), 35, 0)  # cùng góc nhìn và đèn với nhà; ngang, cao: tâm ảnh lệch tâm ô bao nhiêu điểm khung
def beach(): du((-.06, .02, 0), .50, 1.0, paint('#e0342a', .6, .1), paint('#fff8ee', .6, .1)); ghe_nam((.50, -.10, 0), 8, paint('#2f86d0', .6), .74); luu_iso('beach', 162, 186, 54, 3, 15)
def jail():  # Đảo hoang: dừa nghiêng, chai thư, thùng gỗ dạt vào bờ
    dua_that((-.10, .10, 0), 2.0, (.12, .06), .58, 14); g = go('#c08a50', '#855528', (1, 5, 5), .7); nep = go('#8a5c30', '#5a3818', (5, 5, 5), .7)
    def thung(): wear(box((.40, .34, .30), (0, 0, .15), bevel=.012), g); [wear(box((.42, .36, .045), (0, 0, z), bevel=.006), nep) for z in (.03, .15, .27)]; [wear(box((.05, .37, .31), (x, 0, .15), bevel=.006), nep) for x in (-.185, .185)]
    doi(cum(thung), (.62, .12, 0), (0, 0, 14), 1.15); doi(cum(thung), (.66, .60, 0), (0, 0, -20), .85)
    def chai(): wear(lathe('chai', [(0, 0, 1), (.085, 0, 1), (.092, .05), (.090, .24), (.036, .33), (.032, .42, 1), (0, .42, 1)], 40), trong_('#4fc09a', 1.45, .15)); tru((0, 0, .05), (0, 0, .24), .045, vai('#fff3cc'), 20); torus(.047, .010, (0, 0, .15), m=DO); tru((0, 0, .40), (0, 0, .47), .030, go('#b98a54', '#8a6034', (5, 5, 5), .9), 16)
    doi(cum(chai), (-.62, -.42, .10), (78, 0, -58), 1.35); [bui_co((x, y, 0), k) for x, y, k in ((-.36, -.06, 1.1), (.16, .38, .9))]; sao_bien((.02, -.34, 0), .11, '#e8642e', 20); luu_iso('jail', 200, 220, 100, 4, 42)
def bui_co(at, k=1): gieo(la_cay(.30, .055, nham(paint('#5a9a3a', .5, .1), .3)), [Matrix.Translation(at) @ Matrix.Rotation(q.uniform(0, 6.3), 4, 'Z') @ Matrix.Rotation(-q.uniform(.35, 1.2), 4, 'Y') @ Matrix.Scale(k * q.uniform(.7, 1.1), 4) for _ in range(34)])
def travel():  # Sân bay: máy bay phản lực hướng dọc đường băng (trục -Y)
    trang, xanh, xam, kinh, den_, v = paint('#f6f9fc', .22, .7), paint('#1766c0', .25, .7), paint('#c4ced8', .28, .6, .3), paint('#12202e', .08, .9), paint('#1a1c20', .7), VANG(); P = [(0, -1.50), (.075, -1.46), (.135, -1.36), (.175, -1.20), (.190, -1.0), (.190, .75), (.165, 1.05), (.100, 1.40), (.035, 1.62), (0, 1.64)]; z = .46
    R_, Y_ = np.array([p[0] for p in P]), np.array([p[1] for p in P]); A, U = np.meshgrid(np.linspace(0, 2 * math.pi, 97), np.linspace(0, 1, 260)); yy = -1.50 + 3.14 * U; r = np.interp(yy, Y_, R_); len_ = .11 * ss(.75, 1.64, yy); luoi(r * np.cos(A), yy, z + len_ + r * np.sin(A) * 1.02, np.where((np.sin(A) < -.22)[..., None], np.array(lin(rgb('#1766c0'))), np.where((np.abs(np.sin(A) + .16) < .06)[..., None], np.array(lin(rgb('#f2b82a'))), np.array(lin(rgb('#f6f9fc'))))), mat_mau(.22, .6))
    gieo(wear(box((.02, .038, .052), (0, 0, 0), bevel=.008), kinh), [Matrix.Translation((s * .186, y, z + .045)) for s in (-1, 1) for y in np.arange(-.98, .80, .078)]); wear(ball(.13, (0, -1.30, z + .075), (.92, .85, .72)), kinh)
    def canh(pts, z0, z1, m, day=.035):  # cánh: đa giác (x, y), dày dần về gốc, vểnh từ z0 tới z1
        for s in (-1, 1): xs = max(p[0] for p in pts); f_ = lambda x: z0 + (z1 - z0) * x / xs; n = len(pts); wear(finish(mesh('canh', [(s * x, y, f_(x) + e * day * (1 - .6 * x / xs)) for e in (-.5, .5) for x, y in pts], [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]), .008, False), m)
    canh([(.12, -.42), (1.50, .42), (1.50, .60), (.62, .24), (.12, .28)], z - .08, z + .10, xam, .06); canh([(1.42, .38), (1.52, .44), (1.52, .62), (1.42, .58)], z + .10, z + .115, xanh, .07); canh([(.04, 1.18), (.60, 1.46), (.60, 1.58), (.04, 1.50)], z + .13, z + .20, xam, .035)
    for s in (-1, 1): doi([wear(lathe('dc', [(0, 0, 1), (.075, 0, 1), (.100, .05), (.102, .20), (.070, .42, 1), (0, .42, 1)], 40), trang), torus(.090, .014, (0, 0, .01), m=xam), tru((0, 0, -.004), (0, 0, .01), .076, den_, 32)], (s * .56, -.40, z - .19), (-90, 0, 0)); wear(box((.03, .22, .11), (s * .56, -.10, z - .09), bevel=.008), xam)
    duoi = [(1.02, z + .20), (1.42, z + .92), (1.66, z + .92), (1.58, z + .16)]; n = 4; wear(finish(mesh('duoi', [(e, y, c) for e in (-.022, .022) for y, c in duoi], [(0, 1, 2, 3), (4, 5, 6, 7)] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]), .008, False), xanh); [doi([phien(sao5_(.115, .048), 0, .012, v, .002)], (s * .028, 1.45, z + .62), (0, 0, 90)) for s in (-1, 1)]
    for x, y in ((-.16, .10), (.16, .10), (0, -1.08)): tru((x, y, .08), (x, y, z - .10), .016, THEP, 10); [tru((x + e - .018, y, .075), (x + e + .018, y, .075), .075, den_, 28, .010) for e in (-.034, .034)]
    luu_iso('travel', 300, 220, 132, 0, 14)
def start():  # biển Xuất phát: tấm tôn men xanh viền trắng trên hai cột gỗ, chạy dọc cạnh Xuất phát → Hà Giang
    men_, trang, cot = nham(paint('#0c6a2c', .45, .15), .3), paint('#ffffff', .4, .3), go('#c08a50', '#855528', (5, 5, .8), .6); x, y = .95, -.82; [tru((x + d, y + .05, 0), (x + d, y + .05, 1.24), .048, cot, 20, .010) for d in (-.56, .56)]
    khung = lambda a, b, r: [(x + s * a + r * math.cos(t), .71 + u * b + r * math.sin(t)) for s, u, t0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for t in np.linspace(t0, t0 + math.pi / 2, 7)]
    phien(khung(.83, .29, .07), y - .02, .05, men_, .008); phien(khung(.80, .26, .06), y - .047, .008, trang, 0); phien(khung(.77, .23, .06), y - .052, .008, men_, 0); phien([(x - .76, .71), (x - .61, .84), (x - .61, .765), (x - .49, .765), (x - .49, .655), (x - .61, .655), (x - .61, .58)], y - .060, .014, paint('#ffd23a', .35, .4), .002); chu('XUẤT PHÁT', (x + .20, y - .062, .71), .285, trang, font='arialbd.ttf', day=.006); luu_iso('start', 224, 264, 56, 6, -7)

# ================= Cổng tre hội làng ô Lễ hội: 1 đơn vị = 1cqw (khớp .art.festival trong main.js) =================
# Hai chân đứng đúng hai góc bên của ô (đường chéo ô rộng 9,86), khoảng giữa để trống và lòng vòm ngang đầu quân cờ (6,5): ô và quân luôn lộ ra.
def co_ngu_sac(x, z, a, goc, ngoai):  # cờ hội vuông năm màu, viền tua
    def f():
        for i, (r, h) in enumerate(((1, ngoai), (.78, '#1f6fd0'), (.57, '#ffd23a'), (.36, '#ffffff'), (.18, '#d8201a'))): wear(box((2 * a * r, .03 + .02 * i, 2 * a * r), (0, 0, 0), bevel=0), vai(h))
        gieo(wear(box((.10, .03, .16), (0, 0, 0), bevel=0), vai('#ffd23a')), [Matrix.Rotation(math.pi / 2 * k, 4, 'Y') @ Matrix.Translation((-a + (i + .5) * 2 * a / 9, 0, -a - .07)) for k in range(4) for i in range(9)])
    doi(cum(f), (x, 0, z), (0, goc, 0))
CAO_CONG = 5.6  # chân cổng, chung cho cổng Lễ hội và cổng tăng giá (ANam bảo hạ thấp): lòng vòm vừa ngang đầu quân cờ
def cong_tre(X, bang):  # khung cổng: hai chân bó tre buộc vải đỏ ở x = ±X, vòm hai thân tre đan chéo, băng vải đỏ rộng ±bang; trả về đường vòm
    tre, moc, do_ = go('#e0c86a', '#b89a3e', (1, 1, .35), .45), go('#a88a38', '#8a6e28', (1, 1, 1)), vai('#c8281e')
    for s in (-1, 1):
        for i in range(5): b = 2 * math.pi * i / 5; x, y = s * X + .24 * math.cos(b), .24 * math.sin(b); tru((x, y, 0), (x, y, CAO_CONG + .5 * (i % 3)), .13, tre, 16); [torus(.135, .028, (x, y, z), m=moc) for z in np.arange(.8, CAO_CONG, 1.15)]
        [torus(.42, .10, (s * X, 0, z), m=do_) for z in (.9, CAO_CONG / 2, CAO_CONG - .9)]
    vom = lambda u, k: V((u * X, 0, CAO_CONG - .9 + k + 1.35 * (1 - u * u))); [limb([vom(u, k) for u in np.linspace(-1, 1, 25)], [.12] * 25, tre) for k in (0, 1.45)]; [tru(vom(u, 0), vom(max(-1, min(1, u + e * .11)), 1.45), .05, tre, 8) for u in np.linspace(-.95, .95, 18) for e in (-1, 1)]
    U = np.stack([np.linspace(-bang, bang, 40)] * 2); luoi(U, np.full(U.shape, -.22), CAO_CONG - .18 + 1.35 * (1 - (U / X) ** 2) + np.array([[-.62], [.62]]), np.zeros((*U.shape, 3)), do_)
def co_cong(X, ds):  # cờ hội hai bên cổng: (cao, chìa ra, nửa cạnh, màu)
    for s in (-1, 1): [(tru((s * X, .14, z - 1.4), (s * (X + dx + .55), .14, z + 1.0), .05, go('#e0c86a', '#b89a3e', (1, 1, .35), .45), 10), co_ngu_sac(s * (X + dx), z, a, s * -10, h)) for z, dx, a, h in ds]
def festival():
    X = 4.6; cong_tre(X, 3.35); co_cong(X, ((CAO_CONG - .1, 1.15, .74, '#2f9e44'), (CAO_CONG - 2.4, 1.0, .60, '#8a3ac0')))
    for i, c in enumerate('LỄ HỘI'): x = (i - 2.5) * .98; c != ' ' and chu(c, (x, -.27, CAO_CONG - .24 + 1.35 * (1 - (x / X) ** 2)), 1.28, vai('#ffe07a'), font='timesbd.ttf', day=.03)
    day = lambda u: V((u * 4.2, -.10, CAO_CONG - .05 - .95 * u * u)); limb([day(u) for u in np.linspace(-1, 1, 25)], [.035] * 25, VANG()); mau = [nham(sang(h, 1.1), .4) for h in ('#e8241a', '#ffb01e')]; [den_long(day(u), .34, mau[i % 2], DO) for i, u in enumerate(np.linspace(-1, 1, 8)[1:-1])]
    den_dung(2.6); luu('festival', 448, 324, 13.6, (0, 0, 4.53), 14, 0)

# ================= Vương miện độc quyền =================
def crown():
    v, nhung = VANG(), nham(paint('#a01428', .8, 0), .2); n = 240; R = 1.0
    th, t = np.meshgrid(np.linspace(0, 2 * math.pi, n + 1), np.linspace(0, 1, 26)); cao = .34 + .62 * np.abs(np.cos(4 * th)) ** 2.2
    for r in (1.0, .965): luoi(R * r * (1 + .16 * t * cao) * np.cos(th), R * r * (1 + .16 * t * cao) * np.sin(th), t * cao, np.zeros((*th.shape, 3)), v)
    k = [2 * math.pi * i / n for i in range(n + 1)]; limb([(1.155 * math.cos(a) * (1 + .16 * (c - .6)), 1.155 * math.sin(a) * (1 + .16 * (c - .6)), c) for a in k for c in [.34 + .62 * abs(math.cos(4 * a)) ** 2.2]], [.032] * (n + 1), v)
    for z, r in ((.02, .075), (.25, .045)): torus(1.02, r, (0, 0, z), m=v)
    gieo(wear(ball(.036, (0, 0, 0)), paint('#fffaf0', .15, .8)), [Matrix.Translation((1.075 * math.cos(a), 1.075 * math.sin(a), .02)) for a in [2 * math.pi * i / 40 for i in range(40)]]); wear(ball(.94, (0, 0, .36), (1, 1, .42)), nhung)
    for i in range(8):
        a = math.pi / 4 * i; wear(ball(.095, (1.17 * math.cos(a), 1.17 * math.sin(a), 1.04)), v); a += math.pi / 8 * 0; m = trong_(('#e0182a', '#1c6ae0')[i % 2], 1.6, .5); wear(ball(.095, (1.075 * math.cos(a), 1.075 * math.sin(a), .42), (1, 1, 1.35)), m); o = torus(.10, .018, (0, 0, 0), m=v); o.matrix_world = Matrix.Translation((1.075 * math.cos(a), 1.075 * math.sin(a), .42)) @ V((math.cos(a), math.sin(a), 0)).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((1.3, 1, 1, 1))
    doi([o for o in scene.objects if o.type in ('MESH', 'CURVE')], rot=(0, 0, 90 / 4 + 67.5)); den_dung(.8); luu('crown', 150, 114, 2.72, (0, 0, .50), 20)

# ================= Cổng ô tăng giá: cổng tre như Lễ hội nhưng hai chân cùng đứng trên cạnh sau lưng nhà, giữa vòm là mũi tên lên. 1 đơn vị = 1cqw =================
HE_SO = 2  # số ghi trên mũi tên, bằng HOT_X trong engine.js (có test báo lệch)
def soi_guong(obs):  # lật cảnh qua trục dọc màn hình cho cạnh 2, 4 của bàn: đèn giữ nguyên nên nắng vẫn từ bên trái, riêng chữ lật lại cho đọc được
    lat = Matrix.Scale(-1, 4, (1, 0, 0)); bpy.context.view_layer.update()
    for o in obs: o.matrix_world = lat @ o.matrix_world @ (lat if o.type == 'FONT' else Matrix())
def hot():
    X, v = 3.1, VANG(); cong_tre(X, 2.6); co_cong(X, ((CAO_CONG - .4, .75, .50, '#e0281c'),)); r = random.Random(3)
    def xu(): tru((0, 0, 0), (0, 0, .14), .40, v, 48, .025); torus(.31, .025, (0, 0, .14), m=v)
    for s in (-1, 1): [doi(cum(xu), (s * X + r.uniform(-.75, .75), -.45 + r.uniform(-.4, .3), .02 + .13 * (i % 3)), (r.uniform(-14, 14), r.uniform(-14, 14), 0)) for i in range(7)]  # đống xu hai chân cổng
    day = lambda u: V((u * 2.8, -.10, CAO_CONG - .1 - .9 * u * u)); limb([day(u) for u in np.linspace(-1, 1, 25)], [.035] * 25, v); [doi(cum(xu), day(u) - V((0, .07, .42)), (90, 0, 0)) for u in (-.86, -.58, .58, .86)]
    def ten():
        k = lambda d: [(-.86 - d, .30 - d), (.86 + d, .30 - d), (.86 + d, 1.62 - d * .6), (1.42 + d * 2.1, 1.62 - d * .6), (0, 3.02 + d * 1.3), (-1.42 - d * 2.1, 1.62 - d * .6), (-.86 - d, 1.62 - d * .6)]
        phien(k(.13), .06, .30, v, .05); phien(k(0), -.10, .12, men('#d3170f'), .03); chu(f'×{HE_SO}', (0, -.19, 1.22), 1.72, paint('#fff6da', .3, .5), font='arialbd.ttf', day=.06)
    doi(cum(ten), (3.1, -1.2, CAO_CONG - .5), (0, 0, 45), 1.25)  # mũi tên quay thẳng về người xem, treo ở trụ ngoài cho nhà cao khỏi che số
    obs = [o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT')]; doi(doi(obs, (0, 2.45, 0)), rot=(0, 0, -45))  # cạnh sau của ô tính từ chỗ nhà đứng (spotOf trong main.js)
    sky('#dfe8ff', .52); lamp('SUN', (-6, -2.2, 8), (0, 0, 0), 2.5, (1, .94, .84), .06); lamp('AREA', (10, -15, 8), (0, 0, 5), 1100, (.92, .95, 1), 10)
    for huong_ in ('', '-p'): huong_ and soi_guong(obs); luu('hot' + huong_, 300, 318, 10, (-1.73 if huong_ else 1.73, 0, 4.3 / C35), 35, 0)

# ================= Vòng quay Cơ hội: 1 đơn vị = 100 của khung 280×300, tâm vành ở (140, 160), đĩa bán kính 112 (khớp .wheel trong main.js) =================
def sao5_(r, r2): return [((r if k % 2 == 0 else r2) * math.sin(math.pi * k / 5), (r if k % 2 == 0 else r2) * math.cos(math.pi * k / 5)) for k in range(10)]
def den_quay(): sky('#fff4e0', .55); lamp('AREA', (-2.2, 2.6, 5), (0, 0, 0), 150, (1, .97, .90), 2.4); lamp('AREA', (2.5, -2.5, 5), (0, 0, 0), 60, (1, .95, .9), 3)
def wheel():
    v, kem, nau, do_ = VANG(), paint('#fff6da', .35, .4), paint('#7a3a1c', .5), men('#c01c14'); R = 1.105
    for k, h in enumerate(('#e2261c', '#f7ad14', '#1f9a4c', '#1a76d2', '#8638c8', '#f0641c', '#0f9ca4', '#e23a88')):
        a = math.pi / 4 * k; g = lambda r, b: (r * math.sin(b), r * math.cos(b)); m = men(h); khoi([(0, 0)] + [g(R, a - math.pi / 8 + math.pi / 4 * j / 16) for j in range(17)], 0, .05, m, 0); khoi([g(r, a + d) for r, d in ((1.045, -.30), (1.045, -.15), (1.045, 0), (1.045, .15), (1.045, .30), (.34, .16), (.34, -.16))], .05, .062, men(mix(h, '#ffffff', .86)), .010)
        x, y = g(1, a - math.pi / 8); tru((x * .1, y * .1, .055), (x * R, y * R, .055), .016, v, 16)
        def hinh_():
            n = 'qchsqlcs'[k]
            if n == 'q': chu('?', (0, 0, .09), .50, kem, (0, 0, 0), 'georgiab.ttf', .025)
            if n == 'c': tru((0, 0, .06), (0, 0, .10), .155, v, 64, .012); torus(.128, .010, (0, 0, .10), m=v); chu('$', (0, 0, .105), .22, nau, (0, 0, 0), 'arialbd.ttf', .008)
            if n == 's': khoi(sao5_(.185, .080), .06, .11, kem, .018)
            if n == 'h': khoi([(-.11, -.13), (.11, -.13), (.11, .03), (-.11, .03)], .06, .10, kem, .008); khoi([(-.17, .02), (.17, .02), (0, .17)], .06, .12, do_, .012); khoi([(-.035, -.13), (.035, -.13), (.035, -.03), (-.035, -.03)], .10, .108, nau, 0)
            if n == 'l': khoi([(-.115, -.16), (.115, -.16), (.115, .16), (-.115, .16)], .06, .09, kem, .012); limb([(-.115, .15, .095), (0, .04, .10), (.115, .15, .095)], (.009,) * 3, do_); tru((0, -.05, .09), (0, -.05, .105), .055, do_, 32)
        doi(cum(hinh_), (.735 * math.sin(a), .735 * math.cos(a), 0), (0, 0, -math.degrees(a)))
    torus(R - .01, .022, (0, 0, .05), m=v); o = wear(lathe('truc', [(0, 0, 1), (.225, 0, 1), (.235, .08), (.20, .13), (.17, .14), (0, .15)], 96), v); khoi(sao5_(.125, .055), .13, .17, do_, .010); den_quay(); luu('wheel', 420, 420, 2.24, (0, 0, 0), 90)
def rim():
    v, do_ = VANG(), men('#d81c14'); pf = curve([(1.115, 0, 1), (1.115, .10, 1), (1.14, .13), (1.21, .16), (1.28, .13), (1.305, .10, 1), (1.305, 0, 1)]); th = np.linspace(0, 2 * math.pi, 181); R_, T = np.meshgrid([p[0] for p in pf], th); luoi(R_ * np.cos(T), R_ * np.sin(T), np.meshgrid([p[1] for p in pf], th)[0], np.zeros((*T.shape, 3)), v); [torus(r, .012, (0, 0, .135), m=paint('#8a5208', .3, .3, .9)) for r in (1.145, 1.275)]
    b = [2 * math.pi * (k + .5) / 20 for k in range(20)]; gieo(wear(ball(.046, (0, 0, 0)), sang('#fff0b8', 3.2)), [Matrix.Translation((1.21 * math.sin(a), 1.21 * math.cos(a), .165)) for a in b]); [torus(.056, .010, (1.21 * math.sin(a), 1.21 * math.cos(a), .155), m=v) for a in b]
    kim = cong([(-.25, 1.42), (0, 1.56), (.25, 1.42), (.20, 1.18), (0, .86), (-.20, 1.18)], 8); khoi(kim, .19, .27, v, .02); khoi([(x * .80, 1.27 + (y - 1.27) * .84) for x, y in kim], .27, .31, do_, .02); wear(ball(.075, (0, 1.36, .31)), v)
    den_quay(); luu('rim', 420, 450, 2.80, (0, .10, 0), 90)

# ================= Xúc xắc đỏ chấm trắng: khối dựng của Cờ cá ngựa, nhuộm màu khác =================
def xucxac():
    import hinh
    hinh.OUT = RA_DUNG; look = paint('#d3170f', .16, .9), paint('#fffaf0', .3, .4), paint('#fffaf0', .3, .4)
    cam.data.type = 'ORTHO'; cam.data.dof.use_dof = False; scene.render.film_transparent, scene.cycles.samples, scene.cycles.use_denoising = True, 64, True; scene.render.resolution_x = scene.render.resolution_y = hinh.PX * hinh.K
    f = scene.render.image_settings; f.file_format, f.color_mode = 'PNG', 'RGBA'; scene.view_settings.view_transform, scene.view_settings.look = 'Standard', 'None'; sky('#ffffff', .35)
    for n in range(1, 7):
        wipe(); hinh.aim(0, 0, 1.26, 0); hinh.area((-1.8, -5, 2.6), 3, 330, (1, .98, .94)); cube = hinh.die(n, *look); hinh.shoot(f'x{n}', 0); got = 9 - hinh.pips(os.path.join(RA_DUNG, f'x{n}.webp'), cube); assert got == n, f'mặt {n} đếm được {got} chấm'  # nền đỏ tối ở kênh lục, chấm trắng sáng

VE = {f.__name__: f for f in (phaohoa, festival, jail, travel, beach, start, crown, hot, wheel, rim, xucxac)}
if __name__ == '__main__':
    assert set(want) <= set(VE), f'tên lạ: {set(want) - set(VE)}'
    for ten in want or VE: wipe(); VE[ten](); print('XONG', ten)
