// Mặt trống đồng Đông Sơn (nen3d.py lấy hoa văn từ đây để dựng 3D cho bộ nền bàn cờ) và ảnh biển SVG của bìa Cờ Tỷ Phú (shared/ve/bia.js).
import { f, range, lin, H, FILTERS, karstPath, sun, peak, person, sampan } from './chung.js';

const EXTRA = `<filter id="rip-d" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".005 .028" numOctaves="4" seed="9" result="n"/>
  <feDiffuseLighting in="n" surfaceScale="11" diffuseConstant="1.2" lighting-color="#f4ffff" result="l"><feDistantLight azimuth="250" elevation="60"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="l" mode="multiply" result="w"/>
  <feSpecularLighting in="n" surfaceScale="11" specularConstant=".45" specularExponent="24" lighting-color="#fff6da" result="s"><feDistantLight azimuth="262" elevation="38"/></feSpecularLighting><feBlend in="s" in2="w" mode="screen" result="b"/><feComposite in="b" in2="SourceAlpha" operator="in"/></filter>
<filter id="b20" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="22"/></filter>
`;
const svg = (vb, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${FILTERS}${EXTRA}${defs}</defs>${body}</svg>`;
const canh = (defs, body) => svg('0 0 1400 1000', defs, body);

// ---------- Mặt trống đồng Đông Sơn (khung 1000×1000, bán kính 460) ----------
// Từ tâm ra: sao 14 cánh, vòng tròn đồng tâm, răng lược, người múa đội lông chim và nhà sàn, chim Lạc bay ngược chiều kim đồng hồ, răng lược, chấm.
const quanh = (n, r, g, off = 0) => range(n).map((k) => `<g transform="rotate(${f((k + off) * 360 / n)} 500 500) translate(500 ${500 - r})">${g(k)}</g>`).join('');
const vong = (rs, w = 3) => rs.map((r) => `<circle cx="500" cy="500" r="${r}" fill="none" stroke-width="${w}"/>`).join('');
const rang = (n, r, h, w = 3) => quanh(n, r, () => `<path d="M0 0V${h}" stroke-width="${w}"/>`);
const chimLac = '<g stroke="none"><path d="M-66 5L-34-5Q-27-13-17-12L-4-9L22-6L40-3L22 5L-4 7L-20 6Q-28 5-34 1Z"/><path d="M-24-11Q-10-25 8-24Q-6-17-12-10Z"/><path d="M-8-8L16-38L28-38L25-29L33-30L28-21L36-21L20-5Z"/><path d="M-6 7L10 30L20 30L18 22L26 23L18 5Z"/><path d="M36-5L66-15L61-6L69-3L60 2L66 10L36 3Z"/></g><circle cx="-27" cy="-4" r="2.6" fill="#000" fill-opacity=".55" stroke="none"/>';
const nguoiMua = '<g stroke="none"><circle cx="0" cy="-20" r="6"/><path d="M-5-14H6L9 8L15 32H-13L-8 8Z"/></g><path d="M1-26Q-4-44 9-52M4-26Q6-42 19-45M-2-25Q-14-38-9-50" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-5-9L-20-3L-19-20M6-9L19-15" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-19-25V8" stroke-width="2.6"/><path d="M-25-24H-13L-16-16H-22Z" stroke="none"/>';
const nhaSanTrong = '<g stroke="none"><path d="M-54-28Q-34-20 0-20T54-28L38 2H-38Z"/><path d="M-60-34Q-52-26-44-24L-50-18Q-58-24-60-34ZM60-34Q52-26 44-24L50-18Q58-24 60-34Z"/><path d="M-30 6H30V13H-30Z"/></g><path d="M-26 2V32M26 2V32M-9 13V32M9 13V32" stroke-width="4"/><circle cy="-34" r="4" stroke="none"/><path d="M-10-34L4-38L14-32" stroke-width="4" fill="none"/>';
export function trong(scale = 1) {
  const star = range(28).map((k) => { const a = (k / 28) * 6.2832 - Math.PI / 2, r = k % 2 ? 42 : 122; return `${f(500 + Math.cos(a) * r)},${f(500 + Math.sin(a) * r)}`; }).join(' ');
  return `<g transform="translate(500 500) scale(${scale}) translate(-500 -500)" fill="currentColor" stroke="currentColor"><polygon points="${star}" stroke="none"/>` + quanh(14, 112, () => '<path d="M-12-2L0 16L12-2M-8-4L0 8L8-4" stroke-width="2.6" fill="none"/><circle cy="-6" r="2.6" stroke="none"/>', .5)
    + vong([134, 142]) + quanh(48, 151, () => '<circle r="3" stroke="none"/>') + vong([160]) + quanh(22, 180, () => '<circle r="13" fill="none" stroke-width="3"/><circle r="4.4" stroke="none"/><path d="M13 5Q19 12 36 7" stroke-width="2.6" fill="none"/>') + vong([200, 207]) + rang(84, 224, 13) + vong([229], 3.6)
    + quanh(4, 276, () => nhaSanTrong) + quanh(4, 276, () => [-2, -1, 0, 1, 2].map((q) => `<g transform="rotate(${q * 11.4} 0 276)">${nguoiMua}</g>`).join(''), .5)
    + vong([327, 334], 3.4) + quanh(72, 342, () => '<path d="M-6 5L0-5L6 5" stroke-width="2.6" fill="none"/>') + vong([351]) + quanh(14, 388, () => chimLac) + vong([424, 431], 3.4) + rang(130, 446, 11) + quanh(76, 453, () => '<circle r="3.2" stroke="none"/>') + vong([462], 5) + '</g>';
}

// ---------- Mặt nước lớn, trời ----------
const bigWater = (y, top, bot, id) => lin(`w${id}`, [[0, top], [1, bot]], `gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="1000"`) + [[1, 24, 60], [2, 100, 160], [3, 330, 260]].map(([k, d, h]) => lin(`m${k}${id}`, [[0, '#fff', 0], [1, '#fff', 1]], `gradientUnits="userSpaceOnUse" x1="0" y1="${y + d}" x2="0" y2="${y + d + h}"`) + `<mask id="k${k}${id}"><rect y="${y + d}" width="1400" height="1000" fill="url(#m${k}${id})"/></mask>`).join('')
  + `<rect y="${y}" width="1400" height="180" fill="url(#w${id})" filter="url(#rip-a)"/>` + [[1, 24, 'b'], [2, 100, 'c'], [3, 330, 'd']].map(([k, d, q]) => `<g mask="url(#k${k}${id})"><rect y="${y + d}" width="1400" height="${1000 - y - d}" fill="url(#w${id})" filter="url(#rip-${q})"/></g>`).join('');
const bigSky = (stops, h, clouds = .9) => `<defs>${lin('bsk', stops)}${lin('bcm', [[0, '#fff'], [1, '#fff', 0]])}<mask id="bcmk"><rect width="1400" height="${h}" fill="url(#bcm)"/></mask></defs><rect width="1400" height="${h + 10}" fill="url(#bsk)"/>${clouds ? `<g mask="url(#bcmk)" opacity="${clouds}"><rect width="1400" height="${h}" filter="url(#cloud)"/></g>` : ''}`;
const at = (x, y, s, g, sx = 1) => `<g transform="translate(${x} ${y}) scale(${s * sx} ${s})">${g}</g>`;
const gulls = (x, y, s = 1) => at(x, y, s, '<path d="M0 0q8-9 15 0q8-9 15 0M44-20q6-7 12 0q6-7 12 0M58 12q5-6 10 0q5-6 10 0" stroke="#2f4350" stroke-width="2.6" fill="none"/>');

// Thuyền buồm nâu: 3 cánh buồm có nẹp, thân gỗ 2 tầng.
const sail = (x, y, w, h, sk) => { const p = `M${x} ${y}C${x + w * .5} ${y - 4} ${x + w * .9} ${y + h * .12} ${x + w} ${y + h * .3}C${x + w * 1.08} ${y + h * .6} ${x + w * .98} ${y + h * .86} ${x + w * .84} ${y + h}L${x - sk} ${y + h * .93}C${x - sk * .4} ${y + h * .6} ${x} ${y + h * .3} ${x} ${y}Z`;
  return `<path d="${p}" fill="url(#sail)"/>` + range(6).map((k) => { const t = (k + 1) / 7; return `<path d="M${f(x - sk * t)} ${f(y + h * t * .93)}Q${f(x + w * .55)} ${f(y + h * t * .93 + 4 - t * 3)} ${f(x + w * (t < .3 ? .62 + t : 1.02 - (t - .3) * .1))} ${f(y + h * (t * .9 + .1))}" stroke="#5b2110" stroke-width="1.5" fill="none"/><path d="M${f(x - sk * t)} ${f(y + h * t * .93 + 1.6)}Q${f(x + w * .55)} ${f(y + h * t * .93 + 5.6 - t * 3)} ${f(x + w * .98)} ${f(y + h * (t * .9 + .1) + 1.6)}" stroke="#ffc08a" stroke-opacity=".4" stroke-width="1" fill="none"/>`; }).join('')
    + `<path d="${p}" fill="url(#sailsh)"/>`; };
const junk = () => `<g id="junk"><path d="M170 352V214M214 352V196M254 352V226" stroke="#3a2414" stroke-width="3.4"/>`
  + sail(172, 222, 34, 104, 12) + sail(216, 204, 48, 124, 14) + sail(256, 234, 30, 92, 6)
  + `<path d="M138 336C160 342 250 344 292 326L282 356C250 368 176 368 152 358Z" fill="url(#hull)"/>`
  + `<path d="M142 343C170 350 250 351 288 334M147 350C176 357 248 358 285 342" stroke="#2c1508" stroke-width="1" fill="none" stroke-opacity=".7"/>`
  + `<path d="M138 336C160 342 250 344 292 326" stroke="#e0a466" stroke-width="2.4" fill="none"/>`
  + `<path d="M176 340V326H250V338" fill="#7d4a24"/><path d="M172 326H254L250 320H177Z" fill="#c78b52"/>`
  + range(7).map((k) => `<rect x="${181 + k * 10}" y="329" width="6.4" height="7" fill="#ffe2a0"/><rect x="${181 + k * 10}" y="329" width="6.4" height="2" fill="#5a3216"/>`).join('')
  + `<path d="M214 196l13 4-13 5Z" fill="#da251d"/></g>`;
const JUNK = lin('sail', [[0, '#8d3b1c'], [.5, '#cf6a33'], [1, '#a34a22']], H) + lin('sailsh', [[0, '#fff', .16], [.6, '#000', 0], [1, '#2a0d04', .4]]) + lin('hull', [[0, '#8a5227'], [1, '#2f170a']]);

// ================= Biển đảo =================
const bienCanh = () => canh(JUNK + lin('nsh', [[0, '#fff']]),
  bigSky([[0, '#3f86cc'], [.6, '#9fd0ee'], [1, '#f3ead2']], 150) + sun(980, 74, 24, 190)
  + [[60, 170, 84, 1], [210, 120, 66, 2], [360, 150, 96, 3], [520, 110, 58, 4], [820, 130, 62, 5], [1060, 170, 88, 6], [1210, 120, 70, 7], [1350, 160, 92, 8]].map(([x, w, h, s]) => `<path d="${karstPath(x, 154, w, h, s)}" fill="#93b3c4"/>`).join('')
  + bigWater(150, '#7fd2d6', '#0a5f86', 'b') + `<path d="M930 152H1030L1130 420H830Z" fill="#fff4c8" fill-opacity=".28" filter="url(#b20)"/>`
  + `<ellipse cx="700" cy="566" rx="720" ry="440" fill="#5fe0d6" fill-opacity=".34" filter="url(#b20)"/><ellipse cx="700" cy="572" rx="620" ry="372" fill="#a4f3e6" fill-opacity=".42" filter="url(#b20)"/>`
  + `<g>${peak(372, 214, 150, 118, 61, 6, '#bdb7a2')}${peak(470, 208, 90, 66, 62, 0, '#bdb7a2')}</g><path d="M290 214Q400 224 520 209" stroke="#fff" stroke-width="5" stroke-opacity=".8" fill="none" filter="url(#b1)"/>` + peak(1050, 216, 120, 90, 63, -4, '#bdb7a2') + peak(1140, 210, 90, 58, 64, 0, '#bdb7a2') + `<path d="M980 216Q1080 226 1190 211" stroke="#fff" stroke-width="5" stroke-opacity=".8" fill="none" filter="url(#b1)"/>`
  + at(1130, 160, .5, junk()) + at(-96, 588, .82, junk()) + `<path d="M10 886Q90 900 156 880" stroke="#eafcf8" stroke-width="6" stroke-opacity=".8" fill="none" filter="url(#b1)"/>`
  + at(1236, 812, 1.5, sampan(0, 0, 1, '#2f6e9c', true) + person(-14, 0, 1, '#a5312b') + person(22, 0, 1, '#f1ead8', -1)) + gulls(120, 330, 1.1) + gulls(1230, 420, 1) + gulls(560, 60, .7)
  + [[300, 860], [420, 930], [980, 940], [1100, 880], [60, 640], [1330, 640], [1250, 560], [130, 470]].map(([x, y]) => `<path d="M${x} ${y}q20-9 40 0t40 0" stroke="#fff" stroke-opacity=".75" stroke-width="4" fill="none" filter="url(#b1)"/>`).join(''));

export const NEN = { bien: { canh: bienCanh } };
export const NEN_SIZE = { canh: [1600, 1143] };
