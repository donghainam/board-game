# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Đồ vật nhỏ dựng 3D cho Dò mìn, Cờ tướng, Xếp khối, Xếp gạch; ảnh WebP ra <game>/hinh. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/do3d.py                        xuất hết
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/do3d.py -- domin cotuong/ban    một game, một hình
# Xuất xong thì tăng ?v= của ảnh trong main.js / board.js / index.html của game đó.
import os, random, re, sys
sys.dont_write_bytecode = True
GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
sys.path[:0] = [os.path.join(GOC, *p) for p in (('covua', 've'), ('cangua', 've'))]
from hinh import *
from hinh import COS, S, SIN
import hinh

V = Vector
rnd = random.Random(7)
def clear():
    for o in [o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT', 'LIGHT') and o is not floor]: bpy.data.objects.remove(o)
def light(power=2.6, sky=.55):
    sun = bpy.data.objects.new('nang', bpy.data.lights.new('nang', 'SUN')); scene.collection.objects.link(sun)
    sun.data.energy, sun.data.angle, sun.data.color = power, math.radians(9), (1, .96, .88)
    sun.rotation_euler = V((1.0, -.75, -2.1)).to_track_quat('-Z', 'Y').to_euler()  # nắng trên-trái như mọi hình khác
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = sky
def flat(name, w, h, px, shadow=False, quality=88):  # chụp khung w×h (đơn vị px của at()) từ trên xuống, ảnh rộng px điểm
    target = at(w / 2, h / 2); cam.data.type, cam.data.ortho_scale, cam.data.clip_end = 'ORTHO', max(w, h) / S, 200
    cam.location = target + V((0, -COS, SIN)) * 40; cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = px, round(px * h / w)
    floor.hide_render = not shadow; scene.cycles.samples = 160
    fmt = scene.render.image_settings; fmt.file_format, fmt.color_mode, fmt.quality = 'WEBP', 'RGBA', quality
    scene.render.filepath = os.path.join(GOC, name.split('/')[0], 'hinh', name.split('/')[1] + '.webp')
    bpy.ops.render.render(write_still=True)
def stand(name, x, z, ortho, deg, line_w=.012):  # vật đứng, viền tối mảnh, có bóng; cỡ 192×192 như quân cờ vua
    hinh.OUT = os.path.join(GOC, name.split('/')[0], 'hinh'); floor.hide_render = False
    scene.render.resolution_x = scene.render.resolution_y = hinh.PX * hinh.K; scene.cycles.samples = 64
    fmt = scene.render.image_settings; fmt.file_format, fmt.color_mode = 'PNG', 'RGBA'
    aim(x, z, ortho, deg); shoot(name.split('/')[1], line_w)
def matte(m):  # bỏ ánh phản chiếu của trời: mực và gỗ sẫm khỏi bạc màu
    next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value = 0; return m
def noise(a, b, scale, rough=.9):  # hai màu loang đều mọi hướng: đất, cỏ
    return wood(a, b, (scale, scale, scale), rough, 0)

# ---------- Dò mìn ----------
def grass(k):
    light(2.9, .7); r = random.Random(k)
    slab(rr(1, 1.5, 38, 36.5, 5), -.42, -.05, noise('#8a5a30', '#5a3518', 5), .04)
    slab(rr(1, 1.5, 38, 34, 5), -.16, 0, noise('#5fae3a', '#3c8426', 4), .05)
    tones = [paint(c, .7, .05) for c in ('#6cc044', '#4f9f30', '#8bd45c', '#3f8a28')]
    for _ in range(520):
        x, y, h = r.uniform(4, 36), r.uniform(5, 34), r.uniform(.05, .11); p = at(x, y, 0)
        bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=.017, radius2=.002, depth=h * 1.7, location=p + V((0, 0, h * .7)), rotation=(r.uniform(-.7, .7), r.uniform(-.7, .7), 0)); wear(bpy.context.object, r.choice(tones))
    if k == 2:
        for x, y, c in ((29, 11, '#ffffff'), (11, 25, '#ffe066')):
            for a in range(5): wear(ball(.026, at(x + 1.7 * math.cos(a * 1.2566), y + 1.7 * math.sin(a * 1.2566), .13), (1, 1, .5)), paint(c, .5))
            wear(ball(.022, at(x, y, .145)), paint('#f0a020', .5))
def soil():
    light(2.5, .8); r = random.Random(3)
    slab(rr(-2, -2, 44, 44, 1), -.5, -.055, noise('#eed8a8', '#dcc084', 3), 0)
    ring(rr(-3, -3, 46, 46, 2), rr(1, .6, 38, 38.4, 5), -.4, 0, noise('#a8743e', '#7a4d24', 5), .02)
    for _ in range(9):
        x, y, q = r.uniform(5, 35), r.uniform(5, 35), r.uniform(.012, .03); wear(ball(q, at(x, y, -.045), (1.3, 1, .6)), paint(r.choice(('#cdb078', '#b89660', '#f6e8c8')), .8, 0))
def mine():
    steel, dark, lamp = paint('#3a4250', .28, .7, .55), paint('#1c212b', .4, .4, .4), paint('#ff2a1a', .15, 1)
    b = next(n for n in lamp.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value, b.inputs['Emission Strength'].default_value = (1, .06, .02, 1), .9
    c = V((0, 0, .66)); wear(ball(.50, c), steel)
    dirs = [V((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) for e, n, o in ((0, 8, .0), (.82, 6, .5), (-.82, 5, .3)) for a in [2 * math.pi * k / n + o for k in range(n)]] + [V((0, 0, 1))]
    for d in dirs: rod(c + d * .44, c + d * .64, .075, dark); wear(ball(.085, c + d * .65), steel)
    bpy.ops.mesh.primitive_torus_add(major_radius=.50, minor_radius=.035, location=c, rotation=(math.radians(14), 0, 0)); wear(finish(bpy.context.object), dark)
    f = V((-.12, -.80, .58)).normalized(); wear(ball(.15, c + f * .43), dark); wear(ball(.115, c + f * .49), lamp)
def flag():
    pole, gold, red = wood('#e8c488', '#c08a48', (6, 6, 1), .45, .3), paint('#ffc83a', .25, .7, .5), paint('#e0222a', .55, .15)
    wear(lathe('de', [(0, 0, 1), (.30, 0, 1), (.30, .07), (.20, .13, 1), (.10, .17, 1), (0, .17, 1)], 48), paint('#7a4a26', .5, .3))
    rod(V((0, 0, .1)), V((0, 0, 1.62)), .055, pole); wear(ball(.09, (0, 0, 1.66)), gold)
    nx, nz, W_ = 24, 12, .98; verts = [(.04 + W_ * i / nx, -.10 * math.sin(i / nx * 6.2) * (i / nx) ** .6, 1.54 - .70 * j / nz - (.70 * (.5 - j / nz)) * (i / nx) * .92 * 1.0) for i in range(nx + 1) for j in range(nz + 1)]
    f = mesh('co', verts, [(i * (nz + 1) + j, (i + 1) * (nz + 1) + j, (i + 1) * (nz + 1) + j + 1, i * (nz + 1) + j + 1) for i in range(nx) for j in range(nz)])
    md = f.modifiers.new('day', 'SOLIDIFY'); md.thickness = .035; wear(finish(f), red)

# ---------- Cờ tướng ----------
CHU = {'rK': '帥', 'rA': '仕', 'rB': '相', 'rN': '傌', 'rR': '俥', 'rC': '炮', 'rP': '兵', 'bK': '將', 'bA': '士', 'bB': '象', 'bN': '馬', 'bR': '車', 'bC': '砲', 'bP': '卒'}
def han(s, x, y, size, m, z, bold=.02):
    font = next((f for f in bpy.data.fonts if 'simsun' in f.filepath.lower()), None) or bpy.data.fonts.load('C:/Windows/Fonts/simsun.ttc')
    cu = bpy.data.curves.new('chu', 'FONT'); cu.font, cu.body, cu.size, cu.align_x, cu.align_y, cu.offset, cu.extrude = font, s, size / S, 'CENTER', 'CENTER', bold, .004
    ob = bpy.data.objects.new('chu', cu); scene.collection.objects.link(ob); ob.location, ob.scale = at(x, y, z), (1, 1 / SIN, 1); wear(ob, m)
def disc(p):
    light(2.7, .6); ink = matte(paint('#b8120f' if p[0] == 'r' else '#121216', .9, 0)); o = lambda r, k=128: oval(24, 23, r, r, k)  # tâm quân ở (24, 23) trong ảnh 52×52, chừa chỗ cho bóng
    slab(o(18.2), 0, .06, wood('#c08a4c', '#8f5c2a', (3, 3, 9)), .02)
    slab(o(19.3), .03, .25, wood('#f6dfae', '#e4bf80', (1.2, 6, 1.2), .32, .6), .055)
    ring(o(16.6), o(15.3), .2, .254, ink, .004)
    han(CHU[p], 24, 23.1, 25, ink, .256)
def xq_board():
    src = open(os.path.join(GOC, 'cotuong', 'board.js'), encoding='utf-8').read()
    s, f = map(int, re.search(r'const S = (\d+), F = (\d+), M = 27 \+ F;', src).groups()); m = 27 + f; w, h = 8 * s + 2 * m, 9 * s + 2 * m
    light(2.45, .55)
    dark, gold, ink = matte(wood('#8a4f26', '#4f2a12', (.8, 7, .8), .5, .15)), paint('#e8b040', .25, .6, .55), matte(paint('#4a260a', .9, 0))
    for k in range(6): slab(rr(f + (w - 2 * f) * k / 6, f, (w - 2 * f) / 6 + .2, h - 2 * f, .3, 1), -.3, 0, wood(*(('#f0d29a', '#dcae6a'), ('#ecca8e', '#d8a862'), ('#f3d8a4', '#e0b674'))[k % 3], (6, .7, 6), .5, .25), .004)
    ring(rr(1, 1, w - 2, h - 5, 11), rr(f, f, w - 2 * f, h - 2 * f, 4), -.4, .16, dark, .05)
    ring(rr(f, f, w - 2 * f, h - 2 * f, 4), rr(f + 1.8, f + 1.8, w - 2 * f - 3.6, h - 2 * f - 3.6, 3), -.1, .05, gold, .01)
    X, Y = (lambda c: m + c * s), (lambda r: m + r * s)
    def bar(x0, y0, x1, y1, t=1.3):
        d = V((x1 - x0, y1 - y0)).normalized() * t / 2; n = V((-d.y, d.x)); a, b = V((x0, y0)) - d, V((x1, y1)) + d
        slab([tuple(a + n), tuple(b + n), tuple(b - n), tuple(a - n)], -.02, .006, ink, 0)
    for r in range(10): bar(X(0), Y(r), X(8), Y(r))
    for c in range(9):
        for a, b in (((0, 9),) if c in (0, 8) else ((0, 4), (5, 9))): bar(X(c), Y(a), X(c), Y(b))
    for r0 in (0, 7): bar(X(3), Y(r0), X(5), Y(r0 + 2)); bar(X(5), Y(r0), X(3), Y(r0 + 2))
    e = 5
    for a, b in (((X(0) - e, Y(0) - e), (X(8) + e, Y(0) - e)), ((X(8) + e, Y(0) - e), (X(8) + e, Y(9) + e)), ((X(8) + e, Y(9) + e), (X(0) - e, Y(9) + e)), ((X(0) - e, Y(9) + e), (X(0) - e, Y(0) - e))): bar(*a, *b, 2.6)
    for r, c in [(2, 1), (2, 7), (7, 1), (7, 7)] + [(r, c) for r in (3, 6) for c in (0, 2, 4, 6, 8)]:
        for dx in (-1, 1):
            if 0 <= c + dx <= 8:
                for dy in (-1, 1): x, y = X(c) + 4 * dx, Y(r) + 4 * dy; bar(x, y, x + 7 * dx, y, 1.2); bar(x, y, x, y + 7 * dy, 1.2)
    for ch, c in (('楚', 1.45), ('河', 2.55), ('漢', 5.45), ('界', 6.55)): han(ch, X(c), Y(4.5), 27, ink, .006, .012)
    return w, h

# ---------- Xếp khối, Xếp gạch ----------
GO = re.search(r"const WOOD = \[null, (.*?)\]", open(os.path.join(GOC, 'xepkhoi', 'main.js'), encoding='utf-8').read()).group(1).replace("'", '').split(', ')
def block(k):
    light(2.7, .6); c = GO[k - 1]
    slab(rr(.9, .9, 38.2, 37.9, 6), 0, .08, wood(mix(c, '#2a1206', .6), mix(c, '#2a1206', .4), (2, 9, 2)), .02)
    slab(rr(.9, .9, 38.2, 34.6, 6), .02, .20, wood(mix(c, '#ffd890', .95), mix(c, '#4a1e06', .74), (1.4 + k * .2, 8, 1.4), .38, .45), .06)
    ring(rr(6.5, 6.2, 27, 24, 4), rr(7.5, 7.2, 25, 22, 3.2), .1, .203, wood(mix(c, '#2a1206', .62), mix(c, '#2a1206', .5), (2, 9, 2)), .002)
def slot():
    light(1.9, .45)
    slab(rr(-2, -2, 44, 44, 1), -.5, -.075, matte(wood('#5a3419', '#43250f', (1.2, 7, 1.2), .8, 0)), 0)
    ring(rr(-3, -3, 46, 46, 2), rr(1.2, .9, 37.6, 37.9, 5.5), -.4, 0, matte(wood('#371c0a', '#281305', (2, 8, 2), .8, 0)), .02)
def brick():
    light(2.6, .6); teal, pale = noise('#1f5f55', '#154840', 3, .3), noise('#86b8aa', '#5f9586', 5, .35)  # tối vừa đủ: nổi hơn 3:1 trên cả nền sáng lẫn nền tối
    b = next(n for n in teal.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Coat Weight'].default_value = .7
    slab(rr(.8, .8, 38.4, 38, 3.5), 0, .06, paint('#0a2622', .6, .1), .02)
    slab(rr(.8, .8, 38.4, 35.2, 3.5), .02, .18, teal, .05)
    cx, cy = 20, 18.4
    for q in range(4):  # hoa bốn cánh của gạch bông
        a = math.pi / 4 + q * math.pi / 2; u, n = V((math.cos(a), math.sin(a))), V((-math.sin(a), math.cos(a))); pts = [(t, 3.5 * math.sin(math.pi * t) ** .8) for t in [i / 14 for i in range(15)]]
        slab([tuple(V((cx, cy)) + u * (2.2 + 14 * t) + n * d) for t, d in pts] + [tuple(V((cx, cy)) + u * (2.2 + 14 * t) - n * d) for t, d in reversed(pts[1:-1])], .1, .186, pale, .003)
        a = q * math.pi / 2; slab(oval(cx + 12.5 * math.cos(a), cy + 11.5 * math.sin(a), 1.5, 1.5, 24), .1, .186, pale, .002)
    slab(oval(cx, cy, 2.1, 2.1, 32), .1, .188, paint('#f0b84a', .35, .5), .002)

JOBS = {**{f'domin/co{k}': (lambda k=k: (grass(k), flat(f'domin/co{k}', 40, 40, 160))) for k in (1, 2, 3)},
    'domin/dat': lambda: (soil(), flat('domin/dat', 40, 40, 160)),
    'domin/min': lambda: (hinh_light(), mine(), stand('domin/min', 0, .60, 1.72, 28)),
    'domin/lacco': lambda: (hinh_light(), flag(), stand('domin/lacco', .36, .84, 1.95, 14)),
    'cotuong/ban': lambda: (lambda wh: flat('cotuong/ban', *wh, 848, quality=84))(xq_board()),
    **{f'cotuong/{p}': (lambda p=p: (disc(p), flat(f'cotuong/{p}', 52, 52, 208, True))) for p in CHU},
    **{f'xepkhoi/k{k}': (lambda k=k: (block(k), flat(f'xepkhoi/k{k}', 40, 40, 160))) for k in range(1, 7)},
    'xepkhoi/o': lambda: (slot(), flat('xepkhoi/o', 40, 40, 160)),
    'xepgach/gach': lambda: (brick(), flat('xepgach/gach', 40, 40, 160))}
def hinh_light():  # bộ đèn của quân cờ vua: vật đứng cần viền sáng sau lưng
    area((-1.7, -1.9, 5.2), 1.5, 230, (1, .96, .88)); area((3.2, -2.0, 1.8), 2.4, 30, (.85, .92, 1)); area((1.6, 3.2, 2.6), 1.0, 120, (1, .95, .88)); area((-2.6, 2.4, 2.0), 1.0, 70, (1, .95, .88))
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .25

names = [n for n in JOBS if not want or any(n == a or n.startswith(a + '/') for a in want)]
assert names, f'không có hình nào khớp {want}'
for n in names:
    os.makedirs(os.path.join(GOC, n.split('/')[0], 'hinh'), exist_ok=True)
    clear(); JOBS[n](); print('XONG', n)
