// Mặt đất 4 ô góc nhìn từ trên xuống, vẽ bằng SVG (hình đứng ở dung3d.py đặt lên trên). 26 ô còn lại: tranh nhỏ dựng 3D ở o3d.py, tranh lớn là ảnh chụp khai trong ../anh.js.
import { f, rng, range, lin, square, bush, box, shadow } from './chung.js';

function xuatPhat() {
  const c = 25, sq = (x, y) => box(x, y, c, c, (x + y) / c % 2 ? '#1c1c1e' : '#f7f4ec');
  return square('', `<rect width="400" height="400" fill="#74787c" filter="url(#asphalt)"/>` + range(16).map((j) => [300, 325, 350].map((x) => sq(x, j * c)).join('')).join('') + `<rect x="300" width="75" height="400" fill="#8b8880" fill-opacity=".14"/>`
    + `<path d="M264 158H150V104L38 200L150 296V242H264Z" fill="#000" fill-opacity=".3" transform="translate(4 5)"/><path d="M264 158H150V104L38 200L150 296V242H264Z" fill="#fffdf2" stroke="#e8c04a" stroke-width="8" stroke-linejoin="round" filter="url(#sandf)"/>`
    + box(0, 0, 400, 14, '#d8362c') + range(8).map((k) => box(k * 50, 0, 25, 14, '#fff')).join('') + box(0, 386, 400, 14, '#d8362c') + range(8).map((k) => box(k * 50, 386, 25, 14, '#fff')).join(''));
}
function daoHoang() {
  const blob = (R, s) => { const r = rng(s), a = range(3).map(() => r() * 6.283); return `M${range(60).map((k) => { const t = k / 60 * 6.283, q = R * (1 + .07 * Math.sin(t * 3 + a[0]) + .04 * Math.sin(t * 5 + a[1])); return `${f(200 + Math.cos(t) * q)} ${f(200 + Math.sin(t) * q)}`; }).join('L')}Z`; };
  const rock = (x, y, s) => shadow(x + 5, y + 6, s * 1.1, s * .7, .4) + `<path d="M${x - s} ${y + s * .4}Q${x - s} ${y - s * .6} ${x - s * .1} ${y - s * .8}Q${x + s * .9} ${y - s * .6} ${x + s} ${y + s * .3}Q${x} ${y + s * .9} ${x - s} ${y + s * .4}Z" fill="#a8a294" filter="url(#rock)"/>`;
  return square(lin('dp', [[0, '#2aa3bd'], [1, '#0b5f80']], 'x1="0" y1="0" x2="1" y2="1"') + `<radialGradient id="snd" cx=".4" cy=".38"><stop offset="0" stop-color="#fbeabd"/><stop offset="1" stop-color="#dcb676"/></radialGradient>`,
    `<rect width="400" height="400" fill="url(#dp)" filter="url(#rip-c)"/><path d="${blob(178, 4)}" fill="#57c9cc" fill-opacity=".75" filter="url(#b6)"/><path d="${blob(152, 5)}" fill="#a5ebe0" fill-opacity=".8" filter="url(#b6)"/><path d="${blob(137, 5)}" fill="none" stroke="#fff" stroke-width="9" stroke-opacity=".9" filter="url(#b1)"/><path d="${blob(128, 5)}" fill="#b98d54"/><path d="${blob(122, 5)}" fill="url(#snd)" filter="url(#sandf)"/>`
    + rock(290, 118, 22) + rock(318, 146, 14) + rock(98, 268, 18) + bush(140, 130, 26, 4, undefined, 200, .11) + `<g transform="translate(214 292)" stroke-linecap="round"><path d="M-40 8L40-6M-34-10L36 12" stroke="#5f3c1e" stroke-width="9"/><path d="M-40 6L40-8M-34-12L36 10" stroke="#a9794a" stroke-width="3"/></g>`
    + `<text x="96" y="226" font-size="44" font-weight="800" font-family="Arial, sans-serif" letter-spacing="3" fill="#9c6a33" fill-opacity=".85">SOS</text>`);
}
function leHoi() {
  const r = rng(8), n = 12, T = ['#b9603f', '#a95336', '#c87150', '#9c4a30'];
  return square(`<radialGradient id="lh"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>`,
    `<rect width="400" height="400" fill="#5a2a1a"/><g filter="url(#brickt)">${range(n * n).map((k) => box((k % n) * 33.4 + 1, Math.floor(k / n) * 33.4 + 1, 31.4, 31.4, T[Math.floor(r() * 4)])).join('')}</g>`
    + `<circle cx="204" cy="206" r="158" fill="#000" fill-opacity=".35" filter="url(#b2)"/><circle cx="200" cy="200" r="156" fill="#c42a1f" filter="url(#sandf)"/><circle cx="200" cy="200" r="148" fill="none" stroke="#f0c04e" stroke-width="6"/><circle cx="200" cy="200" r="112" fill="none" stroke="#f0c04e" stroke-width="3"/><circle cx="200" cy="200" r="72" fill="none" stroke="#f0c04e" stroke-width="4"/>`
    + range(24).map((k) => `<path d="M200 60q11 14 0 24q-11-10 0-24Z" fill="#f0c04e" transform="rotate(${k * 15} 200 200)"/><circle cx="200" cy="106" r="5" fill="#f0c04e" transform="rotate(${k * 15 + 7.5} 200 200)"/>`).join('') + `<polygon points="${range(28).map((k) => { const a = k / 28 * 6.283, q = k % 2 ? 24 : 62; return `${f(200 + Math.cos(a) * q)},${f(200 + Math.sin(a) * q)}`; }).join(' ')}" fill="#f0c04e"/><circle cx="200" cy="200" r="13" fill="#c42a1f"/>`
    + `<rect width="400" height="400" fill="url(#lh)"/>` + range(46).map((k) => { const x = r() * 400, y = r() * 400; return k % 3 ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="7" ry="4.4" fill="#ffb3cb" transform="rotate(${Math.round(r() * 180)} ${f(x)} ${f(y)})"/>` : box(x, y, 9, 5, ['#ffd23f', '#4fc3f7', '#7ed957'][k % 9 / 3 | 0], `transform="rotate(${Math.round(r() * 180)} ${f(x)} ${f(y)})"`); }).join(''));
}
function sanBay() {
  const den = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#ffe27a" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="4" fill="#fffbe0"/>`;
  return square('', `<rect width="400" height="400" fill="#7da54c" filter="url(#grass)"/>` + box(84, 0, 232, 400, '#5f6468', 'filter="url(#asphalt)"') + box(92, 0, 5, 400, '#f7f4ec') + box(303, 0, 5, 400, '#f7f4ec')
    + range(4).map((k) => box(195, 24 + k * 74, 10, 46, '#f7f4ec')).join('') + range(8).map((k) => box(112 + k * 23.4, 330, 13, 52, '#f7f4ec')).join('') + `<path d="M150 0Q146 160 158 400M246 0Q252 200 240 400" stroke="#26282a" stroke-opacity=".28" stroke-width="16" fill="none" filter="url(#b2)"/>`
    + range(6).map((k) => den(72, 30 + k * 68) + den(328, 30 + k * 68)).join('') + `<g transform="translate(362 330)"><path d="M0 20V-34" stroke="#e9ecee" stroke-width="5"/><path d="M0-34L-34-22V-10L0-16Z" fill="#f0682a"/><path d="M-12-30L-23-26V-12L-12-14Z" fill="#fff"/></g>`);
}

export const O = { 0: xuatPhat, 8: daoHoang, 16: leHoi, 24: sanBay };
