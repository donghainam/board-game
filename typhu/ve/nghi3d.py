# SPDX-License-Identifier: GPL-3.0-or-later
# (Riêng file này theo GPL vì gọi API của Blender; ảnh xuất ra thì không.)
# Khu nghỉ trên ô bãi biển đã có chủ, 4 mức theo số bãi đang có × 6 màu người chơi, ra typhu/hinh/nghi/<số bãi>-<màu>.webp. Khung ảnh, góc nhìn như nhà (nha3d.py):
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nghi3d.py               cả bộ
#   blender -b --factory-startup --python-exit-code 1 -P typhu/ve/nghi3d.py -- 4          một mức; MAU=0, NHAP=1 để xem nháp
# Xuất xong thì tăng PIC_V trong typhu/main.js.
import os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from nha3d import *

def nen_cat():  # mảnh bãi cát, mép có vân gợn
    X, Y = np.meshgrid(np.linspace(-.95, .95, 260), np.linspace(-.95, .95, 260)); g = np.sin((Y + .10 * np.sin(X * 4)) * 26) * .5 + .5; luoi(X, Y, .052 + .008 * g + .012 * nhieu(X, Y, 3, 3, 2), dai(nhieu(X, Y, 3, 4, 5) * .7 + g * .3, ((.2, '#dcb478'), (.6, '#f2d8a4'), (.9, '#fbeac6'))), mat_mau(.95, .1, .5, 60)); wear(box((1.92, 1.92, .055), (0, 0, .0275), bevel=.008), chat('#d8b47c', '#a98250', 4, .95, .5))
def quay_dua(at, ow, k=1):  # quầy nước dừa mái lá
    def f():
        g, tranh, xanh = go('#a87440', '#6e4622', (5, 5, 1), .7), chat('#e6c682', '#a88448', 12, .95, 1), nham(chat('#7fae44', '#4f7a2a', 8, .5, .2), .3); [tru((a * .24, b * .20, 0), (a * .24, b * .20, .78), .020, g, 12) for a in (-1, 1) for b in (-1, 1)]; wear(box((.56, .46, .30), (0, 0, .15), bevel=.008), dan('#d0a058', '#aa7c3a', '#5c3e18', .30, .05, .65)); wear(box((.64, .54, .035), (0, 0, .315), bevel=.008), g)
        wear(box((.58, .02, .11), (0, -.235, .20), bevel=.004), ow); [wear(ball(.052, (x, y, .375), (1, 1, 1.05)), xanh) for x, y in ((-.20, -.16), (-.08, -.18), (.05, -.15), (-.15, -.05))]; wear(ball(.058, (.19, -.16, .38)), xanh); tru((.19, -.16, .42), (.23, -.19, .52), .008, DO, 8); doi(cum(mai_la, .42, .36, .74, .36, tranh, .30, 6, .016), (0, 0, 0))
    return doi(cum(f), at, k=k)
def nha_go(at, ow, k=1):  # nhà gỗ mái lá trên sàn cột, cửa và diềm mái màu chủ
    def f():
        g, van, tranh, kinh = go('#a87440', '#6e4622', (5, 5, 1), .7), go('#d09a5c', '#9a6a36', (9, 9, .7), .7), chat('#e2c07a', '#a07c42', 12, .95, 1), sang('#ffc873', .8); [tru((a * .40, b, 0), (a * .40, b, .22), .026, g, 12) for a in (-1, 0, 1) for b in (-.42, .24)]; wear(box((.92, .80, .045), (0, -.08, .23), bevel=.006), g); wear(box((.76, .52, .52), (0, .03, .51), bevel=.006), van); [wear(box((.012, .53, .46), (x, .03, .48), bevel=0), g) for x in (-.38, .38)]
        wear(box((.19, .02, .34), (0, -.237, .43), bevel=.004), ow); [(wear(box((.17, .02, .18), (x, -.236, .50), bevel=0), kinh), wear(box((.20, .03, .020), (x, -.240, .60), bevel=0), g), wear(box((.20, .03, .020), (x, -.240, .40), bevel=0), g), wear(box((.012, .03, .18), (x, -.242, .50), bevel=0), g)) for x in (-.23, .23)]; wear(box((.02, .20, .18), (.383, .03, .50), bevel=0), kinh)
        [tru((x, -.45, .25), (x, -.45, .77), .018, g, 12) for x in (-.42, .42)]; [wear(box((.32, .018, .018), (s * .27, -.45, z), bevel=0), g) for s in (-1, 1) for z in (.33, .41)]; [wear(box((.22, .10, .045), (0, -.52 - .09 * i, .17 - .07 * i), bevel=.004), g) for i in range(2)]; doi(cum(mai_la, .54, .50, .74, .42, tranh, .45, 7, .016), (0, -.05, 0)); wear(box((1.04, .030, .050), (0, -.55, .745), bevel=.006), ow); wear(box((.030, .96, .050), (.54, -.05, .745), bevel=.006), ow)
    return doi(cum(f), at, k=k)
def ho_boi(at, a, b, ow):  # hồ bơi viền đá, phao tròn màu chủ
    x, y, z = at; wear(box((2 * a + .16, 2 * b + .16, .05), (x, y, z), bevel=.015), chat('#f4ecdc', '#cdc2aa', 7, .7, .2, .08)); U, V_ = np.meshgrid(np.linspace(-a, a, 160), np.linspace(-b, b, 120)); van = (1 - np.abs(2 * nhieu(U, V_, 7, 2, 3) - 1)) ** 10; luoi(x + U, y + V_, z + .032 + .006 * nhieu(U, V_, 6, 3, 1), np.dstack((tron(dai(nhieu(U, V_, 2, 3, 4), ((.2, '#17a2cc'), (.8, '#5cd4e6'))), '#ffffff', van * .7), np.ones(U.shape))), mat_mau(.3, .6, 0, 30, .05))
    trang = paint('#ffffff', .4, .4); torus(.085, .032, (x + a * .35, y + .04, z + .055), m=trang); [wear(ball(.036, (x + a * .35 + .085 * math.cos(t), y + .04 + .085 * math.sin(t), z + .055), (1.1, 1.1, .95)), ow) for t in np.arange(0, 6.2, math.pi / 2)]
def nghi(n):
    nen_cat(); z, ow, trang = .06, son_chu(rough=.6, coat=.1), paint('#fff8ee', .6, .1); D = lambda x, y, r, h: du((x, y, z), r, h, ow, trang); G = lambda x, y, g=0, k=.68: ghe_nam((x, y, z), g, ow, k)
    if n == 1: D(.02, .10, .55, .98); G(-.52, -.18, -10); G(.52, -.30, 8); sao_bien((-.10, -.70, z), .11, '#e8642e', 20)
    if n == 2: quay_dua((-.34, .42, z), ow, 1.25); D(.44, .02, .46, .86); G(.06, -.52, -6); G(.62, -.56, 8)
    if n == 3: dua_that((-.78, .74, z), 1.55, (.10, -.02), .42, 12); nha_go((-.18, .34, z), ow, 1.18); quay_dua((.64, .02, z), ow, .92); G(-.22, -.60, -8, .66); D(.34, -.58, .34, .66)
    if n == 4: dua_that((-.82, .10, z), 1.6, (-.04, -.02), .40, 12); dua_that((.86, .86, z), 1.35, (.02, -.06), .38, 12); nha_go((-.36, .52, z), ow, 1.02); nha_go((.52, .56, z), ow, .88); ho_boi((-.12, -.42, z), .52, .28, ow); G(.66, -.28, 12, .60); D(.72, -.66, .30, .58)

if __name__ == '__main__':
    assert set(want) <= set('1234'), f'mức lạ: {want}'
    for n in map(int, want or '1234'):
        wipe(); CHU.clear(); q.seed(n); nghi(n); doi([o for o in scene.objects if o.type in ('MESH', 'CURVE', 'FONT')], rot=(0, 0, -45)); xuat_mau(lambda c: f'../nghi/{n}-{c}'); print('XONG', n, flush=True)
