# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Bìa trang chủ dựng 3D từ chính quân cờ, ngựa, bàn, xúc xắc trong game; ra shared/bia/V.webp (Cờ vua), N.webp (Cờ cá ngựa). Cần Blender 5.3 và Node:
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/bia3d.py            cả hai
#   blender -b --factory-startup --python-exit-code 1 -P shared/ve/bia3d.py -- V       chỉ Cờ vua
# Xuất xong thì tăng BIA_V trong shared/covers.js.
import os, sys
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', '..', *p) for p in (('covua', 've'), ('cangua', 've'))]
from hinh import *
from hinh import SIN
BIA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'bia')  # đặt sau import: hinh.py cũng có HERE, OUT riêng

def wipe(kinds=('MESH', 'CURVE', 'FONT', 'LIGHT')):
    for o in [o for o in scene.objects if o.type in kinds]: bpy.data.objects.remove(o)
def model(obs):  # chốt mọi modifier rồi cất khuôn: [(vật, ma trận)]; bản đặt vào cảnh là bản sao
    for o in obs:
        if o.type == 'MESH': bake(o)
    bpy.context.view_layer.update()
    kept = [(o, o.matrix_world.copy()) for o in obs]
    for o in obs: scene.collection.objects.unlink(o)
    return kept
def put(kept, x, y, z=0, turn=0, k=1, skin=()):  # skin: {vật gốc: vật liệu}
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(k, 4)
    for o, mw in kept:
        c = o.copy(); c.data = o.data.copy(); scene.collection.objects.link(c); c.matrix_world = m @ mw
        if o in skin: wear(c, skin[o])
def lamp(kind, at, to, power, color, size):
    d = bpy.data.lights.new('den', kind); d.energy, d.color = power, color
    if kind == 'SUN': d.angle = size
    else: d.size = size
    o = bpy.data.objects.new('den', d); scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
def sky(color, power):
    b = next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND'); b.inputs[0].default_value, b.inputs[1].default_value = (*lin(rgb(color)), 1), power
def backdrop(y, cx, cz, radius, stops):  # phông phát sáng, đậm nhạt toả tròn từ (cx, cz)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(cx, y, cz), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object
    m = bpy.data.materials.new('phong'); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    co, mp, gr, rp, em, out = (t.nodes.new(n) for n in ('ShaderNodeTexCoord', 'ShaderNodeMapping', 'ShaderNodeTexGradient', 'ShaderNodeValToRGB', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
    gr.gradient_type = 'SPHERICAL'; mp.inputs['Scale'].default_value = (1 / radius,) * 3
    el = rp.color_ramp.elements
    while len(el) < len(stops): el.new(.5)
    for e, (p, c) in zip(el, stops): e.position, e.color = p, (*lin(rgb(c)), 1)
    for a, b in ((co.outputs['Object'], mp.inputs[0]), (mp.outputs[0], gr.inputs[0]), (gr.outputs[0], rp.inputs[0]), (rp.outputs[0], em.inputs[0]), (em.outputs[0], out.inputs[0])): t.links.new(a, b)
    wear(o, m)
def shot(name, eye, look, lens, focus, blur):
    cam.data.type, cam.data.lens, cam.data.clip_end = 'PERSP', lens, 300
    cam.location = eye; cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, (Vector(focus) - Vector(eye)).length, blur
    scene.render.film_transparent, scene.cycles.samples = False, 96
    scene.render.resolution_x, scene.render.resolution_y = 640, 400
    f = scene.render.image_settings; f.file_format, f.color_mode, f.quality = 'WEBP', 'RGB', 88
    scene.render.filepath = os.path.join(BIA, f'{name}.webp'); bpy.ops.render.render(write_still=True)
    print('XONG', name)

def chess():
    wipe(('MESH', 'LIGHT'))
    piece = {}
    for p in 'KNQRBP':
        main, detail = BUILD[p](); piece[p] = (model([*main, *detail]), main, detail); wipe(('MESH',))
    def stand(c, p, x, y, turn=0):
        kept, main, detail = piece[p]; put(kept, x, y, 0, turn, 1.0, {**{o: MAT[c] for o in main}, **{o: DETAIL[c] for o in detail}})
    light, dark = [wood(a, b, (1.5, 9, 1.5), .22, .8) for a, b in (('#f3dcae', '#e0bd84'), ('#8a5430', '#5e3519'))]
    for i in range(-6, 8):
        for j in range(-3, 8): wear(box((.992, .992, .2), (i, j, -.1), bevel=.012), dark if (i + j) % 2 else light)
    stand('w', 'K', -.62, -.35); stand('b', 'N', .98, -.55, 4)
    for c, p, x, y in (('w', 'Q', -2.0, 1.9), ('b', 'P', -2.35, .55), ('w', 'P', 2.55, .75), ('b', 'R', 2.9, 2.5), ('b', 'B', .55, 2.6), ('w', 'P', -.6, 3.3), ('b', 'P', 1.8, 3.6), ('w', 'R', -3.6, 3.4)): stand(c, p, x, y)
    backdrop(9, .3, 2.2, 9, ((0, '#120c1e'), (.45, '#2a1c4a'), (.8, '#5a3f8f'), (1, '#8a68c4')))
    sky('#4a3a78', .35)
    lamp('AREA', (-3.4, -3.6, 5.2), (0, 0, .7), 420, (1, .93, .82), 1.6)
    lamp('AREA', (4.2, 2.6, 3.6), (.6, -.4, .8), 380, (.78, .66, 1), 1.4)
    lamp('AREA', (-3.6, 3.2, 3.0), (-.6, -.3, 1), 220, (1, .78, .5), 1.2)
    shot('V', (.35, -6.4, 1.75), (.18, 0, .80), 58, (.1, -.7, 1), .42)

def ludo():
    wipe(('MESH', 'LIGHT'))
    body, straps = horse(); rest = [o for o in scene.objects if o.type in ('MESH', 'CURVE') and o not in body and o not in straps]
    ngua = model([*body, *straps, *rest])
    cube = die(5, paint('#fff4dc', .22, .8), paint('#d6201a', .35, .4), paint('#1d1510', .35, .4)); cube.matrix_world = Matrix.Identity(4); xx = model([cube])
    build_board()
    bpy.context.view_layer.update()
    flat = Matrix.Diagonal((1, SIN, 1, 1))  # bỏ phần kéo dài bù máy quay của ảnh bàn
    for o in list(scene.objects):
        if o.type in ('MESH', 'FONT'): o.matrix_world = flat @ o.matrix_world
    bpy.context.view_layer.update()
    for o in list(scene.objects):  # hai chuồng gần máy quay: bỏ mái, rào, đống rơm kẻo che ngựa
        if o.type != 'MESH': continue
        ps = [o.matrix_world @ Vector(c) for c in o.bound_box]
        if max(p.y for p in ps) < -8.8 and max(p.z for p in ps) > .14 and not all(5.9 < p.x < 9.1 for p in ps) and max(p.x for p in ps) - min(p.x for p in ps) < 14: bpy.data.objects.remove(o)
    gold, brown, son = paint('#ffd24a', .25, .6), paint('#8a3a10', .4, .4), [paint(c, .35, .5) for c in ('#e02f2a', '#2c9a42', '#ffcf14', '#1f78d6')]
    def stand(c, x, y, turn, k): put(ngua, x, y, -.06 * k, turn, k, {**{o: son[c] for o in body}, **{o: brown if c == 2 else gold for o in straps}})
    stand(0, 6.12, -9.6, 152, 1.55); stand(3, 8.88, -9.6, 0, 1.55); stand(2, 3.75, -7.5, 150, 1.45); stand(1, 11.25, -7.5, 2, 1.45)
    put(xx, 7.5, -11.25, .43, 24, .86)
    backdrop(26, 7.5, 6, 34, ((0, '#6fb4e0'), (.5, '#a5d6f0'), (.85, '#dff2fb'), (1, '#fffaf0')))
    grass = [paint(c, .9, 0) for c in ('#7cc46a', '#5fae57')]
    for x, z, r, g in ((-4, -5.5, 9, 0), (20, -6.5, 10, 1), (8, -9.5, 11, 0)): wear(ball(r, (x, 17, z)), grass[g])
    wear(box((60, 60, .2), (7.5, -7, -.6)), wood('#b98350', '#8a5a30', (.3, 2.2, .3), .5, .2))
    sky('#cfe6f5', .75)
    lamp('SUN', (-6, -14, 12), (7.5, -9, 0), 2.7, (1, .95, .85), .12)
    shot('N', (7.5, -18.2, 3.5), (7.5, -9.0, 1.12), 44, (7.5, -10.2, 1), .22)

if __name__ == '__main__':
    assert set(want) <= {'V', 'N'}, f'tên lạ trong {want}'
    for n, scene_of in (('V', chess), ('N', ludo)):
        if not want or n in want: scene_of(); wipe()
