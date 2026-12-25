// Khu nghỉ bãi biển 4 mức và khối dựng cho hình đứng trên ô, vẽ bằng code rồi xuất ra ảnh (xuat.mjs). Nhà 5 cấp của từng nhân vật dựng 3D ở nha3d.py. Màu chủ viết là 'var(--own)', lúc xuất thay bằng màu thật.
import { f, rng, range, lin, H, coco } from './chung.js';

// ================= Nhà 3D (isometric) =================
// Cùng khung với bản cũ: viewBox "-52 -122 104 154", tâm ô ở (0,0); u, v ∈ [-1, 1], h = độ cao.
export const iso = (u, v, h) => [(u - v) * 25, (u + v) * 14.5 - h];
const P = (pts) => pts.map((p) => iso(...p).map(f).join(',')).join(' ');
const poly = (pts, fill, extra = '') => `<polygon points="${P(pts)}" fill="${fill}" ${extra}/>`;
// Dán hình phẳng W×Ht (gốc trên-trái) lên mặt phẳng 3D: o gốc, x điểm cuối cạnh ngang, y điểm cuối cạnh dọc.
function face(o, x, y, W, Ht, svg) {
  const [ox, oy] = iso(...o), [ax, ay] = iso(...x), [bx, by] = iso(...y);
  return `<g transform="matrix(${[(ax - ox) / W, (ay - oy) / W, (bx - ox) / Ht, (by - oy) / Ht, ox, oy].map((n) => n.toFixed(4)).join(' ')})">${svg}</g>`;
}
const wallL = (u0, u1, v, h0, h1, svg) => face([u0, v, h1], [u1, v, h1], [u0, v, h0], (u1 - u0) * 50, h1 - h0, svg);
const wallR = (u, v1, v0, h0, h1, svg) => face([u, v1, h1], [u, v0, h1], [u, v1, h0], (v1 - v0) * 50, h1 - h0, svg);
const R = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${extra}/>`;

const BDEFS = `<filter id="stucco" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".11 .07" numOctaves="5" seed="9" result="n"/>
  <feColorMatrix in="n" values=".4 0 0 0 .76  .4 0 0 0 .75  .4 0 0 0 .72  0 0 0 0 1" result="c"/><feBlend in="SourceGraphic" in2="c" mode="multiply" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>
<filter id="grit" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values=".5 0 0 0 .66  .5 0 0 0 .66  .5 0 0 0 .66  0 0 0 0 1" result="c"/><feBlend in="SourceGraphic" in2="c" mode="multiply" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>
<filter id="sh" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="1.8"/></filter><filter id="sh1" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation=".7"/></filter>`
  + lin('lit', [[0, '#fff5d8', .3], [1, '#5a3a10', .14]]) + lin('dark', [[0, '#1a2340', .26], [1, '#1a2340', .42]]) + lin('under', [[0, '#120a04', .72], [1, '#120a04', 0]])
  + lin('sheen', [[0, '#fff', .16], [.5, '#fff', .02], [1, '#000', .2]]) + lin('woodv', [[0, '#a7683a'], [.5, '#7d4622'], [1, '#54290f']], H) + lin('postg', [[0, '#d29a63'], [1, '#5f3416']], H)
  + lin('glass', [[0, '#dff2fb'], [.4, '#86b9d6'], [1, '#2f617f']], 'x1="0" y1="0" x2=".5" y2="1"') + lin('glassd', [[0, '#8fb6cf'], [1, '#1f4560']]) + lin('warm', [[0, '#ffe9ae'], [1, '#e59a3c']])
  + lin('jar', [[0, '#c58a5c'], [.4, '#8d5430'], [1, '#3b1d0d']], H) + lin('steel', [[0, '#8b969e'], [.3, '#f6f9fa'], [1, '#69747c']], H);
export const bsvg = (body, vb = '-52 -122 104 154') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${BDEFS}</defs>${body}</svg>`;

// Mái ngói: từng viên có màu lệch nhẹ, mép dưới bo, bóng dưới mỗi hàng. Toạ độ phẳng W×Ht, y = 0 là nóc.
function tileRoof(W, Ht, cols, rows, seed, shade = 0) {
  const r = rng(seed), cw = W / cols, rh = Ht / rows; let s = R(0, 0, W, Ht, 'var(--own)') + R(0, 0, W, Ht, '#000', 'fill-opacity=".35"');
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = i * cw, y = j * rh, k = r(), d = `M${f(x + .06)} ${f(y)}h${f(cw - .12)}v${f(rh * .72)}q${f(-cw / 2 + .06)} ${f(rh * .5)} ${f(-cw + .12)} 0Z`;
    s += `<path d="${d}" fill="var(--own)"/><path d="${d}" fill="${k < .5 ? '#1a0a05' : '#fff0d8'}" fill-opacity="${f(k < .5 ? k * .5 : (k - .5) * .42)}"/>`
      + `<path d="M${f(x + cw * .3)} ${f(y + rh * .1)}v${f(rh * .68)}" stroke="#fff" stroke-opacity=".24" stroke-width="${f(cw * .16)}"/><path d="M${f(x + cw * .9)} ${f(y)}v${f(rh * .8)}" stroke="#000" stroke-opacity=".3" stroke-width="${f(cw * .16)}"/>`;
  }
  return s + R(0, 0, W, Ht, 'url(#sheen)') + (shade ? R(0, 0, W, Ht, '#101830', `fill-opacity="${shade}"`) : '');
}

// ---------- Mảnh dùng chung cho khu nghỉ ----------
const solid = (x0, y0, x1, y1, h0, h1, c, top = '#fff', to = .28) => wallL(x0, x1, y1, h0, h1, R(0, 0, (x1 - x0) * 50, h1 - h0, c)) + wallR(x1, y1, y0, h0, h1, R(0, 0, (y1 - y0) * 50, h1 - h0, c) + R(0, 0, (y1 - y0) * 50, h1 - h0, 'url(#dark)'))
  + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], c) + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], top, `fill-opacity="${to}"`);
const spot = (u, v, h, rx, ry, o = .35) => { const [x, y] = iso(u, v, h); return `<ellipse cx="${f(x + 1)}" cy="${f(y)}" rx="${rx}" ry="${ry}" fill="#0c0a06" fill-opacity="${o}" filter="url(#sh1)"/>`; };
// Cửa sổ: bóng đổ dưới lanh tô, khung, kính có rèm, bậu cửa; shutter = 2 cánh chớp gỗ.
function pane(x, y, w, h, { shutter = '', lit = false, arch = false } = {}) {
  const sw = w * .42, sh = shutter ? [x - sw - .5, x + w + .5].map((a) => R(a, y - .3, sw, h + .6, shutter) + range(6).map((k) => R(a + .3, y + .3 + k * h / 6, sw - .6, .45, '#000', 'fill-opacity=".3"')).join('') + R(a, y - .3, .35, h + .6, '#fff', 'fill-opacity=".35"')).join('') : '';
  return sh + R(x - .7, y - .7, w + 1.4, h + 1.4, '#fffdf6') + (arch ? `<path d="M${f(x - .7)} ${f(y)}Q${f(x + w / 2)} ${f(y - w * .62)} ${f(x + w + .7)} ${f(y)}Z" fill="#fffdf6"/>` : '') + R(x, y, w, h, lit ? 'url(#warm)' : 'url(#glass)') + R(x, y, w * .26, h, '#fffaf0', 'fill-opacity=".7"') + R(x + w * .76, y, w * .24, h, '#fffaf0', 'fill-opacity=".55"')
    + R(x, y, w, 1, '#000', 'fill-opacity=".4"') + R(x + w / 2 - .25, y, .5, h, '#fffdf6') + R(x, y + h * .36, w, .45, '#fffdf6') + R(x - 1.1, y + h + .6, w + 2.2, .9, '#efe6d3') + R(x - 1.1, y + h + 1.5, w + 2.2, .6, '#000', 'fill-opacity=".25"');
}
// Mái lá: từng sợi rạ, xếp 3 lớp.
function thatchTex(W, S, seed, shade = 0) {
  const r = rng(seed), n = Math.round(W * 3.2); let s = R(0, 0, W, S, '#a77a38');
  for (let j = 0; j < 4; j++) { s += R(0, j * S / 4, W, S / 4, '#3a220a', `fill-opacity="${f(.1 + (j ? .16 : 0))}"`); for (let k = 0; k < n; k++) { const x = r() * W, y = j * S / 4 - r() * 1.4; s += `<path d="M${f(x)} ${f(y)}l${f((r() - .5) * .9)} ${f(S / 4 + r() * 1.6)}" stroke="${['#d9b266', '#c0924a', '#e8c987', '#8f6429'][Math.floor(r() * 4)]}" stroke-width="${f(.35 + r() * .35)}"/>`; } }
  return s + R(0, 0, W, S + 2, 'url(#sheen)') + (shade ? R(0, 0, W, S + 2, '#101830', `fill-opacity="${shade}"`) : '');
}
let clipN = 0;
// Mái 4 mặt (thấy 2 mặt trước): tex = tileRoof hoặc thatchTex; ri = nửa chiều dài bờ nóc.
function hip(u0, v0, u1, v1, w, rise, ri, tex, seed, cap = '#efe6cf') {
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, t = w + rise, ia = cu - ri, ib = cu + ri, W = (u1 - u0) * 50, D = (v1 - v0) * 50, S = Math.hypot(rise, (v1 - cv) * 29), S2 = Math.hypot(rise, (u1 - ib) * 29), a = `cl${clipN++}`, b = `cl${clipN++}`;
  const line = (p, q, c, sw) => `<path d="M${P([p])}L${P([q])}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`, A = [ia, cv, t], B = [ib, cv, t];
  return `<defs><clipPath id="${a}"><polygon points="${f((ia - u0) * 50)},0 ${f((ib - u0) * 50)},0 ${f(W)},${f(S + 2)} 0,${f(S + 2)}"/></clipPath><clipPath id="${b}"><polygon points="${f(D / 2)},0 ${f(D)},${f(S2 + 2)} 0,${f(S2 + 2)}"/></clipPath></defs>`
    + poly([[u0, v0, w], [u1, v0, w], B, A], '#6b5d48') + poly([[u0, v1, w], [u0, v0, w], A], '#7c6d54')
    + face([ib, v1, t], [ib, v0, t], [u1, v1, w], D, S2, `<g clip-path="url(#${b})">${tex(D, S2, seed + 1, .34)}</g>`) + face([u0, cv, t], [u1, cv, t], [u0, v1, w], W, S, `<g clip-path="url(#${a})">${tex(W, S, seed)}</g>`)
    + line(A, B, '#4b4132', 2.4) + line(A, B, cap, 1.3) + line(B, [u1, v1, w], '#4b4132', 1.9) + line(B, [u1, v1, w], cap, .9) + line(A, [u0, v1, w], '#4b4132', 1.6) + line(A, [u0, v1, w], cap, .7) + line(B, [u1, v0, w], '#4b4132', 1.4);
}
// ================= Khu nghỉ bãi biển, theo số bãi người chủ đang có =================
const sand = (k = .95) => { const W = k * 100; return `<g filter="url(#sh)" opacity=".4">${poly([[-.9, -.96, 0], [.98, -.96, 0], [1, .9, 0], [.96, .98, 0], [-.94, .98, 0]], '#0c0a06')}</g>` + face([-k, -k, 1.6], [k, -k, 1.6], [-k, k, 1.6], W, W, `<g filter="url(#grit)">${R(0, 0, W, W, '#eed4a0')}</g>` + range(5).map((j) => `<path d="M4 ${12 + j * 19}q22 -6 44 0t44 0" stroke="#c9a263" stroke-opacity=".5" stroke-width="1" fill="none"/>`).join('')) + wallL(-k, k, k, 0, 1.6, R(0, 0, W, 1.6, '#c9a263')) + wallR(k, k, -k, 0, 1.6, R(0, 0, W, 1.6, '#8a6a3a')); };
export function parasol(u, v, rad = .4, hh = 27, c = 'var(--own)', c2 = '#fffaf0') {
  const n = 10, top = [u, v, hh + 9], rim = range(n).map((k) => { const a = k / n * 6.2832 + .16; return [u + rad * Math.cos(a), v + rad * Math.sin(a), hh]; });
  const seg = rim.map((p, k) => [p, rim[(k + 1) % n], k]).sort((x, y) => (x[0][0] + x[0][1] + x[1][0] + x[1][1]) - (y[0][0] + y[0][1] + y[1][0] + y[1][1])), T = iso(...top);
  return spot(u + .12, v - .1, 1.6, rad * 32, rad * 16, .38) + (() => { const [x, y] = iso(u, v, 1.6); return R(x - .7, y - hh - 4, 1.4, hh + 4, 'url(#postg)'); })()
    + seg.map(([p, q, k]) => { const a = iso(...p), b = iso(...q), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.8], l = (a[0] + b[0]) / 2 - T[0], back = p[0] + p[1] + q[0] + q[1] < 2 * (u + v), d = `M${f(T[0])} ${f(T[1])}Q${f((T[0] + a[0]) / 2)} ${f((T[1] + a[1]) / 2 - 2.4)} ${f(a[0])} ${f(a[1])}Q${f(m[0])} ${f(m[1])} ${f(b[0])} ${f(b[1])}Q${f((T[0] + b[0]) / 2)} ${f((T[1] + b[1]) / 2 - 2.4)} ${f(T[0])} ${f(T[1])}Z`; return `<path d="${d}" fill="${k % 2 ? c2 : c}"/><path d="${d}" fill="${l < 0 && !back ? '#fff' : '#0a1026'}" fill-opacity="${f(back ? .3 : l < 0 ? .1 : Math.min(.34, l / 50))}"/>`; }).join('')
    + `<circle cx="${f(T[0])}" cy="${f(T[1] - .6)}" r="1.2" fill="#d9a43a"/>`;
}
export function sunbed(u, v, c = 'var(--own)') {
  return spot(u + .04, v, 1.6, 9, 4, .3) + [[-.12, -.24], [.12, -.24], [-.12, .1], [.12, .1]].map(([a, b]) => { const [x, y] = iso(u + a, v + b, 1.6); return R(x - .4, y - 2.6, .8, 2.6, '#7a4c26'); }).join('') + solid(u - .14, v - .28, u + .14, v + .14, 4, 5, '#c08a54') + poly([[u - .11, v - .26, 5.4], [u + .11, v - .26, 5.4], [u + .11, v + .14, 5.4], [u - .11, v + .14, 5.4]], '#fffaf0')
    + poly([[u - .11, v - .26, 5.5], [u + .11, v - .26, 5.5], [u + .11, v - .02, 5.5], [u - .11, v - .02, 5.5]], c) + poly([[u - .11, v - .2, 5.6], [u + .11, v - .2, 5.6], [u + .11, v - .17, 5.6], [u - .11, v - .17, 5.6]], '#fff') + poly([[u - .14, v + .13, 5], [u + .14, v + .13, 5], [u + .14, v + .27, 11], [u - .14, v + .27, 11]], '#d8a46c') + poly([[u - .11, v + .13, 5.6], [u + .11, v + .13, 5.6], [u + .11, v + .25, 10.8], [u - .11, v + .25, 10.8]], '#fffaf0');
}
const pole = (u, v, h0, h1, w = 1.4) => { const [x, y] = iso(u, v, h0); return R(x - w / 2, y - (h1 - h0), w, h1 - h0, 'url(#postg)'); };
// Quầy nước dừa mái lá
function kiosk(u, v) {
  const r = .23, c = (du, dv, h) => { const [x, y] = iso(u + du, v + dv, h); return `<circle cx="${f(x)}" cy="${f(y - 1.6)}" r="2" fill="#6f9a3c"/><circle cx="${f(x - .6)}" cy="${f(y - 2.2)}" r=".7" fill="#d2e29a"/><path d="M${f(x)} ${f(y - 3.2)}l1.6-2.6" stroke="#e8453c" stroke-width=".6"/>`; };
  return spot(u + .06, v, 1.6, 13, 6) + pole(u - r, v - r, 1.6, 21) + pole(u + r, v - r, 1.6, 21) + solid(u - r, v - r, u + r, v + r, 1.6, 10, '#b9803f', '#fff', .3) + wallL(u - r, u + r, v + r, 1.6, 10, range(9).map((k) => R(k * 2.6, 0, .5, 8.4, '#6e4418')).join('') + R(0, 2.6, r * 100, 2.6, 'var(--own)')) + c(-.12, .1, 10) + c(.02, .12, 10) + c(.14, .1, 10) + pole(u - r, v + r, 1.6, 21) + pole(u + r, v + r, 1.6, 21) + hip(u - .36, v - .36, u + .36, v + .36, 20, 13, .02, thatchTex, 7, '#e8c987');
}
// Nhà gỗ mái lá trên sàn cột
function bungalow(u, v, s = 1, seed = 1) {
  const a = .34 * s, d = .28 * s, H0 = 7, H1 = 7 + 13 * s;
  return spot(u + .08, v, 1.6, 24 * s, 11 * s) + [[-a, d + .1], [a, d + .1], [a, -d]].map(([x, y]) => pole(u + x, v + y, 1.6, H0, 1.6)).join('') + solid(u - a - .04, v - d, u + a + .04, v + d + .14, H0 - 1.6, H0, '#a9713c', '#ffe3b0', .3)
    + wallL(u - a, u + a, v + d, H0, H1, R(0, 0, a * 100, H1 - H0, '#c08d4e') + range(Math.round(a * 100 / 1.7)).map((k) => R(k * 1.7, 0, .35, H1 - H0, '#6e4418', 'fill-opacity=".7"')).join('') + R(a * 40, 2.4, a * 24, H1 - H0 - 2.4, '#2b170a') + R(a * 40, 2.4, a * 9, H1 - H0 - 2.4, 'var(--own)') + pane(a * 9, 3.4, a * 19, 4.6 * s, { lit: true }) + pane(a * 74, 3.4, a * 17, 4.6 * s, { lit: true }) + R(0, 0, a * 100, 3, 'url(#under)'))
    + wallR(u + a, v + d, v - d, H0, H1, R(0, 0, d * 100, H1 - H0, '#c08d4e') + range(Math.round(d * 100 / 1.7)).map((k) => R(k * 1.7, 0, .35, H1 - H0, '#6e4418', 'fill-opacity=".7"')).join('') + pane(d * 36, 3.4, d * 28, 4.6 * s) + R(0, 0, d * 100, H1 - H0, 'url(#dark)'))
    + pole(u - a, v + d + .12, H0, H1, 1.2) + pole(u + a, v + d + .12, H0, H1, 1.2) + hip(u - a - .12, v - d - .1, u + a + .12, v + d + .2, H1 - .6, 15 * s, a * .5, thatchTex, seed, 'var(--own)');
}
const palm3 = (u, v, h, lean, s, seed) => { const [x, y] = iso(u, v, 1.6); return spot(u + .14, v - .08, 1.6, 13 * s * 2, 5 * s * 2, .3) + coco(f(x), f(y), f(x + lean), f(y - h), s, seed); };
function pool(u0, v0, u1, v1) {
  const W = (u1 - u0) * 50, D = (v1 - v0) * 50, ring = iso((u0 + u1) / 2 + .1, (v0 + v1) / 2, 2.4);
  return face([u0 - .07, v0 - .07, 2.2], [u1 + .07, v0 - .07, 2.2], [u0 - .07, v1 + .07, 2.2], W + 7, D + 7, R(0, 0, W + 7, D + 7, '#efe7d6') + range(14).map((k) => R(k * (W + 7) / 14, 0, .3, D + 7, '#a99f8a')).join('') + R(3.5, 3.5, W, D, 'url(#poolg)') + R(3.5, 3.5, W, 2.6, '#0c4a66', 'fill-opacity=".45"') + R(3.5, 3.5, 2, D, '#0c4a66', 'fill-opacity=".3"') + range(16).map((k) => { const r = rng(k + 3), x = 5 + r() * (W - 10), y = 7 + r() * (D - 8); return `<path d="M${f(x)} ${f(y)}q2-1.4 4 0t4 0" stroke="#fff" stroke-opacity=".7" stroke-width=".6" fill="none"/>`; }).join(''))
    + `<ellipse cx="${f(ring[0])}" cy="${f(ring[1])}" rx="4" ry="2.3" fill="none" stroke="var(--own)" stroke-width="2"/><ellipse cx="${f(ring[0])}" cy="${f(ring[1])}" rx="4" ry="2.3" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2.4 2.8"/>`;
}
const POOL = `<defs>${lin('poolg', [[0, '#8eeaf2'], [1, '#1c9fd0']], 'x1="0" y1="0" x2="1" y2="1"')}</defs>`;
const RESORTS = [null,
  () => sunbed(-.42, .1) + parasol(0, -.06, .5, 30) + sunbed(.46, .2),
  () => kiosk(-.3, -.42) + parasol(.44, -.06, .4, 26) + sunbed(.1, .46) + sunbed(.62, .5),
  () => palm3(-.76, -.7, 56, 6, .3, 3) + bungalow(-.2, -.34, 1.1, 4) + kiosk(.62, -.12) + sunbed(-.1, .58) + parasol(.36, .52, .34, 21),
  () => palm3(-.8, -.4, 58, -4, .3, 3) + bungalow(-.36, -.52, 1, 4) + palm3(.9, -.88, 50, 5, .26, 6) + bungalow(.52, -.56, .88, 8) + pool(-.62, .1, .42, .66) + sunbed(.68, .3) + parasol(.72, .66, .3, 19),
];
export const resort = (n) => bsvg(POOL + sand() + RESORTS[n]());

export const NGHI = { 1: () => resort(1), 2: () => resort(2), 3: () => resort(3), 4: () => resort(4) };
