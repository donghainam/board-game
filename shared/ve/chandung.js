// Đồ nghề vẽ chân dung vuông 400×400 (Ma Sói; Exploding Kittens mượn vài hàm): nền, tóc, râu, vải, gậy. Toạ độ theo nhân vật 480×680 của nguoi.js, khung cắt 40..440 × 14..414.
import { vol, soft, line, fold, ball, strands, mat as matCoTran, than, co, DEFS, uid } from './nguoi.js';
import { f, rng, range } from '../../typhu/ve/chung.js';

export const grad = (id, stops, x = 'cx=".5" cy=".4" r=".75"') => `<radialGradient id="${id}" ${x}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
export const glow = (x, y, r, c, o = .7) => { const g = uid(); return `<defs>${grad(g, [[0, c, o], [1, c, 0]], '')}</defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/>`; };
export const mir = (s) => `<g transform="translate(480 0) scale(-1 1)">${s}</g>`;
export const two = (s) => s + mir(s); // vải có lọc 'vai' thì truyền flt: '' vì Chrome tô đen khi lật gương
// Bỏ vệt tối dưới vành mũ mà mặt gốc vẽ sẵn: ở đây trán để trần hoặc tự đội mũ khác.
const CUOI = line('M218 292Q240 310 262 292', '#7d2a22', 3.2) + line('M214 289q3 1 5 4M266 289q-3 1 -5 4', '#a5503a', 2, .7);
const MIENG = { o: '<ellipse cx="240" cy="299" rx="12" ry="14" fill="#7a1a22"/><ellipse cx="240" cy="305" rx="8" ry="6" fill="#ea7078"/>', buon: line('M216 304Q240 290 264 304', '#7d2a22', 3.6), nghiem: line('M218 298H262', '#7d2a22', 3.6), nhech: line('M216 298Q244 304 266 286', '#7d2a22', 3.6) };
export const mat = (sk, o = {}) => { const m = matCoTran(sk, MIENG[o.mieng] ? { ...o, mieng: 'cuoi' } : o).replace(soft('M110 178Q240 196 370 178', '#8a2f1c', .38, 24, 8), ''); return MIENG[o.mieng] ? m.replace(CUOI, MIENG[o.mieng]) : m; };
export const duoiMu = (s, y = 158) => { const c = uid(); return `<clipPath id="${c}"><path d="M0 ${y}H480V480H0Z"/></clipPath><g clip-path="url(#${c})">${s}</g>`; }; // đầu tóc chỉ lộ dưới vành mũ
export const FAIR = ['#ffe9d2', '#fbcfa8', '#eba57c'], PALE = ['#f3e6da', '#dcc3ae', '#b4937e'], OLD = ['#ffe2c4', '#efba92', '#cd8a64'];
export const GREY = ['#8f8a86', '#d8d2ca', '#fff', '#b7afa6'], GOLDS = ['#8a5a1c', '#e0a94a', '#ffd98a', '#b67a2a'], REDS = ['#5a1c0c', '#b8481e', '#e8854a', '#7a2a12'];

// Nền: màu giữa → màu rìa; trang: trăng [x, y, r, màu]; sương và sao cho cảnh đêm.
export function scene([a, b, c], body, { moon, seed = 1, stars = 30, front = '' } = {}) {
  const g = uid(), v = uid(), r = rng(seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 14 400 400"><defs>${DEFS}${grad(g, [[0, a], [.55, b], [1, c]])}${grad(v, [[.6, '#000', 0], [1, '#05020a', .6]], 'cx=".5" cy=".46" r=".74"')}</defs><rect x="40" y="14" width="400" height="400" fill="url(#${g})"/>`
    + range(stars).map(() => `<circle cx="${f(40 + r() * 400)}" cy="${f(14 + r() * 230)}" r="${f(.8 + r() * 1.9)}" fill="#fff" fill-opacity="${f(.25 + r() * .6)}"/>`).join('')
    + (moon ? glow(moon[0], moon[1], moon[2] * 2, moon[3], .6) + ball(moon[0], moon[1], moon[2], moon[3], '#fffbe8') + `<circle cx="${moon[0]}" cy="${moon[1]}" r="${moon[2]}" fill="${moon[3]}" fill-opacity=".55"/>` + [[-.3, -.2, .2], [.3, .25, .26], [-.1, .5, .13], [.35, -.35, .12]].map(([x, y, q]) => `<circle cx="${f(moon[0] + x * moon[2])}" cy="${f(moon[1] + y * moon[2])}" r="${f(q * moon[2])}" fill="#7a5a30" fill-opacity=".22"/>`).join('') : '')
    + body + `<rect x="40" y="14" width="400" height="400" fill="url(#${v})"/>${front}</svg>`;
}

// ---------- Người ----------
export const nguoi = (C, sk, face, hair, extra = {}) => (extra.back ?? '') + co(sk) + than(C, extra.than) + (extra.collar ?? '') + face + hair;
export const cloth = (d, c, o = {}) => vol(d, c, { dk: '#0c0408', a: .55, w: 14, flt: 'vai', ...o });
export const beard = (cols = GREY, c = '#ece6da', d = 'M134 262C130 340 176 410 240 424C304 410 350 340 346 262C326 292 296 284 270 282Q240 270 210 282C184 284 154 292 134 262Z') => vol(d, c, { dk: '#4a3c34', a: .45, w: 11, inner: strands([150, 280, 160, 340, 200, 390, 236, 416], [226, 292, 226, 340, 232, 380, 240, 412], 90, cols, 21, 2.2, .75) + strands([330, 280, 320, 340, 280, 390, 244, 416], [254, 292, 254, 340, 248, 380, 240, 412], 90, cols, 22, 2.2, .75) });
export const smile = line('M216 300Q240 316 264 300', '#5e1a1c', 4) + soft('M222 306Q240 318 258 306', '#fff', .3, 3, 2);
export const wood = (d, w = 18) => line(d, '#2e1608', w + 5) + line(d, '#8f5a2c', w) + `<g transform="translate(${f(-w * .22)} ${f(-w * .16)})">${line(d, '#dca564', f(w * .28), .85)}</g>`;
