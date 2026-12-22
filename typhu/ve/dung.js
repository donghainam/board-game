// 7 hình đứng trên ô (Đảo hoang, cổng Lễ hội, máy bay, dù bãi biển, vương miện, cờ tăng giá, biển Xuất phát) và vòng quay Cơ hội.
// size = cỡ ảnh xuất ra (px), cùng tỉ lệ với khung vẽ.
import { f, range, lin, H, FILTERS, coco, roof, lantern, bush, star5 } from './chung.js';
import { iso, bsvg, parasol, sunbed } from './nha.js';

const svg = (vb, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${FILTERS}${defs}</defs>${body}</svg>`;
const GOLD = lin('gd', [[0, '#fff6cc'], [.4, '#f6c945'], [.75, '#c98a12'], [1, '#8d5a08']]);
const shade = (x, y, rx, ry, o = .4) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#0b0a06" fill-opacity="${o}" filter="url(#b1)"/>`;

// Đảo hoang: dừa nghiêng, chai thư, thùng gỗ dạt vào bờ
const jail = () => svg('0 0 100 110', lin('bt', [[0, '#d6f5ea', .95], [.5, '#5fb79a', .85], [1, '#2a6b58', .95]]) + lin('cr', [[0, '#c78d52'], [1, '#7a4a22']]),
  shade(46, 101, 32, 5) + coco(34, 101, 54, 36, .78, 3) + bush(30, 98, 6, 4, undefined, 60, .16)
  + `<path d="M58 88h17v13H58Z" fill="url(#cr)"/><path d="M75 88l5-4v12l-5 5Z" fill="#54300f"/><path d="M58 88l5-4h17l-5 4Z" fill="#dba869"/><path d="M58 92.3h17M58 96.6h17M61 88v13M72 88v13" stroke="#4a2a0c" stroke-width=".8"/>`
  + `<g transform="translate(20 101) rotate(-68)"><path d="M-4 0V-12Q-4-15-1.8-16V-21H1.8V-16Q4-15 4-12V0Z" fill="url(#bt)" stroke="#1e5545" stroke-width=".5"/><rect x="-1.6" y="-23.4" width="3.2" height="3" fill="#a9763c"/><rect x="-2" y="-12" width="4" height="9.6" fill="#fbf1d0"/><path d="M-2.6-2V-13" stroke="#fff" stroke-opacity=".8" stroke-width=".9"/></g>`);

// Lễ hội: cổng tam quan mái ngói, đèn lồng
const festival = () => { const col = (x, w, y) => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${112 - y}" fill="#b5231a"/><rect x="${x - w / 2}" y="${y}" width="${w}" height="${112 - y}" fill="url(#cy)"/><rect x="${x - w / 2 - 1.6}" y="106" width="${w + 3.2}" height="7" rx="1" fill="#d6ccb6"/><rect x="${x - w / 2 - 1.6}" y="106" width="${w + 3.2}" height="7" rx="1" fill="url(#cy)"/><rect x="${x - w / 2}" y="${y + 9}" width="${w}" height="1.6" fill="#f0c04e"/>`;
  const T = ['#c9852a', '#b9741f', '#d99a3c', '#a8661a'];
  return svg('0 0 140 120', GOLD + lin('cy', [[0, '#fff', .3], [.35, '#fff', .04], [1, '#1a0402', .6]], H) + lin('bm', [[0, '#e24a34'], [1, '#8d150e']]),
    shade(74, 113, 62, 5) + col(18, 7, 58) + col(122, 7, 58) + col(46, 8.4, 44) + col(94, 8.4, 44)
    + `<rect x="10" y="58" width="36" height="8" fill="url(#bm)"/><rect x="94" y="58" width="36" height="8" fill="url(#bm)"/><rect x="38" y="42" width="64" height="20" fill="url(#bm)"/><rect x="46" y="46" width="48" height="12" rx="1" fill="#6b0f0a" stroke="#f0c04e" stroke-width="1.4"/>${[56, 70, 84].map((x) => `<path d="M${x} 55.6q-5-1-5-5.4q3 0 5 3q2-3 5-3q0 4.400-5 5.400ZM${x} 54.600q-2.800-4 0-7.400q2.800 3.400 0 7.400Z" fill="#ffd96b"/>`).join('')}`
    + roof({ x: 25, y0: 46, h0: 11, y1: 58, h1: 20, cols: 12, rows: 4, tones: T, lift: 6, ex: 1.1, cap: '#f6dfa4' }) + roof({ x: 115, y0: 46, h0: 11, y1: 58, h1: 20, cols: 12, rows: 4, tones: T, lift: 6, ex: 1.1, cap: '#f6dfa4' })
    + roof({ x: 70, y0: 24, h0: 26, y1: 42, h1: 46, cols: 20, rows: 5, tones: T, lift: 9, ex: 1.15, cap: '#f6dfa4' }) + `<rect x="50" y="14" width="40" height="9" fill="url(#bm)"/>` + roof({ x: 70, y0: 5, h0: 16, y1: 16, h1: 31, cols: 14, rows: 4, tones: T, lift: 7, ex: 1.15, cap: '#f6dfa4' }) + `<circle cx="70" cy="3.600" r="3" fill="url(#gd)"/>`
    + lantern(58, 76, 6.4, 7.6, ['#ff5a3a', '#980f0c'], 7) + lantern(82, 76, 6.4, 7.6, ['#ff5a3b', '#980f0d'], 7) + lantern(32, 77, 4.6, 5.6, ['#ffc53a', '#b45a08'], 6) + lantern(108, 77, 4.6, 5.6, ['#ffc53b', '#b45a09'], 6)); };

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

// Độc quyền: vương miện vàng nạm đá
const crown = () => svg('0 0 100 76', GOLD + `<radialGradient id="rb" cx=".35" cy=".3"><stop offset="0" stop-color="#ffb0a8"/><stop offset=".5" stop-color="#e02424"/><stop offset="1" stop-color="#7a0a0a"/></radialGradient><radialGradient id="sp" cx=".35" cy=".3"><stop offset="0" stop-color="#c4e4ff"/><stop offset=".5" stop-color="#2c7fe0"/><stop offset="1" stop-color="#0b2f70"/></radialGradient>` + lin('gh', [[0, '#5a3404', .5], [.25, '#fff', .35], [.6, '#fff', 0], [1, '#5a3404', .6]], H),
  `<path d="M16 56L20 26Q50 38 80 26L84 56Q50 66 16 56Z" fill="#7a1420"/><path d="M12 60L6 20L28 40L34 14L50 36L66 14L72 40L94 20L88 60Q50 72 12 60Z" fill="url(#gd)" stroke="#7a4d08" stroke-width="1.200"/><path d="M12 60L6 20L28 40L34 14L50 36L66 14L72 40L94 20L88 60Q50 72 12 60Z" fill="url(#gh)"/>`
  + `<path d="M12 59Q50 71 88 59L87 68Q50 80 13 68Z" fill="url(#gd)" stroke="#7a4d08" stroke-width="1"/><path d="M14 61.500Q50 73 86 61.500" stroke="#fffbe0" stroke-width="1.200" fill="none"/>${range(9).map((k) => `<circle cx="${18 + k * 8}" cy="${f(65.500 + 5 * Math.sin((k + .5) / 9 * 3.1416))}" r="1.700" fill="#fff8e6"/>`).join('')}`
  + [[6, 18, 5], [34, 12, 5.600], [66, 12, 5.600], [94, 18, 5]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="url(#gd)" stroke="#7a4d08" stroke-width=".8"/><circle cx="${x - 1.500}" cy="${y - 1.700}" r="1.400" fill="#fff"/>`).join('')
  + `<path d="M50 42l8 8-8 9-8-9Z" fill="url(#rb)" stroke="#fff0b0" stroke-width="1.200"/><path d="M50 42l3 8-3 9M42 50h16" stroke="#fff" stroke-opacity=".5" stroke-width=".6" fill="none"/><ellipse cx="27" cy="51" rx="4.400" ry="5.400" fill="url(#sp)" stroke="#fff0b0" stroke-width="1"/><ellipse cx="73" cy="51" rx="4.400" ry="5.400" fill="url(#sp)" stroke="#fff0b0" stroke-width="1"/>`);

// Ô tăng giá: cột cờ hai lá đuôi nheo
const hot = () => { const pen = (y, w, h, a, b) => { const d = `M13 ${y}C${13 + w * .3} ${y - h * .3} ${13 + w * .55} ${y + h * .25} ${13 + w} ${y - h * .08}L${13 + w * .8} ${y + h * .5}L${13 + w} ${y + h * 1.050}C${13 + w * .55} ${y + h * 1.300} ${13 + w * .3} ${y + h * .75} 13 ${y + h}Z`; return `<path d="${d}" fill="${a}"/><path d="${d}" fill="url(#fw)"/><path d="M13 ${y + h * .5}C${13 + w * .3} ${y + h * .22} ${13 + w * .5} ${y + h * .75} ${13 + w * .78} ${y + h * .5}" stroke="${b}" stroke-width="${h * .16}" fill="none"/>`; };
  return svg('0 0 72 104', GOLD + lin('fw', [[0, '#000', .1], [.22, '#fff', .28], [.5, '#000', .26], [.76, '#fff', .2], [1, '#000', .15]], H) + lin('pl', [[0, '#fff3d0'], [.4, '#c58f4a'], [1, '#5e3c14']], H),
    shade(18, 98, 15, 3.400) + `<ellipse cx="11" cy="97" rx="9" ry="3.600" fill="#8f887a"/><ellipse cx="11" cy="95.600" rx="7.600" ry="2.800" fill="#d6cfbf"/><rect x="9" y="8" width="4.400" height="88" fill="url(#pl)"/><circle cx="11.200" cy="6" r="4.600" fill="url(#gd)"/>` + pen(14, 54, 26, '#d8261c', '#ffd34d') + pen(48, 44, 22, '#f0a81c', '#c22018')); };

// Biển Xuất phát: tấm tôn men xanh viền trắng trên 2 cột gỗ, mặt biển chạy dọc cạnh Xuất phát → Hà Giang.
const start = () => { const [X, Y] = iso(.95, .82, 0), on = (s, dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy}) matrix(.5 .29 0 1 ${f(X)} ${f(Y)})">${s}</g>`;
  return bsvg(`<defs>${lin('sg', [[0, '#3fae5c'], [.5, '#1f8a3f'], [1, '#125c28']])}</defs>` + `<ellipse cx="${f(X + 3)}" cy="${f(Y)}" rx="26" ry="5" fill="#0b0a06" fill-opacity=".35" filter="url(#sh1)" transform="rotate(30 ${f(X)} ${f(Y)})"/>`
    + on([-30, 26].map((x) => `<rect x="${x}" y="-34" width="5" height="35" rx="1" fill="url(#postg)"/><rect x="${x}" y="-36" width="5" height="3" rx="1" fill="#e0b27a"/>`).join('')) + on('<rect x="-45" y="-31" width="90" height="21" rx="4" fill="#0c3d1a"/>', 1.6, -.9)
    + on(`<rect x="-45" y="-31" width="90" height="21" rx="4" fill="url(#sg)"/><rect x="-43" y="-29.200" width="86" height="17.400" rx="3" fill="none" stroke="#fff" stroke-width="1.300"/><path d="M-30-22.500V-26L-39-20.500L-30-15V-18.500H-22V-22.500Z" fill="#ffd94d"/><text x="11.5" y="-17.2" text-anchor="middle" font-size="10" font-weight="700" font-family="Segoe UI, Tahoma, sans-serif" fill="#fff">XUẤT PHÁT</text><path d="M-44-30H44L30-22H-44Z" fill="#fff" fill-opacity=".13"/>${[-41, 41].flatMap((x) => [-27.400, -13.600].map((y) => `<circle cx="${x}" cy="${y}" r=".9" fill="#d9e2dc"/>`)).join('')}`), '-22 -26 56 66'); };

// Vòng quay Cơ hội: đĩa 8 múi (quay) và vành vàng gắn bóng đèn + kim (đứng yên), chồng lên nhau.
const wheel = () => {
  const C = [['#e8382c', '#8f120c'], ['#f7b524', '#b06a06'], ['#2f9e57', '#0f4f27'], ['#2280d4', '#0d3b74'], ['#8a49c8', '#43206e'], ['#f0742a', '#96370a'], ['#17a2a8', '#07494f'], ['#e24a90', '#851a4c']];
  const S = { q: '<text y="12" text-anchor="middle" font-size="36" font-weight="700" font-family="Georgia, serif" fill="#fffbe8">?</text>', c: `<circle r="13" fill="url(#gd)" stroke="#7a4d08" stroke-width="1.4"/><text y="6.4" text-anchor="middle" font-size="18" font-weight="700" font-family="Segoe UI, sans-serif" fill="#7a4d08">$</text>`,
    s: star5(0, 0, 15, '#fff3b0'), h: '<path d="M-14 0L0-13L14 0H10V12H-10V0Z" fill="#fffbe8"/><path d="M-3 12V3H3V12Z" fill="#7a3a1c"/>', l: '<rect x="-10" y="-14" width="20" height="28" rx="2.4" fill="#fff3b0"/><path d="M-10-12L0-3L10-12" stroke="#b5231a" stroke-width="2" fill="none"/><circle cy="4" r="4" fill="#b5231a"/>' };
  return svg('0 0 240 240', GOLD + C.map(([a, b], k) => `<radialGradient id="w${k}" gradientUnits="userSpaceOnUse" cx="120" cy="120" r="112"><stop offset=".15" stop-color="${a}"/><stop offset=".72" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('') + `<radialGradient id="hb" cx=".36" cy=".3"><stop offset="0" stop-color="#fff9dc"/><stop offset=".5" stop-color="#e9b43a"/><stop offset="1" stop-color="#7a4d08"/></radialGradient>`,
    C.map((_, k) => { const a = (k / 8) * 6.2832 - Math.PI / 2 - Math.PI / 8, b = a + Math.PI / 4, P = (q, r) => `${f(120 + Math.cos(q) * r)} ${f(120 + Math.sin(q) * r)}`; return `<path d="M120 120L${P(a, 112)}A112 112 0 0 1 ${P(b, 112)}Z" fill="url(#w${k})"/><path d="M120 120L${P(a, 112)}" stroke="#ffe7a0" stroke-width="2.6"/>`; }).join('')
    + ['q', 'c', 'h', 's', 'q', 'l', 'c', 's'].map((n, k) => `<g transform="rotate(${k * 45} 120 120) translate(120 47)">${S[n]}</g>`).join('') + `<circle cx="121" cy="122" r="24" fill="#000" fill-opacity=".35" filter="url(#b2)"/><circle cx="120" cy="120" r="22" fill="url(#hb)" stroke="#7a4d08" stroke-width="1.4"/>${star5(120, 120, 13, '#b5231a')}`);
};
const rim = () => svg('0 0 280 300', GOLD + lin('kn', [[0, '#ff6a55'], [.5, '#d0201a'], [1, '#7a0c08']], H),
  `<circle cx="140" cy="160" r="121" fill="none" stroke="#7a4d08" stroke-width="22"/><circle cx="140" cy="160" r="121" fill="none" stroke="url(#gd)" stroke-width="19"/><circle cx="140" cy="160" r="112" fill="none" stroke="#5e3806" stroke-opacity=".7" stroke-width="2.4"/><circle cx="140" cy="160" r="129" fill="none" stroke="#fffbe0" stroke-opacity=".7" stroke-width="1.6"/>`
  + range(20).map((k) => { const a = (k + .5) / 20 * 6.2832 - Math.PI / 2, x = f(140 + Math.cos(a) * 121), y = f(160 + Math.sin(a) * 121); return `<circle cx="${x}" cy="${y}" r="9" fill="#ffe27a" fill-opacity=".5"/><circle cx="${x}" cy="${y}" r="5" fill="#fffbe0" stroke="#a86f10" stroke-width="1"/>`; }).join('')
  + `<path d="M56 96Q84 60 128 52Q86 84 70 128Q58 118 56 96Z" fill="#fff" fill-opacity=".16"/>` + `<path d="M116 18Q140 2 164 18Q160 44 140 72Q120 44 116 18Z" fill="#000" fill-opacity=".35" transform="translate(3 5)" filter="url(#b1)"/><path d="M116 18Q140 2 164 18Q160 44 140 72Q120 44 116 18Z" fill="url(#kn)" stroke="#fff0b0" stroke-width="2.4"/><circle cx="140" cy="24" r="7" fill="url(#gd)" stroke="#7a4d08" stroke-width="1"/>`);

export const DUNG = {
  jail: { svg: jail, size: [200, 220] }, festival: { svg: festival, size: [280, 240] }, travel: { svg: travel, size: [300, 192] }, beach: { svg: beach, size: [162, 186] },
  crown: { svg: crown, size: [100, 76] }, hot: { svg: hot, size: [108, 156] }, start: { svg: start, size: [224, 264] }, wheel: { svg: wheel, size: [360, 360] }, rim: { svg: rim, size: [420, 450] },
};
