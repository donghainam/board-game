// Biến hình SVG nét mực phẳng (khung 64×64) thành hình có khối cho lá bài BANG!, Exploding Kittens: bỏ viền đen,
// mỗi mảnh được chiếu sáng từ trên-trái như phồng lên, cả cụm đổ bóng xuống nền. Chỉ dùng khi xuất ảnh, trình duyệt lọc nhiều lớp thế này rất chậm.
import { f } from '../../typhu/ve/chung.js';
import { DEFS, uid } from './nguoi.js';

const rgb = (h) => { h = h.length === 4 ? h.replace(/[^#]/g, '$&$&') : h; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v * t + rgb(b)[i] * (1 - t)).toString(16).padStart(2, '0')).join('')}`;
// q: độ phồng; mảnh nhỏ dùng q nhỏ để không bị nhoè hết màu
const FILTER = (id, q) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="240" height="280" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${q}" result="h"/>
<feDiffuseLighting in="h" surfaceScale="${f(q * 3.4)}" diffuseConstant="1.08" lighting-color="#fff" result="d"><feDistantLight azimuth="230" elevation="58"/></feDiffuseLighting>
<feBlend in="SourceGraphic" in2="d" mode="multiply" result="m"/>
<feSpecularLighting in="h" surfaceScale="${f(q * 3)}" specularConstant=".75" specularExponent="26" lighting-color="#fff" result="s"><feDistantLight azimuth="230" elevation="46"/></feSpecularLighting>
<feComposite in="m" in2="s" operator="arithmetic" k1="0" k2="1" k3=".62" k4="0" result="l"/><feComposite in="l" in2="SourceAlpha" operator="in"/></filter>`;
export const KHOI_DEFS = FILTER('khoi', 1.5) + FILTER('khoinho', .6)
  + '<filter id="dobong" filterUnits="userSpaceOnUse" x="-60" y="-60" width="240" height="280"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6"/><feOffset dx="1.8" dy="2.6"/><feComponentTransfer><feFuncA type="linear" slope=".5"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>';

// Phần đã có khối sẵn (đầu người của nguoi.js): gửi lại đây, khoi() ghép vào đúng chỗ mà không chiếu sáng lần nữa.
const giu = new Map();
export const rieng = (svg) => { const k = `@@${uid()}@@`; giu.set(k, svg); return k; };

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const set = (tag, name, v) => (attr(tag, name) === undefined ? tag.replace(/^<\w+/, `$& ${name}="${v}"`) : tag.replace(new RegExp(`(\\s${name}=")[^"]*"`), `$1${v}"`));
// Mỗi mảnh: viền mực thành mép sẫm cùng màu với mảnh; nét đứng riêng (dây, tay, vạch) giữ nguyên bề dày.
export function khoi(svg, ink = '#3b2a17') {
  // Tay chân, dây vẽ kiểu hai lớp (nét mực to, nét màu nhỏ đè lên): thu lớp dưới lại thành mép sẫm của lớp trên.
  svg = svg.replace(/(<path d="([^"]+)"[^>]*?stroke=")#3b2a17(" stroke-width=")[\d.]+("[^>]*>)(?=<path d="\2"[^>]*?stroke="(#\w+)" stroke-width="([\d.]+)")/g, (_, a, d, b, c, mau, w) => a + mix(mau, '#1c0a04', .45) + b + f(+w + 1.4) + c);
  const inner = svg.replace(/<(path|circle|ellipse|rect|polygon)\b[^>]*>/g, (tag) => {
    const fill = attr(tag, 'fill'), stroke = attr(tag, 'stroke'), w = +(attr(tag, 'stroke-width') ?? 1);
    let t = tag;
    if (fill && fill !== 'none' && stroke === ink) t = set(set(t, 'stroke', fill.startsWith('#') ? mix(fill, '#1c0a04', .5) : ink), 'stroke-width', f(w * .5));
    if (+(attr(tag, 'fill-opacity') ?? 1) < .5) return t; // vệt sáng, lớp phủ mờ: để phẳng
    const r = +(attr(tag, 'r') ?? attr(tag, 'rx') ?? 9), small = (tag.startsWith('<circle') || tag.startsWith('<ellipse')) ? r < 4.6 : (fill === 'none' || fill === undefined) && w < 5;
    return set(t, 'filter', `url(#${small ? 'khoinho' : 'khoi'})`);
  });
  return `<g filter="url(#dobong)">${inner.replace(/@@\w+@@/g, (k) => giu.get(k))}</g>`;
}
// Nền lá: hai màu sáng, đậm theo công dụng của lá, có vệt sáng và mặt đất lượn.
export function nen(a, b) {
  const g = uid(), h = uid(), v = uid();
  return `<defs><radialGradient id="${g}" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="${mix(a, '#ffffff', .55)}"/><stop offset=".55" stop-color="${a}"/><stop offset="1" stop-color="${mix(b, '#3a1c10', .82)}"/></radialGradient>`
    + `<linearGradient id="${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(b, '#ffffff', .86)}"/><stop offset="1" stop-color="${mix(b, '#2a1208', .62)}"/></linearGradient><radialGradient id="${v}" cx=".5" cy=".45" r=".75"><stop offset=".62" stop-color="#1a0804" stop-opacity="0"/><stop offset="1" stop-color="#1a0804" stop-opacity=".42"/></radialGradient></defs>`
    + `<rect width="64" height="64" fill="url(#${g})"/>${Array.from({ length: 9 }, (_, k) => `<path d="M32 34L${f(32 + 70 * Math.cos(k * .698))} ${f(34 + 70 * Math.sin(k * .698))}L${f(32 + 70 * Math.cos(k * .698 + .3))} ${f(34 + 70 * Math.sin(k * .698 + .3))}Z" fill="#fff" fill-opacity=".13"/>`).join('')}`
    + `<path d="M0 53Q16 47 32 53T64 53V64H0Z" fill="url(#${h})"/><path d="M0 53Q16 47 32 53T64 53" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/><rect width="64" height="64" fill="url(#${v})"/>`;
}
export const la = (a, b, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${KHOI_DEFS}${DEFS}</defs>${nen(a, b)}${khoi(body)}</svg>`;
