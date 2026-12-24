// Đồ nghề vẽ người bằng SVG cho tranh bìa, Ma Sói, BANG!, Exploding Kittens (chỉ dùng khi xuất ảnh, game không tải).
// Sáng từ trên-trái. Khung 480×680, đầu quanh (240,220). 20 nhân vật người chơi dựng 3D ở nguoi3d.py.
import { f, rng, range } from '../../typhu/ve/chung.js';

let N = 0;
const uid = () => `z${N++}`;
const lerp = (a, b, t) => a + (b - a) * t;
export const DEFS = [2, 4, 8, 14].map((b) => `<filter id="s${b}" filterUnits="userSpaceOnUse" x="-150" y="-150" width="900" height="1100"><feGaussianBlur stdDeviation="${b}"/></filter>`).join('')
  + `<filter id="vai" filterUnits="userSpaceOnUse" x="-50" y="-50" width="600" height="800" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="3" result="n"/><feDiffuseLighting in="n" surfaceScale=".9" diffuseConstant="1.18" lighting-color="#fff" result="l"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>`;
const blur = (w) => (w < 3 ? 2 : w < 7 ? 4 : w < 13 ? 8 : 14);
const rad = (id, stops, extra = '') => `<radialGradient id="${id}" ${extra}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
// Khối có hình: màu nền + hoạ tiết bên trong + mép khuất tối (dưới-phải) + mép sáng (trên-trái).
function vol(d, fill, { dk = '#2a0f10', a = .5, lt = '#fff', b = .4, w = 14, inner = '', flt = '' } = {}) {
  const id = uid(), s = f(w * .8);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><g ${flt ? `filter="url(#${flt})"` : ''}><path d="${d}" fill="${fill}"/>${inner}</g>`
    + `<path d="${d}" fill="none" stroke="${dk}" stroke-opacity="${a}" stroke-width="${w * 2}" filter="url(#s${blur(w * .6)})" transform="translate(${-s} ${-s})"/>`
    + `<path d="${d}" fill="none" stroke="${lt}" stroke-opacity="${b}" stroke-width="${f(w * 1.1)}" filter="url(#s${blur(w * .4)})" transform="translate(${f(w * .35)} ${f(w * .4)})"/>`
    + `<path d="${d}" fill="none" stroke="${dk}" stroke-opacity="${f(a * .8)}" stroke-width="2.4"/></g>`;
}
const soft = (d, c, o, w, b = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" filter="url(#s${b})"/>`;
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fold = (d, w = 7) => soft(d, '#12060a', .42, w, 2) + `<g transform="translate(${f(-w * .8)} ${f(-w * .3)})">${soft(d, '#fff', .3, w * .6, 2)}</g>`;
const ball = (x, y, r, c, hi = '#fff') => { const id = uid(); return `<defs>${rad(id, [[0, hi], [.35, c], [1, '#1a0a08']], 'cx=".35" cy=".3" r=".9"')}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };

// Sợi tóc nội suy giữa 2 đường cong [x0,y0,x1,y1,x2,y2,x3,y3].
function strands(A, B, n, cols, seed, w = 1.6, o = .55) {
  const r = rng(seed);
  return range(n).map(() => { const t = r(), p = A.map((v, k) => f(lerp(v, B[k], t) + (r() - .5) * 3)); return `<path d="M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}" fill="none" stroke="${cols[Math.floor(r() * cols.length)]}" stroke-width="${f(w * (.5 + r()))}" stroke-opacity="${f(o * (.5 + r() * .7))}" stroke-linecap="round"/>`; }).join('');
}

// ---------- Mặt ----------
const skinFill = (id, [hi, mid, lo]) => rad(id, [[0, hi], [.55, mid], [1, lo]], 'cx=".4" cy=".36" r=".72"');
function eye(cx, cy, { iris = ['#8a5230', '#3a1c10'], rx = 22, ry = 27, side = 1, lash = '#1d0f0d', lashW = 7, wing = 9, open = 1 } = {}) {
  const c = uid(), g = uid(), h = ry * open, y = cy;
  const sh = `M${cx - rx * 1.12} ${y + 3}C${cx - rx * .95} ${y - h * 1.12} ${cx + rx * .95} ${y - h * 1.12} ${cx + rx * 1.12} ${y + 3}C${cx + rx * .8} ${y + h * .95} ${cx - rx * .8} ${y + h * .95} ${cx - rx * 1.12} ${y + 3}Z`;
  const rays = range(26).map((k) => { const a = k / 26 * 6.283; return `<path d="M${f(cx + Math.cos(a) * 8)} ${f(y + Math.sin(a) * 10)}L${f(cx + Math.cos(a) * rx * .78)} ${f(y + Math.sin(a) * ry * .82)}" stroke="${k % 2 ? '#ffce94' : '#1c0905'}" stroke-opacity="${k % 2 ? .35 : .3}" stroke-width="1.3"/>`; }).join('');
  const ox = cx + side * rx * 1.12;
  return `<defs>${rad(g, [[0, iris[1]], [.45, iris[0]], [.8, iris[0]], [1, iris[1]]], 'cx=".5" cy=".62" r=".6"')}</defs>`
    + soft(`M${cx - rx} ${y - h * .8}Q${cx} ${y - h * 1.25} ${cx + rx} ${y - h * .8}`, '#b0553a', .3, 9)
    + `<clipPath id="${c}"><path d="${sh}"/></clipPath><g clip-path="url(#${c})"><path d="${sh}" fill="#fffaf5"/>`
    + `<ellipse cx="${cx}" cy="${y}" rx="${f(rx * .84)}" ry="${f(ry * .9)}" fill="url(#${g})"/>${rays}<ellipse cx="${cx}" cy="${y}" rx="${f(rx * .84)}" ry="${f(ry * .9)}" fill="none" stroke="${iris[1]}" stroke-width="3"/>`
    + `<ellipse cx="${cx}" cy="${y - 1}" rx="${f(rx * .4)}" ry="${f(ry * .45)}" fill="#120605"/>`
    + `<path d="M${cx - rx * .6} ${y + ry * .5}Q${cx} ${y + ry * .95} ${cx + rx * .6} ${y + ry * .5}Q${cx} ${y + ry * .62} ${cx - rx * .6} ${y + ry * .5}Z" fill="#ffd9a0" fill-opacity=".55"/>`
    + soft(`M${cx - rx * 1.2} ${y - h * .45}Q${cx} ${y - h * 1.15} ${cx + rx * 1.2} ${y - h * .45}`, '#3b1a2c', .6, 14)
    + `<ellipse cx="${f(cx - rx * .3)}" cy="${f(y - ry * .3)}" rx="${f(rx * .33)}" ry="${f(ry * .3)}" fill="#fff"/><circle cx="${f(cx + rx * .34)}" cy="${f(y + ry * .34)}" r="${f(rx * .12)}" fill="#fff" fill-opacity=".9"/></g>`
    + `<path d="M${cx - side * rx * 1.14} ${y + 1}C${cx - side * rx * .9} ${y - h * 1.06} ${cx + side * rx * .85} ${y - h * 1.12} ${ox + side * wing} ${y - 5}C${ox - side * 2} ${y - h * .5} ${cx + side * rx * .5} ${y - h * .72 - lashW * .2} ${cx} ${y - h * .86 + lashW * .45}C${cx - side * rx * .6} ${y - h * .7} ${cx - side * rx} ${y - h * .3} ${cx - side * rx * 1.14} ${y + 1}Z" fill="${lash}"/>`
    + line(`M${cx - side * rx * .8} ${f(y - h * 1.12)}Q${cx + side * 3} ${f(y - h * 1.42)} ${cx + side * rx * 1.05} ${f(y - h * .98)}`, '#9c4a35', 2, .65)
    + line(`M${cx - rx * .6} ${f(y + h * .8)}Q${cx} ${f(y + h * .93)} ${cx + rx * .7} ${f(y + h * .66)}`, '#8a3f30', 1.8, .55);
}
function brow(x0, y0, x1, y1, arch, c, w = 8, seed = 1) {
  const r = rng(seed), n = 22, dir = Math.sign(x1 - x0);
  return `<path d="M${x0} ${y0 + w / 2}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - arch - w * .3} ${x1} ${y1}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - arch + w} ${x0} ${y0 + w / 2}Z" fill="${c}" fill-opacity=".7"/>` + range(n).map((k) => { const t = k / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t) - arch * 2 * t * (1 - t); return line(`M${f(x)} ${f(y + w * .4 * (1 - t))}q${f(dir * 5)} ${f(-w * .55 * (1 - t * .5))} ${f(dir * 11)} ${f(-w * .3 + r() * 3)}`, c, 1.6, .75); }).join('');
}
const HEAD = (jaw = 0, w = 0) => `M${116 - w} 205C${112 - w} 112 172 72 240 72C308 72 ${368 + w} 112 ${364 + w} 205C${364 + w} ${256 + jaw} ${334 + w + jaw} 300 ${288 + jaw} 322C264 ${335} 216 ${335} ${192 - jaw} 322C${146 - w - jaw} 300 ${116 - w} ${256 + jaw} ${116 - w} 205Z`;
const ear = (x, y, s, sk, lobe = 0) => `<g transform="translate(${x} ${y}) scale(${s} 1)">` + vol(`M8 -26C-14 -40 -30 -18 -24 6C-20 ${24 + lobe} -8 ${36 + lobe} 4 ${26 + lobe * .8}Z`, sk[1], { dk: '#a5432c', a: .45, w: 7 }) + soft('M0 -18C-14 -24 -20 -8 -14 6', '#a5432c', .6, 5, 2) + line('M0 -14C-12 -18 -16 -4 -9 8', '#8f3a28', 2, .5) + '</g>';
function headBase(sk, { jaw = 0, w = 0, blush = '#ff5f56', bo = .45, shade = '' } = {}) {
  const g = uid(), d = HEAD(jaw, w), bl = uid();
  return `<defs>${skinFill(g, sk)}${rad(bl, [[0, blush, bo], [.6, blush, bo * .45], [1, blush, 0]])}</defs>`
    + vol(d, `url(#${g})`, { dk: '#a23c2a', a: .42, lt: '#fff4df', b: .5, w: 18, inner: `<ellipse cx="${163 - w}" cy="270" rx="38" ry="25" fill="url(#${bl})"/><ellipse cx="${317 + w}" cy="270" rx="38" ry="25" fill="url(#${bl})"/>${shade}` })
    + range(3).map((k) => line(`M${152 - w + k * 9} 274l-4 7M${308 + w + k * 9} 274l-4 7`, '#d8493f', 1.8, .4)).join('');
}
const nose = (y = 268, s = 1) => soft(`M${240 - 9 * s} ${y + 5}Q240 ${y + 12 * s} ${240 + 10 * s} ${y + 4}`, '#a8412d', .55, 5 * s, 2) + `<ellipse cx="${238}" cy="${y - 3}" rx="${4.5 * s}" ry="${3.4 * s}" fill="#fff" fill-opacity=".75" filter="url(#s2)"/>` + line(`M${240 - 6 * s} ${y + 6}q2 2 4 1M${240 + 3 * s} ${y + 7}q3 1 5 -1`, '#8a3021', 1.8, .7);
const TAN = ['#ffe0bd', '#f3bd8c', '#d98f62'];
const hand = (x, y, rot, s, sk, flip = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s * flip} ${s})">` + vol('M-15 -14C-20 2 -18 18 -8 23C0 27 10 25 14 17C18 8 17 -6 13 -14Z', sk[1], { dk: '#a23c2a', a: .5, w: 6 }) + vol('M10 -8C20 -6 25 4 22 11C18 15 12 10 9 3Z', sk[1], { dk: '#a23c2a', a: .45, w: 4 }) + line('M-7 11Q-6 18 -4 23M1 12Q2 19 3 24M8 11Q9 16 10 21', '#9c4430', 1.7, .7) + '</g>';
// ---------- 2. Anh áo ngũ thân, khăn vấn: gấm chữ Thọ, cài khuy bên phải người mặc, tay cầm quạt giấy ----------
const tho = (id, c = '#fff', o = .3) => `<pattern id="${id}" width="58" height="66" patternUnits="userSpaceOnUse"><g fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="1.8"><circle cx="29" cy="33" r="17"/><path d="M29 18V48M20 23H38M17 29H41M22 29V36H36V29M17 40H41M22 45H36M20 33H17V37M38 33H41V37"/><path d="M0 0q8 8 0 16M58 0q-8 8 0 16M0 66q8 -8 0 -14M58 66q-8 -8 0 -14"/></g></pattern>`;
// ---------- 3. Ông Địa: trán bóng, cười híp mắt, áo phanh bụng, quạt lá và thỏi vàng ----------
const mir = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${480 - x} ${y}`);
// ================== 9 NHÂN VẬT THÊM: dùng chung thân, tay, tóc ==================
const R = (d) => mir(d);
const V0 = { dk: '#14060c', a: .5, w: 11, flt: 'vai' };
const over = (id, d) => (id ? `<path d="${d}" fill="url(#${id})"/>` : '');
const chan = (c = '#25202b', lt = '#b9b2d6') => vol('M168 500L158 618Q194 632 230 620L240 545L250 620Q286 632 322 618L312 500Z', c, { dk: '#000', a: .55, lt, b: .4, w: 12, inner: fold('M190 530Q184 580 192 625', 6) + fold('M285 530Q296 580 286 625', 6) + fold('M240 520V560', 8) });
const giay = (c, de = '#f4efe6') => [194, 286].map((x) => vol(`M${x - 28} 640C${x - 32} 618 ${x - 14} 610 ${x} 610C${x + 14} 610 ${x + 32} 618 ${x + 28} 640Z`, c, { dk: '#000', w: 6 }) + vol(`M${x - 31} 634H${x + 31}V646H${x - 31}Z`, de, { dk: '#5a4a3a', w: 3 }) + line(`M${x - 10} 618h20M${x - 11} 625h22`, '#fff', 2.4, .9)).join('');
const co = (sk) => vol('M212 310H268V338Q240 372 212 338Z', sk[2], { dk: '#96371f', a: .6, w: 8, inner: soft('M206 330Q240 352 274 330', '#7a2a18', .5, 12) });
const THAN = 'M196 334C168 344 156 360 154 385L146 500Q146 514 160 517Q240 532 320 517Q334 514 334 500L326 385C324 360 312 344 284 334Q240 372 196 334Z';
const than = (C, { pat, inner = '', duong = 1, d = THAN } = {}) => vol(d, C, { ...V0, w: 15, inner: over(pat, d) + inner + fold('M172 392Q190 430 178 505', 8) + fold('M308 392Q292 440 304 505', 8) + fold('M214 430Q222 474 212 515', 6) + fold('M268 440Q262 480 270 515', 6) + (duong ? line('M240 352V516', '#12060a', 2.4, .5) : '') });
const S_XUOI = 'M176 346C140 358 114 404 96 452Q112 474 142 468C152 436 164 412 178 396Z', S_ON = 'M304 346C344 358 366 398 362 440C352 470 320 472 290 464L286 434C304 434 316 428 318 416L302 392Z';
const tayXuoi = (C, sk, { m = 0, pat, vien = '#fff' } = {}) => { const t = m ? R : (d) => d; return hand(m ? 366 : 114, 470, m ? -14 : 14, 1.02, sk, m ? 1 : -1) + vol(t(S_XUOI), C, { ...V0, inner: over(pat, t(S_XUOI)) + fold(t('M150 380Q142 410 128 440'), 6) + fold(t('M168 384Q150 398 138 402'), 5) }) + line(t('M97 450Q114 470 142 465'), vien, 3.4, .9); };
const tayOm = (C, sk, { m = 0, pat, vien = '#fff' } = {}) => { const t = m ? R : (d) => d; return { sau: vol(t(S_ON), C, { ...V0, inner: over(pat, t(S_ON)) + fold(t('M334 380Q344 412 336 440'), 6) + fold(t('M318 416Q336 428 344 446'), 6) }) + line(t('M288 435Q284 450 291 463'), vien, 3.4, .9), tay: hand(m ? 196 : 284, 452, m ? -82 : 82, 1, sk, m ? -1 : 1) }; };
const TOC = ['#0c0708', '#3a2622', '#6d4a3e', '#1b0f0f'];
// Chỏm tóc trên đầu + mái. kieu: 'ngan' rẽ lệch, 'mai' mái bằng, 'giua' rẽ ngôi giữa
function chom(kieu, c = '#1a0f10', cols = TOC, hi = '#d9b2a0') {
  const P = { ngan: 'M112 222C98 116 160 54 240 54C322 54 382 116 368 222C360 204 354 186 348 166C316 162 280 150 256 124C226 156 176 160 140 172C130 188 120 204 112 222Z',
    mai: 'M112 236C96 116 160 54 240 54C320 54 384 116 368 236C358 220 350 200 346 178C336 192 322 196 312 192C300 200 284 198 274 190C262 200 246 200 238 192C226 200 208 200 200 190C188 200 172 198 164 190C152 196 142 192 134 178C130 200 122 220 112 236Z',
    giua: 'M112 236C96 116 160 54 240 54C320 54 384 116 368 236C360 196 330 150 240 112C150 150 120 196 112 236Z' }[kieu];
  const tam = kieu === 'giua' ? [240, 60] : kieu === 'ngan' ? [262, 58] : [240, 58];
  const L = strands([tam[0], tam[1], 170, 70, 122, 130, 114, 220], [tam[0], tam[1] + 40, 232, 130, 210, 150, 170, 170], 80, cols, 5, 1.8), Q = strands([tam[0], tam[1] + 40, 272, 130, 290, 150, 330, 170], [tam[0], tam[1], 320, 70, 366, 130, 366, 220], 80, cols, 6, 1.8);
  return vol(P, c, { dk: '#000', a: .5, lt: '#a07a6c', b: .4, w: 11, inner: L + Q + soft('M150 128Q180 92 232 84', hi, .5, 11, 4) + soft('M166 116Q190 94 222 90', '#fff', .35, 4, 2) });
}
const NAU = ['#7a4628', '#241009'];
function mat(sk, { nu = 0, mieng = 'cuoi', may = '#24130f', jaw = 0, bo = .4, iris = NAU, tho = 0 } = {}) {
  const e = nu ? { iris, rx: 21, ry: 25 } : { iris, rx: 19, ry: 22, wing: 4, lashW: 5 };
  const M = { cuoi: line('M218 292Q240 310 262 292', '#7d2a22', 3.2) + line('M214 289q3 1 5 4M266 289q-3 1 -5 4', '#a5503a', 2, .7) + soft('M230 314Q240 318 250 314', '#a8412d', .35, 4, 2),
    moi: '<path d="M222 292Q231 287 240 291Q249 287 258 292Q250 306 240 306Q230 306 222 292Z" fill="#d6495c"/>' + line('M219 291Q240 301 261 291', '#7d1f2c', 2.2) + '<ellipse cx="238" cy="301" rx="6" ry="2" fill="#fff" fill-opacity=".55"/>',
    toe: '<path d="M208 286Q240 298 272 286Q268 316 240 317Q212 316 208 286Z" fill="#7a1a22"/><path d="M212 289Q240 300 268 289L265 298Q240 307 215 298Z" fill="#fff"/><path d="M222 311Q240 300 258 311Q250 317 240 317Q230 317 222 311Z" fill="#ea7078"/>' + line('M205 284Q240 299 275 284', '#5e1a1c', 2.6) }[mieng];
  return ear(120, 236, 1, sk) + ear(360, 236, -1, sk) + headBase(sk, { jaw, bo, shade: soft('M110 178Q240 196 370 178', '#8a2f1c', .38, 24, 8) }) + eye(187, 242, { side: -1, ...e }) + eye(293, 242, { side: 1, ...e })
    + brow(208, nu ? 204 : 205, 160, nu ? 206 : 203, 8, may, nu ? 6 : 11, 2) + brow(272, nu ? 204 : 205, 320, nu ? 206 : 203, 8, may, nu ? 6 : 11, 3) + nose(272, nu ? .9 : 1.05) + M;
}
const sao = (x, y, r, c = '#ffdf1f') => `<polygon points="${range(10).map((k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .39 : r; return `${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}`; }).join(' ')}" fill="${c}"/>`;
const khuy = (ys, c = '#e2ab3a') => ys.map((y) => line(`M229 ${y}H251`, '#6a4310', 5) + line(`M229 ${y - 1}H251`, '#ffe3a0', 2) + ball(240, y, 4.8, c)).join('');
// 1. Cậu bé chăn trâu thổi sáo
// 2. Cổ động viên: mũ đỏ sao vàng, tay phất cờ
// 3. Bé gái búi tóc hai bên, rước đèn ông sao
// 5. Liền chị quan họ: áo tứ thân, nón quai thao
// 6. Ông đồ trẻ đeo kính, viết chữ Phúc
// 8. Cô gái áo dài đội mấn, cành đào
// 9. Anh xe ôm đội mũ bảo hiểm, bưng bát phở
// 10. Anh Hai Nam Bộ: khăn rằn, trái dừa
// 11. Cô gái vùng cao: tóc tết, thổ cẩm, vòng bạc
// ve(màu áo); dau: khung cắt khuôn mặt; mau: màu áo khi game không tô theo người chơi.
export { vol, soft, line, fold, ball, strands, mat, chom, than, co, chan, giay, tayXuoi, tayOm, sao, TAN, uid };
