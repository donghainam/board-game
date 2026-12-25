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

# ================= Cổng tre hội làng ô Lễ hội: 1 đơn vị = 1cqw (khớp .art.festival trong main.js) =================
# Hai chân đứng đúng hai góc bên của ô (đường chéo ô rộng 9,86), khoảng giữa để trống và vòm cao hơn quân cờ (6,5): ô và quân luôn lộ ra.
def co_ngu_sac(x, z, a, goc, ngoai):  # cờ hội vuông năm màu, viền tua
    def f():
        for i, (r, h) in enumerate(((1, ngoai), (.78, '#1f6fd0'), (.57, '#ffd23a'), (.36, '#ffffff'), (.18, '#d8201a'))): wear(box((2 * a * r, .03 + .02 * i, 2 * a * r), (0, 0, 0), bevel=0), vai(h))
        gieo(wear(box((.10, .03, .16), (0, 0, 0), bevel=0), vai('#ffd23a')), [Matrix.Rotation(math.pi / 2 * k, 4, 'Y') @ Matrix.Translation((-a + (i + .5) * 2 * a / 9, 0, -a - .07)) for k in range(4) for i in range(9)])
    doi(cum(f), (x, 0, z), (0, goc, 0))
def festival():
    X, tre, moc, do_ = 4.6, go('#e0c86a', '#b89a3e', (1, 1, .35), .45), go('#a88a38', '#8a6e28', (1, 1, 1)), vai('#c8281e')
    for s in (-1, 1):  # chân cổng: bó tre buộc vải đỏ, mỗi bên hai lá cờ
        for i in range(5): b = 2 * math.pi * i / 5; x, y = s * X + .24 * math.cos(b), .24 * math.sin(b); tru((x, y, 0), (x, y, 8.0 + .5 * (i % 3)), .13, tre, 16); [torus(.135, .028, (x, y, z), m=moc) for z in np.arange(.8, 8, 1.15)]
        [torus(.42, .10, (s * X, 0, z), m=do_) for z in (1.1, 4.2, 7.1)]
        for z, dx, a, h in ((7.9, 1.15, .74, '#2f9e44'), (5.2, 1.0, .60, '#8a3ac0')): tru((s * X, .14, z - 1.4), (s * (X + dx + .55), .14, z + 1.0), .05, tre, 10); co_ngu_sac(s * (X + dx), z, a, s * -10, h)
    vom = lambda u, k: V((u * X, 0, 7.1 + k + 1.35 * (1 - u * u))); [limb([vom(u, k) for u in np.linspace(-1, 1, 25)], [.12] * 25, tre) for k in (0, 1.45)]; [tru(vom(u, 0), vom(max(-1, min(1, u + e * .11)), 1.45), .05, tre, 8) for u in np.linspace(-.95, .95, 18) for e in (-1, 1)]
    n = 40; U = np.stack([np.linspace(-3.35, 3.35, n)] * 2); luoi(U, np.full(U.shape, -.22), 7.82 + 1.35 * (1 - (U / X) ** 2) + np.array([[-.62], [.62]]), np.zeros((*U.shape, 3)), do_)  # băng vải đỏ
    for i, c in enumerate('LỄ HỘI'): x = (i - 2.5) * .98; c != ' ' and chu(c, (x, -.27, 7.76 + 1.35 * (1 - (x / X) ** 2)), 1.28, vai('#ffe07a'), font='timesbd.ttf', day=.03)
    day = lambda u: V((u * 4.2, -.10, 7.95 - .95 * u * u)); limb([day(u) for u in np.linspace(-1, 1, 25)], [.035] * 25, VANG()); mau = [nham(sang(h, 1.1), .4) for h in ('#e8241a', '#ffb01e')]; [den_long(day(u), .34, mau[i % 2], DO) for i, u in enumerate(np.linspace(-1, 1, 8)[1:-1])]
    den_dung(2.6); luu('festival', 448, 400, 13.6, (0, 0, 5.72), 14, 0)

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

# ================= Cột cờ ô tăng giá =================
def hot():
    da, v = chat('#cfc6b2', '#9c927e', 6, .85, .4), VANG(); o = wear(lathe('de', [(0, 0, 1), (.46, 0, 1), (.46, .10, 1), (.34, .14), (.28, .26, 1), (0, .26, 1)], 64), da); tru((0, 0, .2), (0, 0, 5.2), .085, go('#b07a42', '#6e4420', (4, 4, .8), .4), 32); wear(ball(.20, (0, 0, 5.34)), v); torus(.12, .035, (0, 0, 5.16), m=v)
    def co(z, W, H, h, soc):  # lá cờ đuôi nheo bay trong gió
        U, V_ = np.meshgrid(np.linspace(0, 1, 60), np.linspace(-.5, .5, 31)); duoi = 1 - .24 * (1 - np.abs(V_) * 2); X = .08 + U * W * duoi; Y = -.26 * np.sin(U * 7.0 + .3) * U ** .6 - .05 * V_; Z = z + V_ * H * (1 - .10 * U) - .10 * U + .10 * np.sin(U * 5)
        C = np.where((np.abs(V_) < .13)[..., None], np.array(lin(rgb(soc))), np.array(lin(rgb(h)))); luoi(X, Y, Z, C, mat_mau(.75, .25)); [limb([(X[i, j], Y[i, j], Z[i, j]) for j in range(0, 60, 4)] + [(X[i, 59], Y[i, 59], Z[i, 59])], [.022] * 16, v) for i in (0, 30 - 0)]
        [torus(.10, .022, (0, 0, z + s * H * .42), m=v) for s in (-1, 1)]
    co(4.35, 2.9, 1.30, '#d8201a', '#ffd23a'); co(2.72, 2.35, 1.12, '#f2a81c', '#c81e18'); den_dung(1.5); luu('hot', 162, 234, 3.78, (1.24, 0, 2.86), 18, 0)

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

VE = {f.__name__: f for f in (phaohoa, festival, crown, hot, wheel, rim, xucxac)}
if __name__ == '__main__':
    assert set(want) <= set(VE), f'tên lạ: {set(want) - set(VE)}'
    for ten in want or VE: wipe(); VE[ten](); print('XONG', ten)
