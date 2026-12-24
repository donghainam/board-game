# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Dựng bàn, ngựa 4 màu và xúc xắc của Cờ cá ngựa rồi xuất ảnh WebP ra cangua/hinh. Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P cangua/ve/hinh.py                    xuất hết
#   blender -b --factory-startup --python-exit-code 1 -P cangua/ve/hinh.py -- ban h0 x6        chỉ bàn, ngựa đỏ, mặt 6
import json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'covua', 've'))
sys.dont_write_bytecode = True
from quan import *
from quan import K, PX

OUT = os.path.join(HERE, '..', 'hinh')
MAU = ['#e03131', '#2f9e44', '#f2b200', '#1c7ed6']  # = --c0..--c3 trong index.html (có test báo lệch)

rgb = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
lin = lambda c: tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
mix = lambda a, b, t: '#' + ''.join(f'{round((x * t + y * (1 - t)) * 255):02x}' for x, y in zip(rgb(a), rgb(b)))
def paint(hexa, rough=.45, coat=.25, metal=0):
    m = bpy.data.materials.new('son'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*lin(rgb(hexa)), 1)
    b.inputs['Roughness'].default_value, b.inputs['Coat Weight'].default_value, b.inputs['Metallic'].default_value = rough, coat, metal
    return m
def wood(light, dark, scale, rough=.5, coat=.2):  # scale: số vân theo từng trục
    m = material('go', lin(rgb(light)), lin(rgb(dark)), rough, coat)
    next(n for n in m.node_tree.nodes if n.type == 'MAPPING').inputs['Scale'].default_value = scale
    return m
def wear(ob, m):
    ob.data.materials.clear(); ob.data.materials.append(m)
    return ob

# ================= Bàn =================
# Máy quay nghiêng ELEV độ nhưng mặt bàn được kéo dài bù lại, nên trên ảnh ô vẫn vuông và khớp từng điểm ảnh với toạ độ SVG của board.js.
# Mọi hình khai theo toạ độ SVG (px, py) của MẶT TRÊN; phần cao lên thì tự dời để vẫn rơi đúng chỗ.
ELEV, S, F, W = math.radians(58), 40, 14, 600
SIN, COS = math.sin(ELEV), math.cos(ELEV)
at = lambda px, py, z=0: Vector((px / S, -(py / S + z * COS) / SIN, z))

def slab(poly, z0, z1, m, bevel=.03):  # khối dựng đứng, mặt trên là đa giác poly ở độ cao z1
    top = [at(x, y, z1) for x, y in poly]; n = len(poly)
    verts = [(p.x, p.y, z0) for p in top] + [tuple(p) for p in top]
    ob = mesh('khoi', verts, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
    return wear(finish(ob, bevel, False), m)
def rr(x, y, w, h, r, k=6):  # hình chữ nhật bo góc
    out = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        out += [(cx + r * math.cos(math.radians(a0 + 90 * t / k)), cy + r * math.sin(math.radians(a0 + 90 * t / k))) for t in range(k + 1)]
    return out
oval = lambda x, y, rx, ry, k=48: [(x + rx * math.cos(2 * math.pi * t / k), y + ry * math.sin(2 * math.pi * t / k)) for t in range(k)]
star = lambda x, y, r, tips=5, deep=.45: [(x + (r if t % 2 == 0 else r * deep) * math.sin(math.pi * t / tips), y - (r if t % 2 == 0 else r * deep) * math.cos(math.pi * t / tips)) for t in range(2 * tips)]
def ring(outer, inner, z0, z1, m, bevel=.03):  # khung rỗng giữa; hai vòng cùng số điểm
    n = len(outer); assert n == len(inner)
    top = [at(x, y, z1) for x, y in (*outer, *inner)]
    verts = [tuple(p) for p in top] + [(p.x, p.y, z0) for p in top]; faces = []
    for i in range(n):
        j = (i + 1) % n
        faces += [(i, j, n + j, n + i), (2 * n + i, 2 * n + j, j, i), (n + i, n + j, 3 * n + j, 3 * n + i), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i)]
    return wear(finish(mesh('khung', verts, faces), bevel, False), m)
def rod(a, b, r, m):  # thanh tròn nối 2 điểm 3D
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=r, depth=(b - a).length, location=(a + b) / 2, rotation=(b - a).to_track_quat('Z', 'Y').to_euler())
    return wear(finish(bpy.context.object), m)
def text(s, px, py, size, m, z=.012):
    cu = bpy.data.curves.new('chu', 'FONT'); cu.body, cu.size, cu.align_x, cu.align_y, cu.offset, cu.extrude = s, size / S, 'CENTER', 'CENTER', .020, .006
    ob = bpy.data.objects.new('chu', cu); scene.collection.objects.link(ob)
    ob.location, ob.scale = at(px, py, z), (1, 1 / SIN, 1)
    cu.materials.append(m)

def layout():  # hỏi thẳng board.js / engine.js nên không bao giờ lệch với chỗ ngựa đứng
    js = '''const b = await import('./board.js'), { DOOR, absSquare } = await import('./engine.js'), C = [0, 1, 2, 3], sq = [];
      for (const c of C) for (let p = 0; p <= DOOR; p++) sq[absSquare(c, p)] = b.center(c, p, 0);
      console.log(JSON.stringify({ S: b.S, W: b.W, sq, start: C.map((c) => absSquare(c, 0)), door: C.map((c) => absSquare(c, DOOR)),
        lane: C.map((c) => [1, 2, 3, 4, 5, 6].map((k) => b.center(c, DOOR + k, 0))), pad: C.map((c) => C.map((h) => b.center(c, -1, h))), yard: b.YARD }))'''
    out = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=os.path.join(HERE, '..'), capture_output=True, text=True, check=True).stdout)
    assert (out['S'], out['W']) == (S, W) and len(out['sq']) == 52
    return out

def build_board():
    import random
    rnd, L = random.Random(7), layout()
    dark, oak, cream = wood('#8a4f26', '#532c13', (.8, 7, .8), .4, .5), wood('#e3bd80', '#cf9f5e', (1.2, 8, 1.2), .5, .2), [wood(a, b, (2, 9, 2), .42, .3) for a, b in (('#fff6e2', '#f6e6c6'), ('#fdf2da', '#f3e0bb'), ('#fffaec', '#f8ebd0'))]
    gold, white, ink = paint('#f0b93a', .25, .6, .55), paint('#fffaf0', .4, .3), paint('#5b3d22', .6, 0)
    post, stripe = wood('#f1d29a', '#dcb274', (5, 5, 1), .5, .2), paint('#fff4de', .55, .1)
    son = [paint(c) for c in MAU]; nhat = [paint(mix(c, '#fff3da', .45), .5, .2) for c in MAU]; san = [wood(mix(c, '#fff3da', .34), mix(c, '#f6e2ba', .44), (2.2, 2.2, 2.2), .8, 0) for c in MAU]; mai = [paint(c, .6, .1) for c in MAU]
    # Khung gỗ: mặt trên chừa lại 7px ở đáy ảnh cho thành trước.
    ring(rr(-F + 1, -F + 1, W + 2 * F - 2, W + 2 * F - 8, 22), rr(-3, -3, W + 6, W + 6, 10), -.30, .12, dark, .05)
    ring(rr(-4.5, -4.5, W + 9, W + 9, 11), rr(-1.5, -1.5, W + 3, W + 3, 9), -.3, .13, gold, .015)
    slab(rr(-4, -4, W + 8, W + 8, 10), -.4, -.12, oak, 0)
    tile = lambda x, y, m, z=0: slab(rr(x - 18.4, y - 18.8, 36.8, 35.4, 7), -.2, z, m, .035)
    for i, (x, y) in enumerate(L['sq']):
        if i in L['start']: tile(x, y, son[L['start'].index(i)]); slab(star(x, y - 1, 13), 0, .05, white, .012)
        else: tile(x, y, nhat[L['door'].index(i)] if i in L['door'] else rnd.choice(cream))
    # Giữa bàn: bệ gỗ sẫm viền vàng, huy hiệu và cúp.
    c0, c1 = 6 * S, 9 * S; m = W / 2
    slab(rr(c0 + 1, c0 + 1, 118, 117, 12), -.2, -.02, dark, .03)
    ring(rr(c0 + 3, c0 + 3, 114, 113, 10), rr(c0 + 5.5, c0 + 5.5, 109, 108, 8), -.1, 0, gold, .01)
    for c, lane in enumerate(L['lane']):
        deep = paint(mix(MAU[c], '#2b1a0e', .34), .6, 0)
        for k, (x, y) in enumerate(lane, 1):
            tile(x, y, nhat[c] if k < 6 else son[c], 0 if k < 6 else .05)
            text(str(k), x, y - 1, 27 if k < 6 else 29, deep if k < 6 else white, .012 if k < 6 else .062)
    for x in (c0 + 20, c1 - 20):
        for y in (c0 + 20, c1 - 20): slab(star(x, y, 11, 4, .34), -.05, .02, gold, .012)
    slab(oval(m, m, 25, 25), -.1, .10, gold, .03); slab(oval(m, m, 21.5, 21.5), -.1, .115, paint('#4f220c', .5, .2), .01)
    cup = wear(lathe('cup', [(0, 0, 1), (.21, 0, 1), (.21, .07, 1), (.11, .11), (.055, .2), (.075, .28), (.2, .36), (.25, .52), (.26, .66, 1), (.225, .66, 1), (.2, .5), (0, .42, 1)], 48), paint('#ffe08a', .3, .6, .3))
    cup.location = at(m, m + 15, .14)
    parts = [cup]
    for d in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=.115, minor_radius=.032, location=cup.location + Vector((d * .27, 0, .50)), rotation=(math.pi / 2, 0, 0)); parts.append(wear(finish(bpy.context.object), cup.data.materials[0]))
    big = Matrix.Translation(cup.location) @ Matrix.Rotation(math.radians(-44), 4, 'X') @ Matrix.Scale(1.3, 4) @ Matrix.Translation(-cup.location)  # ngả ra sau để thấy thân cúp, không phải miệng cúp
    bpy.context.view_layer.update()
    for ob in parts: ob.matrix_world = big @ ob.matrix_world

    # Bốn khu chuồng
    straw = [paint(h, .7, 0) for h in ('#d9a945', '#c48f2f', '#e8c46a')]
    for c, (r0, k0) in enumerate(L['yard']):
        ox, oy, N = k0 * S, r0 * S, 6 * S
        P = lambda x, y, z=0: at(ox + x, oy + y, z)
        slab(rr(ox + 4, oy + 4, N - 8, N - 9, 15), -.25, .02, son[c], .05)
        slab(rr(ox + 17, oy + 17, N - 34, N - 34, 8), -.1, .03, san[c], .01)
        for _ in range(42):
            x, y, a = rnd.uniform(24, N - 24), rnd.uniform(48, N - 28), rnd.uniform(0, math.pi); d = Vector((math.cos(a), math.sin(a), 0)) * rnd.uniform(.08, .17)
            rod(P(x, y, .045) - d, P(x, y, .05) + d, .020, rnd.choice(straw))
        for x, y in L['pad'][c]:
            slab(oval(x, y + 10, 27.5, 18.5), 0, .10, oak, .03); slab(oval(x, y + 10, 23.5, 15), 0, .115, cream[0], .012)
        # Hàng rào trái, phải, dưới
        a, b, top = 19, N - 19, 44
        for z in (.16, .38):
            for p, q in (((a, top), (a, b)), ((b, top), (b, b)), ((a, b), (b, b))): rod(P(*p, 0) + Vector((0, 0, z)), P(*q, 0) + Vector((0, 0, z)), .066, post)
        for t in range(6):
            spots = [(a, top + (b - top) * t / 5), (b, top + (b - top) * t / 5)] + ([(a + (b - a) * t / 5, b)] if 0 < t < 5 else [])
            for x, y in spots:
                o = P(x, y); rod(o, o + Vector((0, 0, .50)), .092, post); wear(ball(.105, o + Vector((0, 0, .51)), (1, 1, .6)), post)
        # Đống rơm giữa hai bệ dưới
        o = P(N / 2, N - 46, 0); hay = wear(box((.62, .34, .30), o + Vector((0, 0, .15)), bevel=.05), wood('#e9c268', '#bb8730', (1.5, 14, 14), .9, 0))
        for dx in (-.16, .16): wear(box((.035, .355, .315), o + Vector((dx, 0, .15)), bevel=.01), ink)
        # Mái hiên sọc: tấm dốc về phía người xem, mép trước lượn sóng.
        w, zb, zf = (N - 12) / 8, 1.05, .74
        for k in range(8):
            x0, x1 = 6 + w * k, 6 + w * (k + 1); q = [P(x0, 7, zb), P(x1, 7, zb), P(x1, 32, zf), P(x0, 32, zf)]; dn = Vector((0, 0, -.05)); mm = stripe if k % 2 else mai[c]
            wear(mesh('mai', [*q, *[p + dn for p in q]], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), mm)
            f = P((x0 + x1) / 2, 32, zf); R = w / S / 2; arc = [Vector((-R, 0, 0))] + [Vector((-R * math.cos(math.pi * t / 14), 0, -.13 - R * 1.15 * math.sin(math.pi * t / 14))) for t in range(15)] + [Vector((R, 0, 0))]
            nn = len(arc); wear(mesh('ria', [f + p for p in arc] + [f + p + Vector((0, .035, 0)) for p in arc], [tuple(range(nn)), tuple(range(nn, 2 * nn))] + [(i, (i + 1) % nn, (i + 1) % nn + nn, i + nn) for i in range(nn)]), mm)
        rod(P(3, 7, zb), P(N - 3, 7, zb), .075, dark)
        for x in (10, N - 10): o = P(x, 32, zf); rod(Vector((o.x, o.y, 0)), o, .07, post)

def render_board(path):
    PXB = 1256  # gấp đôi 628 đơn vị của viewBox
    for ob in [o for o in scene.objects if o.type == 'LIGHT']: bpy.data.objects.remove(ob)
    sun = bpy.data.objects.new('nang', bpy.data.lights.new('nang', 'SUN')); scene.collection.objects.link(sun)
    sun.data.energy, sun.data.angle, sun.data.color = 2.35, math.radians(9), (1, .96, .88)
    sun.rotation_euler = Vector((1.0, -.75, -2.1)).to_track_quat('-Z', 'Y').to_euler()  # nắng trên-trái
    next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[1].default_value = .50
    floor.hide_render = True
    target = at(W / 2, W / 2); cam.data.ortho_scale, cam.data.clip_end = (W + 2 * F) / S, 200
    cam.location = target + Vector((0, -COS, SIN)) * 40
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x = scene.render.resolution_y = PXB
    build_board()
    fmt = scene.render.image_settings; fmt.file_format, fmt.quality = 'WEBP', 84
    scene.render.filepath = path; bpy.ops.render.render(write_still=True)

# ================= Ngựa và xúc xắc =================
def aim(x, z, ortho, deg):
    t, target = math.radians(deg), Vector((x, 0, z)); cam.data.ortho_scale = ortho
    cam.location = target + Vector((0, -math.cos(t), math.sin(t))) * 8
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
def shoot(name, line_w):
    with tempfile.TemporaryDirectory() as tmp:
        scene.render.filepath = os.path.join(tmp, 'a.png'); bpy.ops.render.render(write_still=True)
        export(scene.render.filepath, os.path.join(OUT, f'{name}.webp'), (.150, .088, .045), line_w)

# Ngựa to đầu, bờm dày, mắt to, viền đậm: trên điện thoại chỉ còn khoảng 36px. Trả về (phần sơn màu, dây cương).
def horse():
    gold, mane_m, white, black = paint('#ffd24a', .25, .6), paint('#3a1d0d', .7, 0), paint('#ffffff', .3, .5), paint('#1a100a', .2, 1)
    base = lathe('de', [(0, .06, 1), (.45, .06, 1), (.49, .10), (.49, .20), (.45, .25, 1), (.38, .27), (.36, .31, 1), (0, .31, 1)])
    parts, locks = horse_head(ear=(.085, -.05, .10, 1.46))
    head = join(parts); soften(head, .012, 4); finish(head)
    locks += [ball(r, (x, 0, z), (.8 / 1.5, 1 / 1.35, 1 / 1.5)) for x, z, r in ((-.085, 1.33, .11), (-.125, 1.27, .09))]  # tóc trước trán
    for l in locks: l.scale = (l.scale[0] * 1.5, l.scale[1] * 1.35, l.scale[2] * 1.5)
    mane = join(locks); soften(mane, .014, 3); wear(finish(mane), mane_m)

    def skin(x, z, side):  # điểm trên da ngựa ở (x, z), nhìn từ một bên
        hit, p, *_ = head.ray_cast(Vector((x, side * 2, z)), Vector((0, -side, 0)))
        return p if hit else None
    straps, face = [], []
    for side in (-1, 1):
        for a, b in (((-.375, .955), (-.265, .735)), ((-.31, .86), (-.02, 1.06))):
            pts = [p for t in range(25) if (p := skin(a[0] + (b[0] - a[0]) * t / 24, a[1] + (b[1] - a[1]) * t / 24, side))]
            cu = bpy.data.curves.new('day', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', .036, 4
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
            for q, p in zip(sp.points, pts): q.co = (*p, 1)
            straps.append(bpy.data.objects.new('day', cu)); scene.collection.objects.link(straps[-1])
        eye = skin(-.185, 1.085, side)
        face += [wear(ball(.090, eye, (1, .5, 1)), white), wear(ball(.054, eye + Vector((-.016, side * .032, -.004)), (1, .5, 1)), black), wear(ball(.028, skin(-.41, .80, side)), black)]
    rim = wear(lathe('vien', [(.36, .30, 1), (.40, .285, 1), (.415, .31), (.385, .335), (.34, .33, 1)]), gold)
    bpy.context.view_layer.update()
    for ob in (base, rim): ob.matrix_world = Matrix.Diagonal((1.14, 1, 1, 1)) @ ob.matrix_world
    for ob in (head, mane, *straps, *face): ob.matrix_world = Matrix.Diagonal((1.38, 1.25, 1, 1)) @ Matrix.Rotation(math.radians(14), 4, 'Z') @ ob.matrix_world
    return [base, head], straps

PIP = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, -1), (-1, 1), (1, -1), (1, 1)], 5: [(-1, -1), (-1, 1), (1, -1), (1, 1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
def die(front, skin, red, black):
    # Mặt kết quả quay thẳng về người xem, chỉ hé mặt trên và mặt bên; hai mặt đối nhau cộng lại bằng 7.
    top = next(n for n in (2, 3) if n not in (front, 7 - front)); side = next(n for n in range(1, 7) if n not in (front, 7 - front, top, 7 - top))
    bpy.ops.mesh.primitive_cube_add(size=1); cube = bpy.context.object
    md = cube.modifiers.new('b', 'BEVEL'); md.width, md.segments = .17, 14
    bake(cube); wear(cube, skin)
    tools = {}
    for value, n, u, v in ((front, (0, -1, 0), (1, 0, 0), (0, 0, 1)), (top, (0, 0, 1), (1, 0, 0), (0, 1, 0)), (side, (1, 0, 0), (0, 1, 0), (0, 0, 1))):
        n, u, v = map(Vector, (n, u, v)); r = .24 if value == 1 else .118
        for a, b in PIP[value]: tools.setdefault(value in (1, 4), []).append(ball(r, n * (.5 + r * .4) + u * a * .25 + v * b * .25))
    for is_red, obs in tools.items():  # gộp chấm cùng màu thành một dao khoét; khoét từng chấm thì có chấm bị mất
        tool = wear(join(obs), red if is_red else black)
        md = cube.modifiers.new('cat', 'BOOLEAN'); md.operation, md.object, md.solver, md.material_mode = 'DIFFERENCE', tool, 'EXACT', 'TRANSFER'
        bake(cube); bpy.data.objects.remove(tool)
    cube.matrix_world = Matrix.Rotation(math.radians(15), 4, 'X') @ Matrix.Rotation(math.radians(-15), 4, 'Z')
    bpy.context.view_layer.update()
    return cube
def pips(file, cube):  # đếm chấm mặt trước ngay trên ảnh đã xuất: thiếu chấm là sai luật
    from bpy_extras.object_utils import world_to_camera_view
    px = np.array(bpy.data.images.load(file).pixels[:]).reshape(PX, PX, 4)
    spots = [world_to_camera_view(scene, cam, cube.matrix_world @ Vector((a * .25, -.5, b * .25))) for a in (-1, 0, 1) for b in (-1, 0, 1)]
    return sum(bool(px[int(c.y * PX), int(c.x * PX), 1] < .45) for c in spots)

if __name__ == '__main__':
    names = [n for n in ('ban', 'h0', 'h1', 'h2', 'h3', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6') if not want or n in want]
    assert names and set(want) <= set(names), f'tên lạ trong {want}'
    os.makedirs(OUT, exist_ok=True)
    clear = lambda: [bpy.data.objects.remove(o) for o in list(scene.objects) if o.type in ('MESH', 'CURVE', 'FONT') and o is not floor]
    if any(n[0] == 'h' for n in names):
        aim(.02, .80, 1.86, 14); floor.location.z = .06
        body, straps = horse(); gold, brown = paint('#ffd24a', .25, .6), paint('#8a3a10', .4, .4)
        for n in names:
            if n[0] != 'h': continue
            c = int(n[1]); m = paint(('#e02f2a', '#2c9a42', '#ffcf14', '#1f78d6')[c], .45, .25)
            for ob in body: wear(ob, m)
            for ob in straps: wear(ob, brown if c == 2 else gold)  # ngựa vàng thì dây cương nâu cho khỏi chìm
            shoot(n, .026); print('XONG', n)
        clear()
    if any(n[0] == 'x' for n in names):
        aim(0, 0, 1.26, 0); floor.hide_render = True; area((-1.8, -5, 2.6), 3, 330, (1, .98, .94))
        look = paint('#fff4dc', .22, .8), paint('#d6201a', .35, .4), paint('#1d1510', .35, .4)
        for n in names:
            if n[0] != 'x': continue
            cube = die(int(n[1]), *look); shoot(n, 0); got = pips(os.path.join(OUT, f'{n}.webp'), cube)
            assert got == int(n[1]), f'mặt {n[1]} đếm được {got} chấm'
            clear(); print('XONG', n, 'đếm được', got, 'chấm')
    if 'ban' in names: render_board(os.path.join(OUT, 'ban.webp')); print('XONG ban')
