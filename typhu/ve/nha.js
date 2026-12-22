// Nhà 5 cấp, khu nghỉ bãi biển 4 mức và hình đứng trên ô, vẽ bằng code rồi xuất ra ảnh (xuat.mjs). Màu chủ viết là 'var(--own)', lúc xuất thay bằng màu thật.
import { f, rng, range, lin, H, bush, coco } from './chung.js';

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

function arecaPalm(u, v, h, seed, s = 1) {
  const [x, y] = iso(u, v, 0), r = rng(seed), tx = x + 1.5 * s, ty = y - h;
  return `<path d="M${f(x)} ${f(y)}Q${f(x - .6)} ${f(y - h / 2)} ${f(tx)} ${f(ty)}" stroke="#4d3b26" stroke-width="${2.2 * s}" fill="none"/><path d="M${f(x - .4)} ${f(y)}Q${f(x - 1)} ${f(y - h / 2)} ${f(tx - .4)} ${f(ty)}" stroke="#c2ab84" stroke-width="${.8 * s}" fill="none" stroke-dasharray="1.6 .5"/>`
    + range(11).map((k) => { const a = -Math.PI * (k + .5) / 11, L = (9 + r() * 3) * s, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + 3.4 * s, mx = tx + Math.cos(a) * L * .6, my = ty + Math.sin(a) * L - 1;
      const c = ['#2c6430', '#4f9440', '#83bd55'][k % 3];
      return `<path d="M${f(tx)} ${f(ty)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}Q${f(mx)} ${f(my + 3 * s)} ${f(tx)} ${f(ty)}Z" fill="${c}"/>`; }).join('');
}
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

// ---------- Nhà 1 tầng: nhà ba gian mái ngói, hiên cột gỗ, sân gạch ----------
export function house1() {
  const u0 = -.62, u1 = .62, vb = -.55, vf = .3, vh = .62, hw = 27, he = 23, rd = 43, vr = -.1; // tường sau, tường trước, mép hiên, cao tường, diềm, nóc
  const r = rng(12), W = (u1 - u0) * 50, D = (vf - vb) * 50;
  const yard = face([-.84, -.8, 2.4], [.84, -.8, 2.4], [-.84, .86, 2.4], 84, 83, R(0, 0, 84, 83, '#7d4a35') + range(17).map((j) => range(15).map((i) => R(i * 6 - (j % 2) * 3 + .25, j * 4.9 + .25, 5.5, 4.4, ['#b9694a', '#a85a3e', '#c47a58', '#9c5239'][Math.floor(r() * 4)])).join('')).join(''));
  const edge = wallL(-.84, .84, .86, 0, 2.4, R(0, 0, 84, 2.4, '#8b7355')) + wallR(.84, .86, -.8, 0, 2.4, R(0, 0, 83, 2.4, '#4f3f30'));
  const door = (x) => range(4).map((k) => { const a = x + k * 3.3; return R(a, 6.4, 3.1, 18.2, 'url(#woodv)') + R(a + .5, 7.6, 2.1, 7, '#2a1207') + range(3).map((q) => R(a + .75 + q * .65, 7.6, .28, 7, '#b97a48')).join('') + R(a + .5, 15.6, 2.1, 3.4, '#8b5128') + R(a + .5, 20, 2.1, 3.6, '#8b5128') + `<path d="M${f(a)} 6.4v18.2" stroke="#1e0c04" stroke-width=".35"/>`; }).join('') + R(x - .8, 5.4, 14.8, 1.1, '#5a2e14') + R(x - .8, 5.4, .9, 19.2, '#6e3b1c') + R(x + 13.1, 5.4, .9, 19.2, '#6e3b1c');
  const hf = hw - 2.4;
  const front = R(0, 0, W, hf, '#efd79c', 'filter="url(#stucco)"') + door(3) + door(24.3) + door(45.4) + R(0, 0, W, hf, 'url(#under)');
  const win = (x) => R(x - .7, 7, 9.4, 9.6, '#5a2e14') + R(x, 7.6, 8, 8.2, '#27404c') + range(6).map((k) => R(x + .6 + k * 1.3, 7.6, .5, 8.2, '#c08a55')).join('') + R(x - 1.1, 16.4, 10.2, 1, '#e8dcc0');
  const side = R(0, 0, D, hf, '#efd79c', 'filter="url(#stucco)"') + win(D / 2 - 4) + R(0, hf - 3, D, 3, '#8d7f68') + R(0, 0, D, hf, 'url(#dark)');
  const g = [[u1, vf, hw], [u1, vb, hw], [u1, vr, rd - 4]];
  const slope = (rd - he) * .82 + (vh - vr) * 26;
  const posts = [u0 + .06, u0 + .44, u1 - .44, u1 - .06].map((u) => { const [x, y] = iso(u, vh - .1, 2.4); return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="1.9" ry="1.1" fill="#b9b2a2"/>${R(x - 1, y - 22, 2, 21.8, 'url(#postg)')}`; }).join('');
  const jar = (() => { const [x, y] = iso(.72, .3, 2.4); return `<ellipse cx="${f(x + 1.4)}" cy="${f(y)}" rx="5" ry="2" fill="#000" fill-opacity=".35" filter="url(#sh1)"/><path d="M${f(x - 2.4)} ${f(y - 8)}C${f(x - 5)} ${f(y - 5)} ${f(x - 4)} ${f(y - 1)} ${f(x - 2)} ${f(y)}H${f(x + 2)}C${f(x + 4)} ${f(y - 1)} ${f(x + 5)} ${f(y - 5)} ${f(x + 2.4)} ${f(y - 8)}Z" fill="url(#jar)"/><ellipse cx="${f(x)}" cy="${f(y - 8)}" rx="2.6" ry="1.1" fill="#2c4b52" stroke="#c58a5c" stroke-width=".5"/>`; })();
  const pot = (u, v, seed) => { const [x, y] = iso(u, v, 2.4); return `<path d="M${f(x - 2)} ${f(y - 3.4)}h4l-.7 3.4h-2.6Z" fill="#b5532e"/><path d="M${f(x + .4)} ${f(y - 3.4)}h1.6l-.7 3.4h-1.2Z" fill="#000" fill-opacity=".3"/>${bush(x, y - 6, 3.2, seed, ['#2c5a2c', '#4c8d3f', '#e0457c', '#ff9dbf'])}`; };
  return bsvg(`<g filter="url(#sh)" opacity=".5">${poly([[-.7, -.86, 0], [.92, -.92, 0], [.98, .5, 0], [.86, .9, 0], [-.84, .9, 0]], '#0c0a06')}</g>` + yard + edge
    + `<g filter="url(#sh1)" opacity=".5">${poly([[u1, vb, 2.4], [.84, vb - .1, 2.4], [.84, vh - .2, 2.4], [u1, vh, 2.4]], '#0c0a06')}</g>` + arecaPalm(-.72, -.66, 60, 3) + arecaPalm(-.5, -.74, 50, 8, .85)
    // mái sau (chỉ lộ mép) + tường hồi
    + poly([[u0 - .07, vb - .12, he + 3], [u1 + .09, vb - .12, he + 3], [u1 + .09, vr, rd], [u0 - .07, vr, rd]], 'var(--own)') + poly([[u0 - .07, vb - .12, he + 3], [u1 + .09, vb - .12, he + 3], [u1 + .09, vr, rd], [u0 - .07, vr, rd]], '#0a0f20', 'fill-opacity=".5"')
    + poly(g, '#efd79c', 'filter="url(#stucco)"') + poly(g, '#1a2340', 'fill-opacity=".27"') + wallR(u1, vf, vb, 2.4, hw, side)
    + (() => { const [x, y] = iso(u1, vr, rd - 10); return `<circle cx="${f(x)}" cy="${f(y)}" r="2.4" fill="#22343c" stroke="#d8c394" stroke-width=".7"/><path d="M${f(x - 2)} ${f(y)}h4M${f(x)} ${f(y - 2)}v4" stroke="#d8c394" stroke-width=".5"/>`; })()
    + wallL(u0, u1, vf, 2.4, hw, front)
    + poly([[u0, vf, 2.5], [u1, vf, 2.5], [u1, vh, 2.5], [u0, vh, 2.5]], '#1a0d05', 'fill-opacity=".4"') + posts
    // mái trước + diềm + bờ nóc
    + `<path d="M${P([[u0 - .07, vh, he - 1.3]])}L${P([[u1 + .09, vh, he - 1.3]])}" stroke="#1b0b04" stroke-opacity=".7" stroke-width="2"/>`
    + face([u0 - .07, vr, rd], [u1 + .09, vr, rd], [u0 - .07, vh, he], W + 8, slope, tileRoof(W + 8, slope, 30, 14, 5))
    + poly([[u1 + .09, vr, rd], [u1 + .09, vh, he], [u1 + .09, vh, he - 1.6], [u1 + .09, vr, rd - 2.4], [u1 + .09, vb - .12, he + 1.2], [u1 + .09, vb - .12, he + 3]], '#d9cdb2') + poly([[u1 + .09, vr, rd], [u1 + .09, vh, he], [u1 + .09, vh, he - 1.6], [u1 + .09, vr, rd - 2.4], [u1 + .09, vb - .12, he + 1.2], [u1 + .09, vb - .12, he + 3]], '#1a2036', 'fill-opacity=".35"')
    + `<path d="M${P([[u0 - .09, vr, rd + .4]])}L${P([[u1 + .11, vr, rd + .4]])}" stroke="#7c6f59" stroke-width="3.2" stroke-linecap="round"/><path d="M${P([[u0 - .09, vr, rd + 1.2]])}L${P([[u1 + .11, vr, rd + 1.2]])}" stroke="#efe6cf" stroke-width="1.5" stroke-linecap="round"/>`
    + [[u0 - .09, -1], [u1 + .11, 1]].map(([u, d]) => { const [x, y] = iso(u, vr, rd + 1); return `<path d="M${f(x)} ${f(y + 1)}q${d * 2.6} -.6 ${d * 3} -4.6q-${d < 0 ? '-' : ''}2.6 1.4 ${-d * 4.4} 2.6Z" fill="#e6dabc"/>`; }).join('')
    + jar + pot(-.72, .74, 31) + pot(.66, .74, 32) + pot(-.2, .76, 33));
}

// ---------- Khách sạn: tháp 9 tầng có ban công kính, sảnh đá, bãi đáp trực thăng ----------
export function hotel() {
  const a = -.82, b = .82, t = -.62, T = .58, hb = 15, ht = 97, r = rng(40);
  const Wb = (b - a) * 50, W = (T - t) * 50, Ht = ht - hb, n = 9, fh = Ht / n;
  const plaza = face([-.98, -.98, 1.4], [.98, -.98, 1.4], [-.98, .98, 1.4], 98, 98, R(0, 0, 98, 98, '#cfc6b4') + range(14).map((j) => range(14).map((i) => R(i * 7 + .2, j * 7 + .2, 6.6, 6.6, ['#d9d1c0', '#cbc2ae', '#e2dbcb', '#c3b9a4'][Math.floor(r() * 4)])).join('')).join(''));
  const rim = wallL(-.98, .98, .98, 0, 1.4, R(0, 0, 98, 1.4, '#a39880')) + wallR(.98, .98, -.98, 0, 1.4, R(0, 0, 98, 1.4, '#6d6452'));
  const lobby = (w, lit) => { const c = 9, cw = w / c; return R(0, 0, w, hb, '#d8cbb0', 'filter="url(#stucco)"') + range(c).map((k) => R(k * cw + .8, 3, cw - 1.6, hb - 3.6, lit ? 'url(#warm)' : 'url(#glassd)') + `<path d="M${f(k * cw + .9)} ${hb - 1}l${f(cw * .5)} -9" stroke="#fff" stroke-opacity=".35" stroke-width=".9"/>` + `<path d="M${f(k * cw + cw / 2)} 3v${hb - 3.6}M${f(k * cw + .8)} 7h${f(cw - 1.6)}" stroke="#4a3a26" stroke-width=".35"/>`).join('') + R(0, 0, w, 1.6, '#f3ead6') + R(0, 1.6, w, .7, '#000', 'fill-opacity=".35"'); };
  // Mặt tháp: mỗi ô kính một sắc, có rèm / đèn; dải sàn bê tông có bóng; ban công kính so le.
  function tower(bays, dark) {
    const bw = W / bays; let s = R(0, 0, W, Ht, '#e9e4d8');
    for (let j = 0; j < n; j++) for (let i = 0; i < bays; i++) {
      const x = i * bw + .7, y = j * fh + 1.9, w = bw - 1.4, h = fh - 2.5, k = r();
      s += R(x, y, w, h, k < .16 ? 'url(#warm)' : dark ? 'url(#glassd)' : 'url(#glass)') + R(x, y, w, h, k > .6 ? '#0f3550' : '#fff', `fill-opacity="${f(k > .6 ? (k - .5) * .5 : .04)}"`);
      if (k > .3 && k < .55) s += R(x, y, w * .3, h, '#fffaf0', 'fill-opacity=".75"') + `<path d="M${f(x + w * .1)} ${f(y)}v${f(h)}M${f(x + w * .2)} ${f(y)}v${f(h)}" stroke="#b9a988" stroke-width=".25"/>`;
      s += `<path d="M${f(x + w * .55)} ${f(y)}v${f(h)}" stroke="#39505e" stroke-width=".4"/>` + R(x, y, w, 1.2, '#000', 'fill-opacity=".35"');
    }
    for (let j = 0; j < n; j++) s += R(0, j * fh, W, 1.5, '#fbf8f0') + R(0, j * fh + 1.5, W, .5, '#000', 'fill-opacity=".3"');
    return s;
  }
  const refl = `<path d="M0 ${Ht * .62}L${W * .7} 0H${W}V${Ht * .1}L0 ${Ht * .95}Z" fill="#fff" fill-opacity=".13"/>`;
  const L = tower(6, false) + refl + R(0, 0, W, Ht, 'url(#lit)'), S = tower(6, true) + R(0, 0, W, Ht, 'url(#dark)');
  // ban công kính nhô ra ở mặt trước (3 cột đầu), mỗi tầng một cái
  const balconies = range(n - 1).map((j) => { const h = hb + (j + 1) * fh, x0 = t + .04, x1 = t + .74, d = .12; return poly([[x0, T, h - .9], [x1, T, h - .9], [x1, T + d, h - .9], [x0, T + d, h - .9]], '#f4efe3')
    + wallL(x0, x1, T + d, h - 1.7, h - .7, R(0, 0, 35, 1, '#d8d0bf')) + wallL(x0, x1, T + d, h - .7, h + 3.2, R(0, 0, 35, 3.9, '#bfe3f2', 'fill-opacity=".45"') + R(0, 0, 35, .55, '#fdfdfb') + range(6).map((k) => R(k * 6.9, 0, .4, 3.9, '#fff', 'fill-opacity=".8"')).join(''))
    + wallR(x1, T + d, T, h - 1.7, h + 3.2, R(0, 0, 6, 4.9, '#5f8296', 'fill-opacity=".6"')); }).join('');
  // bảng hiệu dọc màu chủ
  const sh = Ht * .74, sign = wallL(T - .27, T - .02, T + .05, ht - 4 - sh, ht - 4, R(0, 0, 12.5, sh, 'var(--own)') + R(0, 0, 12.5, sh, 'url(#sheen)') + R(.6, .6, 11.3, sh - 1.2, 'none', 'stroke="#fff" stroke-opacity=".75" stroke-width=".5"')
    + [...'HOTEL'].map((c, k) => `<text x="6.25" y="${f(10.4 + k * sh * .19)}" text-anchor="middle" font-size="10.5" font-weight="800" font-family="Arial, sans-serif" fill="#000" fill-opacity=".45" dx=".5" dy=".5">${c}</text><text x="6.25" y="${f(10.4 + k * sh * .19)}" text-anchor="middle" font-size="10.5" font-weight="800" font-family="Arial, sans-serif" fill="#fffdf4">${c}</text>`).join(''))
    + wallR(T - .02, T + .05, T, ht - 4 - sh, ht - 4, R(0, 0, 2.5, sh, 'var(--own)') + R(0, 0, 2.5, sh, '#000', 'fill-opacity=".5"'));
  const box = (x0, y0, x1, y1, h0, h1, c, top = '#fff') => wallL(x0, x1, y1, h0, h1, R(0, 0, (x1 - x0) * 50, h1 - h0, c)) + wallR(x1, y1, y0, h0, h1, R(0, 0, (y1 - y0) * 50, h1 - h0, c) + R(0, 0, (y1 - y0) * 50, h1 - h0, 'url(#dark)')) + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], c) + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], top, 'fill-opacity=".28"');
  const roof = poly([[t, t, ht], [T, t, ht], [T, T, ht], [t, T, ht]], '#b7b1a4') + box(-.54, -.54, -.2, -.3, ht, ht + 8, '#d9d2c3') + box(-.1, -.54, .12, -.36, ht, ht + 4, '#c4ccd0') + box(.2, -.54, .42, -.36, ht, ht + 4, '#c4ccd0')
    + face([-.34, -.26, ht + 1], [.46, -.26, ht + 1], [-.34, .5, ht + 1], 40, 40, `<circle cx="21" cy="21" r="18.5" fill="#000" fill-opacity=".3"/><circle cx="20" cy="20" r="18.5" fill="var(--own)"/><circle cx="20" cy="20" r="18.5" fill="#fff" fill-opacity=".1"/><circle cx="20" cy="20" r="15.5" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M14.5 11V29M25.5 11V29M14.5 20H25.5" stroke="#fff" stroke-width="3"/>`)
    + wallL(t, T, T, ht - .5, ht + 2.6, R(0, 0, W, 3.1, '#fbf6ea')) + wallR(T, T, t, ht - .5, ht + 2.6, R(0, 0, W, 3.1, '#8f8b86')) + `<path d="M${P([[t, T, ht + 2.6]])}L${P([[T, T, ht + 2.6]])}L${P([[T, t, ht + 2.6]])}" stroke="#fffdf6" stroke-width=".8" fill="none"/>`;
  const cu0 = -.34, cu1 = .34, canopy = poly([[cu0, b, 1.5], [cu1, b, 1.5], [cu1, 1, 1.5], [cu0, 1, 1.5]], '#000', 'fill-opacity=".35"') + poly([[-.14, b, 1.6], [.14, b, 1.6], [.14, .98, 1.6], [-.14, .98, 1.6]], '#b3202a')
    + [cu0 + .05, cu1 - .05].map((u) => { const [x, y] = iso(u, .97, 1.4); return R(x - .8, y - 10, 1.6, 10, 'url(#steel)'); }).join('')
    + poly([[cu0, b, 12.4], [cu1, b, 12.4], [cu1, 1.02, 12.4], [cu0, 1.02, 12.4]], 'var(--own)') + poly([[cu0, b, 12.4], [cu1, b, 12.4], [cu1, 1.02, 12.4], [cu0, 1.02, 12.4]], '#fff', 'fill-opacity=".28"') + wallL(cu0, cu1, 1.02, 10.6, 12.4, R(0, 0, 34, 1.8, 'var(--own)') + range(12).map((k) => `<circle cx="${1.6 + k * 2.8}" cy=".95" r=".45" fill="#fff3b8"/>`).join('')) + wallR(cu1, 1.02, b, 10.6, 12.4, R(0, 0, 10, 1.8, 'var(--own)') + R(0, 0, 10, 1.8, '#000', 'fill-opacity=".45"'));
  return bsvg(`<g filter="url(#sh)" opacity=".5">${poly([[-.9, -1, 0], [.98, -.98, 0], [1.06, .5, 0], [1, 1.02, 0], [-.98, 1.02, 0]], '#0c0a06')}</g>` + plaza + rim
    + wallL(a, b, b, 1.4, hb, lobby(Wb, true)) + wallR(b, b, a, 1.4, hb, lobby(Wb, false) + R(0, 0, Wb, hb, 'url(#dark)')) + poly([[a, a, hb], [b, a, hb], [b, b, hb], [a, b, hb]], '#cdc6b4')
    + poly([[t, T, hb + .1], [T, T, hb + .1], [T + .16, T + .1, hb + .1], [T + .2, t, hb + .1], [T, t, hb + .1]], '#000', 'fill-opacity=".3" filter="url(#sh1)"')
    + wallL(t, T, T, hb, ht, L) + wallR(T, T, t, hb, ht, S) + `<path d="M${P([[T, T, hb]])}V${f(iso(T, T, ht)[1])}" stroke="#fffaf0" stroke-opacity=".7" stroke-width=".6"/>` + balconies + sign + roof + canopy
    + [[-.72, .92, 51], [-.52, .94, 52], [.56, .94, 53], [.78, .92, 54], [.94, .5, 55], [.95, .1, 56], [.95, -.3, 57], [.95, -.7, 58]].map(([u, v, s]) => { const [x, y] = iso(u, v, 1.4); return `<ellipse cx="${f(x + 1)}" cy="${f(y)}" rx="3.4" ry="1.4" fill="#000" fill-opacity=".3"/>${bush(x, y - 2.8, 3.1, s)}`; }).join(''));
}

// ---------- Mảnh dùng chung cho nhà phố, khu nghỉ ----------
const solid = (x0, y0, x1, y1, h0, h1, c, top = '#fff', to = .28) => wallL(x0, x1, y1, h0, h1, R(0, 0, (x1 - x0) * 50, h1 - h0, c)) + wallR(x1, y1, y0, h0, h1, R(0, 0, (y1 - y0) * 50, h1 - h0, c) + R(0, 0, (y1 - y0) * 50, h1 - h0, 'url(#dark)'))
  + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], c) + poly([[x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]], top, `fill-opacity="${to}"`);
const spot = (u, v, h, rx, ry, o = .35) => { const [x, y] = iso(u, v, h); return `<ellipse cx="${f(x + 1)}" cy="${f(y)}" rx="${rx}" ry="${ry}" fill="#0c0a06" fill-opacity="${o}" filter="url(#sh1)"/>`; };
const castShadow = `<g filter="url(#sh)" opacity=".5">${poly([[-.88, -.98, 0], [.98, -.98, 0], [1.05, .5, 0], [.98, 1, 0], [-.96, 1, 0]], '#0c0a06')}</g>`;
function pave(k, tones, seed, n = 13, hgt = 1.8) { // vỉa hè lát gạch
  const r = rng(seed), W = k * 100, c = W / n;
  return face([-k, -k, hgt], [k, -k, hgt], [-k, k, hgt], W, W, R(0, 0, W, W, '#8d8574') + range(n * n).map((q) => R((q % n) * c + .2, Math.floor(q / n) * c + .2, c - .4, c - .4, tones[Math.floor(r() * tones.length)])).join(''))
    + wallL(-k, k, k, 0, hgt, R(0, 0, W, hgt, '#a69c86')) + wallR(k, k, -k, 0, hgt, R(0, 0, W, hgt, '#5f5747'));
}
const GRAY = ['#cfc8b8', '#c3bba9', '#dad4c6', '#b9b09d'];
// Cửa sổ: bóng đổ dưới lanh tô, khung, kính có rèm, bậu cửa; shutter = 2 cánh chớp gỗ.
function pane(x, y, w, h, { shutter = '', lit = false, arch = false } = {}) {
  const sw = w * .42, sh = shutter ? [x - sw - .5, x + w + .5].map((a) => R(a, y - .3, sw, h + .6, shutter) + range(6).map((k) => R(a + .3, y + .3 + k * h / 6, sw - .6, .45, '#000', 'fill-opacity=".3"')).join('') + R(a, y - .3, .35, h + .6, '#fff', 'fill-opacity=".35"')).join('') : '';
  return sh + R(x - .7, y - .7, w + 1.4, h + 1.4, '#fffdf6') + (arch ? `<path d="M${f(x - .7)} ${f(y)}Q${f(x + w / 2)} ${f(y - w * .62)} ${f(x + w + .7)} ${f(y)}Z" fill="#fffdf6"/>` : '') + R(x, y, w, h, lit ? 'url(#warm)' : 'url(#glass)') + R(x, y, w * .26, h, '#fffaf0', 'fill-opacity=".7"') + R(x + w * .76, y, w * .24, h, '#fffaf0', 'fill-opacity=".55"')
    + R(x, y, w, 1, '#000', 'fill-opacity=".4"') + R(x + w / 2 - .25, y, .5, h, '#fffdf6') + R(x, y + h * .36, w, .45, '#fffdf6') + R(x - 1.1, y + h + .6, w + 2.2, .9, '#efe6d3') + R(x - 1.1, y + h + 1.5, w + 2.2, .6, '#000', 'fill-opacity=".25"');
}
const woodDoor = (x, y, w, h, n = 4) => R(x - .8, y - .9, w + 1.6, h + .9, '#4a2510') + range(n).map((k) => { const c = w / n, a = x + k * c; return R(a, y, c - .2, h, 'url(#woodv)') + R(a + c * .18, y + 1, c * .6, h * .42, 'url(#glassd)') + R(a + c * .18, y + h * .56, c * .6, h * .34, '#8f562c'); }).join('') + R(x, y, w, 1, '#000', 'fill-opacity=".45"');
// Ban công: sàn, lan can sắt uốn, chậu hoa giấy.
function balcony(u0, u1, v, h, d, seed, rail = '#2d3436') {
  const W = (u1 - u0) * 50, D = d * 50, bar = (L) => R(0, 0, L, .7, rail) + R(0, 4.3, L, .5, rail) + range(Math.round(L / 1.5) + 1).map((k) => R(Math.min(L - .3, k * 1.5), 0, .32, 4.8, rail)).join('');
  const fl = range(3).map((k) => { const [x, y] = iso(u0 + (u1 - u0) * (.16 + k * .34), v + d, h + 3); return bush(f(x), f(y), 2.7, seed + k, ['#2c5a2c', '#4c8d3f', '#d13c79', '#ff8fb8'], 30, .22); }).join('');
  return poly([[u0, v, h], [u1, v, h], [u1, v + d, h], [u0, v + d, h]], '#e8dfcd') + wallL(u0, u1, v + d, h - 1.5, h, R(0, 0, W, 1.5, '#f7f1e3')) + wallR(u1, v + d, v, h - 1.5, h, R(0, 0, D, 1.5, '#a39c90')) + wallL(u0, u1, v + d, h, h + 4.8, bar(W)) + wallR(u1, v + d, v, h, h + 4.8, bar(D)) + fl;
}
// Mái hiên vải sọc màu chủ.
function awning(u0, u1, v, h, d, drop) {
  const W = (u1 - u0) * 50, n = 8, c = W / n;
  return `<g opacity=".45">${wallL(u0, u1, v, h - drop - 5, h - drop, R(0, 0, W, 5, '#120a04'))}</g>` + face([u0, v, h], [u1, v, h], [u0, v + d, h - drop], W, 10, range(n).map((k) => R(k * c, 0, c + .05, 10, k % 2 ? '#fff9ec' : 'var(--own)')).join('') + R(0, 0, W, 10, 'url(#sheen)'))
    + wallL(u0, u1, v + d, h - drop - 1.8, h - drop, range(n).map((k) => `<path d="M${f(k * c)} 0h${f(c)}v1a${f(c / 2)} ${f(c / 2.6)} 0 0 1 ${f(-c)} 0Z" fill="${k % 2 ? '#f1e8d6' : 'var(--own)'}"/>`).join('') + R(0, 0, W, 1, '#000', 'fill-opacity=".12"'));
}
// Biển hiệu màu chủ có hàng chữ nổi (nét trang trí, không phải chữ thật).
const signboard = (u0, u1, v, h0, h1) => { const W = (u1 - u0) * 50, Hh = h1 - h0; return wallL(u0, u1, v, h0, h1, R(0, 0, W, Hh, 'var(--own)') + R(0, 0, W, Hh, 'url(#sheen)') + R(.5, .5, W - 1, Hh - 1, 'none', 'stroke="#fff" stroke-opacity=".8" stroke-width=".4"') + `<circle cx="4" cy="${f(Hh / 2)}" r="${f(Hh * .28)}" fill="#fff"/>` + R(8, Hh * .28, W - 12, Hh * .22, '#fff') + R(8, Hh * .62, W - 20, Hh * .14, '#fff', 'fill-opacity=".8"')) + wallR(u1, v, v - .05, h0, h1, R(0, 0, 2.5, Hh, 'var(--own)') + R(0, 0, 2.5, Hh, '#000', 'fill-opacity=".45"')); };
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
const tiles = (cw = 2.1, rh = 2.5) => (W, S, seed, shade = 0) => tileRoof(W, S, Math.round(W / cw), Math.round(S / rh), seed, shade);
function tank(u, v, h) {
  const [x, y] = iso(u, v, h);
  return `<ellipse cx="${f(x + 1.6)}" cy="${f(y)}" rx="5.4" ry="2.2" fill="#000" fill-opacity=".35"/>${[-3, 2.4].map((d) => R(x + d, y - 3, .7, 3.4, '#5b646a')).join('')}<path d="M${f(x - 4.4)} ${f(y - 3)}V${f(y - 12)}A4.4 2 0 0 1 ${f(x + 4.4)} ${f(y - 12)}V${f(y - 3)}A4.4 2 0 0 1 ${f(x - 4.4)} ${f(y - 3)}Z" fill="url(#steel)"/><ellipse cx="${f(x)}" cy="${f(y - 12)}" rx="4.4" ry="2" fill="#eef2f4"/><ellipse cx="${f(x)}" cy="${f(y - 12.6)}" rx="1.5" ry=".7" fill="#9aa5ad"/>${[5.6, 8.6].map((d) => `<path d="M${f(x - 4.4)} ${f(y - d)}A4.4 2 0 0 0 ${f(x + 4.4)} ${f(y - d)}" stroke="#5f6a72" stroke-width=".45" fill="none"/>`).join('')}`;
}
const shrub = (u, v, q, seed, tones) => { const [x, y] = iso(u, v, 1.8); return spot(u, v, 1.8, q * 1.1, q * .45) + bush(f(x), f(y - q * .9), q, seed, tones, 40, .19); };
const parapet = (u0, v0, u1, v1, h, p, c) => wallL(u0, u1, v1, h, h + p, R(0, 0, (u1 - u0) * 50, p, c)) + wallR(u1, v1, v0, h, h + p, R(0, 0, (v1 - v0) * 50, p, c) + R(0, 0, (v1 - v0) * 50, p, 'url(#dark)')) + `<path d="M${P([[u0, v1, h + p]])}L${P([[u1, v1, h + p]])}L${P([[u1, v0, h + p]])}" stroke="#fffdf6" stroke-width=".8" fill="none"/>`;
// Khối tầng: mặt trước, mặt bên, gờ phân tầng.
function storey(u0, v0, u1, v1, h0, h1, wall, front, side, band = '#fffaf0') {
  const W = (u1 - u0) * 50, D = (v1 - v0) * 50, hh = h1 - h0;
  return wallL(u0, u1, v1, h0, h1, R(0, 0, W, hh, wall, 'filter="url(#stucco)"') + R(0, 0, W, hh, 'url(#lit)') + front(W, hh) + R(0, 0, W, 1.1, band) + R(0, 1.1, W, .6, '#000', 'fill-opacity=".22"'))
    + wallR(u1, v1, v0, h0, h1, R(0, 0, D, hh, wall, 'filter="url(#stucco)"') + side(D, hh) + R(0, 0, D, 1.1, band) + R(0, 0, D, hh, 'url(#dark)'))
    + `<path d="M${P([[u1, v1, h0]])}V${f(iso(u1, v1, h1)[1])}" stroke="#fffaf0" stroke-opacity=".55" stroke-width=".5"/>`;
}
const acUnit = (x, y) => R(x, y, 7, 4.6, '#eef0ee') + R(x, y + 4.6, 7, .5, '#000', 'fill-opacity=".35"') + `<circle cx="${x + 4.6}" cy="${y + 2.3}" r="1.7" fill="#59636a"/><circle cx="${x + 4.6}" cy="${y + 2.3}" r=".6" fill="#cfd6d9"/>`;

// ---------- Nhà 2 tầng: mái ngói dốc, ban công hoa giấy ----------
export function house2() {
  const a = -.66, b = .66, v0 = -.6, v1 = .52, wall = '#f4dcc0';
  return bsvg(castShadow + pave(.94, ['#c98263', '#bb7355', '#d3906f', '#ad684b'], 3) + arecaPalm(-.78, -.72, 62, 5, .95)
    + storey(a, v0, b, v1, 1.8, 23, wall, (W, h) => woodDoor(W * .36, h - 15.4, W * .42, 15.4, 5) + pane(W * .1, h - 14, 8.6, 8.4, { shutter: '#3f6f5e' }) + R(0, h - 2, W, 2, '#8d7f68'), (D, h) => pane(D * .28, h - 14, 7, 7) + pane(D * .64, h - 14, 7, 7) + R(0, h - 2, D, 2, '#8d7f68'))
    + awning(-.24, .5, v1, 20.6, .24, 4)
    + storey(a, v0, b, v1, 23, 42, wall, (W, h) => pane(W * .14, 5, 9, 8.4, { shutter: '#3f6f5e', lit: true }) + woodDoor(W * .43, 4, 9.6, h - 4, 2) + pane(W * .74, 5, 8.4, 8.4, { shutter: '#3f6f5e' }), (D) => pane(D * .24, 5, 7, 8, { shutter: '#3f6f5e' }) + pane(D * .64, 5, 7, 8, { shutter: '#3f6f5e' }))
    + balcony(a + .03, b - .03, v1, 23.4, .2, 21)
    + `<path d="M${P([[a - .09, v1 + .12, 40.4]])}L${P([[b + .1, v1 + .12, 40.4]])}" stroke="#1b0b04" stroke-opacity=".55" stroke-width="2.2"/>` + hip(a - .1, v0 - .1, b + .1, v1 + .13, 41.6, 20, .34, tiles(), 31)
    + shrub(-.76, .78, 3.4, 41) + shrub(.78, .74, 3.6, 42, ['#2c5a2c', '#4c8d3f', '#d13c79', '#ff8fb8']) + shrub(.8, .1, 3, 43));
}

// ---------- Nhà 3 tầng: nhà phố mặt tiền buôn bán, mái bằng có bồn nước ----------
export function house3() {
  const a = -.7, b = .7, v0 = -.66, v1 = .56, wall = '#cfe2d4', S = '#8a5a34';
  const up = (h0, h1, k) => storey(a, v0, b, v1, h0, h1, wall, (W, h) => pane(W * .1, 4.4, 9, 8.6, { shutter: S, lit: k === 1 }) + woodDoor(W * .4, 3.6, 13, h - 3.6, 3) + pane(W * .76, 4.4, 9, 8.6, { shutter: S }), (D) => pane(D * .2, 4.6, 7, 7.6) + pane(D * .62, 4.6, 7, 7.6) + (k ? acUnit(D * .4, 9) : ''));
  return bsvg(castShadow + pave(.96, GRAY, 4)
    + storey(a, v0, b, v1, 1.8, 24, wall, (W, h) => R(3, h - 15.6, W * .6, 15.6, '#20160d') + R(4, h - 14.6, W * .6 - 2, 14.6, 'url(#warm)') + range(4).map((k) => R(5 + k * 9.4, h - 12, 7.4, .7, '#7a4a22') + R(5 + k * 9.4, h - 7, 7.4, .7, '#7a4a22') + range(4).map((q) => R(5.4 + k * 9.4 + q * 1.8, h - 14.2 + (q % 2) * .5, 1.3, 2.2, ['#c8372d', '#2f7fbf', '#e8a72c', '#4c9a4a'][(q + k) % 4]) + R(5.4 + k * 9.4 + q * 1.8, h - 9.4, 1.3, 2.4, ['#e8a72c', '#4c9a4a', '#c8372d', '#8a5ac0'][(q + k) % 4])).join('') + R(4.4 + k * 9.4 + 8.4, h - 14.6, .5, 14.6, '#3a2a1c')).join('') + woodDoor(W * .74, h - 14.6, 12, 14.6, 2), (D, h) => pane(D * .3, h - 14, 7, 6.4) + pane(D * .66, h - 14, 7, 6.4) + R(0, h - 2.4, D, 2.4, '#7f7a6c'))
    + signboard(a + .02, b - .02, v1 + .05, 18.6, 24.4) + awning(a + .03, .2, v1 + .05, 18.4, .22, 3.6)
    + up(24, 41, 1) + balcony(a + .04, b - .04, v1, 24.6, .16, 61) + up(41, 58, 2) + balcony(a + .04, b - .04, v1, 41.4, .16, 71)
    + poly([[a, v0, 58], [b, v0, 58], [b, v1, 58], [a, v1, 58]], '#b9b3a4', 'filter="url(#grit)"') + storey(-.58, -.56, -.02, .02, 58, 69, wall, (W) => woodDoor(W * .3, 3, 8, 8, 2), (D) => pane(D * .34, 3.4, 7, 4.6)) + hip(-.66, -.64, .06, .1, 69, 9, .16, tiles(1.8, 2.1), 34)
    + tank(.4, -.34, 58) + range(3).map((k) => { const [x, y] = iso(.1 + k * .2, .3, 58); return bush(f(x), f(y - 3), 3, 80 + k, undefined, 34, .2); }).join('') + parapet(a, v0, b, v1, 58, 3.4, '#e3eee4')
    + shrub(.82, .5, 3.4, 44) + shrub(.82, -.1, 3.2, 45) + shrub(.82, -.62, 3.2, 46));
}

// ---------- Nhà 4 tầng: biệt thự phố mái Thái, cột trắng, cửa vòm ----------
export function house4() {
  const a = -.76, b = .76, v0 = -.72, v1 = .6, wall = '#dfe7f2', col = (u, h0, h1) => { const [x, y] = iso(u, v1 + .16, h0); return R(x - 1.2, y - (h1 - h0), 2.4, h1 - h0, '#f7f3ea') + R(x + .2, y - (h1 - h0), 1, h1 - h0, '#000', 'fill-opacity=".22"') + R(x - 1.8, y - (h1 - h0) - .6, 3.6, 1.2, '#fffdf6') + R(x - 1.8, y - 1, 3.6, 1.2, '#e4dcc9'); };
  const floor = (h0, h1, k) => storey(a, v0, b, v1, h0, h1, wall, (W, h) => [.06, .28, .58, .8].map((q, n) => (n === 1 ? woodDoor(W * .3, 3.8, 9, h - 3.8, 2) + woodDoor(W * .3 + 10.6, 3.8, 9, h - 3.8, 2) : n === 2 ? '' : pane(W * q, 5, 9.4, 7.4, { arch: true, lit: (n + k) % 3 === 0 }))).join(''), (D) => [.12, .42, .72].map((q) => pane(D * q, 5, 8, 7.4, { arch: true, lit: q === .42 && k === 2 })).join(''));
  return bsvg(castShadow + pave(.98, GRAY, 6)
    + storey(a, v0, b, v1, 1.8, 21, '#c9bfae', (W, h) => woodDoor(W * .32, h - 14.6, 25, 14.6, 6) + pane(W * .06, h - 13.6, 9.6, 8.4, { lit: true }) + pane(W * .82, h - 13.6, 9.6, 8.4, { lit: true }), (D, h) => [.12, .42, .72].map((q) => pane(D * q, h - 13.6, 8, 7.6)).join(''))
    + solid(-.34, v1, .34, v1 + .3, 1.8, 3.2, '#e7e0d0') + poly([[-.16, v1, 3.3], [.16, v1, 3.3], [.16, .96, 1.9], [-.16, .96, 1.9]], 'var(--own)')
    + floor(21, 37, 1) + col(-.4, 3, 20) + col(.4, 3, 20) + solid(-.5, v1, .5, v1 + .24, 19.4, 21.4, '#f2ecdd') + balcony(-.5, .5, v1, 21.4, .24, 91, '#f4efe3')
    + signboard(-.3, .3, v1 + .25, 16.6, 19.6)
    + floor(37, 53, 2) + balcony(a + .06, b - .06, v1, 37.4, .15, 95, '#f4efe3') + floor(53, 69, 3) + balcony(-.5, .5, v1, 53.4, .15, 99, '#f4efe3')
    + solid(a - .04, v0 - .04, b + .04, v1 + .05, 68.4, 70.6, '#f7f1e3') + hip(a - .13, v0 - .13, b + .13, v1 + .16, 70.6, 22, .3, tiles(2, 2.4), 37)
    + (() => { const [x, y] = iso(.02, .3, 82); return `<path d="M${f(x - 5)} ${f(y + 3)}V${f(y - 4)}L${f(x)} ${f(y - 9)}L${f(x + 5)} ${f(y - 4)}V${f(y + 3)}Z" fill="#eef1f6"/><path d="M${f(x - 6.6)} ${f(y - 3)}L${f(x)} ${f(y - 9.6)}L${f(x + 6.6)} ${f(y - 3)}" stroke="var(--own)" stroke-width="2.4" fill="none" stroke-linejoin="round"/>${R(x - 2.4, y - 4, 4.8, 6, 'url(#glass)')}${R(x - .2, y - 4, .4, 6, '#fff')}`; })()
    + [[-.86, .8, 51], [-.6, .86, 52], [.6, .86, 53], [.86, .8, 54], [.88, .3, 55], [.88, -.2, 56], [.88, -.68, 57]].map(([u, v, s]) => shrub(u, v, 3.2, s)).join(''));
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

export const NHA = { 1: house1, 2: house2, 3: house3, 4: house4, 5: hotel };
export const NGHI = { 1: () => resort(1), 2: () => resort(2), 3: () => resort(3), 4: () => resort(4) };
