// Tranh bìa chibi của từng game ở trang chủ (ANam chốt hướng chibi, đợt 2): SVG 100×100 tự vẽ, khoá là ký tự đầu mã phòng.
// Thẻ ở trang chủ rộng hơn cao, nên nền vẽ lố ra hai bên (x từ -60 tới 160), khung thẻ tự cắt phần thừa.
import { HORSE } from '../cangua/board.js';
import { avatarSvg } from './avatars.js';

const INK = 'stroke="#3f2f1f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const bg = (fill) => `<rect x="-60" width="220" height="100" fill="${fill}"/><circle cx="-8" cy="8" r="34" fill="#fff" fill-opacity=".14"/>`;
const text = (x, y, size, fill, s, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-weight="800" ${extra}>${s}</text>`;
const RED = '#d62828', BLACK = '#2b2118';
// Lá bài 36×50, tâm (x, y), nghiêng a độ. \uFE0E: bắt vẽ ♥♠ dạng chữ, iPhone khỏi đổi thành emoji.
const card = (x, y, a, rank, suit, fill = '#fffdf7') => { const c = '♥♦'.includes(suit) ? RED : BLACK; return `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-18" y="-25" width="36" height="50" rx="6" fill="${fill}" ${INK}/>${text(0, -9, 19, c, rank)}${text(0, 11, 20, c, suit + '\uFE0E')}</g>`; };
const plain = (x, y, a, fill, s) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-17" y="-25" width="34" height="50" rx="6" fill="${fill}" stroke="#fff" stroke-width="4"/>${text(0, 0, 20, '#fff', s)}</g>`;
const face = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-9" cy="0" rx="3.4" ry="4.6" fill="#fff"/><ellipse cx="9" cy="0" rx="3.4" ry="4.6" fill="#fff"/><circle cx="-8" cy="1" r="2" fill="#111"/><circle cx="10" cy="1" r="2" fill="#111"/><ellipse cx="0" cy="11" rx="4" ry="5" fill="#fff"/></g>`;

const ART = {
  T: bg('#2f9e44') + card(36, 54, -14, '3', '♠') + card(64, 50, 12, '2', '♥'),
  K: bg('#1971c2') + card(28, 56, -18, '5', '♥') + card(50, 50, 0, '6', '♥') + card(72, 56, 18, '7', '♥'),
  F: bg('#0c8599') + card(28, 56, -18, '8', '♠') + card(50, 50, 0, '8', '♥') + card(72, 56, 18, '8', '♣'),
  D: bg('#7048e8') + card(36, 46, -12, 'A', '♠') + `<path d="M62 32L86 40Q87 70 62 84Q37 70 38 40Z" fill="#74c0fc" ${INK}/><path d="M62 40L79 46Q79 66 62 76Z" fill="#fff" fill-opacity=".45"/>`,
  L: bg('#343a40') + `<path d="M50 6Q58 26 74 36Q92 56 78 78Q66 94 50 94Q32 94 22 78Q10 56 28 40Q30 52 38 52Q34 26 50 6Z" fill="#ff922b" ${INK}/><path d="M52 40Q70 60 64 78Q58 88 49 88Q36 86 36 72Q38 58 52 40Z" fill="#ffd43b"/>` + card(50, 66, -8, '10', '♦'),
  C: bg('#c2255c') + card(26, 48, -14, 'J', '♠') + card(50, 42, 0, 'Q', '♥') + card(74, 48, 14, 'K', '♣') + `<circle cx="50" cy="78" r="15" fill="#ffd43b" ${INK}/>${text(50, 79, 17, '#7a4b00', '9')}`,
  X: '<rect x="-60" width="220" height="100" fill="#e3b872"/><path d="M-40 0V100M20 0V100M80 0V100M140 0V100M-60 20H160M-60 80H160M20 20L80 80M80 20L20 80" stroke="#8a5a24" stroke-width="2.5"/>'
    + `<ellipse cx="50" cy="56" rx="33" ry="32" fill="#8a5a24"/><circle cx="50" cy="50" r="32" fill="#fdf0d2" ${INK}/><circle cx="50" cy="50" r="25" fill="none" stroke="#c0392b" stroke-width="2.5"/>`
    + '<text x="50" y="51" font-size="34" font-weight="700" fill="#c0392b" text-anchor="middle" dominant-baseline="central" font-family="Noto Serif SC, Songti SC, SimSun, serif">帥</text>',
  V: `<rect x="-60" width="220" height="100" fill="#f0dcb4"/>${[0, 1, 2, 3].flatMap((r) => [-2, -1, 0, 1, 2, 3].map((c) => `<rect x="${(2 * c + (r % 2)) * 25}" y="${r * 25}" width="25" height="25" fill="#b07f4e"/>`)).join('')}`
    + `<ellipse cx="50" cy="90" rx="28" ry="5" fill="#000" fill-opacity=".25"/><path d="M26 88Q26 78 36 76Q43 62 43 50H57Q57 62 64 76Q74 78 74 88Z" fill="#fffdf7" ${INK}/><circle cx="50" cy="34" r="20" fill="#fffdf7" ${INK}/>`
    + '<ellipse cx="43" cy="34" rx="2.6" ry="3.8" fill="#2b2118"/><ellipse cx="57" cy="34" rx="2.6" ry="3.8" fill="#2b2118"/><path d="M46 42Q50 46 54 42" fill="none" stroke="#2b2118" stroke-width="2" stroke-linecap="round"/><circle cx="37" cy="41" r="3" fill="#ffb3b3"/><circle cx="63" cy="41" r="3" fill="#ffb3b3"/>',
  O: '<rect x="-60" width="220" height="100" fill="#fbf6ea"/><path d="M-33.3 0V100M0 0V100M33.3 0V100M66.6 0V100M100 0V100M133.3 0V100M-60 33.3H160M-60 66.6H160" stroke="#c9bfa6" stroke-width="2.5"/>'
    + '<path d="M8 8L25 25M25 8L8 25M42 42L58 58M58 42L42 58M75 75L92 92M92 75L75 92" stroke="#d23a2a" stroke-width="7" stroke-linecap="round"/><g fill="none" stroke="#1f5fbf" stroke-width="6.5"><circle cx="83" cy="17" r="9.5"/><circle cx="17" cy="50" r="9.5"/><circle cx="50" cy="83" r="9.5"/></g>',
  E: bg('#91a7bd') + `<g ${INK}><path d="M42 24V14M42 100V88M10 58H2M74 58H82M19 35L12 28M65 81L72 88M19 81L12 88" stroke-width="7"/><circle cx="42" cy="58" r="30" fill="#495057"/></g><ellipse cx="31" cy="44" rx="8" ry="5" fill="#fff" fill-opacity=".35"/>${face(42, 56)}`
    + `<path d="M76 62V14" ${INK}/><path d="M76 14L96 23L76 33Z" fill="#ff6b6b" ${INK}/>`,
  N: bg('#69db7c') + `<svg x="12" y="8" width="78" height="86" viewBox="0 0 100 100" style="--h:#ff8787">${HORSE}</svg>`,
  S: bg('#495057') + plain(22, 58, -24, '#e03131', '7') + plain(41, 50, -8, '#f2b200', '+2') + plain(60, 50, 8, '#2f9e44', '3') + plain(79, 58, 24, '#1c7ed6', '9'),
  B: bg('#ffd43b') + `<path d="M58 26Q66 8 82 14" fill="none" ${INK}/><path d="M82 4L85 11L92 9L88 16L94 21L86 21L84 28L80 21L73 22L78 16L74 9L81 11Z" fill="#ff922b" stroke="#e03131" stroke-width="2"/><rect x="47" y="21" width="18" height="12" rx="3" fill="#868e96" ${INK} transform="rotate(12 56 27)"/><path d="M20 46L15 16L40 31Z" fill="#343a40" ${INK}/><path d="M74 46L79 20L56 30Z" fill="#343a40" ${INK}/><path d="M22 37L20 24L31 31Z" fill="#ffb3c1"/><circle cx="47" cy="60" r="32" fill="#343a40" ${INK}/><path d="M4 58L20 61M4 70L20 68M90 58L74 61M90 70L74 68" ${INK}/><ellipse cx="34" cy="44" rx="9" ry="6" fill="#fff" fill-opacity=".3"/>${face(47, 58, 1.2)}`,
  M: '<rect x="-60" width="220" height="100" fill="#26305e"/><circle cx="72" cy="26" r="20" fill="#ffe8a3"/><circle cx="14" cy="16" r="2" fill="#fff"/><circle cx="34" cy="10" r="1.6" fill="#fff"/><circle cx="12" cy="44" r="1.6" fill="#fff"/>'
    + `<path d="M20 34L30 50Q50 40 68 50L80 34Q88 58 80 72Q66 94 50 94Q34 94 20 72Q12 58 20 34Z" fill="#868e96" ${INK}/><path d="M50 62Q70 62 74 74Q62 92 50 92Q38 92 26 74Q30 62 50 62Z" fill="#f1f3f5"/>`
    + `<path d="M31 58L43 63M69 58L57 63" ${INK}/><circle cx="38" cy="66" r="4" fill="#ffd43b"/><circle cx="62" cy="66" r="4" fill="#ffd43b"/><circle cx="38" cy="66" r="1.8" fill="#111"/><circle cx="62" cy="66" r="1.8" fill="#111"/><ellipse cx="50" cy="75" rx="5" ry="3.6" fill="#2b2118"/><path d="M40 82Q50 88 60 82" fill="none" stroke="#2b2118" stroke-width="2.4"/><path d="M43 84L45 89L48 85M57 84L55 89L52 85" fill="#fff" stroke="#2b2118" stroke-width="1.4"/>`,
  W: bg('#f0a95b') + avatarSvg('toc-ngan', { head: true }).replace('<svg ', '<svg x="14" y="26" width="72" height="74" ')
    + `<path d="M8 42Q28 50 50 46Q72 50 92 42Q88 56 50 56Q12 56 8 42Z" fill="#8a5a2b" ${INK}/><path d="M28 47Q28 12 42 14Q50 20 58 14Q72 12 72 47Q50 53 28 47Z" fill="#a8713a" ${INK}/><path d="M28 40Q50 47 72 40" fill="none" stroke="#5c3317" stroke-width="5"/><path d="M50 36L52.6 41L58 41.6L54 45.4L55 51L50 48L45 51L46 45.4L42 41.6L47.4 41Z" fill="#ffd43b" stroke="#7a4b00" stroke-width="1.4"/>`,
  P: bg('#4dabf7') + `<rect x="-60" y="80" width="220" height="20" fill="#69db7c"/><rect x="18" y="44" width="46" height="42" fill="#fff3bf" ${INK}/><path d="M10 47L41 18L72 47Z" fill="#ff6b6b" ${INK}/><rect x="25" y="60" width="14" height="26" fill="#a8713a" ${INK}/><rect x="45" y="56" width="13" height="13" fill="#a5d8ff" ${INK}/><circle cx="76" cy="70" r="18" fill="#ffd43b" ${INK}/>${text(76, 71, 22, '#7a4b00', '$')}`,
};
export const coverSvg = (code) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[code]}</svg>`;
export const hasCover = (code) => Object.hasOwn(ART, code);
