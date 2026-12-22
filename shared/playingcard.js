// Mặt lá bài tây dùng chung (Tiến Lên, Tiến Lên miền Bắc, Sâm Lốc, Phỏm, Tấn, Ba Cây). Tự vẽ kiểu chibi (ANam yêu cầu vẽ lại).
// Lá trên điện thoại chỉ ~46px nên bỏ kiểu xếp nhiều chấm: số và chất thật to ở góc trái (đọc được cả khi bài xòe chồng sát),
// một chất lớn ở giữa; J / Q / K là lính, hoàng hậu, vua nét Việt; A có vòng nguyệt quế.
// Không dùng gradient có id: cả trang có hàng chục lá, id trùng nhau dễ mất màu khi lá đầu tiên bị gỡ.
const RED = '#e02f3a', BLACK = '#25283d', INK = 'stroke="#3f2f1f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
const GOLD = '#ffc933', SKIN = '#ffd8b5';

// Chất vẽ quanh gốc (0,0), cao ~80; thứ tự ♠♣♦♥ của c & 3.
const SUIT = [
  '<path d="M0-42C48-6 46 28 20 28 10 28 5 22 2 15 3 28 8 35 15 40H-15C-8 35-3 28-2 15-5 22-10 28-20 28-46 28-48-6 0-42Z"/>',
  '<path d="M-3 8Q-3 30-15 40H15Q3 30 3 8Z"/><circle cx="0" cy="-20" r="19"/><circle cx="-20" cy="9" r="19"/><circle cx="20" cy="9" r="19"/><circle cx="0" cy="0" r="10"/>',
  '<path d="M0-44Q14-18 34 0 14 18 0 44-14 18-34 0-14-18 0-44Z"/>',
  '<path d="M0 40C-52 2-46-38-21-38-9-38-1-29 0-20 1-29 9-38 21-38 46-38 52 2 0 40Z"/>',
];
const SHINE = ['<ellipse cx="-17" cy="4" rx="8" ry="5"/>', '<ellipse cx="-6" cy="-27" rx="7" ry="4.5"/>', '<ellipse cx="-9" cy="-10" rx="6" ry="4"/>', '<ellipse cx="-23" cy="-23" rx="8" ry="5.5"/>'];
const suitAt = (s, x, y, k, shine = true) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${s >= 2 ? RED : BLACK}">${SUIT[s]}${shine ? `<g fill="#fff" fill-opacity=".38" transform="rotate(-32 -14 -10)">${SHINE[s]}</g>` : ''}</g>`;

const eyes = '<ellipse cx="51" cy="84" rx="3" ry="4.4" fill="#2b2118"/><ellipse cx="71" cy="84" rx="3" ry="4.4" fill="#2b2118"/><circle cx="52" cy="82.4" r="1.2" fill="#fff"/><circle cx="72" cy="82.4" r="1.2" fill="#fff"/>'
  + '<ellipse cx="44" cy="92" rx="4.4" ry="2.8" fill="#ff8fa3" fill-opacity=".75"/><ellipse cx="78" cy="92" rx="4.4" ry="2.8" fill="#ff8fa3" fill-opacity=".75"/>';
const head = `<circle cx="61" cy="82" r="26" fill="${SKIN}" ${INK}/>`;
const smile = '<path d="M57 94Q61 98 65 94" fill="none" stroke="#3f2f1f" stroke-width="2.2" stroke-linecap="round"/>';
// Áo: đỏ cho ♥♦, chàm cho ♠♣; ngực đeo thẻ bài có chất.
const robe = (s, collar) => `<path d="M14 147Q16 108 61 104 106 108 108 147Z" fill="${s >= 2 ? '#d9363e' : '#3b4a86'}" ${INK}/>${collar}<circle cx="61" cy="129" r="12.5" fill="#fffaf0" stroke="${GOLD}" stroke-width="3"/>${suitAt(s, 61, 129, 0.2, false)}`;
const FACE = {
  // Lính: nón dấu có chóp đỏ, áo nẹp
  J: (s) => robe(s, `<path d="M40 109L61 122 82 109" fill="none" stroke="${GOLD}" stroke-width="4"/>`)
    + `<path d="M36 90Q32 62 61 60 90 62 86 90 84 74 61 73 38 74 36 90Z" fill="#2b2118"/>` + head
    + `<path d="M36 84Q36 66 61 66 86 66 86 84 80 73 61 73 42 73 36 84Z" fill="#2b2118"/>` + eyes + smile
    + `<path d="M29 72Q48 58 61 38 74 58 93 72 61 62 29 72Z" fill="#f2c36b" ${INK}/><path d="M45 60Q61 55 77 60M52 51Q61 48 70 51" fill="none" stroke="#a8713a" stroke-width="2"/><path d="M61 40Q54 30 61 23 68 30 61 40Z" fill="#e02f3a" ${INK}/>`,
  // Hoàng hậu: mấn vàng, hoa tai, má hồng
  Q: (s) => robe(s, `<path d="M47 106Q61 120 75 106" fill="none" stroke="${GOLD}" stroke-width="5"/>`)
    + `<path d="M31 88Q22 46 61 42 100 46 91 88 88 100 82 104L40 104Q34 100 31 88Z" fill="#2b2118"/>` + head
    + `<path d="M35 82Q38 60 61 64 84 60 87 82 76 68 61 70 46 68 35 82Z" fill="#2b2118"/>` + eyes
    + '<path d="M46 79L43 76M76 79L79 76" stroke="#2b2118" stroke-width="2" stroke-linecap="round"/><path d="M56 94Q61 100 66 94 61 92 56 94Z" fill="#e02f3a"/>'
    + `<path d="M29 70Q30 32 61 32 92 32 93 70 84 54 61 54 38 54 29 70Z" fill="${GOLD}" ${INK}/><circle cx="61" cy="43" r="5" fill="#e02f3a" ${INK}/><circle cx="44" cy="48" r="2.8" fill="#fff"/><circle cx="78" cy="48" r="2.8" fill="#fff"/>`
    + `<circle cx="34" cy="97" r="3.6" fill="${GOLD}" ${INK}/><circle cx="88" cy="97" r="3.6" fill="${GOLD}" ${INK}/>`,
  // Vua: mũ vàng, râu dài, lông mày rậm
  K: (s) => robe(s, `<path d="M26 118Q30 108 42 107M96 118Q92 108 80 107" fill="none" stroke="${GOLD}" stroke-width="5" stroke-linecap="round"/>`)
    + head + '<path d="M36 84Q36 118 61 121 86 118 86 84 80 96 70 93 61 89 52 93 42 96 36 84Z" fill="#3b2a20" stroke="#3f2f1f" stroke-width="2"/><path d="M55 99Q61 103 67 99" fill="none" stroke="#ff9f9f" stroke-width="3" stroke-linecap="round"/>' + eyes
    + '<path d="M44 76Q50 72 56 76M66 76Q72 72 78 76" fill="none" stroke="#2b2118" stroke-width="3.4" stroke-linecap="round"/>'
    + `<path d="M34 70L30 42 46 53 61 32 76 53 92 42 88 70Q61 61 34 70Z" fill="${GOLD}" ${INK}/><path d="M35 65Q61 56 87 65" fill="none" stroke="#d98c00" stroke-width="3"/><circle cx="61" cy="50" r="4.6" fill="#e02f3a" ${INK}/><circle cx="30" cy="41" r="3.4" fill="#fff" ${INK}/><circle cx="92" cy="41" r="3.4" fill="#fff" ${INK}/><circle cx="61" cy="30" r="3.8" fill="#fff" ${INK}/>`,
};
const leaf = (a) => `<ellipse cx="0" cy="-43" rx="4.6" ry="10" fill="${GOLD}" transform="rotate(${a}) rotate(28 0 -43)"/>`;
const ace = (s) => `<g transform="translate(60 93) scale(.76)">${[40, 64, 88, 112, 136, 160, -40, -64, -88, -112, -136, -160].map((a) => (a > 0 ? leaf(a) : `<g transform="scale(-1 1)">${leaf(-a)}</g>`)).join('')}</g>${suitAt(s, 60, 93, 0.58)}`;

// rank: nhãn trong RANKS của game ('A', '2'…'10', 'J', 'Q', 'K'); suit: 0..3. Trả về mảng node để đặt vào nút lá bài.
export function cardArt(rank, suit) {
  const color = suit >= 2 ? RED : BLACK;
  const art = FACE[rank] ? `<g transform="translate(12 17) scale(.88)">${FACE[rank](suit)}</g>` : /* dồn về góc phải dưới, chừa chỗ cho số và chất */ rank === 'A' ? ace(suit) : suitAt(suit, 61, 97, 0.8);
  const box = document.createElement('span');
  box.innerHTML = `<svg viewBox="0 0 100 143" width="100%" height="100%" aria-hidden="true">${art}`
    + `<text x="${rank === '10' ? 4 : 7}" y="37" font-size="42" font-weight="800" font-family="system-ui, sans-serif" fill="${color}"${rank === '10' ? ' textLength="42" lengthAdjust="spacingAndGlyphs"' : ''}>${rank}</text>`
    + `${suitAt(suit, 20, 56, 0.33, false)}</svg>`;
  return [box.firstChild];
}
