// Nguồn vẽ 54 lá UNO (SVG 100×140, chỉ dùng khi xuất ảnh, game không tải), tự vẽ. Nền một màu có sóng và bóng sáng, số nằm trong viên kẹo trắng tròn;
// góc trái luôn có số / ký hiệu nhỏ vì bài xòe chồng sát chỉ thấy mép trái.
// Sửa xong thì chạy: node typhu/ve/xuat.mjs sacbai (hoặc sacbai/r5 cho 1 lá), rồi tăng PIC_V trong sacbai/art.js.
import { KHOI_DEFS, khoi } from '../shared/ve/khoi.js';
import { fileOf } from './art.js';

const COLOR = { r: ['#ea3e44', '#a3161d'], y: ['#f7bd13', '#a86a00'], g: ['#3bb04f', '#17682a'], b: ['#2b8ae6', '#0f4d8c'], k: ['#463f63', '#262038'] };
const FOUR = [COLOR.r[0], COLOR.y[0], COLOR.g[0], COLOR.b[0]];
const txt = (x, y, size, fill, s, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="system-ui, sans-serif" text-anchor="middle" dominant-baseline="central" fill="${fill}" ${extra}>${s}</text>`;
const mini = (x, y, a, fill) => `<rect x="-15" y="-22" width="30" height="44" rx="5" transform="translate(${x} ${y}) rotate(${a})" fill="${fill}" stroke="#fff" stroke-width="3"/>`;
const flower = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${FOUR.map((f, i) => `<circle cx="${[0, 15, 0, -15][i]}" cy="${[-15, 0, 15, 0][i]}" r="13" fill="${f}" stroke="#fff" stroke-width="2.5"/>`).join('')}<circle r="10.5" fill="#fff"/></g>`;
const stop = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round"><circle r="19" fill="none" stroke="${c}" stroke-width="8"/><path d="M-13-13L13 13" fill="none" stroke="${c}" stroke-width="8"/></g>`;
// Hai mũi tên vòng ngược nhau (Reverse)
const turnArrows = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round" stroke-linejoin="round"><path fill="none" stroke="${c}" stroke-width="8" d="M-18 5V-4Q-18-15-7-15H15M7-24L16-15L7-6"/><path fill="none" stroke="${c}" stroke-width="8" d="M18-5V4Q18 15 7 15H-15M-7 24L-16 15L-7 6"/></g>`;
const face = '<ellipse cx="46" cy="79" rx="1.8" ry="2.6" fill="#2b2118"/><ellipse cx="54" cy="79" rx="1.8" ry="2.6" fill="#2b2118"/><path d="M47 84Q50 87 53 84" fill="none" stroke="#2b2118" stroke-width="1.6" stroke-linecap="round"/>';

// c: r / y / g / b / k (đen); v: '0'…'9', '+2', '+4', 'chan', 'dao', 'doi'
function cardSvg(c, v) {
  const [light, dark] = COLOR[c];
  const s = String(v);
  let mid, corner;
  if (s === 'doi') { mid = flower(50, 80, 1.5) + face; corner = flower(19, 22, 0.55); }
  else if (s === 'chan') { mid = `<circle cx="50" cy="80" r="34" fill="#fff"/>${stop(50, 80, 1.05, dark)}`; corner = stop(19, 22, 0.5, '#fff'); }
  else if (s === 'dao') { mid = `<circle cx="50" cy="80" r="34" fill="#fff"/>${turnArrows(50, 80, 0.95, dark)}`; corner = turnArrows(19, 22, 0.55, '#fff'); }
  else {
    corner = txt(s.length > 1 ? 22 : 18, 23, s.length > 1 ? 27 : 32, '#fff', s, `stroke="${dark}" stroke-width="5" paint-order="stroke" stroke-linejoin="round"`);
    if (s === '+2') mid = mini(36, 77, -14, light) + mini(62, 85, 10, dark);
    else if (s === '+4') mid = [[23, 88, -26], [41, 79, -9], [59, 79, 9], [77, 88, 26]].map(([x, y, a], i) => mini(x, y, a, FOUR[i])).join('');
    else if (/^\d$/.test(s)) mid = `<circle cx="50" cy="83" r="35" fill="${dark}" fill-opacity=".45"/><circle cx="50" cy="80" r="35" fill="#fff"/>${txt(50, 81, 54, light, s, `filter="url(#khoi)" stroke="${dark}" stroke-width="2.4"`)}${s === '6' || s === '9' ? `<rect x="38" y="105" width="24" height="4.5" rx="2" fill="${dark}"/>` : ''}`;
    else mid = '';
  }
  const dia = (x) => x.replace('fill="#fff"/>', 'fill="url(#dia)"/>'); // đĩa trắng giữa lá: sáng trên-trái, mép xanh xám
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs>${KHOI_DEFS}<radialGradient id="nen" cx=".3" cy=".22" r="1.05"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${dark}"/></radialGradient><radialGradient id="dia" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fbf6ec"/><stop offset="1" stop-color="#cfc4b4"/></radialGradient><linearGradient id="song" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient><linearGradient id="bong" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
    + `<rect width="100" height="140" fill="${light}"/><rect width="100" height="140" fill="url(#nen)"/>`
    + `<g filter="url(#dobong)"><path d="M-6 112Q25 96 50 112T106 112V150H-6Z" fill="url(#song)" filter="url(#khoi)"/></g><g filter="url(#dobong)"><path d="M-6 125Q25 110 50 125T106 125V150H-6Z" fill="${dark}" filter="url(#khoi)"/></g>`
    + `<circle cx="80" cy="34" r="4.500" fill="#fff" fill-opacity=".25"/><circle cx="91" cy="48" r="2.800" fill="#fff" fill-opacity=".25"/><path d="M4 4H96V12Q40 14 14 70L4 76Z" fill="url(#bong)" fill-opacity=".55"/>`
    + `<g transform="translate(0 -10)">${dia(khoi(mid))}</g><g filter="url(#dobong)">${corner}</g><g transform="rotate(180 50 70)">${corner}</g></svg>`;
}
export const LA = Object.fromEntries([...'rygb'].flatMap((c) => [...'0123456789', '+2', 'chan', 'dao'].map((v) => [c, v])).concat([['k', 'doi'], ['k', '+4']]).map(([c, v]) => [fileOf(c, v), () => cardSvg(c, v)]));
