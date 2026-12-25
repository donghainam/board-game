// 4 hình đứng trên ô vẽ bằng SVG: Đảo hoang, máy bay, dù bãi biển, biển Xuất phát. Cổng Lễ hội, vương miện, cột cờ, vòng quay, xúc xắc, pháo hoa dựng 3D ở dung3d.py.
// size = cỡ ảnh xuất ra (px), cùng tỉ lệ với khung vẽ.
import { f, range, lin, H, FILTERS, coco, bush } from './chung.js';
import { iso, bsvg, parasol, sunbed } from './nha.js';

const svg = (vb, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${FILTERS}${defs}</defs>${body}</svg>`;
const GOLD = lin('gd', [[0, '#fff6cc'], [.4, '#f6c945'], [.75, '#c98a12'], [1, '#8d5a08']]);
const shade = (x, y, rx, ry, o = .4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0b0a06" fill-opacity="${o}" filter="url(#b1)"/>`;

// Đảo hoang: dừa nghiêng, chai thư, thùng gỗ dạt vào bờ
const jail = () => svg('0 0 100 110', lin('bt', [[0, '#d6f5ea', .95], [.5, '#5fb79a', .85], [1, '#2a6b58', .95]]) + lin('cr', [[0, '#c78d52'], [1, '#7a4a22']]),
  shade(46, 101, 32, 5) + coco(34, 101, 54, 36, .78, 3) + bush(30, 98, 6, 4, undefined, 60, .16)
  + `<path d="M58 88h17v13H58Z" fill="url(#cr)"/><path d="M75 88l5-4v12l-5 5Z" fill="#54300f"/><path d="M58 88l5-4h17l-5 4Z" fill="#dba869"/><path d="M58 92.3h17M58 96.6h17M61 88v13M72 88v13" stroke="#4a2a0c" stroke-width=".8"/>`
  + `<g transform="translate(20 101) rotate(-68)"><path d="M-4 0V-12Q-4-15-1.8-16V-21H1.8V-16Q4-15 4-12V0Z" fill="url(#bt)" stroke="#1e5545" stroke-width=".5"/><rect x="-1.6" y="-23.4" width="3.2" height="3" fill="#a9763c"/><rect x="-2" y="-12" width="4" height="9.6" fill="#fbf1d0"/><path d="M-2.6-2V-13" stroke="#fff" stroke-opacity=".8" stroke-width=".9"/></g>`);

// Sân bay: máy bay phản lực nhìn chếch từ trên
const travel = () => svg('0 0 150 96', lin('fu', [[0, '#fff'], [.45, '#eef3f7'], [.7, '#b4c2cd'], [1, '#64757f']]) + lin('wg', [[0, '#f7fafc'], [1, '#93a4b0']], H) + lin('tl', [[0, '#2f86d6'], [1, '#0f3f7a']], 'x1="0" y1="0" x2="1" y2="1"') + lin('en', [[0, '#f2f5f7'], [.5, '#a9b7c1'], [1, '#4a5962']]) + lin('ck', [[0, '#7fb4d2'], [1, '#132c3c']]) + GOLD,
  shade(76, 88, 56, 5, .38)
  + `<path d="M78 40L52 8L64 8L100 40Z" fill="url(#wg)" stroke="#6f808c" stroke-width=".6"/><path d="M66 23h12q5 0 5 3.600t-5 3.600H66Z" fill="url(#en)"/><path d="M30 34L14 20L22 20L42 34Z" fill="#b9c6d0"/>`
  + `<path d="M34 38L12 4L26 4Q34 10 46 34Z" fill="url(#tl)"/><path d="M12 4L26 4Q30 7 34 13" stroke="#fff" stroke-opacity=".5" stroke-width="1" fill="none"/><path d="M27 24l1.700 3.500 3.900.5-2.900 2.600.8 3.800-3.500-1.900-3.400 1.900.7-3.800-2.800-2.600 3.800-.5Z" fill="url(#gd)"/>`
  + `<path d="M10 44Q18 35 34 33L112 31Q134 32 143 45Q146 51 140 54Q128 61 108 61L46 58Q22 54 10 44Z" fill="url(#fu)"/><path d="M13 46Q40 53 144 49Q144 52 140 54Q128 61 108 61L46 58Q24 54 13 46Z" fill="#1f6fbf" fill-opacity=".9"/><path d="M13 46Q40 53 144 49" stroke="#f0c04e" stroke-width="1.300" fill="none"/>`
  + `<path d="M120 36Q130 36 136 42L124 43Q120 40 120 36Z" fill="url(#ck)"/><path d="M127 37v6" stroke="#dfe8ee" stroke-width=".8"/>${range(17).map((k) => `<rect x="${44 + k * 4.100}" y="${f(40.6 + k * .02)}" width="2.300" height="3.200" rx="1" fill="#24455a"/>`).join('')}<path d="M110 37.500h5v9.500h-5ZM37 38.500h4.500v9h-4.500Z" fill="none" stroke="#7d8e9a" stroke-width=".7"/><path d="M24 36.500Q60 33 112 33.500" stroke="#fff" stroke-width="1.600" fill="none"/>`
  + `<path d="M92 82v-12M70 84v-14M74 84v-14" stroke="#5a6870" stroke-width="1.500"/>${[[92, 83], [70, 85], [75, 85], [118, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y - 1}" r="3" fill="#1c1f22"/><circle cx="${x}" cy="${y - 1}" r="1.200" fill="#aeb9c0"/>`).join('')}<path d="M118 78V60" stroke="#5a6870" stroke-width="1.500"/>`
  + `<path d="M98 52L58 84L44 84L66 52Z" fill="url(#wg)" stroke="#5f707c" stroke-width=".7"/><path d="M44 84L58 84L61 81.600L47.500 80.500Z" fill="#1f6fbf"/><path d="M70 56L52 80M80 56L58 82" stroke="#7d8e9a" stroke-width=".6"/><path d="M72 62h15q7 0 7 5t-7 5H72Z" fill="url(#en)"/><ellipse cx="92" cy="67" rx="2.600" ry="4.600" fill="#26333b"/><ellipse cx="92" cy="67" rx="1" ry="1.800" fill="#c9d3da"/>`
  + `<path d="M36 46L20 62L11 62L22 45Z" fill="url(#wg)" stroke="#5f707c" stroke-width=".6"/>`);

const beach = () => bsvg(sunbed(.5, .1, '#2f8fd0') + parasol(-.06, -.02, .5, 30, '#e03a2f'), '-24 -46 54 62');

// Biển Xuất phát: tấm tôn men xanh viền trắng trên 2 cột gỗ, mặt biển chạy dọc cạnh Xuất phát → Hà Giang.
const start = () => { const [X, Y] = iso(.95, .82, 0), on = (s, dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy}) matrix(.5 .29 0 1 ${f(X)} ${f(Y)})">${s}</g>`;
  return bsvg(`<defs>${lin('sg', [[0, '#3fae5c'], [.5, '#1f8a3f'], [1, '#125c28']])}</defs>` + `<ellipse cx="${f(X + 3)}" cy="${f(Y)}" rx="26" ry="5" fill="#0b0a06" fill-opacity=".35" filter="url(#sh1)" transform="rotate(30 ${f(X)} ${f(Y)})"/>`
    + on([-30, 26].map((x) => `<rect x="${x}" y="-34" width="5" height="35" rx="1" fill="url(#postg)"/><rect x="${x}" y="-36" width="5" height="3" rx="1" fill="#e0b27a"/>`).join('')) + on('<rect x="-45" y="-31" width="90" height="21" rx="4" fill="#0c3d1a"/>', 1.6, -.9)
    + on(`<rect x="-45" y="-31" width="90" height="21" rx="4" fill="url(#sg)"/><rect x="-43" y="-29.200" width="86" height="17.400" rx="3" fill="none" stroke="#fff" stroke-width="1.300"/><path d="M-30-22.500V-26L-39-20.500L-30-15V-18.500H-22V-22.500Z" fill="#ffd94d"/><text x="11.5" y="-17.2" text-anchor="middle" font-size="10" font-weight="700" font-family="Segoe UI, Tahoma, sans-serif" fill="#fff">XUẤT PHÁT</text><path d="M-44-30H44L30-22H-44Z" fill="#fff" fill-opacity=".13"/>${[-41, 41].flatMap((x) => [-27.400, -13.600].map((y) => `<circle cx="${x}" cy="${y}" r=".9" fill="#d9e2dc"/>`)).join('')}`), '-22 -26 56 66'); };

export const DUNG = {
  jail: { svg: jail, size: [200, 220] }, travel: { svg: travel, size: [300, 192] }, beach: { svg: beach, size: [162, 186] },
  start: { svg: start, size: [224, 264] },
};
